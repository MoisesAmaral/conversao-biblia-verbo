import { useState, type KeyboardEvent } from "react";
import { BookOpen, Folder, House, MusicNotes, Radio, SlidersHorizontal } from "@phosphor-icons/react";
import { demoChapter } from "../data/site";
import { LiveBadge, PreviewBadge, ProjectionPanel, Tela2, type ProgramMode, type ProjectionTheme } from "./replica";
import { BuyButton, Reveal, SectionTitle } from "./ui";

const N = demoChapter.verses.length;
const ref = (n: number) => `${demoChapter.book} ${demoChapter.chapter}:${n}`;

const nav = [
  { icon: House, label: "Início" },
  { icon: BookOpen, label: "Bíblia", active: true },
  { icon: MusicNotes, label: "Harpa Cristã" },
  { icon: Folder, label: "Departamentos" },
  { icon: Radio, label: "Ao vivo" },
  { icon: SlidersHorizontal, label: "Configurações" },
];

/**
 * Demonstração: réplica da tela de capítulo do app. Clique = Preview,
 * duplo clique / Espaço / Enter = Ir ao ar, setas, B e L. A Tela 2 ao lado
 * mostra o que a congregação vê.
 */
export function Demo() {
  const [preview, setPreview] = useState(0);
  const [program, setProgram] = useState<number | null>(null);
  const [mode, setMode] = useState<ProgramMode>("content");
  const [theme, setTheme] = useState<ProjectionTheme>("dark");
  const [church, setChurch] = useState("");

  const goLive = (i = preview) => {
    setPreview(i);
    setProgram(i);
    setMode("content");
  };
  const toggle = (m: ProgramMode) => setMode((cur) => (cur === m ? "content" : m));

  // Atalhos do app, só com o foco dentro da demonstração (não rouba a rolagem da página).
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    if (e.code === "Space" || e.key === "Enter") (e.preventDefault(), goLive());
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") (e.preventDefault(), setPreview((i) => Math.min(N - 1, i + 1)));
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") (e.preventDefault(), setPreview((i) => Math.max(0, i - 1)));
    else if (e.key === "b" || e.key === "B") toggle("black");
    else if (e.key === "l" || e.key === "L") toggle("logo");
  };

  const liveText = mode === "content" && program !== null ? demoChapter.verses[program] : undefined;
  const liveRef = program !== null ? ref(program + 1).toUpperCase() : undefined;
  const name = church.trim() || "Sua Igreja";

  return (
    <section id="demo" className="dark relative scroll-mt-16 overflow-hidden bg-bg px-5 py-20 md:py-28 lg:px-8">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-brand/15 blur-[140px]" />
      <div className="relative mx-auto max-w-[1240px]">
        <SectionTitle
          eyebrow="Teste agora"
          title="Esta é a tela do sistema. Pode usar."
          sub="Clique num versículo para o Preview e aperte Espaço (ou o botão vermelho) para ir ao ar. As setas, o B e o L funcionam como no app."
        />

        <Reveal className="mt-12">
          {/* Janela do app */}
          <div
            tabIndex={0}
            onKeyDown={onKey}
            aria-label="Demonstração do painel do operador"
            className="overflow-hidden rounded-xl border border-border bg-bg shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <div className="flex h-9 items-center gap-2 border-b border-border bg-surface-sunken px-3.5">
              <span className="h-3 w-3 rounded-full bg-border-strong/60" />
              <span className="h-3 w-3 rounded-full bg-border-strong/60" />
              <span className="h-3 w-3 rounded-full bg-border-strong/60" />
              <span className="ml-3 text-caption text-fg-subtle">Bíblia Verbo</span>
            </div>

            <div className="grid md:grid-cols-[1fr_360px] lg:grid-cols-[190px_1fr_360px]">
              {/* Menu lateral */}
              <nav className="hidden flex-col gap-0.5 border-r border-border bg-surface p-3 lg:flex" aria-hidden>
                {nav.map((n) => (
                  <span
                    key={n.label}
                    className={`flex h-control-md items-center gap-2.5 rounded-md px-2.5 text-label ${
                      n.active ? "bg-surface-selected text-fg" : "text-fg-muted"
                    }`}
                  >
                    <n.icon className="h-[18px] w-[18px]" />
                    {n.label}
                    {n.label === "Ao vivo" && <span className="ml-auto h-2 w-2 rounded-full bg-live" />}
                  </span>
                ))}
              </nav>

              {/* Capítulo */}
              <div className="max-h-[560px] overflow-y-auto px-5 py-6 md:px-8">
                <p className="text-overline uppercase text-fg-subtle">{demoChapter.testament}</p>
                <h3 className="mt-0.5 font-serif text-[34px] font-medium leading-tight text-fg">
                  {demoChapter.book} {demoChapter.chapter}
                  <span className="ml-3 align-middle font-sans text-caption font-semibold text-fg-subtle">{demoChapter.version}</span>
                </h3>
                <p className="mb-4 mt-2 text-body-sm text-fg-subtle">Clique manda para o Preview · duplo clique ou Enter manda ao ar</p>
                <ol className="flex flex-col gap-3">
                  {demoChapter.verses.map((v, i) => {
                    const isProgram = i === program && mode === "content";
                    const isPreview = i === preview && !isProgram;
                    return (
                      <li
                        key={i}
                        onClick={() => setPreview(i)}
                        onDoubleClick={() => goLive(i)}
                        className={`relative grid cursor-pointer select-none grid-cols-[28px_1fr] gap-2.5 rounded-md py-2.5 pl-2 pr-4 transition-colors ${
                          isProgram
                            ? "bg-live-soft ring-2 ring-inset ring-live"
                            : isPreview
                              ? "bg-preview-soft ring-1 ring-inset ring-preview"
                              : "hover:bg-surface-hover"
                        }`}
                      >
                        <span className={`text-right text-caption font-semibold leading-[30px] tabular-nums ${isProgram ? "text-live" : isPreview ? "text-preview" : "text-fg-subtle"}`}>
                          {i + 1}
                        </span>
                        <span className="font-serif text-[18px] leading-[30px] text-fg">{v}</span>
                        {(isProgram || isPreview) && <span className="absolute -top-3 right-4">{isProgram ? <LiveBadge /> : <PreviewBadge />}</span>}
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Painel Projeção */}
              <div className="border-t border-border md:border-l md:border-t-0">
                <ProjectionPanel
                  theme={theme}
                  previewText={demoChapter.verses[preview]}
                  previewLabel={ref(preview + 1).toUpperCase()}
                  programText={program !== null ? demoChapter.verses[program] : undefined}
                  programLabel={liveRef}
                  programMode={mode}
                  index={preview}
                  total={N}
                  onGoLive={() => goLive()}
                  onPrev={() => setPreview((i) => Math.max(0, i - 1))}
                  onNext={() => setPreview((i) => Math.min(N - 1, i + 1))}
                  onBlack={() => toggle("black")}
                  onLogo={() => toggle("logo")}
                  onTheme={setTheme}
                />
              </div>
            </div>
          </div>
        </Reveal>

        {/* Tela 2 */}
        <Reveal className="mt-10 grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <div className="rounded-xl border border-border bg-surface-sunken p-2.5 shadow-lg">
              <div className="overflow-hidden rounded-md">
                <Tela2 mode={mode} theme={theme} text={liveText} reference={liveRef} churchName={name} showLogo />
              </div>
            </div>
            <p className="mt-2 text-center text-caption text-fg-subtle">Tela 2 · na TV, projetor ou telão</p>
          </div>

          <div>
            <h3 className="text-title-lg text-fg">Na TV, só o que você mandou.</h3>
            <p className="mt-2 text-body-lg text-fg-muted">
              A Tela 2 abre numa janela separada, em tela cheia no segundo monitor. Entre um conteúdo e outro, aperte
              L para mostrar a tela de espera com o nome da sua igreja.
            </p>
            <label className="mt-6 block text-label text-fg" htmlFor="demo-igreja">
              Escreva o nome da sua igreja
            </label>
            <input
              id="demo-igreja"
              value={church}
              onChange={(e) => setChurch(e.target.value.slice(0, 40))}
              placeholder="Ex.: Igreja Batista Central"
              className="mt-2 h-control-lg w-full rounded-md border border-border-strong bg-field px-4 text-body-lg text-fg outline-none placeholder:text-fg-subtle focus:border-brand"
            />
            <p className="mt-2 text-caption text-fg-subtle">Logo e nome da igreja na Tela 2: planos Videira e Cedro.</p>
            <BuyButton href="#planos" className="mt-6 w-full sm:w-auto">
              Quero isso na minha igreja
            </BuyButton>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
