import { steps } from "../data/site";
import { Reveal, SectionTitle } from "./ui";

// Mesma convenção de cor do painel: busca (marca), Preview (petróleo), No ar (vermelho).
const tones = ["bg-brand-soft text-brand", "bg-preview-soft text-preview", "bg-live-soft text-live"];

export function Steps() {
  return (
    <section id="como-funciona" className="scroll-mt-16 bg-surface px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[1100px]">
        <SectionTitle
          eyebrow="Como funciona"
          title="Três passos. Nenhum treinamento."
          sub="O modelo Preview e Programa das mesas de vídeo profissionais, simples o bastante para o voluntário que começou ontem."
        />
        <ol className="relative mt-14 grid gap-5 md:grid-cols-3">
          <div aria-hidden className="absolute left-[16%] right-[16%] top-[64px] hidden h-px bg-border md:block" />
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1}>
              <li className="relative h-full list-none rounded-xl border border-border bg-bg p-7 text-center">
                <span className={`relative mx-auto grid h-16 w-16 place-items-center rounded-lg ${tones[i]}`}>
                  <s.icon className="h-8 w-8" weight="duotone" />
                  <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-fg text-body-sm font-bold text-bg">{i + 1}</span>
                </span>
                <h3 className="mt-6 text-title text-fg">{s.title}</h3>
                <p className="mt-2 text-body-lg text-fg-muted">{s.description}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
