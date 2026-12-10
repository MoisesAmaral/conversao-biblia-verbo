import { useEffect, useState } from "react";
import { List, X } from "@phosphor-icons/react";
import logoMark from "../assets/logo-mark.png";
import { appUrl, navLinks } from "../data/site";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`dark fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open ? "border-b border-border bg-bg/85 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5 lg:px-8">
        <a href="#topo" className="flex items-center gap-2.5" aria-label="Bíblia Verbo, início">
          <img src={logoMark} alt="" className="h-8 w-8 object-contain" />
          <span className="text-[17px] font-bold tracking-tight text-fg">Bíblia Verbo</span>
        </a>

        <div className="ml-6 hidden items-center gap-1 lg:flex">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="rounded-md px-3 py-2 text-label text-fg-muted transition hover:bg-surface-hover hover:text-fg">
              {l.label}
            </a>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <a href={appUrl} className="hidden rounded-md px-3 py-2 text-label text-fg-muted transition hover:text-fg sm:inline-flex">
            Entrar
          </a>
          <a href="#planos" className="inline-flex h-control-md items-center rounded-md bg-brand px-4 text-label text-brand-contrast transition hover:bg-brand-hover">
            Assinar
          </a>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-md text-fg lg:hidden"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-6 w-6" /> : <List className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="border-t border-border px-5 pb-5 lg:hidden">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-border py-3.5 text-body-lg font-semibold text-fg">
              {l.label}
            </a>
          ))}
          <a href={appUrl} className="block py-3.5 text-body-lg font-semibold text-fg-muted">
            Já sou assinante · Entrar
          </a>
        </div>
      )}
    </header>
  );
}
