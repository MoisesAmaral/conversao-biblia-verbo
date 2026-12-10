-- ============================================================
-- Bíblia Verbo — computadores ativados do app Windows
-- Rode no SQL Editor DEPOIS de supabase-schema-planos.sql. Idempotente.
--
-- Regras (docs/PLANOS-E-ASSINATURA.md):
--   Semente = só navegador · Videira = 1 computador · Cedro = 2 · admin = sem limite.
-- O app Windows não fala com estas funções direto para ativar: chama
-- /api/license (Vercel), que usa device_license() com a service-role e devolve
-- uma licença assinada, válida offline até o fim do período pago + 7 dias.
-- ============================================================
SET search_path TO biblia, public, extensions;

CREATE TABLE IF NOT EXISTS devices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES account_status(id) ON DELETE CASCADE,
  -- Identificador estável da máquina (hash), gerado pelo app.
  device_id    TEXT NOT NULL,
  label        TEXT,
  activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at   TIMESTAMPTZ
);
-- Uma ativação viva por máquina e conta.
CREATE UNIQUE INDEX IF NOT EXISTS devices_active_uniq ON devices (user_id, device_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS devices_user_idx ON devices (user_id);

ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS devices_select_own ON devices;
CREATE POLICY devices_select_own ON devices FOR SELECT USING (user_id = auth.uid());
-- Sem INSERT/UPDATE/DELETE direto: só pelas funções abaixo.

CREATE OR REPLACE FUNCTION plan_device_limit(p_plan TEXT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_plan WHEN 'videira' THEN 1 WHEN 'cedro' THEN 2 ELSE 0 END;
$$;

-- Usada só por /api/license (service-role). Confere a conta e devolve os dados
-- para assinar a licença. Só ativa máquina nova com p_activate (login explícito):
-- a renovação automática de um PC desativado não pode tomar a vaga de volta.
DROP FUNCTION IF EXISTS device_license(UUID, TEXT, TEXT);
CREATE OR REPLACE FUNCTION device_license(p_user_id UUID, p_device_id TEXT, p_label TEXT, p_activate BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
DECLARE
  v_acc account_status%ROWTYPE;
  v_limit INT; v_used INT; v_dev devices%ROWTYPE;
BEGIN
  SELECT * INTO v_acc FROM account_status WHERE id = p_user_id;
  IF NOT FOUND OR NOT has_access(v_acc.is_active, v_acc.access_until) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'account_inactive');
  END IF;

  v_limit := CASE WHEN v_acc.role = 'admin' THEN 1000 ELSE plan_device_limit(v_acc.plan) END;
  IF v_limit = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'plan_no_desktop', 'plan', v_acc.plan);
  END IF;

  SELECT * INTO v_dev FROM devices WHERE user_id = p_user_id AND device_id = p_device_id AND revoked_at IS NULL;
  IF FOUND THEN
    -- Se o plano diminuiu, só as máquinas mais antigas dentro do limite continuam.
    IF (SELECT COUNT(*) FROM devices WHERE user_id = p_user_id AND revoked_at IS NULL
         AND activated_at < v_dev.activated_at) >= v_limit THEN
      RETURN jsonb_build_object('ok', false, 'error', 'device_limit', 'limit', v_limit, 'plan', v_acc.plan,
        'devices', (SELECT jsonb_agg(jsonb_build_object('label', label, 'activated_at', activated_at) ORDER BY activated_at)
                      FROM devices WHERE user_id = p_user_id AND revoked_at IS NULL AND id <> v_dev.id));
    END IF;
    UPDATE devices SET last_seen_at = NOW(), label = COALESCE(p_label, label) WHERE id = v_dev.id;
  ELSIF NOT p_activate THEN
    RETURN jsonb_build_object('ok', false, 'error', 'device_revoked');
  ELSE
    SELECT COUNT(*) INTO v_used FROM devices WHERE user_id = p_user_id AND revoked_at IS NULL;
    IF v_used >= v_limit THEN
      RETURN jsonb_build_object('ok', false, 'error', 'device_limit', 'limit', v_limit, 'plan', v_acc.plan,
        'devices', (SELECT jsonb_agg(jsonb_build_object('label', label, 'activated_at', activated_at) ORDER BY activated_at)
                      FROM devices WHERE user_id = p_user_id AND revoked_at IS NULL));
    END IF;
    INSERT INTO devices (user_id, device_id, label) VALUES (p_user_id, p_device_id, p_label);
  END IF;

  RETURN jsonb_build_object('ok', true, 'plan', CASE WHEN v_acc.role = 'admin' THEN 'cedro' ELSE v_acc.plan END,
    'role', v_acc.role, 'access_until', v_acc.access_until, 'email', v_acc.email);
END; $$;
REVOKE ALL ON FUNCTION device_license(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION device_license(UUID, TEXT, TEXT, BOOLEAN) TO service_role;

-- Web: lista e desativa os computadores da própria conta.
CREATE OR REPLACE FUNCTION my_devices()
RETURNS JSONB LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = biblia, public AS $$
  SELECT jsonb_build_object('ok', true,
    'limit', (SELECT CASE WHEN role = 'admin' THEN 1000 ELSE plan_device_limit(plan) END FROM account_status WHERE id = auth.uid()),
    'devices', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'label', label,
        'activated_at', activated_at, 'last_seen_at', last_seen_at) ORDER BY activated_at)
      FROM devices WHERE user_id = auth.uid() AND revoked_at IS NULL), '[]'::jsonb));
$$;

CREATE OR REPLACE FUNCTION deactivate_device(p_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  UPDATE devices SET revoked_at = NOW()
   WHERE id = p_id AND revoked_at IS NULL AND (user_id = auth.uid() OR is_admin());
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'Computador não encontrado.'); END IF;
  RETURN jsonb_build_object('ok', true);
END; $$;

-- Admin: computadores de uma conta.
CREATE OR REPLACE FUNCTION admin_list_devices(p_user_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.'); END IF;
  RETURN jsonb_build_object('ok', true, 'devices', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'label', label,
      'activated_at', activated_at, 'last_seen_at', last_seen_at) ORDER BY activated_at)
    FROM devices WHERE user_id = p_user_id AND revoked_at IS NULL), '[]'::jsonb));
END; $$;

GRANT EXECUTE ON FUNCTION my_devices() TO authenticated;
GRANT EXECUTE ON FUNCTION deactivate_device(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_list_devices(UUID) TO authenticated;
GRANT SELECT ON devices TO authenticated;
