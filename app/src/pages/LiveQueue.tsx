import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, CircleCheck, Clock, GalleryHorizontal, ListVideo, LucideIcon, Mic, Music, Pencil, Power, Search } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePresenterControls } from "../hooks/usePresenterControls";
import { getLiveQueue, setLiveQueue, updateLiveQueueIndex, clearLiveQueue, QueueItem } from "../lib/liveQueue";
import { resolveQueueItem, ResolvedQueueItem, ResolvedSlide } from "../lib/queueResolver";
import { ServiceItemType } from "../lib/serviceOrder";
import { addRecent } from "../lib/recent";
import { presentationBus } from "../lib/presentationBus";
import { HYMNS } from "../lib/hymns";
import { parseReference } from "../lib/search";
import { PresenterPanel, ProgramMode, PROJ_THEMES } from "../components/projection";
import { Button, cn, EmptyState, IconTile, Input, LiveBadge, PreviewBadge, Spinner } from "../components/ui";

const ITEM_ICON: Record<ServiceItemType, LucideIcon> = { hymn: Music, verse: BookOpen, presentation: GalleryHorizontal, message: Mic, other: ListVideo };
const TYPE_LABEL: Record<ServiceItemType, string> = { hymn: "Hino", verse: "Versículo", presentation: "Apresentação", message: "Mensagem", other: "Item" };

interface FlatSlot {
  itemIdx: number;
  slideIdx: number;
  slide: ResolvedSlide;
}

function formatElapsed(ms: number) {
  const s = Math.floor(ms / 1000);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

function SlideThumb({ slot, n, state, onClick, onDoubleClick }: { slot: FlatSlot; n: number; state: "live" | "preview" | null; onClick: () => void; onDoubleClick: () => void }) {
  const d = slot.slide.presentData;
  const t = PROJ_THEMES.dark;
  return (
    <button type="button" onClick={onClick} onDoubleClick={onDoubleClick} className="flex flex-col gap-2 p-0 border-0 bg-transparent text-left">
      <span
        className={cn(
          "w-full aspect-video rounded-sm grid place-items-center p-2 overflow-hidden",
          state === "live"
            ? "shadow-[0_0_0_2px_rgb(var(--bg)),0_0_0_4px_rgb(var(--live))]"
            : state === "preview"
              ? "shadow-[0_0_0_2px_rgb(var(--bg)),0_0_0_3px_rgb(var(--preview))]"
              : "ring-1 ring-border hover:ring-border-strong",
        )}
        style={{ background: d.background || t.bg }}
      >
        <span className="font-serif text-[12px] leading-[1.3] text-center line-clamp-4" style={{ color: d.titleColor || t.text }}>
          {d.title || slot.slide.text}
        </span>
      </span>
      <span className={cn("flex items-center gap-1.5 min-h-6 text-caption font-semibold", state === "live" ? "text-live" : state === "preview" ? "text-preview" : "text-fg-muted")}>
        <span className="font-mono">{String(n).padStart(2, "0")}</span>
        <span className="truncate">{slot.slide.label}</span>
        {state && <span className="ml-auto">{state === "live" ? <LiveBadge /> : <PreviewBadge />}</span>}
      </span>
    </button>
  );
}

export default function LiveQueue() {
  const navigate = useNavigate();
  const { books, currentVersion, profile, presentationActive, openPresentation, closePresentation, toggleFullscreen } = useApp();
  // Tema e fonte da Tela 2 (antes os controles daqui não faziam nada).
  const { panelProps: projection } = usePresenterControls();

  const [loading, setLoading] = useState(true);
  const [raw, setRaw] = useState<QueueItem[]>([]);
  const [items, setItems] = useState<ResolvedQueueItem[]>([]);
  const [previewFlatIdx, setPreviewFlatIdx] = useState(0);
  const [programFlatIdx, setProgramFlatIdx] = useState<number | null>(null);
  const [programMode, setProgramMode] = useState<ProgramMode>("content");
  const [addQuery, setAddQuery] = useState("");
  const [addError, setAddError] = useState("");
  const liveStartRef = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const queue = getLiveQueue();
    if (!queue || queue.items.length === 0) return setLoading(false);
    setRaw(queue.items);
    Promise.all(queue.items.map((i) => resolveQueueItem(i, { books, currentVersion }))).then((resolved) => {
      setItems(resolved);
      setPreviewFlatIdx(Math.max(0, queue.index));
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (programFlatIdx === null) return;
    if (liveStartRef.current === null) liveStartRef.current = Date.now();
    const iv = setInterval(() => setElapsed(Date.now() - (liveStartRef.current ?? Date.now())), 1000);
    return () => clearInterval(iv);
  }, [programFlatIdx]);

  const flat: FlatSlot[] = useMemo(() => items.flatMap((item, itemIdx) => item.slides.map((slide, slideIdx) => ({ itemIdx, slideIdx, slide }))), [items]);
  const firstFlatOf = (itemIdx: number) => flat.findIndex((s) => s.itemIdx === itemIdx);

  const clampedPreview = Math.min(previewFlatIdx, Math.max(0, flat.length - 1));
  const previewSlot = flat[clampedPreview];
  const programSlot = programFlatIdx !== null ? flat[programFlatIdx] : null;
  const currentItemIdx = previewSlot?.itemIdx ?? 0;
  const currentItem = items[currentItemIdx];
  const liveItemIdx = programSlot?.itemIdx ?? null;

  const setPreview = (i: number) => {
    setPreviewFlatIdx(i);
    updateLiveQueueIndex(i);
  };

  const goLive = (idx = clampedPreview) => {
    const slot = flat[idx];
    if (!slot) return;
    presentationBus.sendVerse(slot.slide.presentData);
    setProgramFlatIdx(idx);
    setProgramMode("content");
    const item = items[slot.itemIdx];
    if (item) {
      addRecent({
        id: `live-${slot.itemIdx}-${item.label}`,
        type: item.type === "hymn" ? "hymn" : item.type === "presentation" ? "presentation" : "verse",
        title: item.label,
        subtitle: "Fila ao vivo",
        href: "/live",
      });
    }
  };

  const previewPrev = () => clampedPreview > 0 && setPreview(clampedPreview - 1);
  const previewNext = () => clampedPreview < flat.length - 1 && setPreview(clampedPreview + 1);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        goLive();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        previewPrev();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        previewNext();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  // Setas apertadas na própria Tela 2 avançam o programa diretamente.
  useEffect(() => {
    return presentationBus.subscribe((msg) => {
      if (msg.type !== "verse-navigate") return;
      const base = programFlatIdx ?? clampedPreview;
      const idx = msg.dir === "next" ? Math.min(flat.length - 1, base + 1) : Math.max(0, base - 1);
      setPreview(idx);
      goLive(idx);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, programFlatIdx, clampedPreview]);

  /** Acrescenta à fila: número de hino ou referência bíblica. */
  const addToQueue = async () => {
    const q = addQuery.trim();
    if (!q) return;
    setAddError("");
    let item: QueueItem | null = null;
    const num = q.replace(/^(hino|harpa)\s*/i, "");
    const hymn = /^\d+$/.test(num) ? HYMNS.find((h) => h.number === parseInt(num, 10)) : undefined;
    if (hymn) item = { label: `${hymn.number} · ${hymn.title}`, type: "hymn", ref: { kind: "hymn", number: hymn.number } };
    else {
      const ref = parseReference(q, books);
      if (ref) item = { label: `${ref.book.name} ${ref.chapter}${ref.verse ? `:${ref.verse}` : ""}`, type: "verse", ref: { kind: "verse", bookOrderNum: ref.book.order_num, chapter: ref.chapter, verse: ref.verse } };
    }
    if (!item) return setAddError("Digite um número de hino ou uma referência (ex.: Jo 3:16).");
    const resolved = await resolveQueueItem(item, { books, currentVersion });
    const nextRaw = [...raw, item];
    setRaw(nextRaw);
    setItems((prev) => [...prev, resolved]);
    setLiveQueue(nextRaw, clampedPreview);
    setAddQuery("");
  };

  const endService = () => {
    if (!confirm("Encerrar o culto? A fila ao vivo será fechada.")) return;
    presentationBus.sendCommand({ type: "clear" });
    clearLiveQueue();
    navigate("/");
  };

  if (loading) return <Spinner label="Preparando a fila…" />;

  if (items.length === 0) {
    return (
      <div className="flex-1 grid place-items-center">
        <EmptyState
          icon={ListVideo}
          title="Nenhuma fila ativa"
          description='Monte a ordem do culto no Início e clique em "Montar fila ao vivo".'
          action={
            <Button variant="primary" onClick={() => navigate("/")}>
              Ir para o Início
            </Button>
          }
        />
      </div>
    );
  }

  const doneCount = liveItemIdx ?? 0;
  const currentSlots = flat.filter((s) => s.itemIdx === currentItemIdx);
  const posInItem = previewSlot ? previewSlot.slideIdx + 1 : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="h-16 shrink-0 flex items-center gap-4 px-6 border-b border-border bg-bg">
        <div className="flex flex-col">
          <h1 className="m-0 text-title text-fg">Fila do culto</h1>
          <span className="text-body-sm text-fg-muted">{profile?.church_name || "Culto"} · {items.length} itens</span>
        </div>
        <span className="flex-1" />
        <span className="inline-flex items-center gap-2 h-control-md px-3.5 rounded-md bg-surface-raised border border-border text-fg">
          <Clock size={18} className="text-fg-muted" />
          <span className="font-mono text-title font-medium">{formatElapsed(elapsed)}</span>
          <span className="text-caption text-fg-muted">no culto</span>
        </span>
        <Button variant="danger-outline" icon={Power} onClick={endService}>
          Encerrar culto
        </Button>
      </div>

      <div className="flex-1 min-h-0 flex">
        <section aria-label="Itens do culto" className="w-[320px] shrink-0 border-r border-border bg-surface px-3 py-4 flex flex-col gap-3 min-h-0">
          <div className="mx-1">
            <Input
              icon={Search}
              inputSize="lg"
              aria-label="Adicionar à fila"
              placeholder="O que vamos apresentar?"
              value={addQuery}
              onChange={(e) => (setAddQuery(e.target.value), setAddError(""))}
              onKeyDown={(e) => e.key === "Enter" && addToQueue()}
              className="[&_span]:text-brand"
            />
            {addError && <p className="m-0 mt-1.5 text-caption text-danger">{addError}</p>}
          </div>
          <div className="flex items-center px-2">
            <h2 className="m-0 overline">Ordem · {items.length} itens</h2>
            <span className="flex-1" />
            <span className="text-caption font-medium text-fg-muted">{doneCount} concluídos</span>
          </div>
          <ol className="list-none m-0 p-0 flex flex-col gap-1 overflow-y-auto">
            {items.map((item, idx) => {
              const done = liveItemIdx !== null && idx < liveItemIdx;
              const live = idx === liveItemIdx && presentationActive;
              const next = liveItemIdx !== null && idx === liveItemIdx + 1;
              const selected = idx === currentItemIdx && !live;
              const Icon = ITEM_ICON[item.type];
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      const f = firstFlatOf(idx);
                      if (f >= 0) setPreview(f + item.startIndex);
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 min-h-14 py-1.5 pl-2 pr-3 rounded-md text-left",
                      live ? "bg-live-soft ring-2 ring-inset ring-live" : selected ? "bg-preview-soft ring-1 ring-inset ring-preview" : "hover:bg-surface-hover",
                    )}
                  >
                    <span className="w-6 grid place-items-center">
                      {done ? <CircleCheck size={18} className="text-success" /> : <span className="font-mono text-body-sm text-fg-subtle">{idx + 1}</span>}
                    </span>
                    <IconTile icon={Icon} tone="sunken" size={32} />
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className={cn("text-label truncate", done ? "text-fg-muted" : "text-fg")}>{item.label}</span>
                      <span className="text-caption text-fg-muted truncate">
                        {TYPE_LABEL[item.type]} · {live && programSlot ? `slide ${programSlot.slideIdx + 1} de ${item.slides.length}` : `${item.slides.length} slides`}
                      </span>
                    </span>
                    {live ? <LiveBadge /> : next ? <span className="text-caption font-semibold text-fg-subtle">A seguir</span> : null}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-label="Slides do item atual" className="flex-1 min-w-0 px-6 py-5 flex flex-col gap-4 overflow-y-auto">
          {currentItem && (
            <>
              <div className="flex items-center gap-3">
                <IconTile icon={ITEM_ICON[currentItem.type]} tone={currentItemIdx === liveItemIdx ? "danger" : "brand"} />
                <div className="flex-1 min-w-0 flex flex-col">
                  <h2 className="m-0 text-[18px] leading-6 font-semibold text-fg truncate">{currentItem.label}</h2>
                  <span className="text-body-sm text-fg-muted">
                    {TYPE_LABEL[currentItem.type]} · {currentItem.slides.length} slides
                  </span>
                </div>
                {raw[currentItemIdx]?.ref.kind === "presentation" && (
                  <Button
                    variant="ghost"
                    icon={Pencil}
                    onClick={() => {
                      const r = raw[currentItemIdx].ref;
                      if (r.kind === "presentation") navigate(`/folders/${r.folderId}/presentations/${r.presentationId}/edit`);
                    }}
                  >
                    Editar
                  </Button>
                )}
              </div>
              {currentSlots.length === 0 ? (
                <EmptyState icon={GalleryHorizontal} title="Este item não tem slides" />
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
                  {currentSlots.map((slot) => {
                    const flatIdx = flat.indexOf(slot);
                    const state = flatIdx === programFlatIdx && presentationActive && programMode === "content" ? "live" : flatIdx === clampedPreview ? "preview" : null;
                    return <SlideThumb key={slot.slide.id + flatIdx} slot={slot} n={slot.slideIdx + 1} state={state} onClick={() => setPreview(flatIdx)} onDoubleClick={() => goLive(flatIdx)} />;
                  })}
                </div>
              )}
            </>
          )}
        </section>

        <PresenterPanel
          width={420}
          compactControls
          previewLabel={previewSlot?.slide.presentData.reference?.toUpperCase()}
          previewText={previewSlot?.slide.presentData.title || previewSlot?.slide.text}
          programLabel={programSlot?.slide.presentData.reference?.toUpperCase()}
          programText={programSlot ? programSlot.slide.presentData.title || programSlot.slide.text : undefined}
          programMode={programMode}
          isLive={programSlot !== null}
          previewIndex={posInItem - 1}
          total={currentItem?.slides.length ?? 0}
          canPrev={clampedPreview > 0}
          canNext={clampedPreview < flat.length - 1}
          presentationActive={presentationActive}
          onOpenPresentation={() => (presentationActive ? closePresentation() : openPresentation())}
          onPrev={previewPrev}
          onNext={previewNext}
          onGoLive={() => goLive()}
          onClear={() => (presentationBus.sendCommand({ type: "clear" }), setProgramMode("logo"))}
          onBlack={() => (presentationBus.sendCommand({ type: "black" }), setProgramMode("black"))}
          fontSize={projection.fontSize}
          onFontSizeChange={projection.onFontSizeChange}
          theme={projection.theme}
          onThemeChange={projection.onThemeChange}
          onToggleFullscreen={toggleFullscreen}
        />
      </div>
    </div>
  );
}
