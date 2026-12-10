import { useEffect } from "react";
import { ChevronLeft, ChevronRight, Image, Maximize, Minus, Plus, Square } from "lucide-react";
import { Button, cn, IconButton, Kbd, LiveBadge, Pill, Segmented, Slider } from "./ui";
import { useApp } from "../context/AppContext";
import { minPlanFor } from "../lib/plans";

export type ProjectionTheme = "dark" | "light" | "blue" | "sepia";
export type ProgramMode = "content" | "black" | "logo";

/** Cores da Tela 2 (tokens proj-*). Independentes do tema da interface. */
export const PROJ_THEMES: Record<ProjectionTheme, { label: string; bg: string; text: string; ref: string }> = {
  dark: { label: "Escuro", bg: "#000000", text: "#f5f3ee", ref: "#c9b37e" },
  light: { label: "Claro", bg: "#fafaf7", text: "#141414", ref: "#7a5f22" },
  blue: { label: "Azul", bg: "#0b1f4d", text: "#f2f5ff", ref: "#9fc3ff" },
  sepia: { label: "Sépia", bg: "#f1e4c8", text: "#3a2a17", ref: "#7a4e1e" },
};

/** Rótulo colorido acima de um monitor: ● PREVIEW / ● PROGRAMA · TELA 2 */
export function MonitorLabel({ variant }: { variant: "preview" | "program" }) {
  const program = variant === "program";
  return (
    <div className={cn("flex items-center gap-1.5 text-overline uppercase", program ? "text-live" : "text-preview")}>
      <span className={cn("w-2 h-2 rounded-full", program ? "bg-live" : "bg-preview")} />
      {program ? "Programa · Tela 2" : "Preview"}
    </div>
  );
}

/** Miniatura 16:9 da saída. */
export function ScreenMonitor({
  variant,
  text,
  label,
  mode = "content",
  theme = "dark",
  placeholder,
  background,
  textColor,
}: {
  variant: "preview" | "program";
  text?: string;
  label?: string;
  mode?: ProgramMode;
  theme?: ProjectionTheme;
  placeholder: string;
  background?: string;
  textColor?: string;
}) {
  const t = PROJ_THEMES[theme];
  const ring =
    variant === "program"
      ? "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_4px_rgb(var(--live))]"
      : "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_3px_rgb(var(--preview))]";
  const empty = mode === "content" && !text;

  return (
    <div
      className={cn("aspect-video rounded-md flex flex-col items-center justify-center gap-1.5 text-center px-[9%] py-[6%] overflow-hidden", !empty && ring, empty && "border border-dashed border-border-strong")}
      style={{ background: mode === "black" ? "#000" : background || t.bg, color: textColor || t.text }}
    >
      {mode === "black" ? (
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-white/50">Tela preta</span>
      ) : mode === "logo" ? (
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-60">Logo da igreja</span>
      ) : text ? (
        <>
          <span className="font-serif text-[14px] leading-[1.4] line-clamp-3">{text}</span>
          {label && (
            <span className="font-sans font-semibold text-[10px] leading-[1.2] tracking-[0.06em] uppercase" style={{ color: textColor || t.ref }}>
              {label}
            </span>
          )}
        </>
      ) : (
        <span className="text-body-sm opacity-60">{placeholder}</span>
      )}
    </div>
  );
}

/** Botão grande vermelho "● Ir ao ar  [Espaço]". */
export function GoLiveButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full h-control-xl shrink-0 rounded-md bg-live-solid text-on-solid flex items-center justify-center gap-3 font-bold text-[17px] leading-6 transition-colors hover:bg-live-hover disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <span className="w-2.5 h-2.5 rounded-full bg-on-solid" />
      Ir ao ar
      <Kbd onSolid>Espaço</Kbd>
    </button>
  );
}

export function Counter({ current, total }: { current: number; total: number }) {
  return (
    <span className="flex-1 text-center font-mono text-counter text-fg">
      {total > 0 ? current : 0} <span className="text-fg-subtle">de {total}</span>
    </span>
  );
}

/** Atalhos B (tela preta) e L (logo), ignorados enquanto se digita. */
function useBlackLogoKeys(onBlack: () => void, onLogo: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el?.tagName === "INPUT" || el?.tagName === "TEXTAREA" || el?.tagName === "SELECT" || el?.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "b" || e.key === "B") onBlack();
      if (e.key === "l" || e.key === "L") onLogo();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onBlack, onLogo]);
}

export interface PresenterPanelProps {
  previewLabel?: string;
  previewText?: string;
  programLabel?: string;
  programText?: string;
  /** O que está de fato na Tela 2: conteúdo, tela preta ou logo. */
  programMode?: ProgramMode;
  isLive: boolean;
  previewIndex: number;
  total: number;
  presentationActive: boolean;
  onOpenPresentation: () => void;
  onPrev: () => void;
  onNext: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  onGoLive: () => void;
  onClear: () => void;
  onBlack: () => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  theme: ProjectionTheme;
  onThemeChange: (theme: ProjectionTheme) => void;
  onToggleFullscreen: () => void;
  /** Largura do painel (380 padrão; 420 na fila). */
  width?: number;
  /** Esconde fonte/tema (a fila mostra só a saída). */
  compactControls?: boolean;
}

export function PresenterPanel(p: PresenterPanelProps) {
  useBlackLogoKeys(p.onBlack, p.onClear);
  const { plan } = useApp();
  const canPrev = p.canPrev ?? p.previewIndex > 0;
  const canNext = p.canNext ?? p.previewIndex < p.total - 1;
  const onAir = p.isLive || p.programMode === "black" || p.programMode === "logo";

  return (
    <aside aria-label="Projeção" className="shrink-0 bg-surface border-l border-border px-5 py-4 flex flex-col gap-3 overflow-y-auto" style={{ width: p.width ?? 380 }}>
      <div className="flex items-center gap-2.5">
        <h2 className="m-0 text-title-sm text-fg">Projeção</h2>
        {onAir && p.presentationActive ? <LiveBadge /> : p.presentationActive ? <Pill tone="success">Pronta</Pill> : <Pill tone="neutral">Fechada</Pill>}
        <span className="flex-1" />
        {p.presentationActive && <IconButton icon={Maximize} label="Tela cheia" onClick={p.onToggleFullscreen} />}
        <Button size="sm" variant={p.presentationActive ? "secondary" : "primary"} onClick={p.onOpenPresentation} className="h-9">
          {p.presentationActive ? "Fechar" : "Abrir Tela 2"}
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <MonitorLabel variant="preview" />
        <ScreenMonitor variant="preview" text={p.previewText} label={p.previewLabel} theme={p.theme} placeholder="Selecione um item" />
      </div>

      <GoLiveButton onClick={p.onGoLive} disabled={!p.previewText} />

      <div className="flex flex-col gap-2">
        <MonitorLabel variant="program" />
        <ScreenMonitor variant="program" text={p.programText} label={p.programLabel} mode={p.programMode} theme={p.theme} placeholder="Nada no ar" />
      </div>

      <div className="flex items-center gap-2">
        <IconButton icon={ChevronLeft} label="Anterior" variant="secondary" onClick={p.onPrev} disabled={!canPrev} />
        <Counter current={p.previewIndex + 1} total={p.total} />
        <IconButton icon={ChevronRight} label="Próximo" variant="secondary" onClick={p.onNext} disabled={!canNext} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" icon={Square} onClick={p.onBlack} className={cn(p.programMode === "black" && "ring-2 ring-live border-live")}>
          Tela preta <Kbd>B</Kbd>
        </Button>
        <Button variant="secondary" icon={Image} onClick={p.onClear} className={cn(p.programMode === "logo" && "ring-2 ring-live border-live")}>
          Logo <Kbd>L</Kbd>
        </Button>
      </div>

      {!p.compactControls && (
        <div className="border-t border-border pt-2.5 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="w-16 text-body-sm font-semibold text-fg">Fonte</span>
            <button type="button" aria-label="Diminuir fonte" onClick={() => p.onFontSizeChange(Math.max(24, p.fontSize - 4))} className="w-8 h-10 grid place-items-center text-fg-muted hover:text-fg">
              <Minus size={18} strokeWidth={1.75} />
            </button>
            <Slider ariaLabel="Tamanho da fonte na Tela 2" value={p.fontSize} min={24} max={128} onChange={p.onFontSizeChange} />
            <button type="button" aria-label="Aumentar fonte" onClick={() => p.onFontSizeChange(Math.min(128, p.fontSize + 4))} className="w-8 h-10 grid place-items-center text-fg-muted hover:text-fg">
              <Plus size={18} strokeWidth={1.75} />
            </button>
            <span className="w-12 text-right font-mono text-body-sm text-fg">{p.fontSize} px</span>
          </div>
          <Segmented<ProjectionTheme>
            ariaLabel="Tema da projeção"
            size="sm"
            value={p.theme}
            onChange={p.onThemeChange}
            options={(Object.keys(PROJ_THEMES) as ProjectionTheme[]).map((k) => {
              const locked = !plan.themes.includes(k);
              return {
                value: k,
                label: PROJ_THEMES[k].label,
                swatch: PROJ_THEMES[k].bg,
                disabled: locked,
                title: locked ? `Disponível a partir do plano ${minPlanFor((pl) => pl.themes.includes(k)).name}` : undefined,
              };
            })}
          />
        </div>
      )}
    </aside>
  );
}
