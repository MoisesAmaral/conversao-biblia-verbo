/** App Windows: baixa uma versão da Bíblia inteira para o computador. */
import { supabase } from "./supabase";
import { desktop } from "./desktop";
import type { BibleBook, Verse, Version } from "./bible";

const PAGE = 1000; // máximo de linhas por consulta do Supabase
const APPROX_VERSES = 31_102;

async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;
    out.push(...data);
    if (data.length < PAGE) break;
  }
  return out;
}

export async function downloadBibleVersion(version: Version, books: BibleBook[], onProgress: (pct: number) => void): Promise<void> {
  if (!desktop) throw new Error("Disponível só no app para Windows.");
  onProgress(2);

  // São 1.189 capítulos: precisa paginar também.
  const chapters = await fetchAll<{ id: string; number: number; book_id: string }>((from, to) =>
    supabase.from("chapters").select("id, number, book_id").order("id").range(from, to),
  );
  const bookOrder = new Map(books.map((b) => [b.id, b.order_num]));
  const chapterOf = new Map(chapters.map((c) => [c.id, c]));
  onProgress(8);

  let count = 0;
  // `number` se repete em todos os capítulos: `id` desempata e evita pular ou repetir linha entre páginas.
  const verses = await fetchAll<Verse>(async (from, to) => {
    const res = await supabase
      .from("verses")
      .select("id, number, text, chapter_id")
      .eq("version_id", version.id)
      .order("id")
      .range(from, to);
    count += res.data?.length ?? 0;
    onProgress(8 + Math.min(84, Math.round((count / APPROX_VERSES) * 84)));
    return res as { data: Verse[] | null; error: { message: string } | null };
  });

  const byChapter: Record<number, Record<number, Verse[]>> = {};
  const seen = new Set<string>();
  for (const v of verses) {
    if (seen.has(v.id)) continue;
    seen.add(v.id);
    const ch = chapterOf.get(v.chapter_id);
    const order = ch ? bookOrder.get(ch.book_id) : undefined;
    if (!ch || order === undefined) continue;
    ((byChapter[order] ??= {})[ch.number] ??= []).push(v);
  }
  for (const book of Object.values(byChapter)) for (const list of Object.values(book)) list.sort((a, b) => a.number - b.number);

  onProgress(96);
  const ok = await desktop.bible.save(version.id, { version, books, chapters: byChapter });
  if (!ok) throw new Error("Não foi possível salvar no computador.");
  onProgress(100);
}
