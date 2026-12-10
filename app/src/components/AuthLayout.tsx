import { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { IconButton } from "./ui";

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
}

function Wordmark({ onDark }: { onDark?: boolean }) {
  return (
    <div className={`flex items-baseline gap-1.5 font-serif font-semibold text-[26px] leading-none ${onDark ? "text-white" : "text-fg"}`}>
      Verbo
      <span className={`font-sans font-bold text-[11px] tracking-[0.1em] uppercase ${onDark ? "text-white/70" : "text-brand"}`}>Bíblia</span>
    </div>
  );
}

export function AuthLayout({ title, subtitle, children, footer, icon }: Props) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="fixed inset-0 flex bg-bg text-fg overflow-y-auto">
      {/* Painel de marca: some em telas estreitas */}
      <aside className="hidden lg:flex relative w-[44%] shrink-0 flex-col justify-between overflow-hidden bg-[#1b2170] text-white px-14 py-12">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: `
              radial-gradient(700px 520px at 12% 10%, rgba(142,152,255,0.35), transparent 60%),
              radial-gradient(520px 420px at 90% 95%, rgba(201,179,126,0.22), transparent 65%)
            `,
          }}
        />
        <div className="relative">
          <Wordmark onDark />
        </div>

        <figure className="relative m-0">
          <blockquote className="m-0 font-serif text-[28px] leading-[1.45] max-w-md">
            “Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.”
          </blockquote>
          <figcaption className="mt-5 text-caption font-semibold uppercase tracking-[0.14em] text-[#e7d6a8]">Salmos 119:105</figcaption>
        </figure>

        <p className="relative m-0 text-caption text-white/60">
          feito pela <span className="font-semibold text-[#ff8a3d]">123devs</span>
        </p>
      </aside>

      {/* Formulário */}
      <main className="relative flex-1 min-w-0 flex items-center justify-center px-6 py-12">
        <div className="absolute top-4 right-4">
          <IconButton icon={theme === "dark" ? Sun : Moon} label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"} onClick={toggleTheme} />
        </div>

        <div className="w-full max-w-[380px]">
          <div className="mb-10 lg:hidden">
            <Wordmark />
          </div>

          {icon && <div className="mb-5">{icon}</div>}
          <div className="mb-8">
            <h1 className="m-0 mb-2 text-display text-fg">{title}</h1>
            <p className="m-0 text-body text-fg-muted">{subtitle}</p>
          </div>

          {children}

          {footer && <div className="mt-8">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
