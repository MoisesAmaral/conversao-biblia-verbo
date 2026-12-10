import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { claimSession, heartbeatSession, releaseSession } from "../lib/sessionGuard";
import { presentationBus } from "../lib/presentationBus";
import { cacheClear, desktop, isDesktop, LicensePayload, licenseErrorMessage, WEB_APP_URL } from "../lib/desktop";

/** Sem mexer no app por este tempo (e sem Tela 2 aberta), a conta sai. */
const IDLE_LOGOUT_MS = 60 * 60_000;
const IDLE_WARNING_MS = 55 * 60_000;
/** Presença no banco expira em 5 min; renovamos bem antes disso. */
const HEARTBEAT_EVERY_MS = 60_000;
/** App Windows: com internet, reconfirma a licença de tempos em tempos. */
const LICENSE_REFRESH_MS = 6 * 60 * 60_000;

/**
 * App Windows sem internet e sem sessão do Supabase guardada: entra com os dados
 * da licença assinada. Só id e e-mail são usados offline; chamadas ao Supabase
 * falham e cada tela cai na cópia local.
 */
function offlineSession(p: LicensePayload): Session {
  return { access_token: "", refresh_token: "", expires_in: 0, token_type: "bearer", user: { id: p.sub, email: p.email ?? undefined } } as unknown as Session;
}

export interface SessionBlock {
  deviceLabel: string | null;
  claimedAt: string | null;
}

interface AuthContextType {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null; sessionBlock?: SessionBlock }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
  idleWarning: boolean;
  continueSession: () => Promise<void>;
  /** App Windows: por que a licença foi recusada (mostrado na tela de login). */
  licenseNotice: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Traduz as mensagens de erro mais comuns do Supabase Auth — o resto (raro)
// passa a mensagem original, melhor que nada. Não cobre o bloqueio de sessão
// única: isso não é um erro do Supabase Auth, é uma regra nossa por cima de
// um login que teve sucesso — por isso signIn() retorna sessionBlock à parte.
function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (message.includes("Email not confirmed")) return "Confirme seu e-mail antes de entrar.";
  if (message.includes("Password should be at least")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (message.includes("For security purposes")) return "Muitas tentativas seguidas. Aguarde um instante e tente de novo.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [idleWarning, setIdleWarning] = useState(false);
  const [licenseNotice, setLicenseNotice] = useState<string | null>(null);
  const lastActivityAt = useRef(Date.now());
  const lastHeartbeatAt = useRef(0);

  useEffect(() => {
    // /reset-password é onde os links de convite e recuperação de senha caem
    // (redirect_to fixo em AuthContext/admin-create-seller/hotmart-webhook).
    // A sessão que chega ali é temporária, só pra trocar a senha — reivindicar
    // o dispositivo agora derrubaria essa mesma sessão se a conta já estiver
    // em uso em outra máquina (ex.: app desktop aberto), fazendo o link parecer
    // "inválido" mesmo sendo válido. A reivindicação de verdade acontece depois,
    // no próximo carregamento normal da página (já fora de /reset-password).
    const isRecoveryLanding = window.location.pathname === "/reset-password";

    supabase.auth.getSession().then(async ({ data }) => {
      if (desktop) {
        // Windows: a licença do computador substitui a sessão única do navegador.
        const local = await desktop.license.get();
        if (data.session) {
          const r = await desktop.license.refresh(data.session.access_token, false);
          if (r.ok || ((r.error === "offline" || r.error === "server_error" || r.error === "not_authenticated") && local.status === "valid")) {
            setSession(data.session);
          } else if (r.error === "offline" || r.error === "server_error") {
            setLicenseNotice(licenseErrorMessage(r));
          } else {
            await desktop.license.clear();
            await supabase.auth.signOut({ scope: "local" });
            setLicenseNotice(licenseErrorMessage(r));
          }
        } else if (local.status === "valid") {
          setSession(offlineSession(local.payload));
        } else if (local.status === "expired" || local.status === "clock") {
          setLicenseNotice("A licença deste computador precisa ser confirmada. Conecte à internet e entre de novo.");
        }
        setLoading(false);
        return;
      }
      if (data.session && !isRecoveryLanding) {
        // Reafirma a sessão deste dispositivo (idempotente pro mesmo session_id).
        // Só falha de verdade se um admin liberou a vaga e outra máquina assumiu
        // enquanto esta aba estava aberta/adormecida — nesse caso desloga aqui.
        const claim = await claimSession();
        if (!claim.ok) {
          await supabase.auth.signOut({ scope: "local" });
          setSession(null);
          setLoading(false);
          return;
        }
      }
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Windows offline: a sessão inicial vazia não derruba quem entrou pela licença.
      if (isDesktop && !newSession && event !== "SIGNED_OUT") return;
      setSession(newSession);
      if (newSession) lastActivityAt.current = Date.now();
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Fechar a aba não é um evento confiável para liberar uma sessão (e uma aba
  // pode fechar enquanto outra da mesma conta continua em uso). Por isso a
  // presença é renovada enquanto há atividade e expira no banco após 5 min.
  //
  // Durante o culto ninguém mexe no computador por muito tempo (pregação): com a
  // Tela 2 aberta a sessão é mantida viva o tempo todo, e sem ela a conta só sai
  // depois de 1 hora parada. A própria Tela 2 (/presentation) não conta
  // inatividade nem mostra aviso — ela fica no projetor, ninguém clica nela.
  // App Windows: reconfirma a licença enquanto aberto (cancelamento, reembolso, PC desativado).
  useEffect(() => {
    const d = desktop;
    if (!d || !session?.access_token) return;
    const timer = window.setInterval(async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      const r = await d.license.refresh(data.session.access_token, false);
      if (!r.ok && r.error !== "offline" && r.error !== "server_error" && r.error !== "not_authenticated") {
        await d.license.clear();
        cacheClear();
        await supabase.auth.signOut({ scope: "local" });
        setLicenseNotice(licenseErrorMessage(r));
        setSession(null);
      }
    }, LICENSE_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [session?.access_token]);

  useEffect(() => {
    if (!session || isDesktop) {
      setIdleWarning(false);
      return;
    }
    // Em /reset-password a sessão é a temporária do link do e-mail e ainda não
    // reivindicou o dispositivo (ver o comentário do efeito acima). O heartbeat
    // falharia no primeiro toque de tecla e deslogaria a pessoa no meio da troca
    // de senha ("Auth session missing!"). A reivindicação acontece ao salvar.
    if (window.location.pathname === "/reset-password") return;
    if (window.location.pathname === "/presentation") return;

    let disposed = false;
    const signOutInactive = async () => {
      if (disposed) return;
      await releaseSession();
      await supabase.auth.signOut({ scope: "local" });
      setSession(null);
      setIdleWarning(false);
    };
    const touch = async () => {
      if (disposed) return;
      lastActivityAt.current = Date.now();
      setIdleWarning(false);
      if (lastActivityAt.current - lastHeartbeatAt.current < HEARTBEAT_EVERY_MS) return;
      lastHeartbeatAt.current = lastActivityAt.current;
      if (!(await heartbeatSession())) await signOutInactive();
    };
    const onActivity = () => { void touch(); };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "scroll", "touchstart"];
    events.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));

    const timer = window.setInterval(() => {
      const now = Date.now();
      // Projetando: conta como atividade e renova a presença sozinho.
      if (presentationBus.isOpen) {
        lastActivityAt.current = now;
        setIdleWarning(false);
        if (now - lastHeartbeatAt.current >= HEARTBEAT_EVERY_MS) {
          lastHeartbeatAt.current = now;
          void heartbeatSession().then((ok) => { if (!ok) void signOutInactive(); });
        }
        return;
      }
      const idleFor = now - lastActivityAt.current;
      if (idleFor >= IDLE_LOGOUT_MS) {
        void signOutInactive();
      } else if (idleFor >= IDLE_WARNING_MS) {
        setIdleWarning(true);
      }
    }, 10_000);

    return () => {
      disposed = true;
      window.clearInterval(timer);
      events.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, [session?.access_token]);

  const signIn: AuthContextType["signIn"] = async (email, password) => {
    const { data: signed, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: translateAuthError(error.message) };

    if (desktop) {
      // Login explícito no Windows: ativa este computador (ocupa uma vaga do plano).
      const r = await desktop.license.refresh(signed.session!.access_token, true);
      if (!r.ok) {
        await supabase.auth.signOut({ scope: "local" });
        return { error: licenseErrorMessage(r) };
      }
      setLicenseNotice(null);
      return { error: null };
    }

    const claim = await claimSession();
    if (!claim.ok) {
      await supabase.auth.signOut({ scope: "local" });
      if (claim.error === "session_in_use") {
        return { error: null, sessionBlock: { deviceLabel: claim.deviceLabel, claimedAt: claim.claimedAt } };
      }
      if (claim.error === "account_inactive") return { error: "Esta conta está inativa. Fale com o suporte." };
      return { error: "Não foi possível entrar. Tente novamente." };
    }
    return { error: null };
  };

  const signOut = async () => {
    if (desktop) {
      // Sair não libera a vaga do computador (isso é pelo web); só apaga a licença local.
      await desktop.license.clear();
      cacheClear();
      await supabase.auth.signOut({ scope: "local" });
      setSession(null);
      return;
    }
    await releaseSession();
    await supabase.auth.signOut({ scope: "local" });
  };

  const continueSession = async () => {
    lastActivityAt.current = Date.now();
    lastHeartbeatAt.current = lastActivityAt.current;
    setIdleWarning(false);
    if (!(await heartbeatSession())) {
      await supabase.auth.signOut({ scope: "local" });
      setSession(null);
    }
  };

  const sendPasswordReset: AuthContextType["sendPasswordReset"] = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${isDesktop ? WEB_APP_URL : window.location.origin}/reset-password`,
    });
    return { error: error ? translateAuthError(error.message) : null };
  };

  const updatePassword: AuthContextType["updatePassword"] = async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error: error ? translateAuthError(error.message) : null };
  };

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signOut, sendPasswordReset, updatePassword, idleWarning, continueSession, licenseNotice }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  return ctx;
}
