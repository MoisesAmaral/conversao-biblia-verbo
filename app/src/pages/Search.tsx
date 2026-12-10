import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search as SearchIcon, Cast, ArrowLeft, BookOpen, SearchX } from "lucide-react";
import { Button, Card, EmptyState, Input, Page, PageHeader, SectionLabel, Segmented, Spinner } from "../components/ui";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { parseReference, searchVersesRemote, FlatVerse } from "../lib/search";
import { fetchVerses } from "../lib/bible";
import { useApp } from "../context/AppContext";
import { presentationBus } from "../lib/presentationBus";

type Scope = "ALL" | "OT" | "NT";

const SCOPES: { key: Scope; label: string }[] = [
  { key: "ALL", label: "Toda a Bíblia" },
  { key: "OT", label: "Antigo Testamento" },
  { key: "NT", label: "Novo Testamento" },
];

export default function Search() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { books, currentVersion } = useApp();

  const [rawQuery, setRawQuery] = useState(searchParams.get("q") ?? "");
  const debouncedQuery = useDebouncedValue(rawQuery, 350);
  const [scope, setScope] = useState<Scope>("ALL");
  const [loading, setLoading] = useState(false);
  const [referenceMatch, setReferenceMatch] = useState<FlatVerse | null>(null);
  const [results, setResults] = useState<FlatVerse[]>([]);

  useEffect(() => {
    if (!debouncedQuery.trim() || !currentVersion) {
      setReferenceMatch(null);
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    (async () => {
      const ref = parseReference(debouncedQuery, books);
      if (ref) {
        const verses = await fetchVerses(ref.book.order_num, ref.chapter, currentVersion.id);
        const verse = ref.verse ? verses.find((v) => v.number === ref.verse) : verses[0];
        if (!cancelled && verse) {
          setReferenceMatch({
            bookOrderNum: ref.book.order_num,
            bookName: ref.book.name,
            bookAbbr: ref.book.abbreviation,
            testament: ref.book.testament,
            chapterNum: ref.chapter,
            verseNumber: verse.number,
            text: verse.text,
            reference: `${ref.book.name} ${ref.chapter}:${verse.number}`,
          });
        } else if (!cancelled) {
          setReferenceMatch(null);
        }
      } else if (!cancelled) {
        setReferenceMatch(null);
      }

      const found = await searchVersesRemote(debouncedQuery, scope, currentVersion.id);
      if (!cancelled) setResults(found);
      if (!cancelled) setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [debouncedQuery, scope, books, currentVersion]);

  const handlePresentVerse = (verse: FlatVerse) => {
    presentationBus.sendVerse({
      text: verse.text,
      reference: verse.reference,
      bookName: verse.bookName,
      chapter: verse.chapterNum,
      verseNumber: verse.verseNumber,
    });
  };

  const handleOpenChapter = (verse: FlatVerse) => {
    navigate(`/chapter/${verse.bookOrderNum}/${verse.chapterNum}?verse=${verse.verseNumber}`);
  };

  const actions = (verse: FlatVerse, size: "sm" | "md") => (
    <div className="flex gap-2">
      <Button size={size} icon={Cast} onClick={() => handlePresentVerse(verse)}>Apresentar</Button>
      <Button size={size} variant="secondary" icon={BookOpen} onClick={() => handleOpenChapter(verse)}>Abrir capítulo</Button>
    </div>
  );

  return (
    <Page width={960}>
      <PageHeader
        eyebrow="Bíblia"
        title="Buscar versículos"
        subtitle="Por referência (João 3:16) ou por palavra-chave"
        actions={<Button variant="ghost" icon={ArrowLeft} onClick={() => navigate("/bible")}>Bíblia</Button>}
      />

      <div className="flex flex-col gap-3 mb-8">
        <Input
          icon={SearchIcon}
          inputSize="lg"
          placeholder="Ex: João 3:16 ou o amor é paciente…"
          value={rawQuery}
          onChange={(e) => setRawQuery(e.target.value)}
          autoFocus
        />
        <Segmented<Scope>
          ariaLabel="Escopo da busca"
          size="sm"
          className="self-start"
          value={scope}
          onChange={setScope}
          options={SCOPES.map((s) => ({ value: s.key, label: s.label }))}
        />
      </div>

      {!rawQuery.trim() ? (
        <EmptyState icon={SearchIcon} title="Digite algo para começar" description="Busque por referência (João 3:16) ou por uma palavra do texto." />
      ) : loading ? (
        <Spinner label="Buscando…" />
      ) : (
        <>
          {referenceMatch && (
            <section className="mb-8">
              <SectionLabel className="mb-3">Referência exata</SectionLabel>
              <Card className="p-6 border-accent/60 ring-1 ring-accent/40">
                <p className="m-0 mb-3 font-serif text-title text-fg">{referenceMatch.reference}</p>
                <p className="m-0 mb-6 font-serif text-scripture text-fg">{referenceMatch.text}</p>
                {actions(referenceMatch, "md")}
              </Card>
            </section>
          )}

          {results.length > 0 && (
            <section>
              <SectionLabel className="mb-3">Resultados · {results.length > 200 ? "200+" : results.length}</SectionLabel>
              <div className="flex flex-col gap-3">
                {results.map((verse, i) => (
                  <Card key={`${verse.reference}-${i}`} className="p-5 hover:border-border-strong transition-colors">
                    <p className="m-0 mb-2 text-label text-accent">{verse.reference}</p>
                    <p className="m-0 mb-4 font-serif text-body-lg text-fg">{verse.text}</p>
                    {actions(verse, "sm")}
                  </Card>
                ))}
              </div>
            </section>
          )}

          {debouncedQuery.trim() && results.length === 0 && !referenceMatch && (
            <EmptyState icon={SearchX} title="Nenhum resultado" description={`Tente outra busca para "${debouncedQuery}".`} />
          )}
        </>
      )}
    </Page>
  );
}
