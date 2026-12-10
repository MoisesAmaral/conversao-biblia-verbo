import { useEffect, useState, FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { Button, Field, IconTile, Notice, TextInput } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { supabase } from "../lib/supabase";
import { claimSession } from "../lib/sessionGuard";

export default function ResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();

  // O link do e-mail de recuperação abre uma sessão temporária via
  // detectSessionInUrl — esperamos esse evento antes de liberar o formulário,
  // pra não mostrar "link inválido" só porque o Supabase ainda não processou.
  const [ready, setReady] = useState(false);
  const [validLink, setValidLink] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setValidLink(true);
        setReady(true);
      }
    });

    // Se o evento já tiver disparado antes deste componente montar, confirma
    // pela sessão atual em vez de ficar esperando pra sempre.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setValidLink(true);
      setReady(true);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    setError("");
    const { error: updateError } = await updatePassword(password);
    setLoading(false);
    if (updateError) {
      setError(updateError);
      return;
    }
    // A sessão desta página não passou pela reivindicação de dispositivo (ver
    // AuthContext) — reivindica agora, com a senha já definida, pra não cair
    // sem sessão no primeiro heartbeat depois de entrar em "/".
    await claimSession();
    setDone(true);
    setTimeout(() => navigate("/", { replace: true }), 2000);
  }

  if (!ready) return null;

  if (!validLink) {
    return (
      <AuthLayout title="Link inválido ou expirado" subtitle="Peça um novo link de redefinição." icon={<IconTile icon={TriangleAlert} tone="danger" />}>
        <p className="m-0 mb-8 text-body text-fg-muted">Esse link já foi usado ou expirou. Solicite um novo na tela "Esqueci minha senha".</p>
        <Link
          to="/forgot-password"
          className="inline-flex items-center justify-center w-full h-control-lg rounded-md bg-brand text-brand-contrast text-label hover:bg-brand-hover transition-colors"
        >
          Pedir novo link
        </Link>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Senha redefinida" subtitle="Redirecionando…" icon={<IconTile icon={CircleCheck} tone="success" />}>
        <p className="m-0 text-body text-fg-muted">Sua senha foi atualizada com sucesso.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Defina sua nova senha" subtitle="Escolha uma senha forte para sua conta.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Field label="Nova senha" hint="Pelo menos 6 caracteres.">
          <TextInput
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            autoFocus
            className="h-control-lg"
          />
        </Field>
        <Field label="Confirmar nova senha">
          <TextInput
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            className="h-control-lg"
          />
        </Field>

        {error && <Notice tone="danger">{error}</Notice>}

        <Button type="submit" size="lg" block loading={loading} disabled={!password || !confirmPassword || loading}>
          {loading ? "Salvando…" : "Salvar nova senha"}
        </Button>
      </form>
    </AuthLayout>
  );
}
