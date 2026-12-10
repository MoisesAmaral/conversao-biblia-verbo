import { CheckCircle, XCircle } from "@phosphor-icons/react";
import { comparison } from "../data/site";
import logoMark from "../assets/logo-mark.png";
import { Reveal, SectionTitle } from "./ui";

const cols = "grid grid-cols-[1fr_96px_110px] items-center sm:grid-cols-[1fr_170px_170px]";

export function Comparison() {
  return (
    <section className="bg-bg px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[900px]">
        <SectionTitle
          eyebrow="Por que não o PowerPoint?"
          title="Slide genérico não foi feito para o culto."
          sub="Editores de slides e Bíblias online servem para muita coisa. Projetar a Palavra ao vivo não é uma delas."
        />
        <Reveal className="mt-12 overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className={`${cols} border-b border-border bg-surface-sunken px-5 py-4`}>
            <span />
            <span className="text-center text-body-sm font-semibold text-fg-subtle">PowerPoint ou Bíblia online</span>
            <span className="flex items-center justify-center gap-2 text-label text-brand">
              <img src={logoMark} alt="" className="h-6 w-6" />
              <span className="hidden sm:inline">Bíblia Verbo</span>
            </span>
          </div>
          {comparison.map(([label, other, ours]) => (
            <div key={label} className={`${cols} border-b border-border px-5 py-4 last:border-0`}>
              <span className="text-body-lg font-semibold text-fg">{label}</span>
              <span className="text-center text-body text-fg-subtle">
                {other === false ? <XCircle className="mx-auto h-6 w-6 text-danger" weight="fill" aria-label="Não" /> : other}
              </span>
              <span className="text-center">{ours && <CheckCircle className="mx-auto h-6 w-6 text-success" weight="fill" aria-label="Sim" />}</span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
