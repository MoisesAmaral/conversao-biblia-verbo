/**
 * Kit de componentes do redesenho (canvas "Bíblia Verbo — Telas").
 * Regras: só classes semânticas de token (bg-surface, text-fg-muted, border-border-strong…),
 * nunca `dark:` nem ternário de tema. Ícones: lucide-react, 20px, stroke 1.75.
 */
import {
  ButtonHTMLAttributes,
  HTMLAttributes,
  forwardRef,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
  useEffect,
} from "react";
import { Loader2, LucideIcon, X } from "lucide-react";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export const ICON = { size: 20, strokeWidth: 1.75 } as const;

/* ───────────────────────── Botões ───────────────────────── */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger-outline" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BTN_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-brand text-brand-contrast border-brand hover:bg-brand-hover hover:border-brand-hover active:bg-brand-pressed",
  secondary: "bg-field text-fg border-border-strong hover:bg-surface-hover",
  ghost: "bg-transparent text-fg-muted border-transparent hover:bg-surface-hover hover:text-fg",
  "danger-outline": "bg-transparent text-danger border-danger hover:bg-danger-soft",
  danger: "bg-danger-solid text-on-solid border-danger-solid hover:brightness-110",
};
const BTN_SIZE: Record<ButtonSize, string> = {
  sm: "h-control-sm px-3 text-body-sm font-semibold gap-1.5",
  md: "h-control-md px-4 text-label gap-2",
  lg: "h-control-lg px-5 text-label gap-2",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon: Icon, iconRight: IconRight, loading, block, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md border transition-colors",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        BTN_VARIANT[variant],
        BTN_SIZE[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : Icon && <Icon size={18} strokeWidth={1.75} />}
      {children}
      {IconRight && <IconRight size={18} strokeWidth={1.75} />}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: "ghost" | "secondary";
  size?: "sm" | "md" | "lg";
  active?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon: Icon, label, variant = "ghost", size = "md", active, className, type = "button", ...rest },
  ref,
) {
  const dim = size === "sm" ? "w-8 h-8" : size === "lg" ? "w-12 h-12" : "w-10 h-10";
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "grid place-items-center rounded-md border transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed",
        variant === "secondary"
          ? "bg-field text-fg border-border-strong hover:bg-surface-hover"
          : "bg-transparent border-transparent text-fg-muted hover:bg-surface-hover hover:text-fg",
        active && "bg-brand-soft text-brand",
        dim,
        className,
      )}
      {...rest}
    >
      <Icon size={size === "sm" ? 16 : 20} strokeWidth={1.75} />
    </button>
  );
});

/* ───────────────────────── Texto e marcações ───────────────────────── */

export function Kbd({ children, onSolid }: { children: ReactNode; onSolid?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center h-5 px-1.5 rounded-xs border border-b-2 font-mono text-[12px] leading-4 font-medium",
        onSolid ? "border-on-solid text-on-solid bg-transparent" : "border-border bg-surface text-fg-muted",
      )}
    >
      {children}
    </span>
  );
}

export function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("overline m-0", className)}>{children}</h2>;
}

/** Pílula "No ar" — vermelho preenchido, só para o que está na Tela 2. */
export function LiveBadge({ label = "No ar" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 h-6 pl-2 pr-2.5 rounded-full bg-live-solid text-on-solid text-[11px] leading-4 font-bold uppercase tracking-[0.06em] whitespace-nowrap">
      <span className="w-2 h-2 rounded-full bg-on-solid" />
      {label}
    </span>
  );
}

export function PreviewBadge({ label = "Preview" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 h-6 pl-2 pr-2.5 rounded-full bg-preview-soft text-preview ring-1 ring-inset ring-preview text-[11px] leading-4 font-bold uppercase tracking-[0.06em] whitespace-nowrap">
      <span className="w-2 h-2 rounded-full bg-preview" />
      {label}
    </span>
  );
}

type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "brand" | "accent";
const TONE: Record<Tone, string> = {
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-neutral-soft text-fg-muted",
  brand: "bg-brand-soft text-brand",
  accent: "bg-accent-soft text-accent",
};

export function Pill({ tone = "neutral", icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-caption font-semibold whitespace-nowrap", TONE[tone], className)}>
      {Icon && <Icon size={14} strokeWidth={2} />}
      {children}
    </span>
  );
}

/** Quadrado de ícone (40px) usado em atalhos, cards e cabeçalhos. */
export function IconTile({ icon: Icon, tone = "brand", size = 40, className }: { icon: LucideIcon; tone?: Tone | "sunken" | "solid-brand"; size?: 32 | 36 | 40; className?: string }) {
  const toneClass =
    tone === "sunken" ? "bg-surface-sunken text-fg-muted" : tone === "solid-brand" ? "bg-brand-hover text-brand-contrast" : TONE[tone];
  const dim = size === 32 ? "w-8 h-8" : size === 36 ? "w-9 h-9" : "w-10 h-10";
  return (
    <span className={cn("grid place-items-center rounded-md shrink-0", dim, toneClass, className)}>
      <Icon size={size === 40 ? 20 : 18} strokeWidth={1.75} />
    </span>
  );
}

/* ───────────────────────── Superfícies ───────────────────────── */

export function Card({ className, children, as: As = "section", ...rest }: { className?: string; children: ReactNode; as?: "section" | "div" | "article" } & HTMLAttributes<HTMLElement>) {
  return (
    <As className={cn("bg-surface-raised border border-border rounded-lg shadow-sm", className)} {...rest}>
      {children}
    </As>
  );
}

export function Divider({ className, vertical }: { className?: string; vertical?: boolean }) {
  return <span aria-hidden className={cn(vertical ? "w-px h-4 bg-border" : "h-px w-full bg-border block", className)} />;
}

/* ───────────────────────── Campos ───────────────────────── */

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { icon?: LucideIcon; trailing?: ReactNode; inputSize?: "md" | "lg" }>(
  function Input({ icon: Icon, trailing, inputSize = "md", className, ...rest }, ref) {
    return (
      <label className={cn("relative flex items-center", className)}>
        {Icon && (
          <span className="absolute left-3 text-fg-subtle grid pointer-events-none">
            <Icon size={20} strokeWidth={1.75} />
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            "w-full rounded-md border border-border-strong bg-field text-fg text-body outline-none transition-shadow",
            "focus:border-brand focus:ring-1 focus:ring-brand",
            inputSize === "lg" ? "h-11" : "h-control-md",
            Icon ? "pl-10" : "pl-3",
            trailing ? "pr-[72px]" : "pr-3",
          )}
          {...rest}
        />
        {trailing && <span className="absolute right-2.5 flex items-center">{trailing}</span>}
      </label>
    );
  },
);

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-body-sm font-semibold text-fg">{label}</span>
      {children}
      {hint && <span className="text-caption text-fg-muted">{hint}</span>}
    </label>
  );
}

export const TextInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function TextInput({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-control-md w-full px-3 rounded-md border border-border-strong bg-field text-fg text-body outline-none focus:border-brand focus:ring-1 focus:ring-brand",
        className,
      )}
      {...rest}
    />
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full px-3 py-2.5 rounded-md border border-border-strong bg-field text-fg text-body outline-none resize-none focus:border-brand focus:ring-1 focus:ring-brand",
        className,
      )}
      {...rest}
    />
  );
});

/** Controle segmentado (tema da projeção, fundo, alinhamento, Todos/AT/NT). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label?: ReactNode; icon?: LucideIcon; swatch?: string; ariaLabel?: string; disabled?: boolean; title?: string }[];
  size?: "sm" | "md";
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn("flex p-[3px] gap-[2px] rounded-md bg-surface-sunken border border-border", className)}>
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            aria-label={o.ariaLabel}
            title={o.title}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-1.5 rounded-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
              size === "sm" ? "h-[30px] text-caption" : "h-[34px] text-body-sm",
              active ? "bg-surface-raised text-fg shadow-md ring-1 ring-inset ring-border" : "text-fg-muted hover:text-fg",
            )}
          >
            {o.swatch && <span className="w-3 h-3 rounded-[3px] ring-1 ring-inset ring-border-strong" style={{ background: o.swatch }} />}
            {Icon && <Icon size={16} strokeWidth={1.75} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Slider({ value, min, max, step = 1, onChange, ariaLabel }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; ariaLabel: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="verbo-slider flex-1"
      style={{ ["--pct" as string]: `${pct}%` }}
    />
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative w-11 h-6 rounded-full transition-colors shrink-0", checked ? "bg-brand" : "bg-border-strong")}
    >
      <span className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
    </button>
  );
}

/* ───────────────────────── Overlays ───────────────────────── */

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  width = 480,
}: {
  title: string;
  description?: string;
  onClose?: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] bg-scrim flex items-center justify-center p-5" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full bg-surface-overlay border border-border rounded-xl shadow-lg flex flex-col max-h-[90vh]" style={{ maxWidth: width }}>
        <div className="flex items-start gap-3 px-6 pt-5 pb-3">
          <div className="flex-1 min-w-0">
            <h2 className="m-0 text-title text-fg">{title}</h2>
            {description && <p className="m-0 mt-1 text-body-sm text-fg-muted">{description}</p>}
          </div>
          {onClose && <IconButton icon={X} label="Fechar" onClick={onClose} className="-mr-2 -mt-1" />}
        </div>
        {children && <div className="px-6 pb-5 overflow-y-auto">{children}</div>}
        {footer && <div className="flex justify-end gap-2 px-6 py-4 border-t border-border">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-16 px-6">
      <IconTile icon={Icon} tone="neutral" />
      <div>
        <p className="m-0 text-title-sm text-fg">{title}</p>
        {description && <p className="m-0 mt-1 text-body-sm text-fg-muted max-w-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ label = "Carregando…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-fg-muted text-body-sm">
      <Loader2 size={18} className="animate-spin" />
      {label}
    </div>
  );
}

/** Mensagem curta de erro/aviso em linha. */
export function Notice({ tone = "danger", children }: { tone?: "danger" | "warning" | "success" | "info"; children: ReactNode }) {
  return <div className={cn("rounded-md px-3 py-2 text-body-sm", TONE[tone])}>{children}</div>;
}

/** Cabeçalho padrão das telas de conteúdo (Bíblia, Departamentos, Configurações…). */
export function PageHeader({ title, subtitle, eyebrow, actions, back }: { title: ReactNode; subtitle?: ReactNode; eyebrow?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-4 mb-6">
      {back}
      <div className="flex-[1_1_320px] min-w-0">
        {eyebrow && <p className="m-0 mb-1 overline">{eyebrow}</p>}
        <h1 className="m-0 text-title-lg text-fg">{title}</h1>
        {subtitle && <p className="m-0 mt-1 text-body-sm text-fg-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Área rolável com o recuo padrão das telas de conteúdo. */
export function Page({ children, width = 1200 }: { children: ReactNode; width?: number }) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="px-10 py-8 mx-auto" style={{ maxWidth: width }}>
        {children}
      </div>
    </div>
  );
}
