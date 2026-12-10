import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { ArrowRight } from "@phosphor-icons/react";

/** Entrada suave ao rolar a página (respeita "reduzir movimento" do sistema). */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Rótulo acima do título (estilo "overline" do app). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-overline uppercase text-brand">
      <span className="h-1.5 w-1.5 rounded-full bg-brand" />
      {children}
    </p>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  sub,
  align = "center",
}: {
  eyebrow: string;
  title: ReactNode;
  sub?: ReactNode;
  align?: "center" | "left";
}) {
  return (
    <Reveal className={align === "center" ? "mx-auto max-w-[720px] text-center" : "max-w-[620px]"}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-4 text-balance text-[32px] font-extrabold leading-[1.08] tracking-[-.02em] text-fg md:text-[44px]">{title}</h2>
      {sub && <p className="mt-4 text-pretty text-body-lg text-fg-muted md:text-lg md:leading-relaxed">{sub}</p>}
    </Reveal>
  );
}

/** Botão de compra na cor da marca; "inverse" para fundos já pintados com a marca. */
export function BuyButton({
  href,
  children,
  className = "",
  inverse = false,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  inverse?: boolean;
}) {
  return (
    <a
      href={href}
      className={`group inline-flex h-control-xl items-center justify-center gap-2 rounded-lg px-7 text-[16px] font-bold shadow-lg transition hover:-translate-y-0.5 ${
        inverse ? "bg-white text-[#252e8a] hover:bg-[#e8eafb]" : "bg-brand text-brand-contrast hover:bg-brand-hover active:bg-brand-pressed"
      } ${className}`}
    >
      {children}
      <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" weight="bold" />
    </a>
  );
}

/** Botão secundário com contorno, no padrão do app. */
export function GhostButton({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      className={`inline-flex h-control-xl items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-6 text-[16px] font-semibold text-fg transition hover:bg-surface-hover ${className}`}
    >
      {children}
    </a>
  );
}
