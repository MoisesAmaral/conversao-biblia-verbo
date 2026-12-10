import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useApp } from "../context/AppContext";
import { fetchVerses, Verse, BibleBook } from "../lib/bible";
import { parseReference } from "../lib/search";
import { PresenterPanel, ProgramMode, ProjectionTheme } from "../components/projection";
import { usePresentableList } from "../hooks/usePresentableList";
import { addRecent } from "../lib/recent";
import { presentationBus } from "../lib/presentationBus";
import { cn, EmptyState, IconButton, Input, LiveBadge, PreviewBadge, Spinner } from "../components/ui";

const LAST_CHAPTER_KEY = "lastChapter";
const READING_KEY = "readingFontSize";

/** Popover de livro + capítulo, aberto pelo nome do livro no caminho. */
function BookPicker({ books, current, chapter, onPick, onClose }: { books: BibleBook[]; current?: BibleBook; chapter: number; onPick: (book: number, ch: number) => void; onClose: () => void }) {
  const [book, setBook] = useState<BibleBook | undefined>(current);
  const [filter, setFilter] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const list = books.filter((b) => !filter || norm(b.name).includes(norm(filter)));

  return (
    <div ref={ref} className="absolute left-0 top-full mt-2 z-50 w-[560px] max-h-[480px] flex bg-surface-overlay border border-border rounded-lg shadow-lg overflow-hidden">
      <div className="w-[240px] border-r border-border flex flex-col min-h-0">
        <div className="p-2 border-b border-border">
          <Input icon={Search} autoFocus aria-label="Filtrar livros" placeholder="Livro…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </div>
        <div className="flex-1 overflow-y-auto p-1.5">
          {(["OT", "NT"] as const).map((t) => {
            const items = list.filter((b) => b.testament === t);
            if (items.length === 0) return null;
            return (
              <div key={t} className="mb-2">
                <div className="overline px-2 py-1">{t === "OT" ? "Antigo Testamento" : "Novo Testamento"}</div>
                {items.map((b) => (
                  <button
                    key={b.order_num}
                    type="button"
                    onClick={() => setBook(b)}
                    className={cn("w-full text-left h-9 px-2 rounded-sm text-body-sm", book?.order_num === b.order_num ? "bg-brand-soft text-brand font-semibold" : "text-fg hover:bg-surface-hover")}
                  >
                    {b.name}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex-1 p-3 overflow-y-auto">
        <div className="overline mb-2">{book ? `${book.name} · capítulo` : "Escolha um livro"}</div>
        {book && (
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: book.chapters_count }, (_, i) => i + 1).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => onPick(book.order_num, ch)}
                className={cn(
                  "h-9 rounded-sm font-mono text-body-sm",
                  book.order_num === current?.order_num && ch === chapter ? "bg-brand text-brand-contrast" : "bg-surface-sunken text-fg hover:bg-surface-hover",
                )}
              >
                {ch}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chapter() {
  const { bookId, chapter } = useParams<{ bookId: string; chapter: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { books, versions, currentVersion, setVersion, profile, plan, presentationActive, openPresentation: openWindow, closePresentation, toggleFullscreen } = useApp();

  const bookOrderNum = Number(bookId);
  const chapterNum = Number(chapter);
  const book = books.find((b) => b.order_num === bookOrderNum);

  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem(READING_KEY)) || 18);
  const [presFontSize, setPresFontSize] = useState(profile?.default_font_size ?? 72);
  const [presTheme, setPresTheme] = useState<ProjectionTheme>(() => {
    const t = (profile?.default_theme as ProjectionTheme) ?? "dark";
    return plan.themes.includes(t) ? t : "dark";
  });
  const [programMode, setProgramMode] = useState<ProgramMode>("content");
  const [refQuery, setRefQuery] = useState("");
  const [refError, setRefError] = useState(false);
  const [picker, setPicker] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const toPresentData = (verse: Verse) => ({
    text: verse.text,
    reference: `${book?.name ?? ""} ${chapterNum}:${verse.number}`,
    bookName: book?.name ?? "",
    chapter: chapterNum,
    verseNumber: verse.number,
  });

  const { previewIdx, programIdx, isLive, setPreview, goLive, previewPrev, previewNext, reset } = usePresentableList(verses, toPresentData);

  useEffect(() => {
    if (!currentVersion) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setVerses([]);
    reset();
    fetchVerses(bookOrderNum, chapterNum, currentVersion.id).then((vs) => {
      if (requestIdRef.current !== requestId) return;
      setVerses(vs);
      setLoading(false);
    });
    scrollRef.current?.scrollTo({ top: 0 });
    if (!Number.isNaN(bookOrderNum) && !Number.isNaN(chapterNum)) {
      localStorage.setItem(LAST_CHAPTER_KEY, JSON.stringify({ book: bookOrderNum, chapter: chapterNum }));
    }
  }, [bookOrderNum, chapterNum, currentVersion, reset]);

  useEffect(() => {
    const verseParam = searchParams.get("verse");
    if (!verseParam || verses.length === 0) return;
    const target = parseInt(verseParam, 10);
    const idx = verses.findIndex((v) => v.number === target);
    if (idx >= 0) {
      setPreview(idx);
      setTimeout(() => document.getElementById(`verse-${target}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verses]);

  useEffect(() => localStorage.setItem(READING_KEY, String(fontSize)), [fontSize]);

  const handleGoLive = () => {
    goLive();
    setProgramMode("content");
    const verse = verses[previewIdx];
    if (verse && book) {
      addRecent({
        id: `verse-${book.order_num}-${chapterNum}`,
        type: "verse",
        title: `${book.name} ${chapterNum}`,
        subtitle: `Bíblia · ${currentVersion?.abbreviation ?? ""}`,
        href: `/chapter/${book.order_num}/${chapterNum}?verse=${verse.number}`,
      });
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        handleGoLive();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        previewNext();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        previewPrev();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  // Mantém o versículo em preview visível ao navegar pelo teclado.
  useEffect(() => {
    const v = verses[previewIdx];
    if (v) document.getElementById(`verse-${v.number}`)?.scrollIntoView({ block: "nearest" });
  }, [previewIdx, verses]);

  const send = presentationBus.sendCommand.bind(presentationBus);
  const togglePresentation = () => (presentationActive ? closePresentation() : openWindow());

  const goRef = () => {
    const ref = parseReference(refQuery, books);
    if (!ref) return setRefError(true);
    navigate(`/chapter/${ref.book.order_num}/${ref.chapter}${ref.verse ? `?verse=${ref.verse}` : ""}`);
    setRefQuery("");
    setRefError(false);
  };

  // Capítulo anterior/próximo atravessa livros (Gênesis 50 → Êxodo 1).
  const step = (dir: -1 | 1) => {
    if (!book) return;
    if (dir === 1 && chapterNum < book.chapters_count) return navigate(`/chapter/${bookOrderNum}/${chapterNum + 1}`);
    if (dir === -1 && chapterNum > 1) return navigate(`/chapter/${bookOrderNum}/${chapterNum - 1}`);
    const other = books.find((b) => b.order_num === bookOrderNum + dir);
    if (other) navigate(`/chapter/${other.order_num}/${dir === 1 ? 1 : other.chapters_count}`);
  };

  const previewVerse = verses[previewIdx];
  const programVerse = programIdx !== null ? verses[programIdx] : null;

  return (
    <div className="flex-1 min-h-0 flex">
      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <div className="flex flex-wrap items-center gap-3 px-8 py-4 border-b border-border bg-bg">
          <nav aria-label="Navegação" className="relative flex items-center gap-1 text-label font-medium text-fg-muted">
            <a href="/bible" onClick={(e) => (e.preventDefault(), navigate("/bible"))} className="text-fg-muted no-underline hover:text-fg">
              Bíblia
            </a>
            <ChevronRight size={16} />
            <button type="button" onClick={() => setPicker((v) => !v)} aria-expanded={picker} className="inline-flex items-center gap-1 rounded-sm px-1 -mx-1 text-fg-muted hover:text-fg hover:bg-surface-hover">
              {book?.name ?? "Livro"}
              <ChevronDown size={14} />
            </button>
            {picker && (
              <BookPicker
                books={books}
                current={book}
                chapter={chapterNum}
                onClose={() => setPicker(false)}
                onPick={(b, ch) => {
                  setPicker(false);
                  navigate(`/chapter/${b}/${ch}`);
                }}
              />
            )}
          </nav>
          <span className="flex-1" />
          <Input
            className={cn("w-[220px]", refError && "[&_input]:border-danger")}
            icon={Search}
            aria-label="Ir para referência"
            placeholder="Jo 3:16"
            value={refQuery}
            onChange={(e) => {
              setRefQuery(e.target.value);
              setRefError(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && goRef()}
          />
          {versions.length > 0 && (
            <label className="relative h-control-md inline-flex items-center rounded-md border border-border-strong bg-field text-fg hover:bg-surface-hover">
              <span className="sr-only">Versão</span>
              <select
                value={currentVersion?.id ?? ""}
                onChange={(e) => {
                  const v = versions.find((x) => x.id === e.target.value);
                  if (v) setVersion(v);
                }}
                className="appearance-none bg-transparent border-0 h-full pl-3 pr-8 text-label cursor-pointer outline-none"
              >
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.abbreviation}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-2.5 pointer-events-none" />
            </label>
          )}
          <div role="group" aria-label="Tamanho da leitura" title="Tamanho da leitura (não afeta a Tela 2)" className="inline-flex items-center border border-border-strong rounded-md bg-field">
            <button type="button" aria-label="Diminuir leitura" onClick={() => setFontSize((s) => Math.max(14, s - 1))} className="w-10 h-[38px] font-serif font-semibold text-[13px] text-fg-muted hover:text-fg">
              A−
            </button>
            <span className="px-1.5 font-mono text-caption text-fg-muted">{fontSize}</span>
            <button type="button" aria-label="Aumentar leitura" onClick={() => setFontSize((s) => Math.min(32, s + 1))} className="w-10 h-[38px] font-serif font-semibold text-[17px] text-fg hover:text-brand">
              A+
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-8 pt-7 pb-16">
          <div className="max-w-[760px] mx-auto">
            <div className="flex items-end gap-4 mb-5">
              <div className="flex-1">
                <p className="m-0 overline">{book?.testament === "NT" ? "Novo Testamento" : "Antigo Testamento"}</p>
                <h1 className="m-0 mt-0.5 font-serif font-medium text-[40px] leading-[48px] text-fg">
                  {book?.name} {chapterNum}
                </h1>
              </div>
              <IconButton icon={ChevronLeft} label="Capítulo anterior" onClick={() => step(-1)} disabled={bookOrderNum <= 1 && chapterNum <= 1} />
              <IconButton icon={ChevronRight} label="Próximo capítulo" onClick={() => step(1)} disabled={!!book && bookOrderNum >= books.length && chapterNum >= book.chapters_count} />
            </div>
            <p className="m-0 mb-4 text-body-sm text-fg-subtle">Clique manda para o Preview · duplo clique ou Enter manda ao ar</p>

            {loading && <Spinner label="Carregando versículos…" />}
            {!loading && verses.length === 0 && <EmptyState icon={BookOpen} title="Versículos não encontrados" description="Esta versão não tem este capítulo. Tente outra versão." />}

            <ol className="list-none m-0 p-0 flex flex-col gap-3.5">
              {verses.map((verse, idx) => {
                const isProgram = idx === programIdx && presentationActive && programMode === "content";
                const isPreview = idx === previewIdx && !isProgram;
                return (
                  <li
                    key={`${bookOrderNum}-${chapterNum}-${verse.number}`}
                    id={`verse-${verse.number}`}
                    onClick={() => setPreview(idx)}
                    // O duplo clique chega depois de dois cliques: o preview já é este versículo.
                    onDoubleClick={handleGoLive}
                    className={cn(
                      "relative grid grid-cols-[32px_1fr] gap-2.5 py-2.5 pl-2 pr-4 rounded-md cursor-pointer select-none transition-colors",
                      isProgram && "bg-live-soft ring-2 ring-inset ring-live",
                      isPreview && "bg-preview-soft ring-1 ring-inset ring-preview",
                      !isProgram && !isPreview && "hover:bg-surface-hover",
                    )}
                  >
                    <span className={cn("text-right text-caption font-semibold tabular-nums", isProgram ? "text-live" : isPreview ? "text-preview" : "text-fg-subtle")} style={{ lineHeight: `${Math.round(fontSize * 1.66)}px` }}>
                      {verse.number}
                    </span>
                    <span className="font-serif text-fg" style={{ fontSize, lineHeight: `${Math.round(fontSize * 1.66)}px` }}>
                      {verse.text}
                    </span>
                    {(isProgram || isPreview) && <span className="absolute -top-3 right-4">{isProgram ? <LiveBadge /> : <PreviewBadge />}</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <PresenterPanel
        previewLabel={previewVerse ? `${book?.name} ${chapterNum}:${previewVerse.number}` : undefined}
        previewText={previewVerse?.text}
        programLabel={programVerse ? `${book?.name} ${chapterNum}:${programVerse.number}` : undefined}
        programText={programVerse?.text}
        isLive={isLive}
        previewIndex={previewIdx}
        total={verses.length}
        presentationActive={presentationActive}
        onOpenPresentation={togglePresentation}
        onPrev={previewPrev}
        onNext={previewNext}
        onGoLive={handleGoLive}
        onClear={() => (send({ type: "clear" }), setProgramMode("logo"))}
        onBlack={() => (send({ type: "black" }), setProgramMode("black"))}
        programMode={programMode}
        fontSize={presFontSize}
        onFontSizeChange={(s) => (setPresFontSize(s), send({ type: "fontSize", value: s }))}
        theme={presTheme}
        onThemeChange={(t) => (setPresTheme(t), send({ type: "theme", value: t }))}
        onToggleFullscreen={toggleFullscreen}
      />
    </div>
  );
}
