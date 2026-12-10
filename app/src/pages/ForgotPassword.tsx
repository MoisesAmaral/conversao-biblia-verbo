import { useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MailCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { Button, Field, IconTile, Notice, TextInput } from "../components/ui";

function BackToLogin() {
  return (
    <Link to="/login" className="inline-flex items-center justify-center gap-1.5 text-body-sm font-semibold text-fg-muted hover:text-fg transition-colors">
      <ArrowLeft size={16} strokeWidth={1.75} />
      Voltar para o login
    </Link>
  );
}

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError("");
    const { error: resetError } = await sendPasswordReset(email.trim());
    setLoading(false);
    // Sempre mostramos sucesso, mesmo se o e-mail não existir — não confirmamos
    // pra quem tenta adivinhar e-mails cadastrados se uma conta existe ou não.
    if (resetError) {
      setError(resetError);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthLayout title="Verifique seu e-mail" subtitle="Enviamos um link de recuperação." icon={<IconTile icon={MailCheck} tone="success" />}>
        <p className="m-0 mb-8 text-body text-fg-muted">
          Se <strong className="text-fg">{email}</strong> estiver cadastrado, você vai receber um link para redefinir sua senha em instantes.
        </p>
        <BackToLogin />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Esqueci minha senha" subtitle="Informe seu e-mail para receber o link de redefinição.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <Field label="E-mail">
          <TextInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@igreja.com"
            autoComplete="email"
            autoFocus
            className="h-control-lg"
          />
        </Field>

        {error && <Notice tone="danger">{error}</Notice>}

        <Button type="submit" size="lg" block loading={loading} disabled={!email || loading}>
          {loading ? "Enviando…" : "Enviar link de recuperação"}
        </Button>
        <BackToLogin />
      </form>
    </AuthLayout>
  );
}
