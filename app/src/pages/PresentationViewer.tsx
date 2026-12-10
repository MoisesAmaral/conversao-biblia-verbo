import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, GalleryHorizontalEnd } from "lucide-react";
import { Folder, getFolders } from "../lib/folders";
import { Slide } from "../types";
import { PresenterPanel, PROJ_THEMES } from "../components/projection";
import { usePresentableList } from "../hooks/usePresentableList";
import { usePresenterControls } from "../hooks/usePresenterControls";
import { addRecent } from "../lib/recent";
import { presentationBus } from "../lib/presentationBus";
import { Button, cn, EmptyState, LiveBadge, PreviewBadge, Spinner } from "../components/ui";

export default function PresentationViewer() {
  const { folderId, presentationId } = useParams<{ folderId: string; presentationId: string }>();
  const navigate = useNavigate();
  const { panelProps, setProgramMode } = usePresenterControls();

  const [folder, setFolder] = useState<Folder | null>(null);
  const [presName, setPresName] = useState("");
  const [slides, setSlides] = useState<Slide[]>([]);
  const [loading, setLoading] = useState(true);

  const { previewIdx, programIdx, isLive, setPreview, goLive, previewPrev, previewNext } = usePresentableList(slides, (slide) => ({
    text: slide.text,
    reference: slide.label || `Slide ${slides.indexOf(slide) + 1}`,
    bookName: "",
    chapter: 0,
    verseNumber: 0,
    title: slide.title,
    background: slide.style?.background,
    titleColor: slide.style?.titleColor,
    align: slide.style?.align,
  }));

  useEffect(() => {
    (async () => {
      if (!folderId || !presentationId) return;
      setLoading(true);
      const folders = await getFolders();
      const f = folders.find((f) => f.id === folderId);
      const pres = f?.presentations.find((p) => p.id === presentationId);
      if (f && pres) {
        setFolder(f);
        setPresName(pres.name);
        setSlides(pres.slides);
        addRecent({
          id: `pres-${pres.id}`,
          type: "presentation",
          title: pres.name,
          subtitle: f.name,
          href: `/folders/${f.id}/presentations/${pres.id}/present`,
        });
      }
      setLoading(false);
    })();
  }, [folderId, presentationId]);

  const handleGoLive = () => {
    goLive();
    setProgramMode("content");
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        handleGoLive();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        if (isLive) presentationBus.requestNavigate("next");
        else previewNext();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        if (isLive) presentationBus.requestNavigate("prev");
        else previewPrev();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  if (loading) return <div className="flex-1 grid place-items-center"><Spinner /></div>;
  if (!folder)
    return (
      <div className="flex-1 grid place-items-center">
        <EmptyState
          icon={GalleryHorizontalEnd}
          title="Apresentação não encontrada"
          action={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>Voltar</Button>}
        />
      </div>
    );

  const previewSlide = slides[previewIdx];
  const programSlide = programIdx !== null ? slides[programIdx] : null;
  const t = PROJ_THEMES.dark;

  return (
    <div className="flex-1 min-h-0 flex">
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="h-16 shrink-0 flex items-center gap-3 px-6 border-b border-border bg-surface">
          <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>
            Voltar
          </Button>
          <div className="min-w-0 flex-1">
            <p className="m-0 overline truncate">{folder.name}</p>
            <h1 className="m-0 text-title-sm text-fg truncate">{presName}</h1>
          </div>
          <span className="text-caption text-fg-subtle">{slides.length > 0 ? `${previewIdx + 1} de ${slides.length}` : "Nenhum slide"}</span>
          <Button variant="secondary" size="sm" icon={Pencil} onClick={() => navigate(`/folders/${folderId}/presentations/${presentationId}/edit`)}>
            Editar
          </Button>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto p-6">
          {slides.length === 0 ? (
            <EmptyState icon={GalleryHorizontalEnd} title="Nenhum slide nesta apresentação" description="Abra o editor para adicionar slides." />
          ) : (
            <>
              <p className="m-0 mb-4 text-body-sm text-fg-subtle">Clique manda para o Preview · duplo clique ou Espaço manda ao ar</p>
              <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
                {slides.map((slide, idx) => {
                  const live = idx === programIdx && panelProps.presentationActive && panelProps.programMode === "content";
                  const preview = idx === previewIdx && !live;
                  const state = live ? "live" : preview ? "preview" : null;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setPreview(idx)}
                      onDoubleClick={handleGoLive}
                      className="flex flex-col gap-2 p-0 border-0 bg-transparent text-left"
                    >
                      <span
                        className={cn(
                          "w-full aspect-video rounded-sm grid place-items-center p-3 overflow-hidden",
                          state === "live"
                            ? "shadow-[0_0_0_2px_rgb(var(--bg)),0_0_0_4px_rgb(var(--live))]"
                            : state === "preview"
                              ? "shadow-[0_0_0_2px_rgb(var(--bg)),0_0_0_3px_rgb(var(--preview))]"
                              : "ring-1 ring-border hover:ring-border-strong",
                        )}
                        style={{ background: slide.style?.background || t.bg }}
                      >
                        <span className="font-serif text-[13px] leading-[1.35] text-center line-clamp-4" style={{ color: slide.style?.titleColor || t.text }}>
                          {slide.title || slide.text}
                        </span>
                      </span>
                      <span className={cn("flex items-center gap-1.5 min-h-6 text-caption font-semibold", state === "live" ? "text-live" : state === "preview" ? "text-preview" : "text-fg-muted")}>
                        <span className="font-mono">{String(idx + 1).padStart(2, "0")}</span>
                        <span className="truncate">{slide.label}</span>
                        {state && <span className="ml-auto">{state === "live" ? <LiveBadge /> : <PreviewBadge />}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <PresenterPanel
        {...panelProps}
        previewLabel={previewSlide ? previewSlide.label || `Slide ${previewIdx + 1}` : undefined}
        previewText={previewSlide?.text}
        programLabel={programSlide ? programSlide.label || `Slide ${(programIdx ?? 0) + 1}` : undefined}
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
