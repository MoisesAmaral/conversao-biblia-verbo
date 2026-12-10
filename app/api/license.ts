// Licença do app Windows. O app (processo main do Electron) chama este endpoint
// com o token de login do usuário e o id da máquina; aqui a conta e o limite de
// computadores do plano são conferidos (biblia.device_license) e voltamos uma
// licença assinada (ECDSA P-256). O app guarda a licença e funciona offline até
// `exp`; a chave pública fica embutida no app, então a licença não pode ser
// editada para ganhar prazo.
//
// activate: true só no login explícito do app. A renovação em segundo plano
// manda false, e um PC desativado pelo web recebe device_revoked.
//
// Prazo: fim do período pago + 7 dias. O webhook grava access_until = próxima
// cobrança + 5 dias de carência, então exp = access_until + 2 dias.
// Conta sem prazo (admin, licença antiga): 30 dias, renovados a cada conexão.
//
// Variáveis (Vercel, nunca VITE_*): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//   LICENSE_PRIVATE_KEY = JWK da chave privada P-256 (Secret).
export const config = { runtime: "edge" };

const DAY = 86_400;

function supabaseUrl(): string {
  return (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Lê a chave aceitando o jeito que ela costuma ser colada na Vercel: só o JSON,
 * entre aspas, ou a linha inteira "LICENSE_PRIVATE_KEY={...}".
 */
function parseJwk(raw: string): JsonWebKey {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("LICENSE_PRIVATE_KEY sem JSON");
  const jwk = JSON.parse(raw.slice(start, end + 1).replace(/\\"/g, '"')) as JsonWebKey;
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.d) throw new Error("LICENSE_PRIVATE_KEY não é uma chave privada P-256");
  return jwk;
}

let keyPromise: Promise<CryptoKey> | null = null;
function privateKey(): Promise<CryptoKey> {
  keyPromise ??= crypto.subtle.importKey("jwk", parseJwk(process.env.LICENSE_PRIVATE_KEY ?? ""), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  keyPromise.catch(() => { keyPromise = null; });
  return keyPromise;
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!process.env.LICENSE_PRIVATE_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("license: LICENSE_PRIVATE_KEY ou SUPABASE_SERVICE_ROLE_KEY ausente");
    return json({ ok: false, error: "server_misconfigured" }, 500);
  }

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  let body: { deviceId?: string; label?: string; activate?: boolean };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const deviceId = String(body.deviceId ?? "").trim();
  const label = String(body.label ?? "").trim().slice(0, 80) || null;
  if (!token || !/^[a-f0-9]{32,128}$/i.test(deviceId)) return json({ ok: false, error: "bad_request" }, 400);

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Quem é o usuário: o próprio Auth do Supabase valida o token.
  const userRes = await fetch(`${supabaseUrl()}/auth/v1/user`, { headers: { apikey: serviceKey, Authorization: `Bearer ${token}` } });
  if (!userRes.ok) return json({ ok: false, error: "not_authenticated" }, 401);
  const user = (await userRes.json()) as { id?: string };
  if (!user.id) return json({ ok: false, error: "not_authenticated" }, 401);

  const rpc = await fetch(`${supabaseUrl()}/rest/v1/rpc/device_license`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Profile": "biblia",
      "Accept-Profile": "biblia",
    },
    body: JSON.stringify({ p_user_id: user.id, p_device_id: deviceId, p_label: label, p_activate: body.activate === true }),
  });
  if (!rpc.ok) {
    console.error("license: device_license falhou", rpc.status, await rpc.text());
    return json({ ok: false, error: "server_error", stage: "database" }, 500);
  }
  const r = (await rpc.json()) as { ok: boolean; error?: string; plan?: string; access_until?: string | null; email?: string; limit?: number; devices?: unknown };
  // Recusas (sem plano, limite, conta inativa) voltam 200 com o motivo, para o app explicar.
  if (!r.ok) return json(r);

  const now = Math.floor(Date.now() / 1000);
  const until = r.access_until ? Math.floor(Date.parse(r.access_until) / 1000) : null;
  const exp = until ? Math.min(until + 2 * DAY, now + 45 * DAY) : now + 30 * DAY;

  const payload = { v: 1, sub: user.id, email: r.email ?? null, dev: deviceId, plan: r.plan, iat: now, exp };
  const data = new TextEncoder().encode(JSON.stringify(payload));
  try {
    const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await privateKey(), data));
    return json({ ok: true, license: `${b64url(data)}.${b64url(sig)}`, payload });
  } catch (e) {
    console.error("license: falha ao assinar —", (e as Error).message);
    return json({ ok: false, error: "server_error", stage: "sign" }, 500);
  }
}
