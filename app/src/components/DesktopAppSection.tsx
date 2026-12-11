import { useCallback, useEffect, useState } from "react";
import { Check, Download, Laptop, Trash2, WifiOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useApp } from "../context/AppContext";
import { DESKTOP_DOWNLOAD_URL, minPlanFor } from "../lib/plans";
import { Button, Card, EmptyState, IconTile, Notice, Pill, Spinner } from "./ui";
import { desktop } from "../lib/desktop";
import { downloadBibleVersion } from "../lib/offlineBible";

interface Device { id: string; label: string | null; activated_at: string; last_seen_at: string; }

const fmt = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Dentro do app Windows: versões da Bíblia baixadas neste computador. */
function OfflineBibles() {
  const { versions, books } = useApp();
  const [local, setLocal] = useState<string[] | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [error, setError] = useState("");

  const refresh = useCallback(() => { desktop?.bible.list().then(setLocal); }, []);
  useEffect(refresh, [refresh]);

  const download = async (id: string) => {
    const v = versions.find((x) => x.id === id);
    if (!v) return;
    setError("");
    setProgress((p) => ({ ...p, [id]: 0 }));
    try {
      await downloadBibleVersion(v, books, (pct) => setProgress((p) => ({ ...p, [id]: pct })));
      refresh();
    } catch {
      setError(`Não foi possível baixar a ${v.abbreviation}. Confira a internet e tente de novo.`);
    }
    setProgress(({ [id]: _done, ...rest }) => rest);
  };

  const remove = async (id: string) => {
    if (!window.confirm("Apagar esta versão do computador? Sem internet ela deixa de abrir.")) return;
    await desktop?.bible.remove(id);
    refresh();
  };

  return (
    <>
      <p className="m-0 mb-3 overline">Bíblias neste computador</p>
      {error && <div className="mb-3"><Notice>{error}</Notice></div>}
      <Card className="divide-y divide-border mb-8">
        {local === null ? (
          <div className="p-5"><Spinner /></div>
        ) : (
          versions.map((v) => {
            const has = local.includes(v.id);
            const pct = progress[v.id];
            return (
              <div key={v.id} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <p className="m-0 text-label text-fg">{v.abbreviation} <span className="text-fg-muted font-normal">· {v.name}</span></p>
                  {pct !== undefined && (
                    <div className="mt-2 h-1.5 rounded-full bg-surface-sunken overflow-hidden">
                      <div className="h-full bg-brand transition-[width]" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
                {pct !== undefined ? (
                  <span className="text-caption text-fg-muted tabular-nums">{pct}%</span>
                ) : has ? (
                  <>
                    <Pill tone="success" icon={Check}>Offline</Pill>
                    <Button variant="ghost" size="sm" icon={Trash2} onClick={() => remove(v.id)}>Apagar</Button>
                  </>
                ) : (
                  <Button variant="secondary" size="sm" icon={Download} onClick={() => download(v.id)}>Baixar</Button>
                )}
              </div>
            );
          })
        )}
      </Card>
    </>
  );
}

/** Configurações → App para Windows: download e computadores ativados (biblia.devices). */
export default function DesktopAppSection() {
  const { plan, isAdmin } = useApp();
  const navigate = useNavigate();
  const limit = isAdmin ? Infinity : plan.desktopDevices;
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.rpc("my_devices");
    if (err || !data?.ok) { setError("Não foi possível carregar os computadores."); setDevices([]); return; }
    setDevices(data.devices as Device[]);
  }, []);

  useEffect(() => { if (limit > 0) load(); }, [limit, load]);

  const deactivate = async (d: Device) => {
    if (!window.confirm(`Desativar "${d.label ?? "este computador"}"? O app para de funcionar nele até você entrar de novo.`)) return;
    setBusy(d.id);
    const { data, error: err } = await supabase.rpc("deactivate_device", { p_id: d.id });
    setBusy(null);
    if (err || !data?.ok) { setError("Não foi possível desativar. Tente de novo."); return; }
    load();
  };

  if (limit === 0) {
    const min = minPlanFor((p) => p.desktopDevices > 0);
    return (
      <Card className="p-6">
        <EmptyState
          icon={Laptop}
          title={`App para Windows a partir do plano ${min.name}`}
          description="Instale no computador da igreja e projete mesmo sem internet. No seu plano, a Bíblia Verbo funciona pelo navegador."
          action={<Button onClick={() => navigate("/settings?secao=plano")}>Ver planos</Button>}
        />
      </Card>
    );
  }

  return (
    <>
      {desktop ? (
        <OfflineBibles />
      ) : (
      <>
      <Card className="p-5 mb-4 flex flex-wrap items-center gap-4">
        <IconTile icon={WifiOff} />
        <div className="flex-1 min-w-[220px]">
          <p className="m-0 text-label text-fg">Bíblia Verbo para Windows</p>
          <p className="m-0 mt-0.5 text-caption text-fg-muted">
            Funciona sem internet. Conecte pelo menos uma vez por mês para confirmar a assinatura.
          </p>
        </div>
        <Button icon={Download} onClick={() => window.open(DESKTOP_DOWNLOAD_URL, "_blank", "noopener")}>
          Baixar para Windows
        </Button>
      </Card>

      <Card className="p-5 mb-6">
        <p className="m-0 mb-3 overline">Como instalar</p>
        <ol className="m-0 pl-5 list-decimal space-y-2 text-body-sm text-fg-muted marker:text-fg-subtle">
          <li>Abra o arquivo <span className="text-fg">Biblia-Verbo-Setup.exe</span> que você baixou.</li>
          <li>
            Se o Windows mostrar <span className="text-fg">"O Windows protegeu o computador"</span>, clique em{" "}
            <span className="text-fg">Mais informações</span> e depois em <span className="text-fg">Executar assim mesmo</span>.
            É um aviso normal de apps novos.
          </li>
          <li>Abra o app e entre com este mesmo e-mail: o computador é ativado na hora.</li>
        </ol>
      </Card>
      </>
      )}

      <div className="flex items-baseline justify-between mb-3">
        <p className="m-0 overline">Computadores ativados</p>
        {Number.isFinite(limit) && devices && (
          <p className="m-0 text-caption text-fg-muted">{devices.length} de {limit} no plano {plan.name}</p>
        )}
      </div>

      {error && <div className="mb-3"><Notice>{error}</Notice></div>}

      {devices === null ? (
        <Spinner />
      ) : devices.length === 0 ? (
        <Card className="p-5 text-body-sm text-fg-muted">
          Nenhum computador ainda. Instale o app e entre com este e-mail: o computador é ativado na hora.
        </Card>
      ) : (
        <Card className="divide-y divide-border">
          {devices.map((d) => (
            <div key={d.id} className="flex items-center gap-4 px-5 py-4">
              <Laptop size={20} strokeWidth={1.75} className="text-fg-muted shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="m-0 text-label text-fg truncate">{d.label ?? "Computador"}</p>
                <p className="m-0 text-caption text-fg-muted">
                  Ativado em {fmt(d.activated_at)} · visto em {fmt(d.last_seen_at)}
                </p>
              </div>
              <Button variant="secondary" size="sm" disabled={busy === d.id} onClick={() => deactivate(d)}>
                Desativar
              </Button>
            </div>
          ))}
        </Card>
      )}

      <p className="m-0 mt-4 text-caption text-fg-subtle">
        Trocou de computador? Desative o antigo aqui e entre no novo. Um computador desativado sem internet ainda
        funciona até a licença dele vencer (no máximo o fim do período pago).
      </p>
    </>
  );
}
