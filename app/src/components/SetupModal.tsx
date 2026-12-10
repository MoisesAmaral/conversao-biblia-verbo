import { useRef, useState, ChangeEvent } from "react";
import { ImagePlus, Upload } from "lucide-react";
import { Button, Field, Modal, Notice, TextInput } from "./ui";
import { PlanHint } from "./PlanHint";
import { minPlanFor } from "../lib/plans";
import { supabase } from "../lib/supabase";
import { offlineAsset } from "../lib/desktop";
import { useAuth } from "../context/AuthContext";
import { useApp } from "../context/AppContext";

interface Props {
  onClose?: () => void;
}

export default function SetupModal({ onClose }: Props) {
  const { session } = useAuth();
  const { profile, refreshProfile, plan } = useApp();
  const [churchName, setChurchName] = useState(profile?.church_name ?? "");
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickLogo() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  async function handleSave() {
    if (!churchName.trim() || !session) return;
    setSaving(true);
    setError("");

    try {
      let logoPath = profile?.church_logo_path ?? null;
      if (logoFile) {
        const ext = logoFile.name.split(".").pop() || "png";
        const path = `${session.user.id}/logo.${ext}`;
        const { error: uploadError } = await supabase.storage.from("church-logos").upload(path, logoFile, { upsert: true });
        if (uploadError) throw uploadError;
        logoPath = path;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ church_name: churchName.trim(), church_logo_path: logoPath })
        .eq("id", session.user.id);
      if (updateError) throw updateError;

      await refreshProfile();
      onClose?.();
    } catch (e: any) {
      setError(e.message ?? "Erro ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  const currentLogoUrl = profile?.church_logo_path
    ? offlineAsset(supabase.storage.from("church-logos").getPublicUrl(profile.church_logo_path).data.publicUrl)
    : null;

  return (
    <Modal
      title="Dados da igreja"
      description="Personalize o app para a sua igreja. Dá para alterar depois pelo avatar na barra lateral."
      onClose={onClose}
      width={460}
      footer={
        <>
          {onClose && (
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
          )}
          <Button onClick={handleSave} loading={saving} disabled={!churchName.trim() || saving}>
            {saving ? "Salvando…" : onClose ? "Salvar" : "Confirmar e entrar"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 pt-2">
        {!plan.churchLogo && (
          <PlanHint>Logo e nome da igreja na Tela 2 a partir do plano {minPlanFor((p) => p.churchLogo).name}.</PlanHint>
        )}
        <div className={`flex flex-col gap-1.5 ${plan.churchLogo ? "" : "opacity-50 pointer-events-none"}`} aria-disabled={!plan.churchLogo}>
          <span className="text-body-sm font-semibold text-fg">Logo da igreja</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={pickLogo}
              aria-label="Escolher logo"
              className="w-[72px] h-[72px] rounded-lg border border-dashed border-border-strong bg-surface-sunken grid place-items-center shrink-0 overflow-hidden text-fg-subtle hover:border-brand hover:text-brand transition-colors"
            >
              {logoPreview || currentLogoUrl ? (
                <img src={logoPreview || currentLogoUrl || ""} alt="Logo da igreja" className="w-full h-full object-contain" />
              ) : (
                <ImagePlus size={24} strokeWidth={1.75} />
              )}
            </button>
            <div className="flex flex-col gap-1">
              <Button variant="secondary" size="sm" icon={Upload} onClick={pickLogo} className="self-start">
                Escolher imagem
              </Button>
              <span className="text-caption text-fg-muted">PNG, JPG ou WebP</span>
            </div>
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="hidden" />
          </div>
        </div>

        <Field label="Nome da igreja">
          <TextInput
            value={churchName}
            onChange={(e) => setChurchName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSave()}
            placeholder="Ex: Igreja Batista Central"
            autoFocus
          />
        </Field>

        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}
