import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./shell/Sidebar";
import StatusBar from "./shell/StatusBar";

interface Props {
  children: ReactNode;
  onOpenSettings: () => void;
}

// Telas de operação (fila ao vivo, editor de slides) precisam de largura: a
// navegação vira um trilho de ícones de 72px.
const COMPACT = [/^\/live/, /^\/launcher/, /^\/folders\/[^/]+\/presentations\//];

export default function AppShell({ children, onOpenSettings }: Props) {
  const { pathname } = useLocation();
  const compact = COMPACT.some((r) => r.test(pathname));

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-bg text-fg">
      <div className="flex flex-1 min-h-0">
        <Sidebar compact={compact} onOpenChurch={onOpenSettings} />
        <main className="flex-1 min-w-0 min-h-0 flex flex-col">{children}</main>
      </div>
      <StatusBar />
    </div>
  );
}
