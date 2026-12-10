import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Music, Search } from "lucide-react";
import { HYMNS, getHymnSlides, searchHymns, Hymn } from "../lib/hymns";
import { setLastHymn } from "../lib/lastHymn";
import { PresenterPanel } from "../components/projection";
import { usePresentableList } from "../hooks/usePresentableList";
import { usePresenterControls } from "../hooks/usePresenterControls";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { addRecent } from "../lib/recent";
import { Slide } from "../types";
import { cn, EmptyState, Input, LiveBadge, PreviewBadge } from "../components/ui";

export default function HymnDetail() {
  const { number } = useParams<{ number: string }>();
  const navigate = useNavigate();
  const { panelProps, setProgramMode } = usePresenterControls();

  const [hymn, setHymn] = useState<Hymn | null>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [rawQuery, setRawQuery] = useState("");
  const query = useDebouncedValue(rawQuery, 250);
  const hymnNum = parseInt(number || "0", 10);

  useEffect(() => {
    const found = HYMNS.find((h) => h.number === hymnNum);
    setHymn(found ?? null);
    setSlides(found ? getHymnSlides(found) : []);
    if (found) {
      setLastHymn(found.number);
      addRecent({ id: `hymn-${found.number}`, type: "hymn", title: `${found.number} · ${found.title}`, subtitle: "Harpa Cristã", href: `/hymns/${found.number}` });
    }
  }, [hymnNum]);

  const { previewIdx, programIdx, isLive, setPreview, goLive, previewPrev, previewNext, reset } = usePresentableList(slides, (slide) => ({
    text: slide.text,
    reference: slide.label ? `${hymn?.number} · ${slide.label}` : `Hino ${hymn?.number}`,
    bookName: hymn?.title || "",
    chapter: 0,
    verseNumber: 0,
  }));

  useEffect(() => reset(), [hymnNum, reset]);
  const handleGoLive = () => {
    goLive();
    setProgramMode("content");
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" || e.key === "Enter") (e.preventDefault(), handleGoLive());
      else if (e.key === "ArrowDown" || e.key === "ArrowRight") (e.preventDefault(), previewNext());
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") (e.preventDefault(), previewPrev());
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const results = useMemo(() => (query.trim() ? searchHymns(query) : HYMNS), [query]);
  const previewSlide = slides[previewIdx];
  const programSlide = programIdx !== null ? slides[programIdx] : null;

  return (
    <div className="flex-1 min-h-0 flex">
      <section aria-label="Hinos" className="w-[300px] shrink-0 bg-surface border-r border-border flex flex-col min-h-0">
        <div className="p-3 border-b border-border flex flex-col gap-2">
          <Input icon={Search} aria-label="Buscar hino" placeholder="Número, título ou trecho" value={rawQuery} onChange={(e) => setRawQuery(e.target.value)} />
          <p className="m-0 px-1 text-caption text-fg-muted">{query.trim() ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"}` : `${HYMNS.length} hinos`}</p>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="text-center py-6 text-body-sm text-fg-muted">Nenhum hino encontrado.</p>
          ) : (
            results.map((h) => (
              <button
                key={h.number}
                type="button"
                onClick={() => navigate(`/hymns/${h.number}`)}
                aria-current={h.number === hymnNum ? "page" : undefined}
                className={cn("w-full flex items-center gap-2.5 h-10 px-2.5 rounded-sm text-left", h.number === hymnNum ? "bg-brand-soft text-brand" : "text-fg hover:bg-surface-hover")}
              >
                <span className={cn("w-8 shrink-0 text-right font-mono text-body-sm", h.number === hymnNum ? "font-semibold" : "text-fg-subtle")}>{h.number}</span>
                <span className={cn("text-body-sm truncate", h.number === hymnNum ? "font-semibold" : "font-medium")}>{h.title}</span>
              </button>
            ))
          )}
        </div>
      </section>

      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        {!hymn ? (
          <div className="flex-1 grid place-items-center">
            <EmptyState icon={Music} title="Hino não encontrado" description="Escolha um hino na lista." />
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-7 pb-16">
            <div className="max-w-[760px] mx-auto">
              <p className="m-0 overline">Harpa Cristã · hino {hymn.number}</p>
              <h1 className="m-0 mt-0.5 mb-1 font-serif font-medium text-[36px] leading-[44px] text-fg">{hymn.title}</h1>
              <p className="m-0 mb-5 text-body-sm text-fg-subtle">
                {slides.length} slides · clique manda para o Preview · duplo clique ou Enter manda ao ar
              </p>
              <ol className="list-none m-0 p-0 flex flex-col gap-3.5">
                {slides.map((slide, idx) => {
                  const isProgram = idx === programIdx && panelProps.presentationActive && panelProps.programMode === "content";
                  const isPreview = idx === previewIdx && !isProgram;
                  const chorus = slide.label === "Coro";
                  return (
                    <li
                      key={slide.id}
                      onClick={() => setPreview(idx)}
                      onDoubleClick={handleGoLive}
                      className={cn(
                        "relative py-3 px-4 rounded-md cursor-pointer select-none",
                        isProgram ? "bg-live-soft ring-2 ring-inset ring-live" : isPreview ? "bg-preview-soft ring-1 ring-inset ring-preview" : "hover:bg-surface-hover",
                        chorus && !isProgram && !isPreview && "border-l-0 bg-surface-sunken/60",
                      )}
                    >
                      <span className={cn("block mb-1 overline", isProgram ? "text-live" : isPreview ? "text-preview" : chorus ? "text-accent" : "")}>{slide.label}</span>
                      <span className={cn("block font-serif text-scripture text-fg whitespace-pre-line", chorus && "italic")}>{slide.text}</span>
                      {(isProgram || isPreview) && <span className="absolute -top-3 right-4">{isProgram ? <LiveBadge /> : <PreviewBadge />}</span>}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        )}
      </div>

      <PresenterPanel
        {...panelProps}
        previewLabel={previewSlide ? (previewSlide.label ? `${hymn?.number} · ${previewSlide.label}` : `Hino ${hymn?.number}`).toUpperCase() : undefined}
        previewText={previewSlide?.text}
        programLabel={programSlide ? (programSlide.label ? `${hymn?.number} · ${programSlide.label}` : `Hino ${hymn?.number}`).toUpperCase() : undefined}
        programText={programSlide?.text}
        isLive={isLive}
        previewIndex={previewIdx}
        total={slides.length}
        onPrev={previewPrev}
        onNext={previewNext}
        onGoLive={handleGoLive}
      />
    </div>
  );
}
