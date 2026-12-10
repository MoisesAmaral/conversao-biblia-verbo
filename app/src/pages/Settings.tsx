import { ReactNode, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Cast, Maximize, X, ArrowLeft, Palette, Type, Keyboard, CircleUser, Sun, Moon, Monitor, SunMoon, Check, LogOut, Gem, ExternalLink, Lock, Laptop } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTheme, ThemeMode } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { useApp } from "../context/AppContext";
import { supabase } from "../lib/supabase";
import { Button, Card, cn, Kbd, Pill, Segmented, Slider, Toggle } from "../components/ui";
import { PLAN_ORDER, PLANS, SUBSCRIPTION_URL, minPlanFor } from "../lib/plans";
import { PROJ_THEMES, ProjectionTheme } from "../components/projection";
import DesktopAppSection from "../components/DesktopAppSection";

type Section = "plan" | "windows" | "appearance" | "screens" | "themes" | "fonts" | "shortcuts" | "account";

const SECTIONS: { key: Section; label: string; icon: LucideIcon }[] = [
  { key: "plan", label: "Plano", icon: Gem },
  { key: "windows", label: "App para Windows", icon: Laptop },
  { key: "appearance", label: "Aparência", icon: SunMoon },
  { key: "screens", label: "Telas e saída", icon: Cast },
  { key: "themes", label: "Temas de projeção", icon: Palette },
  { key: "fonts", label: "Fontes", icon: Type },
  { key: "shortcuts", label: "Atalhos", icon: Keyboard },
  { key: "account", label: "Conta", icon: CircleUser },
];

const MODE_OPTIONS: { key: ThemeMode; label: string; desc: string; icon: LucideIcon }[] = [
  { key: "light", label: "Claro", desc: "Fundo claro, ideal de dia", icon: Sun },
  { key: "dark", label: "Escuro", desc: "Confortável em ambientes escuros", icon: Moon },
  { key: "system", label: "Sistema", desc: "Segue o tema do computador", icon: Monitor },
];

const SHORTCUTS = [
  { keys: ["Espaço"], desc: "Ir ao ar com o item em preview" },
  { keys: ["←", "→"], desc: "Navegar o preview / slides" },
  { keys: ["B"], desc: "Tela preta" },
  { keys: ["L"], desc: "Mostrar o logo" },
  { keys: ["Esc"], desc: "Fechar a janela de apresentação" },
  { keys: ["Ctrl", "S"], desc: "Salvar apresentação no editor" },
  { keys: ["Ctrl", "K"], desc: "Focar a busca no Início" },
];

function SectionHead({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="mb-6">
      <h1 className="m-0 text-title text-fg">{title}</h1>
      <p className="m-0 mt-1 text-body-sm text-fg-muted">{desc}</p>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 px-5 py-4">
      <div className="min-w-0">
        <p className="m-0 text-label text-fg">{title}</p>
        {desc && <p className="m-0 mt-0.5 text-caption text-fg-muted">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function sectionFromParam(v: string | null): Section | null {
  return v === "plano" ? "plan" : v === "windows" ? "windows" : null;
}

export default function Settings() {
  const { mode, setMode } = useTheme();
  const { session, signOut } = useAuth();
  const { profile, refreshProfile, presentationActive, openPresentation, closePresentation, toggleFullscreen, plan, subscriptionStatus, accessUntil, isAdmin } = useApp();
  // Quem já assina troca de plano ou cancela na área da Hotmart; um checkout novo criaria uma 2ª assinatura.
  const hasSubscription = !isAdmin && (subscriptionStatus === "active" || subscriptionStatus === "past_due");
  const openSubscription = () => window.open(SUBSCRIPTION_URL, "_blank", "noopener");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>(() => sectionFromParam(params.get("secao")) ?? "appearance");

  const [safeMargins, setSafeMargins] = useState(profile?.safe_margins ?? true);
  const [autoFitFont, setAutoFitFont] = useState(profile?.auto_fit_font ?? true);
  const [transition, setTransition] = useState<"fade" | "none">(profile?.transition ?? "fade");
  const [defaultTheme, setDefaultTheme] = useState(profile?.default_theme ?? "dark");
  const [defaultFontSize, setDefaultFontSize] = useState(profile?.default_font_size ?? 72);

  useEffect(() => {
    const s = sectionFromParam(params.get("secao"));
    if (s) setSection(s);
  }, [params]);

  const persist = async (patch: Record<string, unknown>) => {
    if (!session) return;
    await supabase.from("profiles").update(patch).eq("id", session.user.id);
    refreshProfile();
  };

  return (
    <div className="flex-1 min-h-0 flex">
      <nav aria-label="Seções" className="w-[232px] shrink-0 border-r border-border bg-surface p-3 flex flex-col gap-0.5">
        <Button variant="ghost" size="sm" icon={ArrowLeft} className="self-start mb-3" onClick={() => navigate("/")}>
          Início
        </Button>
        <p className="m-0 px-3 mb-2 overline">Configurações</p>
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSection(s.key)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "w-full flex items-center gap-3 h-10 px-3 rounded-md text-body-sm text-left transition-colors",
                active ? "bg-brand-soft text-brand font-semibold" : "text-fg-muted hover:bg-surface-hover hover:text-fg",
              )}
            >
              <Icon size={20} strokeWidth={1.75} />
              {s.label}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 min-h-0 overflow-y-auto px-10 py-8">
        <div className="max-w-[720px]">
          {section === "plan" && (
            <>
              <SectionHead title="Plano" desc="Assinatura mensal da Bíblia Verbo. Mude de plano quando quiser." />

              <Card className="p-5 mb-6 flex flex-wrap items-center gap-4">
                <span className="w-11 h-11 rounded-md bg-brand-soft text-brand grid place-items-center">
                  <Gem size={22} strokeWidth={1.75} />
                </span>
                <div className="flex-1 min-w-[200px]">
                  <p className="m-0 overline">Seu plano</p>
                  <p className="m-0 text-title text-fg">
                    {plan.name} <span className="text-body text-fg-muted font-normal">· {plan.price}/mês</span>
                  </p>
                  <p className="m-0 mt-0.5 text-caption text-fg-muted">
                    {isAdmin
                      ? "Conta de administrador: tudo liberado."
                      : subscriptionStatus === "canceled"
                        ? accessUntil
                          ? `Assinatura cancelada. Acesso até ${new Date(accessUntil).toLocaleDateString("pt-BR")}.`
                          : "Assinatura cancelada."
                        : subscriptionStatus === "past_due"
                          ? "Pagamento pendente. Regularize para não perder o acesso."
                          : accessUntil
                            ? `Renova em ${new Date(accessUntil).toLocaleDateString("pt-BR")}.`
                            : "Assinatura ativa."}
                  </p>
                </div>
                {subscriptionStatus === "past_due" && <Pill tone="warning">Pagamento pendente</Pill>}
                {subscriptionStatus === "canceled" && <Pill tone="danger">Cancelada</Pill>}
                {(!subscriptionStatus || subscriptionStatus === "active") && <Pill tone="success">Ativa</Pill>}
                <Button variant="secondary" iconRight={ExternalLink} onClick={openSubscription}>
                  {hasSubscription ? "Trocar plano ou cancelar" : "Minhas compras"}
                </Button>
              </Card>
              {hasSubscription && (
                <p className="m-0 -mt-3 mb-6 text-caption text-fg-muted">
                  A assinatura é gerenciada pela Hotmart. Em "Trocar plano ou cancelar", entre com o e-mail da compra e
                  abra Minhas assinaturas. Ao cancelar, o acesso continua até o fim do período já pago.
                </p>
              )}

              <div className="grid gap-4 md:grid-cols-3">
                {PLAN_ORDER.map((id) => {
                  const p = PLANS[id];
                  const current = p.id === plan.id;
                  const featured = id === "videira";
                  return (
                    <Card key={id} className={cn("p-5 flex flex-col", current && "border-brand ring-1 ring-brand")}>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="m-0 font-serif text-title text-fg">{p.name}</h3>
                        {current ? <Pill tone="brand">Seu plano</Pill> : featured ? <Pill tone="accent">Mais escolhido</Pill> : null}
                      </div>
                      <p className="m-0 mb-4 text-caption text-fg-muted">{p.tagline}</p>
                      <p className="m-0 mb-4">
                        <span className="text-display text-fg">{p.price}</span>
                        <span className="text-body-sm text-fg-muted">/mês</span>
                      </p>
                      <ul className="list-none m-0 p-0 mb-5 flex flex-col gap-2 flex-1">
                        {p.features.map((f) => (
                          <li key={f} className="flex gap-2 text-body-sm text-fg">
                            <Check size={16} strokeWidth={2.25} className="text-success shrink-0 mt-0.5" />
                            {f}
                          </li>
                        ))}
                      </ul>
                      {current ? (
                        <Button variant="secondary" block disabled>Plano atual</Button>
                      ) : p.checkoutUrl ? (
                        <Button block variant={featured ? "primary" : "secondary"} onClick={() => (hasSubscription ? openSubscription() : window.open(p.checkoutUrl, "_blank", "noopener"))}>
                          {PLAN_ORDER.indexOf(id) > PLAN_ORDER.indexOf(plan.id) ? `Mudar para ${p.name}` : `Trocar para ${p.name}`}
                        </Button>
                      ) : (
                        <Button variant="secondary" block disabled>Em breve</Button>
                      )}
                    </Card>
                  );
                })}
              </div>
              <p className="m-0 mt-4 text-caption text-fg-subtle">
                {hasSubscription
                  ? "Para trocar de plano, use \"Trocar plano ou cancelar\": a Hotmart ajusta a cobrança e o app muda de plano sozinho, sem uma segunda assinatura."
                  : "A cobrança é mensal pela Hotmart. O plano vale assim que o pagamento for confirmado."}
              </p>
            </>
          )}

          {section === "windows" && (
            <>
              <SectionHead title="App para Windows" desc="Instale no computador da igreja e projete mesmo sem internet." />
              <DesktopAppSection />
            </>
          )}

          {section === "appearance" && (
            <>
              <SectionHead title="Aparência" desc="Tema da interface do sistema. Não altera a Tela 2." />
              <div className="grid grid-cols-3 gap-3">
                {MODE_OPTIONS.map((o) => {
                  const Icon = o.icon;
                  const active = mode === o.key;
                  return (
                    <button
                      key={o.key}
                      type="button"
                      onClick={() => setMode(o.key)}
                      aria-pressed={active}
                      className={cn(
                        "relative text-left rounded-lg border p-4 bg-surface-raised transition-colors",
                        active ? "border-brand ring-1 ring-brand" : "border-border hover:border-border-strong",
                      )}
                    >
                      <span
                        className={cn(
                          "block h-20 rounded-md mb-3 border border-border overflow-hidden",
                          o.key === "light" ? "bg-[#f6f7fb]" : o.key === "dark" ? "bg-[#111318]" : "bg-[linear-gradient(135deg,#f6f7fb_50%,#111318_50%)]",
                        )}
                      />
                      <span className="flex items-center gap-2 text-label text-fg">
                        <Icon size={16} strokeWidth={1.75} />
                        {o.label}
                      </span>
                      <span className="block mt-0.5 text-caption text-fg-muted">{o.desc}</span>
                      {active && (
                        <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-brand text-brand-contrast grid place-items-center">
                          <Check size={14} strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === "screens" && (
            <>
              <SectionHead title="Telas e saída" desc="Controle a janela da Tela 2: arraste-a para o projetor e coloque em tela cheia." />
              <Card className="p-5 mb-6">
                <h3 className="m-0 text-title-sm text-fg">Janela de apresentação</h3>
                <p className="m-0 mt-1 mb-4 text-body-sm text-fg-muted">Abre uma nova janela. Arraste-a para o segundo monitor ou projetor e use "Tela cheia".</p>
                <div className="flex flex-wrap gap-2">
                  <Button icon={Cast} onClick={() => (presentationActive ? closePresentation() : openPresentation())}>
                    {presentationActive ? "Fechar apresentação" : "Abrir apresentação"}
                  </Button>
                  <Button variant="secondary" icon={Maximize} onClick={toggleFullscreen} disabled={!presentationActive}>
                    Alternar tela cheia
                  </Button>
                  {presentationActive && (
                    <Button variant="ghost" icon={X} onClick={closePresentation}>
                      Fechar
                    </Button>
                  )}
                </div>
              </Card>

              <Card className="divide-y divide-border">
                <Row title="Margens de segurança" desc="Evita corte nas bordas do projetor">
                  <Toggle label="Margens de segurança" checked={safeMargins} onChange={(v) => (setSafeMargins(v), persist({ safe_margins: v }))} />
                </Row>
                <Row title="Ajuste automático da fonte" desc="Reduz textos longos para caberem na tela">
                  <Toggle label="Ajuste automático da fonte" checked={autoFitFont} onChange={(v) => (setAutoFitFont(v), persist({ auto_fit_font: v }))} />
                </Row>
                <Row title="Transição entre slides" desc={transition === "fade" ? "Fade suave · 400 ms" : "Corte instantâneo"}>
                  <Segmented<"fade" | "none">
                    ariaLabel="Transição entre slides"
                    size="sm"
                    value={transition}
                    onChange={(v) => (setTransition(v), persist({ transition: v }))}
                    options={[{ value: "fade", label: "Fade" }, { value: "none", label: "Nenhuma" }]}
                  />
                </Row>
              </Card>
            </>
          )}

          {section === "themes" && (
            <>
              <SectionHead title="Temas de projeção" desc="Tema padrão da Tela 2 ao abrir a apresentação." />
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(PROJ_THEMES) as ProjectionTheme[]).map((key) => {
                  const t = PROJ_THEMES[key];
                  const active = defaultTheme === key;
                  const locked = !plan.themes.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => !locked && (setDefaultTheme(key), persist({ default_theme: key }))}
                      aria-pressed={active}
                      disabled={locked}
                      title={locked ? `Disponível a partir do plano ${minPlanFor((p) => p.themes.includes(key)).name}` : undefined}
                      className={cn(
                        "relative text-left rounded-lg border p-3 bg-surface-raised transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
                        active ? "border-brand ring-1 ring-brand" : "border-border hover:border-border-strong",
                      )}
                    >
                      <span className="aspect-video rounded-sm grid place-items-center p-4 mb-3 ring-1 ring-border" style={{ background: t.bg }}>
                        <span className="text-center">
                          <span className="block font-serif text-[15px] leading-snug" style={{ color: t.text }}>
                            Porque Deus amou o mundo de tal maneira…
                          </span>
                          <span className="block mt-1.5 font-mono text-[10px] tracking-widest uppercase" style={{ color: t.ref }}>
                            João 3:16
                          </span>
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-label text-fg">
                        {locked && <Lock size={14} strokeWidth={2} className="text-fg-subtle" />}
                        {t.label}
                        {locked && <span className="text-caption text-fg-subtle font-normal">· plano {minPlanFor((p) => p.themes.includes(key)).name}</span>}
                      </span>
                      {active && (
                        <span className="absolute top-5 right-5 w-6 h-6 rounded-full bg-brand text-brand-contrast grid place-items-center">
                          <Check size={14} strokeWidth={2.5} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {section === "fonts" && (
            <>
              <SectionHead title="Fontes" desc="Tamanho inicial do texto ao abrir uma nova apresentação." />
              <Card className="p-5">
                <div className="flex items-center gap-4">
                  <span className="text-caption font-semibold text-fg-muted">A</span>
                  <div className="flex-1">
                    <Slider
                      ariaLabel="Tamanho padrão da fonte"
                      min={32}
                      max={120}
                      step={4}
                      value={defaultFontSize}
                      onChange={(v) => (setDefaultFontSize(v), persist({ default_font_size: v }))}
                    />
                  </div>
                  <span className="text-title font-semibold text-fg-muted">A</span>
                  <span className="w-16 text-right font-mono text-body-sm text-fg">{defaultFontSize}px</span>
                </div>
              </Card>
            </>
          )}

          {section === "shortcuts" && (
            <>
              <SectionHead title="Atalhos de teclado" desc="Acelere a operação durante o culto." />
              <Card className="divide-y divide-border">
                {SHORTCUTS.map((s) => (
                  <div key={s.desc} className="flex items-center justify-between px-5 py-3">
                    <span className="text-body-sm text-fg">{s.desc}</span>
                    <span className="flex items-center gap-1 shrink-0 ml-4">
                      {s.keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </span>
                  </div>
                ))}
              </Card>
            </>
          )}

          {section === "account" && (
            <>
              <SectionHead title="Conta" desc="Sua conta na Bíblia Verbo." />
              <Card className="p-5 flex items-center gap-4">
                <span className="w-10 h-10 rounded-full bg-brand-soft text-brand grid place-items-center font-semibold uppercase">
                  {session?.user.email?.[0] ?? "?"}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="m-0 text-label text-fg truncate">{session?.user.email}</p>
                  {profile?.church_name && <p className="m-0 text-caption text-fg-muted truncate">{profile.church_name}</p>}
                </div>
                <Button
                  variant="danger-outline"
                  icon={LogOut}
                  onClick={() => {
                    if (!confirm("Sair da sua conta neste dispositivo?")) return;
                    signOut();
                  }}
                >
                  Sair
                </Button>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
