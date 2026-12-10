/**
 * Réplica fiel das peças do app (biblia-verbo-web/app): painel "Projeção",
 * monitores Preview/Programa, botão "Ir ao ar" e a Tela 2. Mesmos tokens,
 * textos, atalhos e cores. Se o app mudar, atualize aqui também.
 */
import type { ReactNode } from "react";
import { CaretLeft, CaretRight, ImageSquare, Square } from "@phosphor-icons/react";
import { LOGO } from "./Logo";

export type ProjectionTheme = "dark" | "light" | "blue" | "sepia";
export type ProgramMode = "content" | "black" | "logo";

/** Cores da Tela 2 (tokens proj-*), iguais a app/src/components/projection.tsx. */
export const PROJ_THEMES: Record<ProjectionTheme, { label: string; bg: string; text: string; ref: string }> = {
  dark: { label: "Escuro", bg: "#000000", text: "#f5f3ee", ref: "#c9b37e" },
  light: { label: "Claro", bg: "#fafaf7", text: "#141414", ref: "#7a5f22" },
  blue: { label: "Azul", bg: "#0b1f4d", text: "#f2f5ff", ref: "#9fc3ff" },
  sepia: { label: "Sépia", bg: "#f1e4c8", text: "#3a2a17", ref: "#7a4e1e" },
};

const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Kbd({ children, onSolid }: { children: ReactNode; onSolid?: boolean }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-xs px-1.5 font-mono text-[11px] font-medium",
        onSolid ? "bg-white/20 text-on-solid" : "border border-border-strong bg-surface-sunken text-fg-muted",
      )}
    >
      {children}
    </kbd>
  );
}

export function LiveBadge() {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full bg-live-solid pl-2 pr-2.5 text-[11px] font-bold uppercase leading-4 tracking-[0.06em] text-on-solid">
      <span className="h-2 w-2 animate-blink rounded-full bg-on-solid" />
      No ar
    </span>
  );
}

export function PreviewBadge() {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full bg-preview-soft pl-2 pr-2.5 text-[11px] font-bold uppercase leading-4 tracking-[0.06em] text-preview ring-1 ring-inset ring-preview">
      <span className="h-2 w-2 rounded-full bg-preview" />
      Preview
    </span>
  );
}

function MonitorLabel({ variant }: { variant: "preview" | "program" }) {
  const program = variant === "program";
  return (
    <div className={cn("flex items-center gap-1.5 text-overline uppercase", program ? "text-live" : "text-preview")}>
      <span className={cn("h-2 w-2 rounded-full", program ? "bg-live" : "bg-preview")} />
      {program ? "Programa · Tela 2" : "Preview"}
    </div>
  );
}

function ScreenMonitor({
  variant,
  text,
  label,
  mode = "content",
  theme,
  placeholder,
}: {
  variant: "preview" | "program";
  text?: string;
  label?: string;
  mode?: ProgramMode;
  theme: ProjectionTheme;
  placeholder: string;
}) {
  const t = PROJ_THEMES[theme];
  const empty = mode === "content" && !text;
  const ring =
    variant === "program"
      ? "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_4px_rgb(var(--live))]"
      : "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_3px_rgb(var(--preview))]";
  return (
    <div
      className={cn(
        "flex aspect-video flex-col items-center justify-center gap-1.5 overflow-hidden rounded-md px-[9%] py-[6%] text-center transition-colors",
        !empty && ring,
        empty && "border border-dashed border-border-strong",
      )}
      style={{ background: mode === "black" ? "#000" : empty ? "transparent" : t.bg, color: t.text }}
    >
      {mode === "black" ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">Tela preta</span>
      ) : mode === "logo" ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] opacity-60">Logo da igreja</span>
      ) : text ? (
        <>
          <span className="line-clamp-3 font-serif text-[13px] leading-[1.4]">{text}</span>
          {label && (
            <span className="font-sans text-[10px] font-semibold uppercase leading-[1.2] tracking-[0.06em]" style={{ color: t.ref }}>
              {label}
            </span>
          )}
        </>
      ) : (
        <span className="text-body-sm text-fg-subtle">{placeholder}</span>
      )}
    </div>
  );
}

export interface PanelProps {
  previewText?: string;
  previewLabel?: string;
  programText?: string;
  programLabel?: string;
  programMode: ProgramMode;
  index: number;
  total: number;
  theme: ProjectionTheme;
  /** Destaca o botão "Ir ao ar" (animação do herói). */
  pressGoLive?: boolean;
  onGoLive?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onBlack?: () => void;
  onLogo?: () => void;
  onTheme?: (t: ProjectionTheme) => void;
  /** Esconde contador, Tela preta/Logo e temas (versão compacta do herói). */
  compact?: boolean;
}

/** Painel "Projeção" do app, à direita da tela de capítulo. */
export function ProjectionPanel(p: PanelProps) {
  const onAir = !!p.programText || p.programMode !== "content";
  const btn =
    "inline-flex h-control-md items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border-strong bg-surface px-3 text-label text-fg transition hover:bg-surface-hover disabled:opacity-40";
  return (
    <aside aria-label="Projeção (demonstração)" className="flex flex-col gap-3 bg-surface px-4 py-4">
      <div className="flex items-center gap-2.5">
        <h3 className="m-0 text-title-sm text-fg">Projeção</h3>
        {onAir ? (
          <LiveBadge />
        ) : (
          <span className="inline-flex h-6 items-center rounded-full bg-success-soft px-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-success">Pronta</span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <MonitorLabel variant="preview" />
        <ScreenMonitor variant="preview" text={p.previewText} label={p.previewLabel} theme={p.theme} placeholder="Selecione um item" />
      </div>

      <button
        type="button"
        onClick={p.onGoLive}
        disabled={!p.previewText}
        className={cn(
          "flex h-control-xl w-full shrink-0 items-center justify-center gap-3 rounded-md bg-live-solid text-[17px] font-bold leading-6 text-on-solid transition hover:bg-live-hover disabled:opacity-40",
          p.pressGoLive && "scale-[.97] bg-live-hover",
        )}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-on-solid" />
        Ir ao ar
        <Kbd onSolid>Espaço</Kbd>
      </button>

      <div className="flex flex-col gap-2">
        <MonitorLabel variant="program" />
        <ScreenMonitor variant="program" text={p.programText} label={p.programLabel} mode={p.programMode} theme={p.theme} placeholder="Nada no ar" />
      </div>

      {!p.compact && (
        <>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Anterior" onClick={p.onPrev} disabled={p.index <= 0} className={cn(btn, "w-10 px-0")}>
              <CaretLeft className="h-[18px] w-[18px]" />
            </button>
            <span className="flex-1 text-center font-mono text-counter text-fg">
              {p.index + 1} <span className="text-fg-subtle">de {p.total}</span>
            </span>
            <button type="button" aria-label="Próximo" onClick={p.onNext} disabled={p.index >= p.total - 1} className={cn(btn, "w-10 px-0")}>
              <CaretRight className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={p.onBlack} className={cn(btn, p.programMode === "black" && "border-live ring-2 ring-live")}>
              <Square className="h-4 w-4" /> Tela preta <Kbd>B</Kbd>
            </button>
            <button type="button" onClick={p.onLogo} className={cn(btn, p.programMode === "logo" && "border-live ring-2 ring-live")}>
              <ImageSquare className="h-4 w-4" /> Logo <Kbd>L</Kbd>
            </button>
          </div>

          <div className="border-t border-border pt-3">
            <div role="radiogroup" aria-label="Tema da projeção" className="grid grid-cols-4 gap-1 rounded-md bg-surface-sunken p-1">
              {(Object.keys(PROJ_THEMES) as ProjectionTheme[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={k === p.theme}
                  onClick={() => p.onTheme?.(k)}
                  className={cn(
                    "flex h-8 items-center justify-center gap-1.5 rounded-sm text-caption font-semibold transition",
                    k === p.theme ? "bg-surface-raised text-fg shadow-sm" : "text-fg-muted hover:text-fg",
                  )}
                >
                  <span className="h-3 w-3 rounded-full border border-border" style={{ background: PROJ_THEMES[k].bg }} />
                  {PROJ_THEMES[k].label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </aside>
  );
}

/**
 * A Tela 2 como a congregação vê (app/src/pages/Presentation.tsx), em escala:
 * as medidas em vw do app viram cqw do contêiner.
 */
export function Tela2({
  text,
  reference,
  mode,
  theme,
  churchName,
  showLogo,
}: {
  text?: string;
  reference?: string;
  mode: ProgramMode;
  theme: ProjectionTheme;
  churchName?: string;
  showLogo?: boolean;
}) {
  const t = PROJ_THEMES[theme];
  const black = mode === "black";
  const showContent = mode === "content" && !!text;
  // 72 px numa tela de 1920 px = 3,75 vw.
  const size = (text?.length ?? 0) > 110 ? 3.1 : 3.75;
  return (
    <div
      className="flex aspect-video w-full items-center justify-center overflow-hidden"
      style={{ containerType: "inline-size", background: black ? "#000" : t.bg, padding: "10cqw", transition: "background .4s ease" }}
    >
      {black ? null : showContent ? (
        <div className="text-center">
          <p className="font-serif" style={{ color: t.text, fontSize: `${size}cqw`, lineHeight: 1.45, letterSpacing: "0.01em", marginBottom: "2.8cqw" }}>
            {text}
          </p>
          <p className="font-sans font-bold uppercase" style={{ color: t.ref, fontSize: `${size * 0.38}cqw`, letterSpacing: "0.1em" }}>
            {reference}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center" style={{ gap: "1.1cqw" }}>
          {/* Igual ao app: logo da igreja (aqui, a marca) ou a marca horizontal, na versão do tema. */}
          {showLogo ? (
            <img src={theme === "dark" ? LOGO.marcaEscuro : theme === "blue" ? LOGO.marcaBranco : LOGO.marca} alt="" style={{ width: "16cqw", height: "16cqw", objectFit: "contain" }} />
          ) : (
            <img src={theme === "dark" ? LOGO.horizontalEscuro : theme === "blue" ? LOGO.horizontalBranco : LOGO.horizontal} alt="Bíblia Verbo" style={{ width: "34cqw", height: "auto" }} />
          )}
          {churchName && (
            <p className="font-sans font-bold" style={{ color: t.text, fontSize: "3.5cqw", letterSpacing: "0.04em", opacity: 0.9 }}>
              {churchName}
            </p>
          )}
          <div style={{ width: "6cqw", height: 2, background: t.ref, opacity: 0.4, borderRadius: 2 }} />
          {showLogo && (
            <img src={theme === "dark" ? LOGO.horizontalEscuro : theme === "blue" ? LOGO.horizontalBranco : LOGO.horizontal} alt="Bíblia Verbo" style={{ width: "9cqw", height: "auto", opacity: 0.6 }} />
          )}
        </div>
      )}
    </div>
  );
}
