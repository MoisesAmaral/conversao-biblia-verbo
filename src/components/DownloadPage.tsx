import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  DownloadSimple,
  Info,
  ShieldWarning,
  WifiSlash,
  WindowsLogo,
} from "@phosphor-icons/react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { appUrl, downloadUrl } from "../data/site";

const requisitos = [
  "Windows 10 ou 11 (64 bits)",
  "Plano Videira (1 computador) ou Cedro (2 computadores)",
  "Internet só na primeira vez e uma vez por mês para confirmar a assinatura",
];

const passos = [
  {
    titulo: "Baixe e abra o instalador",
    texto: "Clique em Baixar para Windows. Ao terminar, abra o arquivo Biblia-Verbo-Setup.exe.",
  },
  {
    titulo: 'O Windows mostra "O Windows protegeu o computador"',
    texto:
      'É um aviso normal de apps novos. Clique em Mais informações e depois em Executar assim mesmo. A instalação continua em poucos segundos.',
    destaque: true,
  },
  {
    titulo: "Entre com o e-mail da sua assinatura",
    texto:
      "Na primeira vez é preciso internet para ativar o computador. Depois o app funciona offline para projetar os cultos.",
  },
];

/** Página pública /baixar: instalador do app Windows + como instalar. */
export default function DownloadPage() {
  return (
    <div className="dark min-h-screen bg-bg text-body">
      <Navbar />
      <main>
        <section className="relative overflow-hidden pb-16 pt-28 md:pb-24 md:pt-36">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-48 left-1/2 h-[560px] w-[1000px] -translate-x-1/2 rounded-full bg-brand/20 blur-[140px]" />
          </div>

          <div className="relative mx-auto max-w-[760px] px-5 text-center lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-body-sm font-semibold text-fg-muted">
                <WindowsLogo className="h-[18px] w-[18px] text-brand" weight="fill" />
                App para Windows
              </span>

              <h1 className="mt-6 text-balance text-[38px] font-extrabold leading-[1.05] tracking-[-.03em] text-fg sm:text-[52px]">
                Baixe a <span className="font-serif font-medium italic text-accent">Bíblia Verbo</span> para o computador da igreja.
              </h1>

              <p className="mx-auto mt-6 max-w-[560px] text-pretty text-lg leading-relaxed text-fg-muted">
                Projete Bíblia, Harpa Cristã e avisos mesmo sem internet. Depois de baixar as versões, o culto não para
                se a conexão cair.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href={downloadUrl}
                  className="group inline-flex h-control-xl items-center justify-center gap-2 rounded-lg bg-brand px-7 text-[16px] font-bold text-brand-contrast shadow-lg transition hover:-translate-y-0.5 hover:bg-brand-hover active:bg-brand-pressed"
                >
                  <DownloadSimple className="h-5 w-5" weight="bold" />
                  Baixar para Windows
                </a>
                <a
                  href={appUrl}
                  className="inline-flex h-control-xl items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-6 text-[16px] font-semibold text-fg transition hover:bg-surface-hover"
                >
                  Usar pelo navegador
                  <ArrowRight className="h-5 w-5" weight="bold" />
                </a>
              </div>

              <p className="mt-4 text-caption text-fg-subtle">
                Instalador grátis · cerca de 120 MB · Windows 10 e 11
              </p>
            </motion.div>
          </div>
        </section>

        <section className="mx-auto max-w-[760px] px-5 pb-8 lg:px-8">
          <div className="rounded-xl border border-border bg-surface p-6 md:p-7">
            <p className="m-0 flex items-center gap-2 text-label text-fg">
              <WifiSlash className="h-5 w-5 text-brand" weight="fill" />
              Antes de instalar
            </p>
            <ul className="mt-4 grid gap-2.5">
              {requisitos.map((r) => (
                <li key={r} className="flex items-start gap-2.5 text-body text-fg-muted">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" weight="fill" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-[760px] px-5 pb-20 lg:px-8">
          <h2 className="text-[26px] font-extrabold tracking-[-.02em] text-fg md:text-[32px]">Como instalar</h2>
          <ol className="mt-6 grid gap-4">
            {passos.map((p, i) => (
              <li
                key={p.titulo}
                className={`flex gap-4 rounded-xl border p-5 ${
                  p.destaque ? "border-brand/40 bg-brand-soft/40" : "border-border bg-surface"
                }`}
              >
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-label font-bold ${
                    p.destaque ? "bg-brand text-brand-contrast" : "bg-surface-sunken text-fg"
                  }`}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="m-0 flex items-center gap-2 text-label text-fg">
                    {p.destaque && <ShieldWarning className="h-[18px] w-[18px] text-brand" weight="fill" />}
                    {p.titulo}
                  </p>
                  <p className="m-0 mt-1.5 text-body text-fg-muted">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-border bg-surface-sunken p-4 text-body-sm text-fg-subtle">
            <Info className="mt-0.5 h-[18px] w-[18px] shrink-0 text-fg-muted" weight="fill" />
            <p className="m-0">
              O aviso do Windows aparece porque o instalador ainda não tem assinatura digital. O arquivo é seguro: ele é
              publicado por nós no GitHub e o app se atualiza sozinho quando sai uma versão nova.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
