import logoMark from "../assets/logo-mark.png";
import { appUrl, email, navLinks, whatsappUrl } from "../data/site";

export function Footer() {
  return (
    <footer className="dark bg-bg px-5 pb-24 pt-14 text-fg-subtle md:pb-10 lg:px-8">
      <div className="mx-auto grid max-w-[1200px] gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <img src={logoMark} alt="" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold text-fg">Bíblia Verbo</span>
          </div>
          <p className="mt-3 max-w-[320px] text-body">
            Projeção de Bíblia, Harpa Cristã e apresentações para igrejas. A <span className="font-serif italic text-accent">Palavra</span> apresentada com excelência.
          </p>
        </div>
        <nav aria-label="Rodapé" className="flex flex-col gap-2.5 text-body">
          <span className="mb-1 text-label text-fg">Produto</span>
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="transition hover:text-fg">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex flex-col gap-2.5 text-body">
          <span className="mb-1 text-label text-fg">Contato</span>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="transition hover:text-fg">
            WhatsApp
          </a>
          <a href={`mailto:${email}`} className="transition hover:text-fg">
            {email}
          </a>
          <a href={appUrl} className="transition hover:text-fg">
            Área do assinante
          </a>
        </div>
      </div>
      <div className="mx-auto mt-12 flex max-w-[1200px] flex-col justify-between gap-3 border-t border-border pt-6 text-caption sm:flex-row">
        <span>© {new Date().getFullYear()} Bíblia Verbo. Todos os direitos reservados.</span>
        {/* Laranja só para a marca 123devs. */}
        <a href="https://123devs.com.br" target="_blank" rel="noreferrer" className="font-mono uppercase tracking-wider text-[#ff8a3d] hover:underline">
          feito pela 123devs
        </a>
      </div>
    </footer>
  );
}
