import { CheckCircle, XCircle } from "@phosphor-icons/react";
import { pains } from "../data/site";
import { Reveal, SectionTitle } from "./ui";

export function Pains() {
  return (
    <section className="bg-bg px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[1100px]">
        <SectionTitle
          eyebrow="Soa familiar?"
          title="O culto não pode esperar a tela."
          sub="Quem cuida da mídia da igreja conhece esses momentos. A Bíblia Verbo foi feita para que eles não aconteçam mais."
        />
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {pains.map((p, i) => (
            <Reveal key={p.before} delay={i * 0.06}>
              <div className="h-full overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
                <div className="flex gap-3 border-b border-border bg-surface-sunken p-5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" weight="fill" />
                  <p className="text-body-lg text-fg-subtle">{p.before}</p>
                </div>
                <div className="flex gap-3 p-5">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" weight="fill" />
                  <p className="text-body-lg font-semibold text-fg">{p.after}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
