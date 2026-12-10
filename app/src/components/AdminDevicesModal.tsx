import { useCallback, useEffect, useState } from "react";
import { Laptop } from "lucide-react";
import { supabase } from "../lib/supabase";
import { Button, Modal, Notice, Spinner } from "./ui";

interface Device { id: string; label: string | null; activated_at: string; last_seen_at: string; }

const fmt = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Admin: computadores com o app Windows ativado numa conta (biblia.devices). */
export default function AdminDevicesModal({ userId, email, onClose }: { userId: string; email: string | null; onClose: () => void }) {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.rpc("admin_list_devices", { p_user_id: userId });
    if (err || !data?.ok) { setError("Não foi possível carregar os computadores."); setDevices([]); return; }
    setDevices(data.devices as Device[]);
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const deactivate = async (id: string) => {
    const { data, error: err } = await supabase.rpc("deactivate_device", { p_id: id });
    if (err || !data?.ok) { setError("Não foi possível desativar."); return; }
    load();
  };

  return (
    <Modal title="Computadores ativados" description={email ?? undefined} onClose={onClose} width={560}>
      {error && <div className="mb-3"><Notice>{error}</Notice></div>}
      {devices === null ? (
        <Spinner />
      ) : devices.length === 0 ? (
        <p className="m-0 text-body-sm text-fg-muted">Nenhum computador com o app Windows.</p>
      ) : (
        <div className="divide-y divide-border">
          {devices.map((d) => (
            <div key={d.id} className="flex items-center gap-3 py-3">
              <Laptop size={18} strokeWidth={1.75} className="text-fg-muted shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="m-0 text-label text-fg truncate">{d.label ?? "Computador"}</p>
                <p className="m-0 text-caption text-fg-muted">Ativado {fmt(d.activated_at)} · visto {fmt(d.last_seen_at)}</p>
              </div>
              <Button size="sm" variant="danger-outline" onClick={() => deactivate(d.id)}>Desativar</Button>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
