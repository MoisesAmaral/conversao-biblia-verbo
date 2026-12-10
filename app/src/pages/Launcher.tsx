import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, BookOpen, Music } from "lucide-react";
import { Card, cn, IconTile, Kbd, Notice } from "../components/ui";
import { PresenterPanel } from "../components/projection";
import { usePresenterControls } from "../hooks/usePresenterControls";
import { useApp } from "../context/AppContext";
import { parseReference } from "../lib/search";
import { fetchVerses } from "../lib/bible";
import { HYMNS, getHymnSlides, searchHymns } from "../lib/hymns";
import { getBibleEntryPath } from "../lib/lastChapter";
import { getHymnEntryPath } from "../lib/lastHymn";
import { addRecent } from "../lib/recent";
import { presentationBus } from "../lib/presentationBus";

type DetectedType = "reference" | "word" | "hymn" | "slide" | null;

interface PresentableItem {
  text: string;
  reference: string;
  bookName: string;
  chapter: number;
  verseNumber: number;
}

export default function Launcher() {
  const navigate = useNavigate();
  const { books, currentVersion } = useApp();
  const { panelProps, setProgramMode } = usePresenterControls();

  const [query, setQuery] = useState("");
  const [detected, setDetected] = useState<DetectedType>(null);
  const [preview, setPreview] = useState<PresentableItem | null>(null);
  const [program, setProgram] = useState<PresentableItem | null>(null);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setError("");
    setSearching(true);

    try {
      const ref = parseReference(q, books);
      if (ref && currentVersion) {
        const verses = await fetchVerses(ref.book.order_num, ref.chapter, currentVersion.id);
        const verse = ref.verse ? verses.find((v) => v.number === ref.verse) : verses[0];
        if (verse) {
          setDetected("reference");
          setPreview({ text: verse.text, reference: `${ref.book.name} ${ref.chapter}:${verse.number}`, bookName: ref.book.name, chapter: ref.chapter, verseNumber: verse.number });
          setSearching(false);
          return;
        }
      }

      if (/^\d+$/.test(q)) {
        const hymn = HYMNS.find((h) => h.number === parseInt(q, 10));
        if (hymn) {
          const first = getHymnSlides(hymn)[0];
          if (first) {
            setDetected("hymn");
            setPreview({ text: first.text, reference: first.label || `Hino ${hymn.number}`, bookName: hymn.title, chapter: 0, verseNumber: 0 });
            setSearching(false);
            return;
          }
        }
      }

      const hymnResults = searchHymns(q);
      if (hymnResults.length > 0) {
        const hymn = hymnResults[0];
        const first = getHymnSlides(hymn)[0];
        if (first) {
          setDetected("hymn");
          setPreview({ text: first.text, reference: first.label || `Hino ${hymn.number}`, bookName: hymn.title, chapter: 0, verseNumber: 0 });
          setSearching(false);
          return;
        }
      }

      setPreview(null);
      setDetected(null);
      setError("Nada encontrado. Tente uma referência (João 3:16) ou número de hino.");
    } finally {
      setSearching(false);
    }
  };

  const goLive = () => {
    if (!preview) return;
    presentationBus.sendVerse(preview);
    setProgram(preview);
    setProgramMode("content");
    addRecent({ id: `launcher-${Date.now()}`, type: detected === "hymn" ? "hymn" : "verse", title: preview.reference, subtitle: "Início rápido", href: "/launcher" });
  };

  const SCOPE_CHIPS: { key: DetectedType; label: string }[] = [
    // O Início rápido entende referência e hino; busca por palavra fica em Bíblia → Buscar.
    { key: "reference", label: "Referência" },
    { key: "hymn", label: "Hino" },
  ];

  const shortcuts = [
    { label: "Bíblia", icon: BookOpen, onClick: () => navigate(getBibleEntryPath(books.length > 0)) },
    { label: "Harpa", icon: Music, onClick: () => navigate(getHymnEntryPath()) },
  ];

  return (
    <div className="flex-1 min-h-0 flex">
      <div className="flex-1 min-w-0 min-h-0 overflow-y-auto px-12">
        <div className="min-h-full flex flex-col justify-center gap-6 max-w-xl mx-auto w-full py-10">
          <div>
            <p className="m-0 mb-1 overline">Início rápido</p>
            <h1 className="m-0 mb-1.5 text-display text-fg">O que vamos apresentar?</h1>
            <p className="m-0 text-body text-fg-muted">Digite uma referência (João 3:16) ou o número ou nome de um hino.</p>
          </div>

          <Card className="p-1.5 shadow-md">
            <div className="flex items-center gap-3 px-3 py-2.5">
              <Search size={20} strokeWidth={1.75} className="text-brand shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => { setQuery(e.target.value); setError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="João 3:16, 21, Chuvas de bênção…"
                aria-label="O que vamos apresentar?"
                className="flex-1 min-w-0 bg-transparent outline-none text-body-lg text-fg placeholder:text-fg-subtle"
              />
              <Kbd>Enter</Kbd>
            </div>
            <div className="flex gap-1.5 px-2.5 pb-2">
              {SCOPE_CHIPS.map((c) => (
                <span
                  key={c.key}
                  className={cn("text-caption font-semibold px-2.5 py-1 rounded-full transition-colors", detected === c.key ? "bg-brand-soft text-brand" : "text-fg-subtle")}
                >
                  {c.label}
                </span>
              ))}
            </div>
          </Card>

          {error && <Notice tone="warning">{error}</Notice>}

          <div className="flex gap-3">
            {shortcuts.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={s.onClick}
                className="flex-1 rounded-lg border border-border bg-surface-raised p-3.5 flex items-center gap-3 text-left hover:border-border-strong hover:bg-surface-hover transition-colors"
              >
                <IconTile icon={s.icon} size={36} />
                <span className="text-label text-fg">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <PresenterPanel
        {...panelProps}
        previewLabel={preview?.reference.toUpperCase()}
        previewText={preview?.text}
        programLabel={program?.reference.toUpperCase()}
        programText={program?.text}
        isLive={!!program && program === preview}
        previewIndex={0}
        total={preview ? 1 : 0}
        onPrev={() => {}}
        onNext={() => {}}
        onGoLive={() => !searching && goLive()}
      />
    </div>
  );
}
