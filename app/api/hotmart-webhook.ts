// Webhook da Hotmart: assinatura mensal da Bíblia Verbo (planos Semente, Videira e Cedro).
// Roda como Edge Function na Vercel, servidor-a-servidor, com a service-role do
// Supabase, que NUNCA pode ter prefixo VITE_ (vazaria pro navegador).
//
// O que cada evento faz com a conta (schema biblia.account_status):
//   PURCHASE_APPROVED / PURCHASE_COMPLETE  → cria ou reativa a conta, grava o plano e o
//                                            prazo (próxima cobrança + carência)
//   PURCHASE_DELAYED                       → cobrança atrasada: marca past_due, mantém o acesso
//                                            até o prazo (carência)
//   SUBSCRIPTION_CANCELLATION              → cancelada: acesso continua até o fim do período pago
//   PURCHASE_REFUNDED / CHARGEBACK / CANCELED / PROTEST → corta o acesso na hora
//   SWITCH_PLAN                            → troca o plano
//
// Variáveis (Vercel → Settings → Environment Variables, nunca VITE_*):
//   SUPABASE_URL (ou VITE_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, HOTMART_HOTTOK
//   HOTMART_PLAN_MAP: liga produto/oferta/plano da Hotmart ao plano do app, ex.:
//     semente:OFERTA_A,videira:OFERTA_B,cedro:OFERTA_C
//   Cada valor pode ser o código da oferta, o id do plano de assinatura, o nome do
//   plano ou o id do produto. Venda de produto que não está no mapa é ignorada,
//   pra outro produto da mesma conta Hotmart não liberar a Bíblia.
//
// Falhas: qualquer erro ao mexer na conta é gravado em biblia.webhook_failures e o
// webhook responde 500, pra Hotmart reenviar. Todas as operações são idempotentes.
//
// ANTES de vender: na Hotmart (Ferramentas → Webhook) use "Enviar teste" para cada
// evento e confira no painel admin se a conta e o plano ficaram certos.
export const config = { runtime: "edge" };

type Plan = "semente" | "videira" | "cedro";

const GRACE_DAYS = 5;
const APP_URL = "https://app.bibliaverbo.com.br";

const GRANT_EVENTS = new Set(["PURCHASE_APPROVED", "PURCHASE_COMPLETE"]);
const REVOKE_EVENTS = new Set(["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK", "PURCHASE_CANCELED", "PURCHASE_PROTEST"]);
const GRANT_STATUS = new Set(["approved", "complete", "completed"]);
const REVOKE_STATUS = new Set(["refunded", "chargeback", "canceled", "cancelled", "blocked", "dispute"]);

/* ───────────────────────── Supabase (service-role) ───────────────────────── */

function supabaseUrl(): string {
  return (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
}

async function sb(path: string, init: RequestInit = {}): Promise<Response> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  // Projeto compartilhado com a 123DEVS: tabelas da Bíblia no schema "biblia".
  const schema = path.startsWith("/rest/v1") ? { "Accept-Profile": "biblia", "Content-Profile": "biblia" } : {};
  return fetch(`${supabaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      ...schema,
      ...(init.headers ?? {}),
    },
  });
}

async function sbOk(path: string, init: RequestInit, what: string): Promise<Response> {
  const res = await sb(path, init);
  if (!res.ok) throw new Error(`${what}: ${res.status} ${await res.text()}`);
  return res;
}

interface AccountPatch {
  plan?: Plan;
  is_active?: boolean;
  subscription_status?: "active" | "past_due" | "canceled";
  access_until?: string | null;
  hotmart_subscriber_code?: string | null;
}

async function findAccountId(email: string | null, subscriberCode: string | null): Promise<string | null> {
  if (subscriberCode) {
    const res = await sbOk(`/rest/v1/account_status?select=id&hotmart_subscriber_code=eq.${encodeURIComponent(subscriberCode)}&limit=1`, { method: "GET" }, "busca por assinante");
    const rows = (await res.json()) as { id: string }[];
    if (rows[0]) return rows[0].id;
  }
  if (email) {
    const res = await sbOk(`/rest/v1/account_status?select=id&email=eq.${encodeURIComponent(email)}&limit=1`, { method: "GET" }, "busca por e-mail");
    const rows = (await res.json()) as { id: string }[];
    if (rows[0]) return rows[0].id;
  }
  return null;
}

async function patchAccount(id: string, patch: AccountPatch): Promise<void> {
  await sbOk(`/rest/v1/account_status?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(patch) }, "atualizar conta");
}

/** Conta do Auth com este e-mail (Auth compartilhado: pode ser de outro produto 123DEVS). */
async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const res = await sb("/rest/v1/rpc/user_id_by_email", { method: "POST", body: JSON.stringify({ p_email: email }) });
  if (!res.ok) return null;
  return ((await res.json()) as string | null) ?? null;
}

async function inviteUser(email: string): Promise<string | null> {
  // redirect_to precisa estar em Authentication → URL Configuration → Redirect URLs.
  const res = await sb(`/auth/v1/invite?redirect_to=${encodeURIComponent(`${APP_URL}/reset-password`)}`, {
    method: "POST",
    // app=biblia: os modelos de e-mail mostram a marca da Bíblia.
    body: JSON.stringify({ email, data: { app: "biblia" } }),
  });
  if (res.ok) return ((await res.json()) as { id: string }).id;
  const body = await res.text();
  if (res.status === 422 || /already.*regist/i.test(body)) return null; // já tem conta no Auth
  throw new Error(`convite: ${res.status} ${body}`);
}

async function createBibliaAccount(userId: string, email: string, patch: AccountPatch): Promise<void> {
  await sbOk("/rest/v1/profiles?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ id: userId, church_name: "" }),
  }, "criar perfil");
  await sbOk("/rest/v1/account_status?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: userId, email, role: "user", ...patch }),
  }, "criar status da conta");
}

async function upsertPurchase(p: { transactionId: string; email: string; product: string | null; status: string; affiliateCode: string | null; plan: Plan | null }) {
  await sbOk("/rest/v1/purchases?on_conflict=hotmart_transaction_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      hotmart_transaction_id: p.transactionId,
      email: p.email,
      product: p.plan ? `${p.product ?? ""} (${p.plan})`.trim() : p.product,
      status: p.status,
      hotmart_affiliate_code: p.affiliateCode,
    }),
  }, "registrar compra");
}

async function recordFailure(f: { event: string | null; email: string | null; transactionId: string | null; error: string; payload: unknown }) {
  // Sem dados de pagamento no log: guardamos o payload só no banco (RLS fechado).
  await sb("/rest/v1/webhook_failures", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ event: f.event, email: f.email, transaction_id: f.transactionId, error: f.error.slice(0, 2000), payload: f.payload }),
  }).catch(() => {});
}

/* ───────────────────────── Leitura do payload ───────────────────────── */

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function parsePlanMap(): Map<string, Plan> | null {
  const raw = process.env.HOTMART_PLAN_MAP?.trim();
  if (!raw) return null;
  const map = new Map<string, Plan>();
  for (const pair of raw.split(",")) {
    const [plan, ...rest] = pair.split(":");
    const key = rest.join(":").trim().toLowerCase();
    const p = plan.trim().toLowerCase();
    if (key && (p === "semente" || p === "videira" || p === "cedro")) map.set(key, p);
  }
  return map;
}

/** Descobre o plano do app a partir dos identificadores que a Hotmart manda. */
function resolvePlan(candidates: (string | number | null | undefined)[]): Plan | "unknown" | "unmapped" {
  const map = parsePlanMap();
  if (!map) return "unmapped";
  for (const c of candidates) {
    if (c === null || c === undefined || c === "") continue;
    const hit = map.get(String(c).trim().toLowerCase());
    if (hit) return hit;
  }
  return "unknown";
}

function toIso(v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  const d = Number.isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function plusGrace(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(new Date(iso).getTime() + GRACE_DAYS * 86_400_000).toISOString();
}

/* ───────────────────────── Handler ───────────────────────── */

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const body = await request.json().catch(() => null);
  if (!body) return new Response("Invalid JSON", { status: 400 });

  // A Hotmart manda o hottok no corpo (ou no header X-HOTMART-HOTTOK nas versões novas).
  const hottok: string = body.hottok ?? body.data?.hottok ?? request.headers.get("x-hotmart-hottok") ?? "";
  const expected = process.env.HOTMART_HOTTOK ?? "";
  if (!expected || !hottok || !safeEqual(hottok, expected)) {
    console.error("hotmart-webhook: hottok inválido (evento:", body.event ?? body.status ?? "desconhecido", ")");
    return new Response("Unauthorized", { status: 401 });
  }

  const d = body.data ?? {};
  const event: string = String(body.event ?? "").toUpperCase();
  const status: string = String(body.status ?? d.purchase?.status ?? d.status ?? "").toLowerCase();
  const email: string | null =
    (body.email ?? d.buyer?.email ?? d.purchase?.buyer?.email ?? d.subscriber?.email ?? d.subscription?.user?.email ?? d.user?.email ?? null)?.toString().trim().toLowerCase() ?? null;
  const transactionId: string | null = (body.transaction ?? d.purchase?.transaction ?? d.transaction ?? null)?.toString() ?? null;
  const productId: string | null = (body.prod ?? d.product?.id ?? null)?.toString() ?? null;
  const subscriberCode: string | null =
    (d.subscription?.subscriber?.code ?? d.subscriber?.code ?? body.subscriber_code ?? null)?.toString() ?? null;
  const affiliateCode: string | null =
    (d.affiliates?.[0]?.affiliate_code ?? body.affiliation_code ?? body.affiliate_code ?? d.purchase?.affiliate_code ?? d.affiliation?.code ?? null)?.toString() ?? null;

  // Plano: SWITCH_PLAN manda a lista de planos com "current"; os outros, oferta/plano da assinatura.
  const switchTarget = Array.isArray(d.plans) ? d.plans.find((p: any) => p?.current) : null;
  const plan = resolvePlan([
    switchTarget?.offer?.key, switchTarget?.name, switchTarget?.id,
    d.purchase?.offer?.code, body.off,
    d.subscription?.plan?.id, d.subscription?.plan?.name, body.subscription_plan_name,
    productId,
  ]);
  if (plan === "unknown") {
    // Venda de outro produto da conta Hotmart: não libera a Bíblia.
    console.log("hotmart-webhook: produto/oferta fora do HOTMART_PLAN_MAP, ignorado (evento:", event || status, ")");
    return new Response("Ignored", { status: 200 });
  }
  if (plan === "unmapped") console.warn("hotmart-webhook: HOTMART_PLAN_MAP não configurado — usando plano semente");
  const appPlan: Plan = plan === "unmapped" ? "semente" : plan;

  const nextCharge = toIso(d.purchase?.date_next_charge ?? d.date_next_charge ?? d.subscription?.date_next_charge);

  const isGrant = GRANT_EVENTS.has(event) || (!event && GRANT_STATUS.has(status));
  const isRevoke = REVOKE_EVENTS.has(event) || (!event && REVOKE_STATUS.has(status));
  const isDelayed = event === "PURCHASE_DELAYED";
  const isSubCancel = event === "SUBSCRIPTION_CANCELLATION";
  const isSwitch = event === "SWITCH_PLAN";

  try {
    if (transactionId && email) {
      await upsertPurchase({ transactionId, email, product: productId, status: status || event.toLowerCase() || "unknown", affiliateCode, plan: appPlan });
      if (affiliateCode) {
        const res = await sb("/rest/v1/rpc/assign_purchase_to_seller", {
          method: "POST",
          body: JSON.stringify({ p_transaction_id: transactionId, p_affiliate_code: affiliateCode }),
        });
        if (!res.ok) console.error("hotmart-webhook: assign_purchase_to_seller falhou", res.status, await res.text());
      }
    }

    if (isGrant) {
      if (!email) throw new Error("compra aprovada sem e-mail no payload");
      const patch: AccountPatch = {
        plan: appPlan,
        is_active: true,
        subscription_status: "active",
        access_until: plusGrace(nextCharge),
        ...(subscriberCode ? { hotmart_subscriber_code: subscriberCode } : {}),
      };
      const existing = await findAccountId(email, subscriberCode);
      if (existing) {
        await patchAccount(existing, patch);
      } else {
        // Conta nova: convida. Se o e-mail já existe no Auth (outro produto 123DEVS),
        // libera a Bíblia na mesma conta.
        const invitedId = await inviteUser(email);
        const userId = invitedId ?? (await findAuthUserIdByEmail(email));
        if (!userId) throw new Error("e-mail já registrado no Auth, mas a conta não foi encontrada");
        await createBibliaAccount(userId, email, patch);
      }
    } else if (isRevoke || isDelayed || isSubCancel || isSwitch) {
      const id = await findAccountId(email, subscriberCode);
      if (!id) {
        if (isRevoke || isSubCancel) console.log("hotmart-webhook: evento", event, "para conta inexistente — nada a fazer");
        else throw new Error(`conta não encontrada para ${event}`);
      } else if (isRevoke) {
        await patchAccount(id, { is_active: false, subscription_status: "canceled" });
      } else if (isDelayed) {
        // Carência: mantém o acesso até o prazo já gravado (próxima cobrança + carência).
        await patchAccount(id, { subscription_status: "past_due" });
      } else if (isSubCancel) {
        // Cancelou a renovação: usa até o fim do período pago.
        const until = plusGrace(nextCharge);
        await patchAccount(id, { subscription_status: "canceled", ...(until ? { access_until: until } : {}) });
      } else if (isSwitch) {
        await patchAccount(id, { plan: appPlan });
      }
    } else {
      console.log("hotmart-webhook: evento sem ação:", event || status || "desconhecido");
    }
  } catch (e: any) {
    const error = e?.message ?? String(e);
    console.error("hotmart-webhook: falha ao processar", event || status, "—", error);
    const { hottok: _omit, ...payload } = body;
    await recordFailure({ event: event || status || null, email, transactionId, error, payload });
    // 500 faz a Hotmart reenviar; as operações acima são idempotentes.
    return new Response("Processing error", { status: 500 });
  }

  return new Response("OK", { status: 200 });
}
