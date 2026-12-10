import { CheckCircle } from "@phosphor-icons/react";
import { BuyButton, Reveal } from "./ui";

export function FinalCTA() {
  return (
    <section className="bg-surface px-5 pb-20 md:pb-28 lg:px-8">
      {/* Fundo no índigo da marca; texto em brand-contrast. */}
      <Reveal className="relative mx-auto max-w-[1160px] overflow-hidden rounded-xl bg-brand px-6 py-16 text-center md:px-16 md:py-20">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/15 blur-[100px]" />
          <div className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-brand-pressed blur-[90px]" />
        </div>
        <div className="relative">
          <h2 className="mx-auto max-w-[760px] text-balance text-[34px] font-extrabold leading-[1.06] tracking-[-.02em] text-brand-contrast md:text-[50px]">
            No próximo culto, a <span className="font-serif font-medium italic">Palavra</span> já pode estar na tela.
          </h2>
          <p className="mx-auto mt-5 max-w-[560px] text-lg leading-relaxed text-brand-contrast/80">
            Assine hoje, configure em minutos e use no domingo. Se não gostar, a garantia devolve tudo.
          </p>
          <BuyButton href="#planos" inverse className="mt-9">
            Escolher meu plano
          </BuyButton>
          <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-body text-brand-contrast/85">
            {["A partir de R$ 29,90/mês", "7 dias de garantia", "Sem fidelidade"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle className="h-[18px] w-[18px]" weight="fill" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
