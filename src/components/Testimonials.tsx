import { Quotes } from "@phosphor-icons/react";
import { testimonials } from "../data/site";
import { Reveal, SectionTitle } from "./ui";

/** Só aparece quando houver depoimentos reais em site.ts. */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section className="bg-surface px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[1160px]">
        <SectionTitle eyebrow="Quem usa" title="Igrejas que já projetam com a Bíblia Verbo." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <figure className="h-full rounded-xl border border-border bg-bg p-7">
                <Quotes className="h-8 w-8 text-brand" weight="fill" />
                <blockquote className="mt-4 font-serif text-scripture text-fg">{t.quote}</blockquote>
                <figcaption className="mt-5 text-body">
                  <b className="text-fg">{t.name}</b>
                  <span className="block text-fg-subtle">{t.role}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
