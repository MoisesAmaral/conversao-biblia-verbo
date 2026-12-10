import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, TextSearch } from "lucide-react";
import { useApp } from "../context/AppContext";
import { BibleBook } from "../lib/bible";
import { Button, IconButton, Input, Page, PageHeader, Spinner } from "../components/ui";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export default function Bible() {
  const navigate = useNavigate();
  const { books, currentVersion, loading } = useApp();
  const [query, setQuery] = useState("");
  const [book, setBook] = useState<BibleBook | null>(null);

  const filtered = useMemo(() => {
    if (!query.trim()) return books;
    const q = normalize(query);
    return books.filter((b) => normalize(b.name).includes(q) || normalize(b.abbreviation).includes(q));
  }, [query, books]);

  const grid = (list: BibleBook[], title: string) =>
    list.length > 0 && (
      <section className="mb-9">
        <h2 className="m-0 mb-3 overline">
          {title} · {list.length}
        </h2>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
          {list.map((b) => (
            <button
              key={b.order_num}
              type="button"
              onClick={() => setBook(b)}
              className="flex flex-col gap-0.5 p-4 rounded-lg bg-surface-raised border border-border shadow-sm text-left hover:border-border-strong"
            >
              <span className="font-serif font-medium text-[17px] leading-6 text-fg">{b.name}</span>
              <span className="text-caption text-fg-muted">
                {b.chapters_count} {b.chapters_count === 1 ? "capítulo" : "capítulos"}
              </span>
            </button>
          ))}
        </div>
      </section>
    );

  return (
    <Page>
      <PageHeader
        back={book && <IconButton icon={ArrowLeft} label="Voltar aos livros" variant="secondary" onClick={() => setBook(null)} className="self-center" />}
        eyebrow={book ? (book.testament === "NT" ? "Novo Testamento" : "Antigo Testamento") : currentVersion?.name}
        title={book ? <span className="font-serif font-medium">{book.name}</span> : "Bíblia"}
        subtitle={book ? "Escolha o capítulo" : "Escolha o livro para ler e apresentar"}
        actions={
          <Button variant="secondary" icon={TextSearch} onClick={() => navigate("/search")}>
            Buscar por palavra
          </Button>
        }
      />

      {!book && (
        <Input className="mb-7 max-w-[420px]" icon={Search} aria-label="Filtrar livros" placeholder="Filtrar livros (ex.: João, Gn, Salmos)" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
      )}

      {loading ? (
        <Spinner label="Carregando livros…" />
      ) : book ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2.5">
          {Array.from({ length: book.chapters_count }, (_, i) => i + 1).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => navigate(`/chapter/${book.order_num}/${ch}`)}
              className="aspect-square rounded-md bg-surface-raised border border-border font-mono text-title-sm text-fg hover:bg-brand hover:text-brand-contrast hover:border-brand"
            >
              {ch}
            </button>
          ))}
        </div>
      ) : (
        <>
          {grid(filtered.filter((b) => b.testament === "OT"), "Antigo Testamento")}
          {grid(filtered.filter((b) => b.testament === "NT"), "Novo Testamento")}
          {filtered.length === 0 && <p className="text-center py-12 text-fg-muted">Nenhum livro encontrado para “{query}”.</p>}
        </>
      )}
    </Page>
  );
}
