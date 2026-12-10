import { FormEvent, useEffect, useState } from "react";
import { CircleCheck, CircleX, Users, ShoppingCart, TrendingUp, UserPlus, ShieldAlert, Wallet } from "lucide-react";
import { PLAN_ORDER, PLANS, PlanId } from "../lib/plans";
import type { LucideIcon } from "lucide-react";
import { Button, Card, EmptyState, Field, IconTile, Modal, Notice, Page, PageHeader, Pill, Segmented, Spinner, TextInput } from "../components/ui";
import { supabase } from "../lib/supabase";
import AdminDevicesModal from "../components/AdminDevicesModal";

interface Metrics {
  total_purchases: number;
  approved_purchases: number;
  active_accounts: number;
  inactive_accounts: number;
  purchases_last_30d: number;
  plans?: Partial<Record<PlanId, number>>;
  webhook_failures?: number;
}

interface WebhookFailure { id: string; received_at: string; event: string | null; email: string | null; transaction_id: string | null; error: string; }

const PRICE_NUM: Record<PlanId, number> = { semente: 29.9, videira: 49.9, cedro: 89.9 };
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface Account {
  id: string;
  church_name: string;
  email: string | null;
  created_at: string;
  is_active: boolean;
  role: string;
  plan?: PlanId;
  subscription_status?: string | null;
  access_until?: string | null;
  session_device_label: string | null;
  session_claimed_at: string | null;
}

interface Purchase {
  id: string;
  email: string;
  product: string | null;
  status: string;
  hotmart_transaction_id: string;
  created_at: string;
}
interface Seller { id: string; display_name: string; email: string | null; is_active: boolean; created_at: string; links: number; leads: number; approved_sales: number; }

const TH = "px-4 py-3 text-left text-overline font-bold uppercase tracking-[0.08em] text-fg-subtle";
const TD = "px-4 py-3 align-middle";

export function StatCard({ label, value, icon, tone }: { label: string; value: number; icon: LucideIcon; tone: "brand" | "accent" | "success" | "danger" | "info" | "warning" }) {
  return (
    <Card className="p-4 flex flex-col gap-3">
      <IconTile icon={icon} tone={tone} size={36} />
      <div>
        <div className="text-title-lg text-fg tabular-nums">{value}</div>
        <div className="text-caption text-fg-muted">{label}</div>
      </div>
    </Card>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function Admin() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [tab, setTab] = useState<"accounts" | "purchases" | "sellers" | "failures">("accounts");
  const [failures, setFailures] = useState<WebhookFailure[]>([]);
  const [showSellerModal, setShowSellerModal] = useState(false);
  const [sellerName, setSellerName] = useState("");
  const [sellerEmail, setSellerEmail] = useState("");
  const [sellerFormError, setSellerFormError] = useState("");
  const [sellerSubmitting, setSellerSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    const [m, a, p, s] = await Promise.all([
      supabase.rpc("admin_metrics"),
      supabase.rpc("admin_list_accounts"),
      supabase.rpc("admin_list_purchases"),
      supabase.rpc("admin_list_sellers"),
    ]);

    if (m.error || !m.data?.ok) { setError(m.data?.error ?? m.error?.message ?? "Erro ao carregar métricas."); setLoading(false); return; }
    if (a.error || !a.data?.ok) { setError(a.data?.error ?? a.error?.message ?? "Erro ao carregar contas."); setLoading(false); return; }
    if (p.error || !p.data?.ok) { setError(p.data?.error ?? p.error?.message ?? "Erro ao carregar vendas."); setLoading(false); return; }
    if (s.error || !s.data?.ok) { setError(s.data?.error ?? s.error?.message ?? "Erro ao carregar vendedores."); setLoading(false); return; }

    setMetrics(m.data as Metrics);
    setAccounts(a.data.accounts as Account[]);
    setPurchases(p.data.purchases as Purchase[]);
    setSellers(s.data.sellers as Seller[]);
    // Falhas do webhook: tabela nova (supabase-schema-planos.sql); se ainda não existir, fica vazio.
    const f = await supabase.rpc("admin_list_webhook_failures");
    setFailures(f.data?.ok ? (f.data.failures as WebhookFailure[]) : []);
    setLoading(false);
  };

  const changePlan = async (id: string, plan: PlanId) => {
    const prev = accounts;
    setAccounts((all) => all.map((a) => (a.id === id ? { ...a, plan } : a)));
    const { data, error: err } = await supabase.rpc("admin_set_plan", { p_user_id: id, p_plan: plan });
    if (err || !data?.ok) setAccounts(prev);
  };

  const resolveFailure = async (id: string) => {
    const { data } = await supabase.rpc("admin_resolve_webhook_failure", { p_id: id });
    if (data?.ok) setFailures((all) => all.filter((f) => f.id !== id));
  };

  const toggleSeller = async (id: string) => {
    const { data, error: err } = await supabase.rpc("admin_toggle_seller_active", { p_seller_id: id });
    if (!err && data?.ok) setSellers((all) => all.map((seller) => seller.id === id ? { ...seller, is_active: data.is_active } : seller));
  };

  const openSellerModal = () => {
    setSellerName("");
    setSellerEmail("");
    setSellerFormError("");
    setShowSellerModal(true);
  };

  const createSeller = async (event: FormEvent) => {
    event.preventDefault();
    const name = sellerName.trim();
    const email = sellerEmail.trim().toLowerCase();
    if (!name || !email) return;
    setSellerSubmitting(true);
    setSellerFormError("");
    const { data, error: invokeError } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>("admin-create-seller", {
      body: { name, email },
    });
    setSellerSubmitting(false);
    if (invokeError || !data?.ok) {
      const response = (invokeError as { context?: unknown } | null)?.context;
      const remoteError = response instanceof Response ? await response.clone().json().catch(() => null) as { error?: string } | null : null;
      setSellerFormError(data?.error ?? remoteError?.error ?? invokeError?.message ?? "Não foi possível criar o vendedor.");
      return;
    }
    setShowSellerModal(false);
    void load();
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (id: string) => {
    setAccounts((prev) => prev.map((acc) => (acc.id === id ? { ...acc, is_active: !acc.is_active } : acc)));
    const { data, error: err } = await supabase.rpc("admin_toggle_active", { p_user_id: id });
    if (err || !data?.ok) {
      // reverte se falhar
      setAccounts((prev) => prev.map((acc) => (acc.id === id ? { ...acc, is_active: !acc.is_active } : acc)));
    }
  };

  const [devicesOf, setDevicesOf] = useState<{ id: string; email: string | null } | null>(null);

  const releaseAccountSession = async (id: string) => {
    const prevAccounts = accounts;
    setAccounts((prev) => prev.map((acc) => (acc.id === id ? { ...acc, session_device_label: null, session_claimed_at: null } : acc)));
    const { data, error: err } = await supabase.rpc("admin_release_session", { p_user_id: id });
    if (err || !data?.ok) {
      // reverte se falhar
      setAccounts(prevAccounts);
    }
  };

  if (loading) return <Page><Spinner /></Page>;

  if (error) {
    return (
      <Page>
        <EmptyState icon={ShieldAlert} title="Não foi possível abrir o painel" description="Tente novamente em instantes." />
      </Page>
    );
  }

  return (
    <Page width={1120}>
      <PageHeader eyebrow="Administração" title="Painel de controle" subtitle="Vendas, contas e métricas da Bíblia Verbo." />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Vendas aprovadas" value={metrics?.approved_purchases ?? 0} icon={ShoppingCart} tone="brand" />
        <StatCard label="Vendas em 30 dias" value={metrics?.purchases_last_30d ?? 0} icon={TrendingUp} tone="accent" />
        <StatCard label="Contas ativas" value={metrics?.active_accounts ?? 0} icon={Users} tone="success" />
        <StatCard label="Contas inativas" value={metrics?.inactive_accounts ?? 0} icon={CircleX} tone="danger" />
      </div>

      <Card className="p-5 mb-8 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3 min-w-[220px]">
          <IconTile icon={Wallet} tone="success" />
          <div>
            <div className="text-caption text-fg-muted">Receita mensal estimada</div>
            <div className="text-title-lg text-fg tabular-nums">
              {brl(PLAN_ORDER.reduce((sum, id) => sum + (metrics?.plans?.[id] ?? 0) * PRICE_NUM[id], 0))}
            </div>
          </div>
        </div>
        {PLAN_ORDER.map((id) => (
          <div key={id} className="min-w-[110px]">
            <div className="text-caption text-fg-muted">{PLANS[id].name}</div>
            <div className="text-title text-fg tabular-nums">{metrics?.plans?.[id] ?? 0}</div>
          </div>
        ))}
        <p className="m-0 basis-full text-caption text-fg-subtle">Conta assinantes com acesso ativo × preço de cada plano. Contas antigas (licença única) aparecem como Cedro.</p>
      </Card>

      <div className="flex items-center justify-between gap-3 mb-4">
        <Segmented<"accounts" | "purchases" | "sellers" | "failures">
          ariaLabel="Seção"
          value={tab}
          onChange={setTab}
          options={[
            { value: "accounts", label: `Contas (${accounts.length})` },
            { value: "purchases", label: `Vendas (${purchases.length})` },
            { value: "sellers", label: `Vendedores (${sellers.length})` },
            { value: "failures", label: `Falhas do webhook (${failures.length})` },
          ]}
        />
        {tab === "sellers" && (
          <Button icon={UserPlus} onClick={openSellerModal}>
            Cadastrar vendedor
          </Button>
        )}
      </div>

      {tab === "accounts" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-body-sm text-fg">
            <thead>
              <tr className="border-b border-border">
                <th className={TH}>E-mail</th>
                <th className={TH}>Criada em</th>
                <th className={TH}>Papel</th>
                <th className={TH}>Plano</th>
                <th className={TH}>Status</th>
                <th className={TH}>Sessão</th>
                <th className={TH}></th>
              </tr>
            </thead>
            <tbody>
              {accounts.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-fg-muted">Nenhuma conta ainda.</td></tr>
              )}
              {accounts.map((acc) => (
                <tr key={acc.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                  <td className={TD}>
                    <div className="font-semibold">{acc.email || <span className="text-fg-subtle">Sem e-mail</span>}</div>
                    <div className="text-caption text-fg-muted">{acc.church_name || "Sem nome de igreja"}</div>
                  </td>
                  <td className={`${TD} text-fg-muted`}>{fmtDate(acc.created_at)}</td>
                  <td className={TD}>
                    <Pill tone={acc.role === "admin" ? "brand" : "neutral"}>{acc.role}</Pill>
                  </td>
                  <td className={TD}>
                    <select
                      aria-label={`Plano de ${acc.email ?? acc.id}`}
                      value={acc.plan ?? "semente"}
                      onChange={(e) => void changePlan(acc.id, e.target.value as PlanId)}
                      className="h-control-sm rounded-md border border-border-strong bg-field text-fg text-body-sm px-2 outline-none focus:border-brand"
                    >
                      {PLAN_ORDER.map((id) => <option key={id} value={id}>{PLANS[id].name}</option>)}
                    </select>
                    {acc.subscription_status && acc.subscription_status !== "active" && (
                      <div className="mt-1 text-caption text-warning">
                        {acc.subscription_status === "past_due" ? "Pagamento pendente" : "Cancelada"}
                        {acc.access_until && ` · até ${new Date(acc.access_until).toLocaleDateString("pt-BR")}`}
                      </div>
                    )}
                  </td>
                  <td className={TD}>
                    <Pill tone={acc.is_active ? "success" : "danger"} icon={acc.is_active ? CircleCheck : CircleX}>
                      {acc.is_active ? "Ativa" : "Inativa"}
                    </Pill>
                  </td>
                  <td className={`${TD} text-caption text-fg-muted`}>
                    {acc.session_device_label ? (
                      <>
                        {acc.session_device_label}
                        {acc.session_claimed_at && <><br />{fmtDate(acc.session_claimed_at)}</>}
                      </>
                    ) : "—"}
                  </td>
                  <td className={`${TD} text-right whitespace-nowrap`}>
                    <div className="inline-flex gap-2">
                      <Button size="sm" variant={acc.is_active ? "danger-outline" : "secondary"} onClick={() => toggleActive(acc.id)}>
                        {acc.is_active ? "Desativar" : "Reativar"}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setDevicesOf({ id: acc.id, email: acc.email })}>
                        Computadores
                      </Button>
                      {acc.session_device_label && (
                        <Button size="sm" variant="secondary" onClick={() => releaseAccountSession(acc.id)}>
                          Encerrar sessão
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "purchases" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-body-sm text-fg">
            <thead>
              <tr className="border-b border-border">
                <th className={TH}>E-mail</th>
                <th className={TH}>Produto</th>
                <th className={TH}>Status</th>
                <th className={TH}>Transação</th>
                <th className={TH}>Data</th>
              </tr>
            </thead>
            <tbody>
              {purchases.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-fg-muted">Nenhuma venda registrada ainda.</td></tr>
              )}
              {purchases.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                  <td className={`${TD} font-semibold`}>{p.email}</td>
                  <td className={`${TD} text-fg-muted`}>{p.product ?? "—"}</td>
                  <td className={TD}>
                    <Pill tone={p.status === "approved" ? "success" : "danger"}>{p.status}</Pill>
                  </td>
                  <td className={`${TD} font-mono text-caption text-fg-muted`}>{p.hotmart_transaction_id}</td>
                  <td className={`${TD} text-fg-muted`}>{fmtDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "sellers" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-body-sm text-fg">
            <thead>
              <tr className="border-b border-border">
                <th className={TH}>Vendedor</th>
                <th className={TH}>Links</th>
                <th className={TH}>Leads</th>
                <th className={TH}>Vendas</th>
                <th className={TH}>Status</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {sellers.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-fg-muted">Nenhum vendedor cadastrado.</td></tr>
              )}
              {sellers.map((seller) => (
                <tr key={seller.id} className="border-b border-border last:border-0 hover:bg-surface-hover">
                  <td className={TD}>
                    <p className="m-0 font-semibold">{seller.display_name}</p>
                    <p className="m-0 text-caption text-fg-muted">{seller.email}</p>
                  </td>
                  <td className={`${TD} tabular-nums`}>{seller.links}</td>
                  <td className={`${TD} tabular-nums`}>{seller.leads}</td>
                  <td className={`${TD} tabular-nums`}>{seller.approved_sales}</td>
                  <td className={TD}>
                    <Pill tone={seller.is_active ? "success" : "danger"}>{seller.is_active ? "Ativo" : "Inativo"}</Pill>
                  </td>
                  <td className={`${TD} text-right`}>
                    <Button size="sm" variant="secondary" onClick={() => void toggleSeller(seller.id)}>
                      {seller.is_active ? "Inativar" : "Ativar"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === "failures" && (
        <Card className="overflow-x-auto">
          <table className="w-full text-body-sm text-fg">
            <thead>
              <tr className="border-b border-border">
                <th className={TH}>Quando</th>
                <th className={TH}>Evento</th>
                <th className={TH}>E-mail</th>
                <th className={TH}>Erro</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {failures.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-fg-muted">Nenhuma falha pendente. Toda venda virou conta.</td></tr>
              )}
              {failures.map((f) => (
                <tr key={f.id} className="border-b border-border last:border-0 hover:bg-surface-hover align-top">
                  <td className={`${TD} text-fg-muted whitespace-nowrap`}>{fmtDate(f.received_at)}</td>
                  <td className={`${TD} font-mono text-caption`}>{f.event ?? "—"}</td>
                  <td className={TD}>{f.email ?? "—"}</td>
                  <td className={`${TD} text-caption text-danger max-w-[360px] break-words`}>{f.error}</td>
                  <td className={`${TD} text-right`}>
                    <Button size="sm" variant="secondary" onClick={() => void resolveFailure(f.id)}>Marcar resolvida</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {showSellerModal && (
        <Modal
          title="Cadastrar vendedor"
          description="A pessoa confirmará o e-mail e criará a própria senha antes de acessar o painel."
          onClose={() => !sellerSubmitting && setShowSellerModal(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setShowSellerModal(false)} disabled={sellerSubmitting}>
                Cancelar
              </Button>
              <Button type="submit" form="seller-form" loading={sellerSubmitting} disabled={!sellerName.trim() || !sellerEmail.trim() || sellerSubmitting}>
                {sellerSubmitting ? "Enviando confirmação…" : "Criar e enviar acesso"}
              </Button>
            </>
          }
        >
          <form id="seller-form" onSubmit={createSeller} className="flex flex-col gap-4 pt-2">
            <Field label="Nome completo">
              <TextInput required autoFocus value={sellerName} onChange={(e) => setSellerName(e.target.value)} placeholder="Ex.: Ana Souza" />
            </Field>
            <Field label="E-mail de acesso">
              <TextInput required type="email" autoComplete="email" value={sellerEmail} onChange={(e) => setSellerEmail(e.target.value)} placeholder="ana@exemplo.com" />
            </Field>
            {sellerFormError && <Notice tone="danger">{sellerFormError}</Notice>}
          </form>
        </Modal>
      )}
      {devicesOf && <AdminDevicesModal userId={devicesOf.id} email={devicesOf.email} onClose={() => setDevicesOf(null)} />}
    </Page>
  );
}
