import { useState } from "react";
import { CaretDown, Check, CheckCircle, Minus, SealCheck, Star } from "@phosphor-icons/react";
import { planMatrix, plans, whatsappUrl } from "../data/site";
import { trackCheckoutClick, withTracking } from "../lib/tracking";
import { Reveal, SectionTitle } from "./ui";

const perDay = (price: string) =>
  (parseFloat(price.replace(",", ".")) / 30).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check className="mx-auto h-5 w-5 text-success" weight="bold" aria-label="Incluso" />;
  if (v === false) return <Minus className="mx-auto h-5 w-5 text-fg-disabled" aria-label="Não incluso" />;
  return <span className="font-semibold text-fg">{v}</span>;
}

export function Pricing() {
  const [compare, setCompare] = useState(false);

  return (
    <section id="planos" className="scroll-mt-16 bg-surface px-5 py-20 md:py-28 lg:px-8">
      <div className="mx-auto max-w-[1160px]">
        <SectionTitle
          eyebrow="Planos"
          title="Menos que um cafezinho por dia."
          sub="Assinatura mensal, sem fidelidade e sem taxa de instalação. Comece em qualquer plano e mude quando a igreja crescer."
        />

        <div className="mt-14 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {plans.map((plan, i) => {
            const isCheckout = !!plan.checkoutUrl;
            // Checkout da Hotmart: repassa gclid/utm_* e dispara a conversão no clique.
            // Sem checkoutUrl, o botão cai no WhatsApp (sem conversão).
            const href = isCheckout ? withTracking(plan.checkoutUrl) : whatsappUrl;
            const external = !isCheckout;
            const value = parseFloat(plan.price.replace(",", "."));
            return (
              <Reveal key={plan.id} delay={i * 0.08} className="h-full">
                {/* O plano em destaque usa o tema escuro do app. */}
                <div
                  className={`relative flex h-full flex-col rounded-xl p-7 sm:p-8 ${
                    plan.featured ? "dark bg-bg shadow-lg ring-2 ring-brand lg:-my-4 lg:py-11" : "border border-border bg-bg"
                  }`}
                >
                  {plan.featured && (
                    <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand px-3.5 py-1.5 text-overline uppercase text-brand-contrast">
                      <Star className="h-3 w-3" weight="fill" />
                      Mais escolhido
                    </span>
                  )}
                  <h3 className="font-serif text-[28px] font-semibold tracking-tight text-fg">{plan.name}</h3>
                  <p className="mt-1 text-body text-fg-muted">{plan.tagline}</p>

                  <p className="mt-7 flex items-baseline gap-1 text-fg">
                    <span className="text-lg font-semibold text-fg-subtle">R$</span>
                    <span className="text-[52px] font-extrabold leading-none tracking-tight">{plan.price}</span>
                    <span className="text-body font-semibold text-fg-subtle">/mês</span>
                  </p>
                  <p className="mt-2 text-body-sm font-semibold text-brand">Cerca de {perDay(plan.price)} por dia</p>

                  <a
                    href={href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                    onClick={isCheckout ? (e) => trackCheckoutClick(e, href, value) : undefined}
                    className={`mt-7 flex h-control-xl w-full items-center justify-center rounded-lg text-[16px] font-bold transition hover:-translate-y-0.5 ${
                      plan.featured
                        ? "bg-brand text-brand-contrast shadow-lg hover:bg-brand-hover"
                        : "border border-border-strong bg-surface text-fg hover:bg-surface-hover"
                    }`}
                  >
                    Assinar o {plan.name}
                  </a>

                  <ul className="mt-7 flex flex-1 flex-col gap-3">
                    {plan.items.map((item) => {
                      const header = item.endsWith(":");
                      return (
                        <li key={item} className={`flex gap-2.5 text-body-lg ${header ? "font-semibold text-fg" : "text-fg-muted"}`}>
                          {!header && <CheckCircle className="mt-0.5 h-[19px] w-[19px] shrink-0 text-success" weight="fill" />}
                          {item}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mx-auto mt-10 flex max-w-[820px] flex-col items-center gap-4 rounded-xl border border-success/30 bg-success-soft p-6 text-center sm:flex-row sm:text-left">
          <SealCheck className="h-14 w-14 shrink-0 text-success" weight="duotone" />
          <p className="text-body-lg text-fg">
            <b>Garantia incondicional de 7 dias.</b> Assine, use no culto de domingo e veja com os próprios olhos. Se não servir
            para a sua igreja, devolvemos 100% do valor, sem perguntas.
          </p>
        </Reveal>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setCompare((v) => !v)}
            aria-expanded={compare}
            className="inline-flex h-control-md items-center gap-2 rounded-full border border-border-strong px-5 text-label text-fg transition hover:bg-surface-hover"
          >
            {compare ? "Esconder comparação" : "Comparar os planos em detalhe"}
            <CaretDown className={`h-4 w-4 transition ${compare ? "rotate-180" : ""}`} weight="bold" />
          </button>
        </div>

        {compare && (
          <div className="mt-6 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[620px] text-left text-body">
              <thead className="bg-surface-sunken">
                <tr>
                  <th className="px-5 py-4 text-overline uppercase text-fg-subtle">Recurso</th>
                  {plans.map((p) => (
                    <th key={p.id} className={`px-5 py-4 text-center text-label ${p.featured ? "text-brand" : "text-fg"}`}>
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {planMatrix.map(([label, ...vals]) => (
                  <tr key={label} className="border-t border-border">
                    <td className="px-5 py-3.5 text-fg-muted">{label}</td>
                    {vals.map((v, i) => (
                      <td key={i} className={`px-5 py-3.5 text-center ${plans[i].featured ? "bg-brand-soft/60" : ""}`}>
                        <Cell v={v} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
