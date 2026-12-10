import { ChevronDown, LogOut, MonitorOff, MonitorCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useApp } from "../../context/AppContext";
import { Divider, Pill } from "../ui";

/** Barra inferior (40px): conta · Sair · Tela 2 · versão da Bíblia · versão do app. */
export default function StatusBar() {
  const { session, signOut } = useAuth();
  const { versions, currentVersion, setVersion, presentationActive } = useApp();

  const handleSignOut = () => {
    if (confirm("Sair da sua conta neste navegador?")) void signOut();
  };

  return (
    <footer className="h-10 shrink-0 flex items-center gap-1 pl-4 pr-2 bg-surface border-t border-border text-body-sm text-fg-muted">
      <span className="truncate max-w-[260px]">{session?.user.email}</span>
      <button type="button" onClick={handleSignOut} className="h-8 px-2 inline-flex items-center gap-1.5 rounded-sm font-medium hover:bg-surface-hover hover:text-fg">
        <LogOut size={16} strokeWidth={1.75} />
        Sair
      </button>
      <span className="flex-1" />
      {presentationActive ? (
        <Pill tone="success" icon={MonitorCheck}>
          Tela 2 aberta
        </Pill>
      ) : (
        <Pill tone="neutral" icon={MonitorOff}>
          Tela 2 fechada
        </Pill>
      )}
      <Divider vertical className="mx-1.5" />
      <label className="relative h-8 inline-flex items-center rounded-sm hover:bg-surface-hover">
        <span className="sr-only">Versão da Bíblia</span>
        <select
          value={currentVersion?.id ?? ""}
          onChange={(e) => {
            const v = versions.find((x) => x.id === e.target.value);
            if (v) setVersion(v);
          }}
          className="appearance-none bg-transparent border-0 h-8 pl-2 pr-6 font-medium text-fg-muted cursor-pointer outline-none"
        >
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.abbreviation}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-1.5 pointer-events-none" />
      </label>
      <Divider vertical className="mx-1.5" />
      <span className="font-mono text-caption text-fg-subtle px-2">web</span>
    </footer>
  );
}
