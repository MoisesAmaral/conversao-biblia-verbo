import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  CursorClick,
  EnvelopeSimple,
  Handshake,
  Infinity as InfinityIcon,
  Megaphone,
  PlayCircle,
  Repeat,
  SealPercent,
  UsersThree,
  Warning,
} from "@phosphor-icons/react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { Reveal, SectionTitle } from "./ui";

const AFILIADO_URL = "https://affiliate.hotmart.com/affiliate-recruiting/view/1358B108889530";
const CONTATO = "moises.amaraldev@gmail.com";

/** Botão principal, no padrão do BuyButton, abrindo a Hotmart em nova aba. */
function CTA({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <a
      href={AFILIADO_URL}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex h-control-xl items-center justify-center gap-2 rounded-lg bg-brand px-7 text-[16px] font-bold text-brand-contrast shadow-lg transition hover:-translate-y-0.5 hover:bg-brand-hover active:bg-brand-pressed ${className}`}
    >
      {children}
      <ArrowRight className="h-5 w-5 transition group-hover:translate-x-0.5" weight="bold" />
    </a>
  );
}

const cards = [
  { icon: SealPercent, destaque: "50%", titulo: "na 1ª mensalidade", texto: "Comissão sobre a primeira mensalidade de cada cliente que você indicar." },
  { icon: Repeat, destaque: "30%", titulo: "recorrente", texto: "Em todas as mensalidades seguintes, enquanto o cliente continuar assinando." },
  { icon: InfinityIcon, destaque: "Cookie eterno", titulo: "último clique", texto: "Quem deu o último clique no seu link antes da compra recebe a comissão, sem prazo." },
];

const planos = [
  { nome: "Semente", preco: "29,90", primeira: "12,97", mes: "7,78" },
  { nome: "Videira", preco: "49,90", primeira: "21,98", mes: "13,19", destaque: true },
  { nome: "Cedro", preco: "89,90", primeira: "40,00", mes: "24,00" },
];

const paraQuem = [
  "Igrejas evangélicas",
  "Ministérios de mídia",
  "Operadores de projeção",
  "Pastores e líderes",
  "Líderes de louvor",
];

const banners = [
  { w: 250, h: 250 },
  { w: 300, h: 250 },
  { w: 336, h: 280 },
  { w: 728, h: 90 },
  { w: 468, h: 60 },
  { w: 160, h: 600 },
];

const videos = [
  { id: "elgAhQSpsbc", url: "https://youtu.be/elgAhQSpsbc", titulo: "Vídeo de apresentação" },
  { id: "BN5MQl7xLfo", url: "https://youtube.com/shorts/BN5MQl7xLfo", titulo: "Short para Reels/TikTok" },
];

const passos = [
  { n: 1, titulo: "Afilie-se em 1 clique", texto: "Clique em “Quero ser afiliado”, entre com sua conta Hotmart e afilie-se na hora, sem aprovação." },
  { n: 2, titulo: "Pegue seu link e os materiais", texto: "Receba seu link de afiliado e baixe os banners, vídeos, textos e o modelo de e-mail na área da Hotmart." },
  { n: 3, titulo: "Divulgue e receba todo mês", texto: "Compartilhe com igrejas e equipes de mídia. A cada assinatura ativa, você ganha — mês após mês." },
];

const regras = [
  "Nunca prometer recursos ou resultados que o sistema não tem.",
  "Nada de spam (listas compradas, mensagens em massa não solicitadas).",
  "Não usar a marca “Bíblia Verbo” em anúncio pago de busca sem autorização.",
  "Não comprar em nome de terceiros nem fraudar comissões.",
];

export default function AfiliadosPage() {
  return (
    <div className="dark min-h-screen bg-bg text-body">
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden pb-16 pt-28 md:pb-24 md:pt-36">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-48 left-1/2 h-[560px] w-[1000px] -translate-x-1/2 rounded-full bg-brand/20 blur-[140px]" />
          </div>
          <div className="relative mx-auto max-w-[820px] px-5 text-center lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-body-sm font-semibold text-fg-muted">
                <Handshake className="h-[18px] w-[18px] text-brand" weight="fill" />
                Programa de afiliados
              </span>
              <h1 className="mt-6 text-balance text-[38px] font-extrabold leading-[1.05] tracking-[-.03em] text-fg sm:text-[54px]">
                Indique a <span className="font-serif font-medium italic text-accent">Bíblia Verbo</span> e ganhe todo mês.
              </h1>
              <p className="mx-auto mt-6 max-w-[600px] text-pretty text-lg leading-relaxed text-fg-muted">
                <b className="text-fg">50% na primeira mensalidade</b> e <b className="text-fg">30% recorrente</b> em todas as
                seguintes, enquanto o cliente continuar assinando. Afilie-se em 1 clique pela Hotmart, sem aprovação.
              </p>
              <div className="mt-8 flex justify-center">
                <CTA>Quero ser afiliado</CTA>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Cards de comissão */}
        <section className="mx-auto max-w-[1000px] px-5 pb-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {cards.map((c) => (
              <Reveal key={c.titulo}>
                <div className="flex h-full flex-col rounded-xl border border-border bg-surface p-6">
                  <c.icon className="h-8 w-8 text-brand" weight="duotone" />
                  <p className="mt-4 text-[30px] font-extrabold leading-none tracking-tight text-fg">{c.destaque}</p>
                  <p className="mt-1 text-label text-brand">{c.titulo}</p>
                  <p className="mt-2 text-body-sm text-fg-muted">{c.texto}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Tabela de ganhos */}
        <section className="mx-auto max-w-[1000px] px-5 py-14 lg:px-8">
          <SectionTitle
            eyebrow="Quanto você ganha"
            title="Ganhos aproximados por cliente"
            sub="A Hotmart calcula a comissão sobre o valor líquido, já sem as taxas dela. A comissão é igual nos 3 planos."
          />
          <Reveal className="mt-10 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[560px] text-left text-body">
              <thead className="bg-surface-sunken">
                <tr>
                  <th className="px-5 py-4 text-overline uppercase text-fg-subtle">Plano</th>
                  <th className="px-5 py-4 text-overline uppercase text-fg-subtle">Mensalidade</th>
                  <th className="px-5 py-4 text-center text-overline uppercase text-fg-subtle">1ª venda (50%)</th>
                  <th className="px-5 py-4 text-center text-overline uppercase text-fg-subtle">Por mês (30%)</th>
                </tr>
              </thead>
              <tbody>
                {planos.map((p) => (
                  <tr key={p.nome} className="border-t border-border">
                    <td className={`px-5 py-4 font-semibold ${p.destaque ? "text-brand" : "text-fg"}`}>{p.nome}</td>
                    <td className="px-5 py-4 text-fg-muted">R$ {p.preco}/mês</td>
                    <td className="px-5 py-4 text-center font-semibold text-fg">~ R$ {p.primeira}</td>
                    <td className="px-5 py-4 text-center font-semibold text-success">~ R$ {p.mes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
          <p className="mt-3 text-caption text-fg-subtle">
            Valores aproximados — podem variar conforme as taxas da Hotmart.
          </p>
        </section>

        {/* Para quem indicar */}
        <section className="mx-auto max-w-[1000px] px-5 pb-14 lg:px-8">
          <Reveal className="rounded-xl border border-border bg-surface p-7 md:p-8">
            <p className="flex items-center gap-2.5 text-label text-fg">
              <UsersThree className="h-6 w-6 text-brand" weight="duotone" />
              Para quem indicar
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {paraQuem.map((q) => (
                <span key={q} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-sunken px-4 py-2 text-body-sm text-fg">
                  <CheckCircle className="h-[18px] w-[18px] text-success" weight="fill" />
                  {q}
                </span>
              ))}
            </div>
          </Reveal>
        </section>

        {/* O que você recebe */}
        <section className="mx-auto max-w-[1100px] px-5 py-14 lg:px-8">
          <SectionTitle
            eyebrow="Material pronto"
            title="O que você recebe para divulgar"
            sub="Tudo fica na sua área de afiliado na Hotmart, pronto para usar: 6 banners, 2 vídeos, 3 textos para post e 1 modelo de e-mail."
          />

          <Reveal className="mt-10">
            <p className="mb-4 text-label text-fg">6 banners</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {banners.map((b) => (
                <div key={`${b.w}x${b.h}`} className="flex flex-col items-center gap-2 rounded-xl border border-border bg-surface p-4">
                  <div className="flex min-h-[120px] w-full items-center justify-center">
                    <img
                      src={`/afiliados/banner-${b.w}x${b.h}.png`}
                      alt={`Banner ${b.w} por ${b.h} da Bíblia Verbo`}
                      loading="lazy"
                      className="max-h-[200px] max-w-full rounded-md"
                    />
                  </div>
                  <span className="text-caption text-fg-subtle">{b.w}×{b.h}</span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="mt-10">
            <p className="mb-4 text-label text-fg">2 vídeos</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {videos.map((v) => (
                <a
                  key={v.id}
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative flex items-center overflow-hidden rounded-xl border border-border bg-surface transition hover:border-border-strong"
                >
                  <div className="relative aspect-video w-40 shrink-0 bg-surface-sunken">
                    <img
                      src={`https://img.youtube.com/vi/${v.id}/hqdefault.jpg`}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <PlayCircle className="absolute inset-0 m-auto h-10 w-10 text-white/90 drop-shadow" weight="fill" />
                  </div>
                  <span className="px-5 text-label text-fg">{v.titulo}</span>
                </a>
              ))}
            </div>
          </Reveal>

          <Reveal className="mt-6 flex items-start gap-2.5 rounded-lg border border-border bg-surface-sunken p-4 text-body-sm text-fg-muted">
            <Megaphone className="mt-0.5 h-[18px] w-[18px] shrink-0 text-brand" weight="fill" />
            <p className="m-0">
              Também inclui <b className="text-fg">3 textos prontos para post</b> e <b className="text-fg">1 modelo de e-mail</b>,
              disponíveis na sua área de afiliado na Hotmart.
            </p>
          </Reveal>
        </section>

        {/* Como funciona */}
        <section className="mx-auto max-w-[1000px] px-5 py-14 lg:px-8">
          <SectionTitle eyebrow="Como funciona" title="Comece em 3 passos" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {passos.map((p) => (
              <Reveal key={p.n}>
                <div className="flex h-full flex-col rounded-xl border border-border bg-surface p-6">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-brand text-label font-bold text-brand-contrast">
                    {p.n}
                  </span>
                  <p className="mt-4 text-label text-fg">{p.titulo}</p>
                  <p className="mt-1.5 text-body-sm text-fg-muted">{p.texto}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <CTA>Quero ser afiliado</CTA>
          </div>
        </section>

        {/* Regras */}
        <section className="mx-auto max-w-[1000px] px-5 pb-14 lg:px-8">
          <Reveal className="rounded-xl border border-border bg-surface p-7 md:p-8">
            <p className="flex items-center gap-2.5 text-label text-fg">
              <Warning className="h-6 w-6 text-accent" weight="duotone" />
              Regras do programa
            </p>
            <ul className="mt-5 grid gap-3">
              {regras.map((r) => (
                <li key={r} className="flex items-start gap-2.5 text-body text-fg-muted">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-success" weight="fill" />
                  {r}
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        {/* Dúvidas + CTA final */}
        <section className="mx-auto max-w-[1000px] px-5 pb-20 lg:px-8">
          <Reveal className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-surface p-8 text-center md:p-12">
            <CursorClick className="h-12 w-12 text-brand" weight="duotone" />
            <h2 className="text-balance text-[28px] font-extrabold tracking-[-.02em] text-fg md:text-[36px]">
              Pronto para indicar e ganhar todo mês?
            </h2>
            <CTA className="mt-1">Quero ser afiliado</CTA>
            <p className="flex items-center gap-2 text-body-sm text-fg-subtle">
              <EnvelopeSimple className="h-[18px] w-[18px]" weight="fill" />
              Dúvidas: <a href={`mailto:${CONTATO}`} className="text-fg-muted underline hover:text-fg">{CONTATO}</a>
            </p>
          </Reveal>
        </section>
      </main>
      <Footer />
    </div>
  );
}
