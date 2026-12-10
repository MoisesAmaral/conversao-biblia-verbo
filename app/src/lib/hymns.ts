import harpaData from "../data/harpa-crista.json";
import { Slide } from "../types";

export interface Hymn {
  number: number;
  title: string;
  chorus: string | null;
  stanzas: string[];
}

export const HYMNS: Hymn[] = harpaData as Hymn[];

export function getHymnSlides(hymn: Hymn): Slide[] {
  const slides: Slide[] = [];
  for (let i = 0; i < hymn.stanzas.length; i++) {
    slides.push({ id: `hymn-${hymn.number}-stanza-${i}`, label: `Estrofe ${i + 1}`, text: hymn.stanzas[i] });
    if (hymn.chorus) {
      slides.push({ id: `hymn-${hymn.number}-chorus-${i}`, label: "Coro", text: hymn.chorus });
    }
  }
  return slides;
}

/** Minúsculas, sem acentos e com espaços simples: "Graça" e "graca" são iguais na busca. */
function norm(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const INDEX = HYMNS.map((h) => ({
  hymn: h,
  title: norm(h.title),
  body: norm([...h.stanzas, h.chorus ?? ""].join(" ")),
}));

export function searchHymns(query: string): Hymn[] {
  const q = norm(query);
  if (!q) return HYMNS;
  const num = q.replace(/^(hino|harpa)\s*/, "");
  if (/^\d+$/.test(num)) {
    const exact = HYMNS.filter((h) => h.number === parseInt(num, 10));
    if (exact.length) return exact;
  }
  // Título primeiro, depois letra (estrofes e coro).
  const byTitle = INDEX.filter((i) => i.title.includes(q)).map((i) => i.hymn);
  const byBody = INDEX.filter((i) => !i.title.includes(q) && i.body.includes(q)).map((i) => i.hymn);
  return [...byTitle, ...byBody].slice(0, 100);
}
