import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { desktop, UpdateInfo } from "../lib/desktop";
import { Logo } from "./Logo";

/**
 * Só no app Windows: faixa de 32px no topo para arrastar a janela (os botões
 * minimizar/maximizar/fechar são os nativos do Windows, desenhados por cima) e
 * o aviso de atualização. O CSS de html.is-desktop desconta essa faixa da altura.
 */
export default function DesktopChrome() {
  const { theme } = useTheme();
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    // Mesmas cores de --surface e --text-muted dos tokens.
    desktop?.setTitleBar(theme === "dark" ? { color: "#1a1d24", symbolColor: "#bec2ce" } : { color: "#ffffff", symbolColor: "#474955" });
  }, [theme]);

  useEffect(() => desktop?.onUpdate(setUpdate), []);

  if (!desktop) return null;
  return (
    <div className="app-drag fixed inset-x-0 top-0 z-[60] flex h-8 items-center gap-3 border-b border-border bg-surface pl-3 pr-[150px] select-none">
      <Logo variant="mark" className="h-4 w-4" alt="" />
      <span className="text-caption font-semibold text-fg-muted">Bíblia Verbo</span>
      {update && (
        <span className="app-no-drag ml-auto flex items-center gap-2 text-caption text-fg-muted">
          {update.status === "downloaded" ? (
            <>
              Versão {update.version} pronta.
              <button type="button" className="font-semibold text-brand hover:underline" onClick={() => desktop?.installUpdate()}>
                Reiniciar e atualizar
              </button>
            </>
          ) : (
            <>Baixando a versão {update.version}…</>
          )}
        </span>
      )}
    </div>
  );
}
