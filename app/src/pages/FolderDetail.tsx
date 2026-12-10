import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Pencil, ChevronUp, ChevronDown, Trash2, GalleryHorizontalEnd, Cast, FolderX, Presentation } from "lucide-react";
import { Button, Card, EmptyState, IconButton, IconTile, Notice, Page, PageHeader, Spinner, TextInput } from "../components/ui";
import { useApp } from "../context/AppContext";
import { PlanHint } from "../components/PlanHint";
import { Folder, getFolders, createPresentation, renamePresentation, deletePresentation, reorderPresentations } from "../lib/folders";

export default function FolderDetail() {
  const navigate = useNavigate();
  const { plan } = useApp();
  const { folderId } = useParams<{ folderId: string }>();

  const [folder, setFolder] = useState<Folder | null>(null);
  const [loading, setLoading] = useState(true);
  const [newPresName, setNewPresName] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    loadFolder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folderId]);

  const loadFolder = async () => {
    if (!folderId) return;
    setLoading(true);
    const folders = await getFolders();
    const f = folders.find((f) => f.id === folderId);
    setFolder(f ?? null);
    setLoading(false);
  };

  const handleCreatePresentation = async () => {
    if (!folderId || !newPresName.trim()) return;
    setError("");
    try {
      const pres = await createPresentation(folderId, newPresName);
      navigate(`/folders/${folderId}/presentations/${pres.id}/edit`);
    } catch (e: any) {
      setError(e.message ?? "Não foi possível criar a apresentação.");
      setTimeout(() => setError(""), 4000);
    }
  };

  const handleRenamePresentation = async (presId: string) => {
    if (!folderId || !editingName.trim()) return;
    const ok = await renamePresentation(folderId, presId, editingName);
    if (ok && folder) {
      setFolder({
        ...folder,
        presentations: folder.presentations.map((p) => (p.id === presId ? { ...p, name: editingName } : p)),
      });
      setEditingId(null);
      setEditingName("");
    }
  };

  const handleDeletePresentation = async (presId: string) => {
    if (!folderId || !confirm("Excluir esta apresentação?")) return;
    const ok = await deletePresentation(folderId, presId);
    if (ok && folder) {
      setFolder({ ...folder, presentations: folder.presentations.filter((p) => p.id !== presId) });
      setActionMsg("Apresentação excluída!");
      setTimeout(() => setActionMsg(""), 3000);
    }
  };

  const handleMoveUp = async (index: number) => {
    if (!folder || index === 0) return;
    const newOrder = [...folder.presentations];
    [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
    const ok = await reorderPresentations(folder.id, newOrder.map((p) => p.id));
    if (ok) setFolder({ ...folder, presentations: newOrder });
  };

  const handleMoveDown = async (index: number) => {
    if (!folder || index >= folder.presentations.length - 1) return;
    const newOrder = [...folder.presentations];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    const ok = await reorderPresentations(folder.id, newOrder.map((p) => p.id));
    if (ok) setFolder({ ...folder, presentations: newOrder });
  };

  if (loading) return <Page><Spinner /></Page>;
  if (!folder)
    return (
      <Page>
        <EmptyState
          icon={FolderX}
          title="Departamento não encontrado"
          action={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate("/folders")}>Departamentos</Button>}
        />
      </Page>
    );

  const limit = plan.presentationLimit;
  const full = limit !== null && folder.presentations.length >= limit;
  const last = folder.presentations.length - 1;

  return (
    <Page width={1040}>
      <Button variant="ghost" size="sm" icon={ArrowLeft} className="-ml-2 mb-3" onClick={() => navigate("/folders")}>
        Departamentos
      </Button>
      <PageHeader
        eyebrow="Departamento"
        title={folder.name}
        actions={<span className="text-caption text-fg-subtle">{limit === null ? `${folder.presentations.length} apresentações` : `${folder.presentations.length}/${limit} apresentações`}</span>}
      />

      <Card className="p-4 mb-6 flex items-center gap-2">
        <TextInput
          placeholder="Nome da nova apresentação…"
          value={newPresName}
          onChange={(e) => setNewPresName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreatePresentation()}
          disabled={full}
        />
        <Button icon={Plus} onClick={handleCreatePresentation} disabled={!newPresName.trim() || full}>
          Criar
        </Button>
      </Card>

      {full && (
        <div className="mb-5">
          <PlanHint>
            Este departamento chegou ao limite de {limit} apresentações do plano {plan.name}.
          </PlanHint>
        </div>
      )}

      {(actionMsg || error) && (
        <div className="mb-5">
          {actionMsg && <Notice tone="success">{actionMsg}</Notice>}
          {error && <Notice tone="danger">{error}</Notice>}
        </div>
      )}

      {folder.presentations.length === 0 ? (
        <Card>
          <EmptyState icon={Presentation} title="Nenhuma apresentação" description="Crie a primeira no campo acima." />
        </Card>
      ) : (
        <div className="flex flex-col gap-2.5">
          {folder.presentations.map((pres, i) => (
            <Card key={pres.id} className="p-4 flex items-center gap-4 hover:border-border-strong transition-colors">
              <IconTile icon={GalleryHorizontalEnd} tone="brand" />

              {editingId === pres.id ? (
                <div className="flex-1 min-w-0">
                  <TextInput
                    autoFocus
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleRenamePresentation(pres.id);
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    onBlur={() => handleRenamePresentation(pres.id)}
                  />
                </div>
              ) : (
                <div className="flex-1 min-w-0">
                  <h3 className="m-0 text-title-sm text-fg truncate">{pres.name}</h3>
                  <p className="m-0 text-caption text-fg-subtle">
                    {pres.slides.length} {pres.slides.length === 1 ? "slide" : "slides"}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-1 shrink-0">
                <Button variant="secondary" size="sm" icon={Pencil} onClick={() => navigate(`/folders/${folder.id}/presentations/${pres.id}/edit`)}>
                  Editar
                </Button>
                <Button size="sm" icon={Cast} className="mr-2" onClick={() => navigate(`/folders/${folder.id}/presentations/${pres.id}/present`)}>
                  Apresentar
                </Button>
                <IconButton
                  icon={Pencil}
                  label="Renomear"
                  onClick={() => {
                    setEditingId(pres.id);
                    setEditingName(pres.name);
                  }}
                />
                <IconButton icon={ChevronUp} label="Subir" onClick={() => handleMoveUp(i)} disabled={i === 0} />
                <IconButton icon={ChevronDown} label="Descer" onClick={() => handleMoveDown(i)} disabled={i >= last} />
                <IconButton icon={Trash2} label="Excluir" className="text-danger hover:text-danger hover:bg-danger-soft" onClick={() => handleDeletePresentation(pres.id)} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
