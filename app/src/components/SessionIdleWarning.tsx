import { useAuth } from "../context/AuthContext";
import { Button, Modal } from "./ui";

export function SessionIdleWarning() {
  const { idleWarning, continueSession, signOut } = useAuth();

  // Nunca na Tela 2: ela fica no projetor, à vista da igreja.
  if (!idleWarning || window.location.pathname === "/presentation") return null;

  return (
    <Modal
      title="Você ainda está aí?"
      description="Por segurança, sua sessão será encerrada em 5 minutos por inatividade."
      width={400}
      footer={
        <>
          <Button variant="ghost" onClick={() => void signOut()}>
            Sair
          </Button>
          <Button onClick={() => void continueSession()}>Continuar</Button>
        </>
      }
    />
  );
}
