import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Play } from "@phosphor-icons/react";
import { demoChapter, facts } from "../data/site";
import { ProjectionPanel, Tela2 } from "./replica";
import { BuyButton, GhostButton } from "./ui";

const ref = (n: number) => `${demoChapter.book} ${demoChapter.chapter}:${n}`.toUpperCase();
const N = demoChapter.verses.length;

/** Herói: o painel "Projeção" real em loop — Preview, Ir ao ar, Tela 2. */
export function Hero() {
  // tick par: o Preview avança; tick ímpar: "Ir ao ar".
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => (t + 1) % (N * 2)), 2000);
    return () => window.clearInterval(id);
  }, []);
  const preview = Math.floor(tick / 2);
  const program = tick % 2 === 1 ? preview : preview - 1;
  const pressing = tick % 2 === 1;

  return (
    <section id="topo" className="dark relative overflow-hidden bg-bg pb-16 pt-28 md:pb-24 md:pt-36">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[620px] w-[1100px] -translate-x-1/2 rounded-full bg-brand/20 blur-[140px]" />
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex max-w-[860px] flex-col items-center text-center"
        >
          <a
            href="#planos"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3.5 text-body-sm font-semibold text-fg-muted transition hover:bg-surface-hover"
          >
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-overline uppercase text-brand">Novo</span>
            Planos a partir de R$ 29,90/mês
          </a>

          <h1 className="mt-6 text-balance text-[40px] font-extrabold leading-[1.04] tracking-[-.03em] text-fg sm:text-[56px] lg:text-[68px]">
            A <span className="font-serif font-medium italic text-accent">Palavra</span> na tela no momento em que o pastor lê.
          </h1>

          <p className="mt-6 max-w-[600px] text-pretty text-lg leading-relaxed text-fg-muted">
            Bíblia, Harpa Cristã e apresentações na TV ou no telão. Você confere no Preview e manda ao ar com uma tecla.
          </p>

          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <BuyButton href="#planos">Escolher meu plano</BuyButton>
            <GhostButton href="#demo">
              <Play className="h-5 w-5" weight="fill" />
              Testar aqui mesmo
            </GhostButton>
          </div>

          <ul className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-body text-fg-subtle">
            {["7 dias de garantia", "Cancele quando quiser", "Windows e navegador"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle className="h-[18px] w-[18px] text-success" weight="fill" />
                {t}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* O produto: Tela 2 (TV) + painel Projeção do operador, em loop. */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 grid items-start gap-5 md:grid-cols-[1fr_300px]"
          aria-hidden
        >
          <div>
            <div className="rounded-xl border border-border bg-surface-sunken p-2 shadow-lg">
              <div className="overflow-hidden rounded-md">
                <Tela2
                  mode="content"
                  theme="dark"
                  text={program >= 0 ? demoChapter.verses[program] : undefined}
                  reference={program >= 0 ? ref(program + 1) : undefined}
                  churchName="Igreja Verbo da Vida"
                  showLogo
                />
              </div>
            </div>
            <p className="mt-3 flex items-center justify-center gap-2 text-caption text-fg-subtle">
              <span className="h-2 w-2 rounded-full bg-success" /> Tela 2 · o que a congregação vê na TV
            </p>
          </div>
          <div className="hidden overflow-hidden rounded-lg border border-border shadow-lg md:block">
            <ProjectionPanel
              compact
              theme="dark"
              previewText={demoChapter.verses[preview]}
              previewLabel={ref(preview + 1)}
              programText={program >= 0 ? demoChapter.verses[program] : undefined}
              programLabel={program >= 0 ? ref(program + 1) : undefined}
              programMode="content"
              index={preview}
              total={N}
              pressGoLive={pressing}
            />
          </div>
        </motion.div>
      </div>

      <div className="relative mx-auto mt-14 max-w-[1200px] px-5 lg:px-8">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="bg-surface px-5 py-5 text-center md:py-6">
              <dt className="sr-only">{f.label}</dt>
              <dd className="text-3xl font-extrabold tracking-tight text-fg md:text-4xl">{f.value}</dd>
              <dd className="mt-1 text-body-sm text-fg-subtle">{f.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
