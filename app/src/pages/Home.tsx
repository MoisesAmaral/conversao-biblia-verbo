import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, CalendarClock, ChevronRight, Folder as FolderIcon, GalleryHorizontal, GripVertical, ListVideo,
  LucideIcon, Mic, MonitorCheck, MonitorOff, Music, Pencil, Plus, Radio, Search, Trash2,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { getRecent, formatRelative, RecentItem, RecentType } from "../lib/recent";
import { getServiceOrder, saveServiceOrder, ServiceOrderItem, ServiceItemType } from "../lib/serviceOrder";
import { getBibleEntryPath } from "../lib/lastChapter";
import { getHymnEntryPath } from "../lib/lastHymn";
import { setLiveQueue } from "../lib/liveQueue";
import { HYMNS } from "../lib/hymns";
import { parseReference } from "../lib/search";
import { getFolders, Folder } from "../lib/folders";
import { Button, Card, cn, IconButton, IconTile, Input, Kbd, Notice, Pill, Segmented, TextInput } from "../components/ui";

const TYPE_META: Record<ServiceItemType, { label: string; icon: LucideIcon }> = {
  hymn: { label: "Hino", icon: Music },
  verse: { label: "Versículo", icon: BookOpen },
  presentation: { label: "Apresentação", icon: GalleryHorizontal },
  message: { label: "Mensagem", icon: Mic },
  other: { label: "Item", icon: ListVideo },
};
const RECENT_ICON: Record<RecentType, LucideIcon> = { verse: BookOpen, hymn: Music, presentation: GalleryHorizontal };
const ADD_TYPES: ServiceItemType[] = ["hymn", "verse", "presentation", "message"];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function todayLabel() {
  const s = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function readLastChapter(): { book: number; chapter: number } | null {
  try {
    const raw = localStorage.getItem("lastChapter");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Home() {
  const navigate = useNavigate();
  const { books, profile, currentVersion, openPresentation, presentationActive } = useApp();

  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [order, setOrder] = useState<ServiceOrderItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [adding, setAdding] = useState(false);
  const [addType, setAddType] = useState<ServiceItemType>("hymn");
  const [addValue, setAddValue] = useState("");
  const [addPresRef, setAddPresRef] = useState("");
  const [addError, setAddError] = useState("");
  const [queueMsg, setQueueMsg] = useState("");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecent(getRecent());
    setOrder(getServiceOrder());
    getFolders().then(setFolders);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const persist = (items: ServiceOrderItem[]) => {
    setOrder(items);
    saveServiceOrder(items);
  };

  const quickSearch = () => query.trim() && navigate(`/search?q=${encodeURIComponent(query.trim())}`);

  const addItem = () => {
    setAddError("");
    const id = `item-${Date.now()}`;
    if (addType === "hymn") {
      const hymn = HYMNS.find((h) => h.number === parseInt(addValue, 10));
      if (!hymn) return setAddError("Hino não encontrado. Digite o número (ex.: 15).");
      persist([...order, { id, label: `${hymn.number} · ${hymn.title}`, type: "hymn", ref: { kind: "hymn", number: hymn.number } }]);
    } else if (addType === "verse") {
      const ref = parseReference(addValue, books);
      if (!ref) return setAddError("Referência não reconhecida (ex.: João 3:16).");
      persist([
        ...order,
        {
          id,
          label: `${ref.book.name} ${ref.chapter}${ref.verse ? `:${ref.verse}` : ""}`,
          type: "verse",
          ref: { kind: "verse", bookOrderNum: ref.book.order_num, chapter: ref.chapter, verse: ref.verse },
        },
      ]);
    } else if (addType === "presentation") {
      const [folderId, presId] = addPresRef.split("::");
      const folder = folders.find((f) => f.id === folderId);
      const pres = folder?.presentations.find((p) => p.id === presId);
      if (!folder || !pres) return setAddError("Escolha uma apresentação.");
      persist([...order, { id, label: pres.name, type: "presentation", ref: { kind: "presentation", folderId: folder.id, presentationId: pres.id } }]);
    } else {
      if (!addValue.trim()) return setAdding(false);
      persist([...order, { id, label: addValue.trim(), type: addType }]);
    }
    setAddValue("");
    setAddPresRef("");
    setAdding(false);
  };

  const startAdding = () => {
    setAdding(true);
    setAddError("");
    setTimeout(() => addRef.current?.focus(), 0);
  };

  const buildQueue = () => {
    const items = order.filter((i) => i.ref).map((i) => ({ label: i.label, type: i.type, ref: i.ref! }));
    if (items.length === 0) {
      setQueueMsg("Adicione um hino, versículo ou apresentação à ordem do culto primeiro.");
      setTimeout(() => setQueueMsg(""), 3500);
      return;
    }
    setLiveQueue(items, 0);
    openPresentation();
    navigate("/live");
  };

  const openItem = (item: ServiceOrderItem) => {
    const r = item.ref;
    if (!r) {
      const label = prompt("Editar item", item.label);
      if (label?.trim()) persist(order.map((i) => (i.id === item.id ? { ...i, label: label.trim() } : i)));
      return;
    }
    if (r.kind === "hymn") navigate(`/hymns/${r.number}`);
    if (r.kind === "verse") navigate(`/chapter/${r.bookOrderNum}/${r.chapter}${r.verse ? `?verse=${r.verse}` : ""}`);
    if (r.kind === "presentation") navigate(`/folders/${r.folderId}/presentations/${r.presentationId}/edit`);
  };

  const itemSubtitle = (item: ServiceOrderItem) => {
    const r = item.ref;
    const type = TYPE_META[item.type].label;
    if (r?.kind === "hymn") {
      const h = HYMNS.find((x) => x.number === r.number);
      return `${type} · Harpa Cristã${h ? ` · ${h.stanzas.length} estrofes${h.chorus ? " e coro" : ""}` : ""}`;
    }
    if (r?.kind === "presentation") {
      const f = folders.find((x) => x.id === r.folderId);
      const p = f?.presentations.find((x) => x.id === r.presentationId);
      return `${type}${f ? ` · Departamentos › ${f.name}` : ""}${p ? ` · ${p.slides.length} slides` : ""}`;
    }
    return type;
  };

  const drop = (to: number) => {
    if (dragIdx === null || dragIdx === to) return setDragIdx(null);
    const next = [...order];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(to, 0, moved);
    persist(next);
    setDragIdx(null);
  };

  const last = readLastChapter();
  const lastBook = last ? books.find((b) => b.order_num === last.book) : undefined;

  const shortcuts: { title: string; sub: string; icon: LucideIcon; onClick: () => void; solid?: boolean }[] = [
    { title: "Bíblia", sub: `${books.length || 66} livros${currentVersion ? ` · ${currentVersion.abbreviation}` : ""}`, icon: BookOpen, onClick: () => navigate(getBibleEntryPath(books.length > 0)) },
    { title: "Harpa Cristã", sub: `${HYMNS.length} hinos`, icon: Music, onClick: () => navigate(getHymnEntryPath()) },
    { title: "Nova apresentação", sub: "Slides próprios", icon: Plus, onClick: () => navigate("/folders") },
    { title: "Departamentos", sub: `${folders.length} ${folders.length === 1 ? "pasta" : "pastas"}`, icon: FolderIcon, onClick: () => navigate("/folders") },
    { title: "Iniciar projeção", sub: "Abrir a Tela 2", icon: Radio, onClick: openPresentation, solid: true },
  ];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="px-10 py-8 flex flex-col gap-7 max-w-[1440px]">
        <header className="flex flex-wrap items-end gap-5">
          <div className="flex-[1_1_360px] min-w-0">
            <p className="m-0 mb-1 text-label font-medium text-fg-muted">{todayLabel()}</p>
            <h1 className="m-0 text-display text-fg">
              {greeting()}, {profile?.church_name || "bem-vindo(a)"}
            </h1>
          </div>
          <Input
            ref={searchRef}
            className="flex-[0_1_380px]"
            inputSize="lg"
            icon={Search}
            aria-label="Busca rápida"
            placeholder="Buscar versículo, hino ou slide"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && quickSearch()}
            trailing={<Kbd>Ctrl K</Kbd>}
          />
        </header>

        <section aria-label="Atalhos" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {shortcuts.map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={s.onClick}
              className={cn(
                "flex flex-col gap-3.5 p-[18px] min-h-[124px] rounded-lg text-left transition-colors",
                s.solid ? "bg-brand text-brand-contrast hover:bg-brand-hover" : "bg-surface-raised border border-border shadow-sm text-fg hover:border-border-strong",
              )}
            >
              <IconTile icon={s.icon} tone={s.solid ? "solid-brand" : "brand"} />
              <span className="flex flex-col">
                <span className="text-title-sm">{s.title}</span>
                <span className={cn("text-body-sm", s.solid ? "opacity-90" : "text-fg-muted")}>{s.sub}</span>
              </span>
            </button>
          ))}
        </section>

        <div className="flex flex-wrap gap-6 items-start">
          <Card className="flex-[999_1_560px] min-w-0 px-5 pt-5 pb-3">
            <div className="flex flex-wrap items-center gap-3 mb-2">
              <h2 className="m-0 text-title text-fg">Ordem do culto</h2>
              <Pill tone="neutral" icon={CalendarClock}>
                {order.length} {order.length === 1 ? "item" : "itens"}
              </Pill>
              <span className="flex-1" />
              <Button variant="ghost" icon={Plus} onClick={startAdding}>
                Adicionar item
              </Button>
              <Button variant="primary" icon={ListVideo} onClick={buildQueue}>
                Montar fila ao vivo
              </Button>
            </div>
            {queueMsg && <Notice tone="warning">{queueMsg}</Notice>}

            {order.length === 0 && !adding && (
              <p className="m-0 py-6 text-center text-body-sm text-fg-muted">Monte a sequência do culto de hoje: hinos, leituras, avisos e a mensagem.</p>
            )}

            <ol className="list-none m-0 p-0 flex flex-col">
              {order.map((item, idx) => {
                const meta = TYPE_META[item.type];
                return (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => drop(idx)}
                    onDragEnd={() => setDragIdx(null)}
                    className={cn(
                      "flex items-center gap-3 min-h-14 py-1.5 pl-1 pr-2 rounded-md border-b border-border last:border-b-0",
                      dragIdx === idx && "opacity-50",
                    )}
                  >
                    <span aria-hidden className="w-7 h-10 grid place-items-center text-fg-subtle cursor-grab" title="Arraste para reordenar">
                      <GripVertical size={18} strokeWidth={1.75} />
                    </span>
                    <span className="w-[22px] font-mono text-body-sm text-fg-subtle">{idx + 1}</span>
                    <IconTile icon={meta.icon} tone="sunken" size={36} />
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className="text-label text-fg truncate">{item.label}</span>
                      <span className="text-body-sm text-fg-muted truncate">{itemSubtitle(item)}</span>
                    </span>
                    <IconButton icon={Pencil} label={item.ref ? "Abrir" : "Editar"} onClick={() => openItem(item)} />
                    <IconButton icon={Trash2} label="Remover" onClick={() => persist(order.filter((i) => i.id !== item.id))} />
                  </li>
                );
              })}
            </ol>

            {adding && (
              <div className="mt-2 mb-2 p-3 rounded-md bg-surface-sunken border border-border flex flex-col gap-2.5">
                <Segmented<ServiceItemType>
                  ariaLabel="Tipo do item"
                  value={addType}
                  onChange={(t) => {
                    setAddType(t);
                    setAddValue("");
                    setAddError("");
                    setTimeout(() => addRef.current?.focus(), 0);
                  }}
                  options={ADD_TYPES.map((t) => ({ value: t, label: TYPE_META[t].label, icon: TYPE_META[t].icon }))}
                />
                {addType === "presentation" ? (
                  <select
                    value={addPresRef}
                    onChange={(e) => setAddPresRef(e.target.value)}
                    className="h-control-md w-full px-3 rounded-md border border-border-strong bg-field text-fg outline-none focus:border-brand"
                  >
                    <option value="">Escolha uma apresentação…</option>
                    {folders.map((f) => (
                      <optgroup key={f.id} label={f.name}>
                        {f.presentations.map((p) => (
                          <option key={p.id} value={`${f.id}::${p.id}`}>
                            {p.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                ) : (
                  <TextInput
                    ref={addRef}
                    value={addValue}
                    onChange={(e) => setAddValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addItem();
                      if (e.key === "Escape") setAdding(false);
                    }}
                    placeholder={addType === "hymn" ? "Número do hino (ex.: 15)" : addType === "verse" ? "Referência (ex.: João 3:16)" : "Ex.: Palavra do Pr. André"}
                  />
                )}
                {addError && <p className="m-0 text-body-sm text-danger">{addError}</p>}
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setAdding(false)}>
                    Cancelar
                  </Button>
                  <Button variant="primary" onClick={addItem}>
                    Adicionar
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <aside className="flex-[1_1_300px] min-w-0 flex flex-col gap-4">
            {lastBook && last && (
              <button
                type="button"
                onClick={() => navigate(`/chapter/${last.book}/${last.chapter}`)}
                className="flex flex-col gap-2.5 p-5 rounded-lg bg-surface-raised border border-border shadow-sm text-left text-fg hover:border-border-strong"
              >
                <span className="overline">Continuar de onde parou</span>
                <span className="flex items-center gap-3">
                  <IconTile icon={BookOpen} tone="accent" />
                  <span className="flex-1 flex flex-col">
                    <span className="text-title-sm">
                      {lastBook.name} {last.chapter}
                    </span>
                    <span className="text-body-sm text-fg-muted">Bíblia{currentVersion ? ` · ${currentVersion.abbreviation}` : ""}</span>
                  </span>
                  <ChevronRight size={20} className="text-fg-muted" />
                </span>
              </button>
            )}

            <Card className="px-3 pt-4 pb-2">
              <h2 className="m-0 mx-2 mb-1 text-title-sm text-fg">Recentes</h2>
              {recent.length === 0 ? (
                <p className="m-0 mx-2 mb-2 text-body-sm text-fg-muted">O que você apresentar vai aparecer aqui.</p>
              ) : (
                recent.map((r) => {
                  const Icon = RECENT_ICON[r.type];
                  return (
                    <button key={r.id} type="button" onClick={() => navigate(r.href)} className="w-full flex items-center gap-3 min-h-12 px-2 py-1 rounded-md text-left text-fg hover:bg-surface-hover">
                      <Icon size={20} strokeWidth={1.75} className="text-fg-muted shrink-0" />
                      <span className="flex-1 min-w-0 flex flex-col">
                        <span className="text-label font-medium truncate">{r.title}</span>
                        <span className="text-caption text-fg-muted truncate">
                          {r.subtitle} · {formatRelative(r.timestamp)}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </Card>

            <section className="px-5 py-4 rounded-lg bg-surface-raised border border-border flex items-center gap-3">
              <IconTile icon={presentationActive ? MonitorCheck : MonitorOff} tone={presentationActive ? "success" : "neutral"} />
              <span className="flex-1 min-w-0 flex flex-col">
                <span className={cn("text-label", presentationActive ? "text-success" : "text-fg")}>{presentationActive ? "Tela 2 aberta" : "Tela 2 fechada"}</span>
                <span className="text-body-sm text-fg-muted">{presentationActive ? "Arraste a janela para o projetor" : "Abra a janela de projeção"}</span>
              </span>
              <Button variant="secondary" onClick={openPresentation}>
                {presentationActive ? "Focar" : "Abrir"}
              </Button>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
