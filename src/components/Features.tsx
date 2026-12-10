import { features, useCases } from "../data/site";
import { Reveal, SectionTitle } from "./ui";

export function Features() {
  return (
    <section id="recursos" className="scroll-mt-16 bg-bg px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[1200px]">
        <SectionTitle
          eyebrow="Recursos"
          title="Tudo o que o culto precisa. Nada que atrapalhe."
          sub="Feito só para projeção na igreja: sem os menus de um editor de slides e sem depender de quem sabe mexer."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 4) * 0.05} className={f.span}>
              <div className="h-full rounded-xl border border-border bg-surface p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-soft text-brand">
                  <f.icon className="h-6 w-6" weight="duotone" />
                </span>
                <h3 className="mt-5 text-title-sm text-fg">{f.title}</h3>
                <p className="mt-1.5 text-body text-fg-muted">{f.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-12 text-center">
          <p className="text-overline uppercase text-fg-subtle">Do domingo ao congresso</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2.5">
            {useCases.map((u) => (
              <li key={u.label} className="inline-flex h-control-md items-center gap-2 rounded-full border border-border bg-surface px-4 text-label text-fg">
                <u.icon className="h-[18px] w-[18px] text-brand" weight="duotone" />
                {u.label}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
