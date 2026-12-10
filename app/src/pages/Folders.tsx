import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Folder as FolderIcon, FolderPlus, Plus, Pencil, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import { Button, Card, EmptyState, IconButton, IconTile, Notice, Page, PageHeader, Spinner, TextInput } from "../components/ui";
import { useApp } from "../context/AppContext";
import { PlanHint } from "../components/PlanHint";
import { formatLimit } from "../lib/plans";
import { Folder, getFolders, createFolder, renameFolder, deleteFolder, reorderFolders } from "../lib/folders";

export default function Folders() {
  const navigate = useNavigate();
  const { plan } = useApp();

  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFolderName, setNewFolderName] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  useEffect(() => {
    loadFolders();
  }, []);

  const loadFolders = async () => {
    setLoading(true);
    const f = await getFolders();
    setFolders(f);
    setLoading(false);
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    setError("");
    try {
      const folder = await createFolder(newFolderName);
      setFolders((prev) => [...prev, folder]);
      setNewFolderName("");
      setActionMsg(`Departamento "${folder.name}" criado!`);
      setTimeout(() => setActionMsg(""), 3000);
    } catch (e: any) {
      setError(e.message ?? "Não foi possível criar o departamento.");
      setTimeout(() => setError(""), 4000);
    }
  };

  const handleRenameFolder = async (folderId: string) => {
    if (!editingName.trim()) return;
    const ok = await renameFolder(folderId, editingName);
    if (ok) {
      setFolders((prev) => prev.map((f) => (f.id === folderId ? { ...f, name: editingName } : f)));
      setEditingId(null);
      setEditingName("");
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (!confirm("Tem certeza? Esta ação não pode ser desfeita.")) return;
    const ok = await deleteFolder(folderId);
    if (ok) {
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      setActionMsg("Departamento removido!");
      setTimeout(() => setActionMsg(""), 3000);
    }
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const newOrder = [...folders];
    [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
    const ok = await reorderFolders(newOrder.map((f) => f.id));
    if (ok) setFolders(newOrder);
  };

  const handleMoveDown = async (index: number) => {
    if (index >= folders.length - 1) return;
    const newOrder = [...folders];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    const ok = await reorderFolders(newOrder.map((f) => f.id));
    if (ok) setFolders(newOrder);
  };

  const limit = plan.folderLimit;
  const full = limit !== null && folders.length >= limit;

  return (
    <Page width={1040}>
      <PageHeader
        title="Departamentos"
        subtitle="Louvor, Infantil, Jovens… organize as apresentações por área."
        actions={<span className="text-caption text-fg-subtle">{limit === null ? `${folders.length} departamentos` : `${folders.length}/${formatLimit(limit)} departamentos`}</span>}
      />

      <Card className="p-4 mb-6 flex items-center gap-2">
        <TextInput
          placeholder="Nome do departamento (ex: Jovens, Culto, Crianças…)"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()}
          disabled={full}
        />
        <Button icon={Plus} onClick={handleCreateFolder} disabled={!newFolderName.trim() || full}>
          Criar
        </Button>
      </Card>

      {full && (
        <div className="mb-5">
          <PlanHint>
            Você usou os {limit} departamentos do plano {plan.name}. Para criar mais, mude de plano.
          </PlanHint>
        </div>
      )}

      {(actionMsg || error) && (
        <div className="mb-5">
          {actionMsg && <Notice tone="success">{actionMsg}</Notice>}
          {error && <Notice tone="danger">{error}</Notice>}
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : folders.length === 0 ? (
        <Card>
          <EmptyState icon={FolderPlus} title="Nenhum departamento" description="Crie o primeiro departamento no campo acima." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {folders.map((folder, i) => (
            <Card key={folder.id} className="p-5 hover:border-border-strong transition-colors">
              <div className="flex items-start gap-3.5 mb-4">
                <IconTile icon={FolderIcon} tone="brand" />
                <div className="flex-1 min-w-0">
                  {editingId === folder.id ? (
                    <TextInput
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameFolder(folder.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      onBlur={() => handleRenameFolder(folder.id)}
                    />
                  ) : (
                    <>
                      <h3 className="m-0 text-title-sm text-fg truncate">{folder.name}</h3>
                      <p className="m-0 mt-0.5 text-caption text-fg-subtle">
                        {folder.presentations.length} {folder.presentations.length === 1 ? "apresentação" : "apresentações"}
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button className="flex-1" onClick={() => navigate(`/folders/${folder.id}`)}>
                  Abrir
                </Button>
                <IconButton
                  icon={Pencil}
                  label="Renomear"
                  onClick={() => {
                    setEditingId(folder.id);
                    setEditingName(folder.name);
                  }}
                />
                <IconButton icon={ChevronUp} label="Subir" onClick={() => handleMoveUp(i)} disabled={i === 0} />
                <IconButton icon={ChevronDown} label="Descer" onClick={() => handleMoveDown(i)} disabled={i >= folders.length - 1} />
                <IconButton icon={Trash2} label="Excluir" className="text-danger hover:text-danger hover:bg-danger-soft" onClick={() => handleDeleteFolder(folder.id)} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
