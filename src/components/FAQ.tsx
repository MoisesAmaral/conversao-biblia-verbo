import { Plus, WhatsappLogo } from "@phosphor-icons/react";
import { faqs, whatsappUrl } from "../data/site";
import { Reveal, SectionTitle } from "./ui";

export function FAQ() {
  return (
    <section id="duvidas" className="scroll-mt-16 bg-surface px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto grid max-w-[1100px] gap-12 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <SectionTitle align="left" eyebrow="Dúvidas" title="Perguntas frequentes" sub="Não achou o que procurava? Fale com a gente." />
          <Reveal>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex h-control-lg items-center gap-2 rounded-lg border border-border-strong px-5 text-label text-fg transition hover:bg-surface-hover"
            >
              <WhatsappLogo className="h-5 w-5 text-success" weight="fill" />
              Tirar dúvida no WhatsApp
            </a>
          </Reveal>
        </div>
        <Reveal className="divide-y divide-border border-y border-border">
          {faqs.map((f) => (
            <details key={f.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-[17px] font-semibold text-fg [&::-webkit-details-marker]:hidden">
                {f.question}
                <Plus className="h-5 w-5 shrink-0 text-brand transition group-open:rotate-45" weight="bold" />
              </summary>
              <p className="pb-5 pr-8 text-body-lg text-fg-muted">{f.answer}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
