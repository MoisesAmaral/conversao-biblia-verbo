import { FormEvent, useEffect, useState } from "react";
import { Link2, Users, UserPlus, ShoppingCart, TrendingUp, Plus, Trash2, Lock } from "lucide-react";
import { Button, Card, EmptyState, IconButton, Notice, Page, PageHeader, TextInput } from "../components/ui";
import { StatCard } from "./Admin";
import { supabase } from "../lib/supabase";
import { useApp } from "../context/AppContext";

interface Dashboard { links: number; leads: number; new_leads: number; approved_sales: number; sales_last_30d: number; }
interface AffiliateLink { id: string; name: string; hotmart_url: string; affiliate_code: string; is_active: boolean; }
interface Lead { id: string; name: string; email: string | null; phone: string | null; source: string | null; status: string; created_at: string; }

const emptyDashboard: Dashboard = { links: 0, leads: 0, new_leads: 0, approved_sales: 0, sales_last_30d: 0 };

export default function Seller() {
  const { isSeller } = useApp();
  const [dashboard, setDashboard] = useState<Dashboard>(emptyDashboard);
  const [links, setLinks] = useState<AffiliateLink[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [error, setError] = useState("");
  const [newLink, setNewLink] = useState({ name: "", hotmart_url: "", affiliate_code: "" });
  const [newLead, setNewLead] = useState({ name: "", email: "", phone: "", source: "" });

  const load = async () => {
    const [summary, linkRows, leadRows] = await Promise.all([
      supabase.rpc("seller_dashboard"),
      supabase.from("affiliate_links").select("*").order("created_at", { ascending: false }),
      supabase.from("seller_leads").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    if (summary.error || !summary.data?.ok) { setError(summary.data?.error ?? summary.error?.message ?? "Não foi possível carregar seu painel."); return; }
    setDashboard(summary.data as Dashboard);
    setLinks((linkRows.data ?? []) as AffiliateLink[]);
    setLeads((leadRows.data ?? []) as Lead[]);
  };

  useEffect(() => { if (isSeller) void load(); }, [isSeller]);

  const submitLink = async (event: FormEvent) => {
    event.preventDefault();
    const { error: err } = await supabase.from("affiliate_links").insert(newLink);
    if (err) { setError(err.message.includes("duplicate") ? "Este código de afiliado já foi cadastrado." : err.message); return; }
    setNewLink({ name: "", hotmart_url: "", affiliate_code: "" });
    void load();
  };
  const submitLead = async (event: FormEvent) => {
    event.preventDefault();
    const { error: err } = await supabase.from("seller_leads").insert(newLead);
    if (err) { setError(err.message); return; }
    setNewLead({ name: "", email: "", phone: "", source: "" });
    void load();
  };
  const deleteLink = async (id: string) => { await supabase.from("affiliate_links").delete().eq("id", id); void load(); };
  const setLeadStatus = async (id: string, status: string) => { await supabase.from("seller_leads").update({ status }).eq("id", id); void load(); };

  if (!isSeller)
    return (
      <Page>
        <EmptyState icon={Lock} title="Painel exclusivo para vendedores" description="Peça a um administrador para liberar o acesso." />
      </Page>
    );

  return (
    <Page width={1120}>
      <PageHeader eyebrow="Vendas" title="Painel do vendedor" subtitle="Acompanhe seus links, leads e vendas atribuídas pela Hotmart." />
      {error && <div className="mb-6"><Notice tone="danger">{error}</Notice></div>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-8">
        <StatCard label="Vendas aprovadas" value={dashboard.approved_sales} icon={ShoppingCart} tone="brand" />
        <StatCard label="Vendas em 30 dias" value={dashboard.sales_last_30d} icon={TrendingUp} tone="accent" />
        <StatCard label="Leads" value={dashboard.leads} icon={Users} tone="info" />
        <StatCard label="Leads novos" value={dashboard.new_leads} icon={UserPlus} tone="success" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 mb-8">
        <Card className="p-5">
          <h2 className="m-0 text-title-sm text-fg">Novo link de afiliado</h2>
          <form onSubmit={submitLink} className="mt-4 flex flex-col gap-3">
            <TextInput required placeholder="Nome da campanha" value={newLink.name} onChange={(e) => setNewLink({ ...newLink, name: e.target.value })} />
            <TextInput required type="url" placeholder="Link da Hotmart" value={newLink.hotmart_url} onChange={(e) => setNewLink({ ...newLink, hotmart_url: e.target.value })} />
            <TextInput required placeholder="Código de afiliado recebido da Hotmart" value={newLink.affiliate_code} onChange={(e) => setNewLink({ ...newLink, affiliate_code: e.target.value.trim() })} />
            <Button type="submit" icon={Plus} className="self-start">Cadastrar link</Button>
          </form>
        </Card>
        <Card className="p-5">
          <h2 className="m-0 text-title-sm text-fg">Cadastrar lead</h2>
          <form onSubmit={submitLead} className="mt-4 flex flex-col gap-3">
            <TextInput required placeholder="Nome" value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <TextInput type="email" placeholder="E-mail" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} />
              <TextInput placeholder="Telefone" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} />
            </div>
            <TextInput placeholder="Origem (Instagram, indicação…)" value={newLead.source} onChange={(e) => setNewLead({ ...newLead, source: e.target.value })} />
            <Button type="submit" icon={Plus} className="self-start">Cadastrar lead</Button>
          </form>
        </Card>
      </div>

      <Card className="mb-6 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-border">
          <Link2 size={20} strokeWidth={1.75} className="text-brand" />
          <h2 className="m-0 text-title-sm text-fg">Meus links ({links.length})</h2>
        </div>
        {links.length === 0 ? (
          <p className="m-0 px-5 py-6 text-body-sm text-fg-muted">Cadastre seu primeiro link de afiliado.</p>
        ) : (
          links.map((link) => (
            <div key={link.id} className="flex items-center justify-between gap-3 border-b border-border last:border-0 px-5 py-3">
              <div className="min-w-0">
                <p className="m-0 text-label text-fg">{link.name}</p>
                <p className="m-0 truncate text-caption text-fg-muted">{link.affiliate_code} · {link.hotmart_url}</p>
              </div>
              <IconButton icon={Trash2} label="Remover link" className="text-danger hover:text-danger hover:bg-danger-soft" onClick={() => void deleteLink(link.id)} />
            </div>
          ))
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="m-0 text-title-sm text-fg">Leads recentes</h2>
        </div>
        {leads.length === 0 ? (
          <p className="m-0 px-5 py-6 text-body-sm text-fg-muted">Nenhum lead cadastrado.</p>
        ) : (
          leads.map((lead) => (
            <div key={lead.id} className="flex items-center justify-between gap-3 border-b border-border last:border-0 px-5 py-3">
              <div className="min-w-0">
                <p className="m-0 text-label text-fg">{lead.name}</p>
                <p className="m-0 text-caption text-fg-muted">{lead.email || lead.phone || lead.source || "Sem contato"}</p>
              </div>
              <select
                aria-label={`Status de ${lead.name}`}
                value={lead.status}
                onChange={(e) => void setLeadStatus(lead.id, e.target.value)}
                className="h-control-sm rounded-md border border-border-strong bg-field text-fg text-body-sm px-2 outline-none focus:border-brand"
              >
                <option value="new">Novo</option>
                <option value="contacted">Contatado</option>
                <option value="qualified">Qualificado</option>
                <option value="won">Ganho</option>
                <option value="lost">Perdido</option>
              </select>
            </div>
          ))
        )}
      </Card>
    </Page>
  );
}
