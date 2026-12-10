import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowLeft, ArrowRight, CircleAlert, CircleCheck, ChevronDown, ChevronRight,
  ClipboardPaste, FileText, Folder as FolderIcon, ImagePlus, Play, Plus, Redo2, Trash2, Undo2,
} from "lucide-react";
import { Folder, getFolders, savePresentationSlides } from "../lib/folders";
import { useApp } from "../context/AppContext";
import { minPlanFor } from "../lib/plans";
import { Slide, SlideStyle } from "../types";
import { Button, cn, Field, IconButton, Modal, Segmented, Spinner, TextArea, TextInput } from "../components/ui";

const GRADIENTS = [
  "linear-gradient(135deg, #0b1f4d 0%, #2b2f7a 100%)",
  "#000000",
  "linear-gradient(135deg, #3a2a17 0%, #7a4e1e 100%)",
  "linear-gradient(135deg, #0f3238 0%, #0a6f80 100%)",
  "linear-gradient(135deg, #2a1a3a 0%, #6b2f5e 100%)",
  "linear-gradient(135deg, #f1e4c8 0%, #fafaf7 100%)",
];
const COLORS = ["#000000", "#16171d", "#0b1f4d", "#3b47c4", "#0a6f80", "#7a4e1e", "#f1e4c8", "#fafaf7"];
const TEXT_COLORS = ["#ffffff", "#f5f3ee", "#c9b37e", "#9fc3ff", "#16171d", "#3a2a17"];

const DEFAULT_STYLE: SlideStyle = { background: GRADIENTS[0], titleColor: "#f2f5ff", titleSize: 52, titleWeight: "semibold", align: "center" };

type BgMode = "color" | "gradient" | "image";
const bgMode = (bg: string): BgMode => (bg.startsWith("url(") ? "image" : bg.includes("gradient") ? "gradient" : "color");

/**
 * Reduz a imagem para no máximo 1600 px e JPEG ~80% antes de guardar no slide.
 * Uma foto de celular (5–10 MB) vira ~200–400 KB: o slide salva rápido e a lista
 * de apresentações não fica pesada.
 */
async function readImageAsDataUrl(file: File, maxSide = 1600): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** Desenho do slide em qualquer escala (canvas grande e miniaturas). */
function SlideArt({ slide, scale = 1 }: { slide: Slide; scale?: number }) {
  const s = slide.style ?? DEFAULT_STYLE;
  const align = s.align ?? "center";
  return (
    <div
      className="w-full h-full flex flex-col justify-center overflow-hidden"
      style={{
        background: s.background,
        color: s.titleColor,
        textAlign: align,
        alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center",
        padding: `${48 * scale}px`,
        gap: `${14 * scale}px`,
      }}
    >
      {slide.title && <span style={{ font: `600 ${52 * scale}px/1.1 Figtree, sans-serif`, letterSpacing: "-0.01em", whiteSpace: "pre-line" }}>{slide.title}</span>}
      {slide.text && <span style={{ font: `400 ${24 * scale}px/1.3 Figtree, sans-serif`, opacity: 0.85, whiteSpace: "pre-line" }}>{slide.text}</span>}
      {!slide.title && !slide.text && scale >= 0.5 && <span style={{ font: `400 ${20 * scale}px/1.3 Figtree, sans-serif`, opacity: 0.5 }}>Slide vazio</span>}
    </div>
  );
}

export default function PresentationEditor() {
  const navigate = useNavigate();
  const { folderId, presentationId } = useParams<{ folderId: string; presentationId: string }>();
  const { plan } = useApp();
  const imagesLocked = !plan.slideImages;

  const [folders, setFolders] = useState<Folder[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [slides, setSlides] = useState<Slide[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Histórico simples para desfazer/refazer.
  const past = useRef<Slide[][]>([]);
  const future = useRef<Slide[][]>([]);
  const slidesRef = useRef<Slide[]>([]);
  slidesRef.current = slides;

  const folder = folders.find((f) => f.id === folderId);
  const pres = folder?.presentations.find((p) => p.id === presentationId);
  const slide = selected !== null ? slides[selected] : undefined;
  const style = slide?.style ?? DEFAULT_STYLE;

  useEffect(() => {
    if (!folderId || !presentationId) return;
    setLoading(true);
    getFolders().then((fs) => {
      setFolders(fs);
      setExpanded(new Set([folderId]));
      const p = fs.find((f) => f.id === folderId)?.presentations.find((x) => x.id === presentationId);
      setSlides(p?.slides ?? []);
      setSelected(p && p.slides.length > 0 ? 0 : null);
      past.current = [];
      future.current = [];
      setSaved(true);
      setLoading(false);
    });
  }, [folderId, presentationId]);

  const commit = (next: Slide[]) => {
    past.current.push(slidesRef.current);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    setSlides(next);
    setSaved(false);
  };

  const undo = () => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(slidesRef.current);
    setSlides(prev);
    setSelected((s) => (s === null ? null : Math.min(s, prev.length - 1)));
    setSaved(false);
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(slidesRef.current);
    setSlides(next);
    setSaved(false);
  };

  const save = useCallback(async () => {
    if (!folderId || !presentationId) return;
    setSaving(true);
    const ok = await savePresentationSlides(folderId, presentationId, slidesRef.current);
    setSaving(false);
    if (ok) setSaved(true);
  }, [folderId, presentationId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        void save();
      }
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (typing) return;
      if (k === "z" && !e.shiftKey) (e.preventDefault(), undo());
      if (k === "y" || (k === "z" && e.shiftKey)) (e.preventDefault(), redo());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const patchSlide = (patch: Partial<Slide>) => {
    if (selected === null) return;
    commit(slides.map((s, i) => (i === selected ? { ...s, ...patch } : s)));
  };
  const patchStyle = (patch: Partial<SlideStyle>) => patchSlide({ style: { ...style, ...patch } });

  const addSlide = () => {
    const base = slide?.style ?? DEFAULT_STYLE;
    commit([...slides, { id: `slide-${Date.now()}`, label: null, title: "", text: "", style: { ...base } }]);
    setSelected(slides.length);
  };

  const removeSlide = () => {
    if (selected === null) return;
    commit(slides.filter((_, i) => i !== selected));
    setSelected(slides.length > 1 ? Math.min(selected, slides.length - 2) : null);
  };

  const moveSlide = (dir: -1 | 1) => {
    if (selected === null) return;
    const to = selected + dir;
    if (to < 0 || to >= slides.length) return;
    const next = [...slides];
    [next[selected], next[to]] = [next[to], next[selected]];
    commit(next);
    setSelected(to);
  };

  const pasteAndSplit = () => {
    const parts = pasteText.split(/\n\s*\n+/).map((t) => t.trim()).filter(Boolean);
    if (parts.length === 0) return;
    const base = slide?.style ?? DEFAULT_STYLE;
    const created = parts.map((text, i) => ({ id: `slide-${Date.now()}-${i}`, label: null, title: "", text, style: { ...base } }));
    commit([...slides, ...created]);
    setSelected(slides.length);
    setPasteText("");
    setPasteOpen(false);
  };

  const pickImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      patchStyle({ background: `url(${await readImageAsDataUrl(file)}) center/cover no-repeat` });
    } catch {
      alert("Não foi possível abrir esta imagem. Use um arquivo JPG, PNG ou WebP.");
    }
  };

  const toggleFolder = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const goToPresentation = (fid: string, pid: string) => {
    if (!saved && !confirm("Há alterações não salvas. Sair mesmo assim?")) return;
    navigate(`/folders/${fid}/presentations/${pid}/edit`);
  };

  const present = async () => {
    if (!saved) await save();
    navigate(`/folders/${folderId}/presentations/${presentationId}/present`);
  };

  if (loading) return <Spinner label="Abrindo apresentação…" />;

  const mode = bgMode(style.background);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="h-16 shrink-0 flex items-center gap-3 px-6 border-b border-border bg-bg">
        <div className="flex flex-col min-w-0">
          <nav aria-label="Caminho" className="flex items-center gap-1 text-caption font-medium text-fg-muted">
            <a href="/folders" onClick={(e) => (e.preventDefault(), navigate("/folders"))} className="text-fg-muted no-underline hover:text-fg">
              Departamentos
            </a>
            <ChevronRight size={14} />
            <a href={`/folders/${folderId}`} onClick={(e) => (e.preventDefault(), navigate(`/folders/${folderId}`))} className="text-fg-muted no-underline hover:text-fg">
              {folder?.name}
            </a>
          </nav>
          <h1 className="m-0 text-[18px] leading-6 font-semibold text-fg truncate">{pres?.name ?? "Apresentação"}</h1>
        </div>
        <span aria-hidden className="w-px h-6 bg-border mx-1" />
        {saved ? (
          <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-success">
            <CircleCheck size={16} /> Salvo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-warning">
            <CircleAlert size={16} /> Alterações não salvas
          </span>
        )}
        <span className="flex-1" />
        <IconButton icon={Undo2} label="Desfazer (Ctrl+Z)" onClick={undo} disabled={past.current.length === 0} />
        <IconButton icon={Redo2} label="Refazer (Ctrl+Y)" onClick={redo} disabled={future.current.length === 0} />
        <Button variant={saved ? "ghost" : "secondary"} onClick={save} loading={saving} disabled={saved}>
          {saved ? "Salvo" : "Salvar"}
        </Button>
        <Button variant="primary" icon={Play} onClick={present} disabled={slides.length === 0}>
          Apresentar
        </Button>
      </div>

      <div className="flex-1 min-h-0 flex">
        <nav aria-label="Pastas" className="w-[240px] shrink-0 bg-surface border-r border-border px-2.5 py-4 flex flex-col gap-0.5 overflow-y-auto">
          <div className="flex items-center px-1.5 pb-2">
            <h2 className="m-0 overline">Departamentos</h2>
          </div>
          {folders.map((f) => {
            const open = expanded.has(f.id);
            return (
              <div key={f.id}>
                <button type="button" onClick={() => toggleFolder(f.id)} aria-expanded={open} className="w-full flex items-center gap-1.5 h-9 px-2 rounded-sm text-body-sm font-medium text-fg hover:bg-surface-hover">
                  {open ? <ChevronDown size={16} className="text-fg-subtle" /> : <ChevronRight size={16} className="text-fg-subtle" />}
                  <FolderIcon size={16} className="text-fg-muted" />
                  <span className="flex-1 truncate text-left">{f.name}</span>
                  <span className="font-mono text-caption text-fg-subtle">{f.presentations.length}</span>
                </button>
                {open &&
                  f.presentations.map((p) => {
                    const current = p.id === presentationId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => !current && goToPresentation(f.id, p.id)}
                        aria-current={current ? "page" : undefined}
                        className={cn("w-full flex items-center gap-1.5 h-9 pl-[30px] pr-2 rounded-sm text-body-sm text-left", current ? "bg-brand-soft text-brand font-semibold" : "text-fg font-medium hover:bg-surface-hover")}
                      >
                        <FileText size={16} className={current ? "text-brand" : "text-fg-muted"} />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <section aria-label="Slide" className="flex-1 min-w-0 flex flex-col gap-5 px-8 py-6 bg-surface-sunken overflow-hidden">
          <div className="flex items-center gap-2 text-body-sm font-medium text-fg-muted">
            <span>{selected !== null ? `Slide ${selected + 1} de ${slides.length}` : `${slides.length} slides`}</span>
            <span className="flex-1" />
            <span className="font-mono text-caption">1920 × 1080 · 16:9</span>
          </div>

          <div className="flex-1 min-h-0 grid place-items-center">
            {slide ? (
              <div className="w-full max-w-[900px] aspect-video rounded-md overflow-hidden shadow-lg ring-1 ring-border">
                <SlideArt slide={slide} scale={0.6} />
              </div>
            ) : (
              <div className="w-full max-w-[900px] aspect-video rounded-md border border-dashed border-border-strong grid place-items-center text-center p-8">
                <div className="flex flex-col items-center gap-3">
                  <p className="m-0 text-title-sm text-fg">{slides.length === 0 ? "Crie o primeiro slide" : "Selecione um slide"}</p>
                  <div className="flex gap-2">
                    <Button variant="primary" icon={Plus} onClick={addSlide}>
                      Novo slide
                    </Button>
                    <Button variant="secondary" icon={ClipboardPaste} onClick={() => setPasteOpen(true)}>
                      Colar texto
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-start gap-3 pt-4 px-1 border-t border-border overflow-x-auto">
            {slides.map((s, i) => (
              <button key={s.id} type="button" onClick={() => setSelected(i)} className="shrink-0 w-[100px] flex flex-col gap-1.5 p-0 border-0 bg-transparent text-left">
                <span className={cn("w-[100px] h-14 rounded-xs overflow-hidden block", i === selected ? "shadow-[0_0_0_2px_rgb(var(--surface-sunken)),0_0_0_4px_rgb(var(--brand))]" : "ring-1 ring-border")}>
                  <SlideArt slide={s} scale={0.105} />
                </span>
                <span className={cn("font-mono text-caption font-medium", i === selected ? "text-brand" : "text-fg-subtle")}>{String(i + 1).padStart(2, "0")}</span>
              </button>
            ))}
            <button type="button" aria-label="Novo slide" title="Novo slide" onClick={addSlide} className="shrink-0 w-14 h-14 rounded-xs border border-dashed border-border-strong grid place-items-center text-fg-muted hover:text-fg hover:bg-surface-hover">
              <Plus size={20} />
            </button>
          </div>
        </section>

        <aside aria-label="Propriedades do slide" className="w-[320px] shrink-0 bg-surface border-l border-border p-5 flex flex-col gap-[18px] overflow-y-auto">
          {slide ? (
            <>
              <Field label="Título">
                <TextInput value={slide.title ?? ""} onChange={(e) => patchSlide({ title: e.target.value })} placeholder="Título do slide" />
              </Field>
              <Field label="Texto">
                <TextArea rows={3} value={slide.text} onChange={(e) => patchSlide({ text: e.target.value })} placeholder="Texto, letra ou versículo" />
              </Field>

              <div className="flex flex-col gap-2">
                <span className="text-body-sm font-semibold text-fg">Fundo</span>
                <Segmented<BgMode>
                  ariaLabel="Tipo de fundo"
                  value={mode}
                  onChange={(m) => {
                    if (m === "image") !imagesLocked && fileRef.current?.click();
                    else if (m === "gradient" && mode !== "gradient") patchStyle({ background: GRADIENTS[0] });
                    else if (m === "color" && mode !== "color") patchStyle({ background: COLORS[0] });
                  }}
                  options={[
                    { value: "color", label: "Cor" },
                    { value: "gradient", label: "Gradiente" },
                    {
                      value: "image",
                      label: "Imagem",
                      disabled: imagesLocked,
                      title: imagesLocked ? `Imagem de fundo: disponível no plano ${minPlanFor((pl) => pl.slideImages).name}` : undefined,
                    },
                  ]}
                />
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickImage} />
                {mode === "image" ? (
                  <Button variant="secondary" icon={ImagePlus} onClick={() => fileRef.current?.click()}>
                    Trocar imagem
                  </Button>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(mode === "gradient" ? GRADIENTS : COLORS).map((bg, i) => (
                      <button
                        key={bg}
                        type="button"
                        aria-label={`${mode === "gradient" ? "Gradiente" : "Cor"} ${i + 1}`}
                        onClick={() => patchStyle({ background: bg })}
                        className={cn("w-10 h-10 rounded-md", style.background === bg ? "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_4px_rgb(var(--brand))]" : "ring-1 ring-inset ring-border-strong")}
                        style={{ background: bg }}
                      />
                    ))}
                    {mode === "color" && (
                      <label className="w-10 h-10 rounded-md ring-1 ring-inset ring-border-strong grid place-items-center text-fg-muted cursor-pointer hover:bg-surface-hover" title="Outra cor">
                        <Plus size={16} />
                        <input type="color" className="sr-only" onChange={(e) => patchStyle({ background: e.target.value })} />
                      </label>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-body-sm font-semibold text-fg">Cor do texto</span>
                <div className="flex flex-wrap gap-2">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Cor do texto ${c}`}
                      onClick={() => patchStyle({ titleColor: c })}
                      className={cn("w-8 h-8 rounded-full", style.titleColor === c ? "shadow-[0_0_0_2px_rgb(var(--surface)),0_0_0_4px_rgb(var(--brand))]" : "ring-1 ring-inset ring-border-strong")}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-body-sm font-semibold text-fg">Alinhamento</span>
                <Segmented<SlideStyle["align"]>
                  ariaLabel="Alinhamento"
                  value={style.align}
                  onChange={(a) => patchStyle({ align: a })}
                  options={[
                    { value: "left", icon: AlignLeft, ariaLabel: "Esquerda" },
                    { value: "center", icon: AlignCenter, ariaLabel: "Centro" },
                    { value: "right", icon: AlignRight, ariaLabel: "Direita" },
                  ]}
                />
              </div>

              <div className="flex items-center gap-1 pt-1">
                <IconButton icon={ArrowLeft} label="Mover para a esquerda" variant="secondary" onClick={() => moveSlide(-1)} disabled={selected === 0} />
                <IconButton icon={ArrowRight} label="Mover para a direita" variant="secondary" onClick={() => moveSlide(1)} disabled={selected === slides.length - 1} />
                <span className="flex-1" />
                <Button variant="danger-outline" icon={Trash2} onClick={removeSlide}>
                  Excluir slide
                </Button>
              </div>
            </>
          ) : (
            <p className="m-0 text-body-sm text-fg-muted">Selecione um slide para editar título, texto e fundo.</p>
          )}

          <div className="mt-auto p-4 rounded-lg border border-dashed border-border-strong flex flex-col gap-2.5">
            <span className="flex items-center gap-2 text-label text-fg">
              <ClipboardPaste size={20} className="text-brand" />
              Colar texto e dividir em slides
            </span>
            <span className="text-body-sm text-fg-muted">Cole uma letra ou um esboço: cada parágrafo vira um slide com este fundo.</span>
            <Button variant="secondary" block onClick={() => setPasteOpen(true)}>
              Colar e dividir
            </Button>
          </div>
        </aside>
      </div>

      {pasteOpen && (
        <Modal
          title="Colar texto e dividir"
          description="Separe os slides com uma linha em branco."
          onClose={() => setPasteOpen(false)}
          width={560}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPasteOpen(false)}>
                Cancelar
              </Button>
              <Button variant="primary" onClick={pasteAndSplit} disabled={!pasteText.trim()}>
                Criar {pasteText.split(/\n\s*\n+/).filter((t) => t.trim()).length || ""} slides
              </Button>
            </>
          }
        >
          <TextArea rows={12} autoFocus value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={"Primeira estrofe…\n\nSegunda estrofe…"} />
        </Modal>
      )}
    </div>
  );
}
