-- ============================================================
-- Bíblia Verbo — assinatura mensal com 3 planos (Semente, Videira, Cedro),
-- limites por plano, falhas do webhook, sincronização na nuvem e índice de busca.
--
-- Projeto Supabase 123devs (schema "biblia"). Cole no SQL Editor e execute
-- DEPOIS dos outros supabase-schema*.sql. Idempotente: pode rodar de novo.
-- ============================================================

SET search_path TO biblia, public, extensions;

-- ── 1. Plano e assinatura na conta ─────────────────────────────────────────
ALTER TABLE account_status ADD COLUMN IF NOT EXISTS plan TEXT;
ALTER TABLE account_status ADD COLUMN IF NOT EXISTS subscription_status TEXT;      -- active | past_due | canceled
ALTER TABLE account_status ADD COLUMN IF NOT EXISTS access_until TIMESTAMPTZ;      -- NULL = sem prazo
ALTER TABLE account_status ADD COLUMN IF NOT EXISTS hotmart_subscriber_code TEXT;

-- Quem já existia comprou a licença única: vira Cedro, sem prazo.
UPDATE account_status SET plan = 'cedro', subscription_status = 'active' WHERE plan IS NULL;

ALTER TABLE account_status ALTER COLUMN plan SET DEFAULT 'semente';
ALTER TABLE account_status ALTER COLUMN plan SET NOT NULL;
ALTER TABLE account_status ALTER COLUMN subscription_status SET DEFAULT 'active';

ALTER TABLE account_status DROP CONSTRAINT IF EXISTS account_status_plan_check;
ALTER TABLE account_status ADD CONSTRAINT account_status_plan_check CHECK (plan IN ('semente', 'videira', 'cedro'));
ALTER TABLE account_status DROP CONSTRAINT IF EXISTS account_status_subscription_status_check;
ALTER TABLE account_status ADD CONSTRAINT account_status_subscription_status_check
  CHECK (subscription_status IS NULL OR subscription_status IN ('active', 'past_due', 'canceled'));

CREATE INDEX IF NOT EXISTS idx_account_status_subscriber ON account_status (hotmart_subscriber_code);

-- Conta com acesso agora: ativa e (sem prazo ou prazo no futuro).
CREATE OR REPLACE FUNCTION has_access(p_is_active BOOLEAN, p_access_until TIMESTAMPTZ)
RETURNS BOOLEAN LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(p_is_active, FALSE) AND (p_access_until IS NULL OR p_access_until > NOW());
$$;

CREATE OR REPLACE FUNCTION is_active_user()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = biblia, public AS $$
  SELECT COALESCE((SELECT has_access(is_active, access_until) FROM account_status WHERE id = auth.uid()), FALSE);
$$;

-- ── 2. Limites por plano (NULL = ilimitado) ───────────────────────────────
CREATE OR REPLACE FUNCTION plan_folder_limit(p_plan TEXT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_plan WHEN 'semente' THEN 3 WHEN 'videira' THEN 10 ELSE NULL END;
$$;

CREATE OR REPLACE FUNCTION plan_presentation_limit(p_plan TEXT)
RETURNS INT LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_plan WHEN 'semente' THEN 10 WHEN 'videira' THEN 20 ELSE NULL END;
$$;

CREATE OR REPLACE FUNCTION enforce_folder_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
DECLARE v_plan TEXT; v_role TEXT; v_limit INT;
BEGIN
  SELECT plan, role INTO v_plan, v_role FROM account_status WHERE id = NEW.user_id;
  IF v_role = 'admin' THEN RETURN NEW; END IF;
  v_limit := plan_folder_limit(COALESCE(v_plan, 'semente'));
  IF v_limit IS NOT NULL AND (SELECT COUNT(*) FROM folders WHERE user_id = NEW.user_id) >= v_limit THEN
    RAISE EXCEPTION 'folder_limit_reached' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_folder_limit ON folders;
CREATE TRIGGER trg_folder_limit BEFORE INSERT ON folders
  FOR EACH ROW EXECUTE FUNCTION enforce_folder_limit();

CREATE OR REPLACE FUNCTION enforce_presentation_limit()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
DECLARE v_plan TEXT; v_role TEXT; v_limit INT;
BEGIN
  SELECT plan, role INTO v_plan, v_role FROM account_status WHERE id = NEW.user_id;
  IF v_role = 'admin' THEN RETURN NEW; END IF;
  v_limit := plan_presentation_limit(COALESCE(v_plan, 'semente'));
  IF v_limit IS NOT NULL AND (SELECT COUNT(*) FROM presentations WHERE folder_id = NEW.folder_id) >= v_limit THEN
    RAISE EXCEPTION 'presentation_limit_reached' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_presentation_limit ON presentations;
CREATE TRIGGER trg_presentation_limit BEFORE INSERT ON presentations
  FOR EACH ROW EXECUTE FUNCTION enforce_presentation_limit();

-- ── 3. Sessão única: respeita o prazo da assinatura ───────────────────────
CREATE OR REPLACE FUNCTION claim_session(p_session_id UUID, p_device_label TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
DECLARE
  v_current UUID; v_label TEXT; v_claimed_at TIMESTAMPTZ; v_last_seen TIMESTAMPTZ;
  v_is_admin BOOLEAN; v_access BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_authenticated');
  END IF;

  SELECT session_id, session_device_label, session_claimed_at, session_last_seen_at,
         role = 'admin', has_access(is_active, access_until)
    INTO v_current, v_label, v_claimed_at, v_last_seen, v_is_admin, v_access
    FROM account_status WHERE id = auth.uid() FOR UPDATE;

  IF NOT COALESCE(v_access, FALSE) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'account_inactive');
  END IF;

  IF v_current IS NOT NULL AND v_current <> p_session_id
     AND NOT COALESCE(v_is_admin, FALSE)
     AND COALESCE(v_last_seen, v_claimed_at) > NOW() - INTERVAL '5 minutes' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'session_in_use',
      'device_label', v_label, 'claimed_at', v_claimed_at);
  END IF;

  UPDATE account_status
     SET session_id = p_session_id,
         session_device_label = p_device_label,
         session_claimed_at = CASE WHEN v_current IS DISTINCT FROM p_session_id
                                    THEN NOW() ELSE session_claimed_at END,
         session_last_seen_at = NOW()
   WHERE id = auth.uid();

  RETURN jsonb_build_object('ok', true);
END; $$;

-- ── 4. Admin: plano nas listas, troca de plano, métricas por plano ─────────
CREATE OR REPLACE FUNCTION admin_list_accounts()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.');
  END IF;
  RETURN (
    SELECT jsonb_build_object('ok', true, 'accounts',
      COALESCE(jsonb_agg(jsonb_build_object(
        'id', p.id, 'church_name', p.church_name, 'email', s.email, 'created_at', p.created_at,
        'is_active', s.is_active, 'role', s.role,
        'plan', s.plan, 'subscription_status', s.subscription_status, 'access_until', s.access_until,
        'session_device_label', s.session_device_label,
        'session_claimed_at', s.session_claimed_at,
        'session_last_seen_at', s.session_last_seen_at
      ) ORDER BY p.created_at DESC), '[]'::jsonb))
    FROM profiles p JOIN account_status s ON s.id = p.id
  );
END; $$;

CREATE OR REPLACE FUNCTION admin_set_plan(p_user_id UUID, p_plan TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.');
  END IF;
  IF p_plan NOT IN ('semente', 'videira', 'cedro') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Plano inválido.');
  END IF;
  UPDATE account_status SET plan = p_plan WHERE id = p_user_id;
  RETURN jsonb_build_object('ok', true);
END; $$;

CREATE OR REPLACE FUNCTION admin_metrics()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.');
  END IF;
  RETURN jsonb_build_object(
    'ok', true,
    'total_purchases', (SELECT COUNT(*) FROM purchases),
    'approved_purchases', (SELECT COUNT(*) FROM purchases WHERE status IN ('approved', 'complete', 'completed', 'purchase_approved', 'purchase_complete')),
    'active_accounts', (SELECT COUNT(*) FROM account_status WHERE has_access(is_active, access_until) AND role = 'user'),
    'inactive_accounts', (SELECT COUNT(*) FROM account_status WHERE NOT has_access(is_active, access_until) AND role = 'user'),
    'purchases_last_30d', (SELECT COUNT(*) FROM purchases WHERE created_at > NOW() - INTERVAL '30 days'),
    'plans', (SELECT COALESCE(jsonb_object_agg(plan, n), '{}'::jsonb) FROM (
               SELECT plan, COUNT(*) n FROM account_status
                WHERE role = 'user' AND has_access(is_active, access_until) GROUP BY plan) t),
    'webhook_failures', (SELECT COUNT(*) FROM webhook_failures WHERE resolved_at IS NULL)
  );
END; $$;

-- ── 5. Falhas do webhook da Hotmart (pra reprocessar e não perder cliente) ─
CREATE TABLE IF NOT EXISTS webhook_failures (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event          TEXT,
  email          TEXT,
  transaction_id TEXT,
  error          TEXT NOT NULL,
  payload        JSONB,
  resolved_at    TIMESTAMPTZ
);
ALTER TABLE webhook_failures ENABLE ROW LEVEL SECURITY;
-- Sem policy: só o service-role (webhook) escreve; admin lê pela função abaixo.

CREATE OR REPLACE FUNCTION admin_list_webhook_failures()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.');
  END IF;
  RETURN (
    SELECT jsonb_build_object('ok', true, 'failures',
      COALESCE(jsonb_agg(jsonb_build_object(
        'id', id, 'received_at', received_at, 'event', event, 'email', email,
        'transaction_id', transaction_id, 'error', error
      ) ORDER BY received_at DESC), '[]'::jsonb))
    FROM (SELECT * FROM webhook_failures WHERE resolved_at IS NULL ORDER BY received_at DESC LIMIT 100) t
  );
END; $$;

CREATE OR REPLACE FUNCTION admin_resolve_webhook_failure(p_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER
SET search_path = biblia, public AS $$
BEGIN
  IF NOT is_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Acesso negado.');
  END IF;
  UPDATE webhook_failures SET resolved_at = NOW() WHERE id = p_id;
  RETURN jsonb_build_object('ok', true);
END; $$;

-- ── 6. Sincronização na nuvem: fila do Ao vivo ─────────────────────────────
-- (ordem do culto e recentes já usam profiles.service_order / recent_items)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS service_order JSONB;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS recent_items JSONB;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS live_queue JSONB;

-- ── 7. Busca por palavra rápida (trigram) ─────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE INDEX IF NOT EXISTS idx_verses_text_trgm ON verses USING gin (text extensions.gin_trgm_ops);

-- ── 8. Permissões das funções novas ───────────────────────────────────────
GRANT EXECUTE ON FUNCTION admin_set_plan(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_list_webhook_failures() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_resolve_webhook_failure(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION claim_session(UUID, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';
