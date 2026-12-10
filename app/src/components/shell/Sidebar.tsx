import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Folder, House, LineChart, LucideIcon, Moon, Music, Radio, ShieldCheck, SlidersHorizontal, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useApp } from "../../context/AppContext";
import { getBibleEntryPath } from "../../lib/lastChapter";
import { getHymnEntryPath } from "../../lib/lastHymn";
import { cn } from "../ui";

interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  match: string[];
  live?: boolean;
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁ-Ú]/.test(w));
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?";
}

/** Marca: "Verbo" em serif + rótulo BÍBLIA. Compacta: só o "V". */
export function BrandMark({ compact }: { compact?: boolean }) {
  if (compact) return <div className="h-10 grid place-items-center mb-2 font-serif font-semibold text-[22px] leading-none text-fg">V</div>;
  return (
    <div className="flex items-baseline gap-1.5 px-3 pb-[18px] font-serif font-semibold text-[22px] leading-6 text-fg">
      Verbo
      <span className="font-sans font-bold text-[11px] leading-4 tracking-[0.1em] uppercase text-brand">Bíblia</span>
    </div>
  );
}

export default function Sidebar({ compact, onOpenChurch }: { compact?: boolean; onOpenChurch: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { books, profile, isAdmin, isSeller, presentationActive } = useApp();

  const main: NavItem[] = [
    { path: "/", label: "Início", icon: House, match: [] },
    { path: "/bible", label: "Bíblia", icon: BookOpen, match: ["/bible", "/chapter", "/search"] },
    { path: "/hymns", label: "Harpa Cristã", icon: Music, match: ["/hymns"] },
    { path: "/folders", label: "Departamentos", icon: Folder, match: ["/folders"] },
    { path: "/launcher", label: "Ao vivo", icon: Radio, match: ["/launcher", "/live"], live: true },
  ];
  const secondary: NavItem[] = [
    ...(isAdmin ? [{ path: "/admin", label: "Painel de controle", icon: ShieldCheck, match: ["/admin"] }] : []),
    ...(isSeller ? [{ path: "/seller", label: "Painel do vendedor", icon: LineChart, match: ["/seller"] }] : []),
    { path: "/settings", label: "Configurações", icon: SlidersHorizontal, match: ["/settings"] },
  ];

  const target = (item: NavItem) =>
    item.path === "/bible" ? getBibleEntryPath(books.length > 0) : item.path === "/hymns" ? getHymnEntryPath() : item.path;
  const isActive = (item: NavItem) => (item.path === "/" ? pathname === "/" : item.match.some((p) => pathname.startsWith(p)));

  const churchName = profile?.church_name?.trim() || "Sua igreja";
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? "Usar tema claro" : "Usar tema escuro";

  const renderItem = (item: NavItem) => {
    const active = isActive(item);
    const Icon = item.icon;
    const showLive = item.live && presentationActive;
    return (
      <a
        key={item.path}
        href={item.path}
        aria-current={active ? "page" : undefined}
        aria-label={compact ? item.label : undefined}
        title={compact ? item.label : undefined}
        onClick={(e) => {
          e.preventDefault();
          navigate(target(item));
        }}
        className={cn(
          "relative flex items-center rounded-md no-underline transition-colors",
          compact ? "w-12 h-11 mx-auto justify-center" : "gap-3 h-control-md px-3 text-label",
          active ? "bg-brand-soft text-brand font-semibold" : "text-fg-muted font-medium hover:bg-surface-hover hover:text-fg",
        )}
      >
        <Icon size={20} strokeWidth={1.75} className="shrink-0" />
        {!compact && <span className="flex-1 truncate">{item.label}</span>}
        {showLive &&
          (compact ? (
            <span className="absolute top-1.5 right-1.5 w-[9px] h-[9px] rounded-full bg-live-solid ring-2 ring-surface" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-live-solid" aria-label="Tela 2 aberta" />
          ))}
      </a>
    );
  };

  return (
    <nav
      aria-label="Principal"
      className={cn(
        "shrink-0 bg-surface border-r border-border flex flex-col gap-0.5",
        compact ? "w-[72px] pt-4 pb-3 gap-1" : "w-[232px] pt-5 pb-3 px-3",
      )}
    >
      <BrandMark compact={compact} />
      {main.map(renderItem)}
      <span aria-hidden className={cn("h-px bg-border block", compact ? "mx-2 my-2" : "mx-3 my-2")} />
      {secondary.map(renderItem)}

      {compact ? (
        <div className="mt-auto flex flex-col items-center gap-2">
          <button type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} className="w-10 h-10 grid place-items-center rounded-md text-fg-muted hover:bg-surface-hover">
            <ThemeIcon size={20} strokeWidth={1.75} />
          </button>
          <button type="button" onClick={onOpenChurch} title={churchName} aria-label={`Dados da igreja: ${churchName}`} className="w-8 h-8 rounded-full grid place-items-center bg-accent-soft text-accent text-caption font-bold">
            {initials(churchName)}
          </button>
        </div>
      ) : (
        <div className="mt-auto pt-3 pl-2 border-t border-border flex items-center gap-2.5">
          <button type="button" onClick={onOpenChurch} className="flex-1 min-w-0 flex items-center gap-2.5 text-left rounded-md hover:bg-surface-hover -ml-1 pl-1 py-1">
            <span className="w-8 h-8 shrink-0 rounded-full grid place-items-center bg-accent-soft text-accent text-caption font-bold">{initials(churchName)}</span>
            <span className="min-w-0 flex flex-col">
              <span className="text-body-sm font-semibold text-fg truncate">{churchName}</span>
              <span className="text-caption text-fg-muted">Dados da igreja</span>
            </span>
          </button>
          <button type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} className="w-10 h-10 shrink-0 grid place-items-center rounded-md text-fg-muted hover:bg-surface-hover">
            <ThemeIcon size={20} strokeWidth={1.75} />
          </button>
        </div>
      )}
    </nav>
  );
}
