import { useState, FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth, SessionBlock } from "../context/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { Button, Field, IconButton, Notice, TextInput } from "../components/ui";

export default function Login() {
  const { signIn, licenseNotice } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const to = searchParams.get("to") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sessionBlock, setSessionBlock] = useState<SessionBlock | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError("");
    setSessionBlock(null);
    const result = await signIn(email.trim(), password);
    setLoading(false);
    if (result.sessionBlock) {
      setSessionBlock(result.sessionBlock);
      return;
    }
    if (result.error) {
      setError(result.error);
      return;
    }
    navigate(to, { replace: true });
  }

  return (
    <AuthLayout
      title="Entrar"
      subtitle="Acesse sua conta para continuar."
      footer={
        <p className="m-0 text-center text-body-sm text-fg-muted">
          Ainda não é assinante?{" "}
          <a href="https://bibliaverbo.com.br" className="font-semibold text-brand hover:underline">
            Conheça a Bíblia Verbo
          </a>
        </p>
      }
    >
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

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-body-sm font-semibold text-fg">
              Senha
            </label>
            <Link to="/forgot-password" className="text-body-sm font-semibold text-brand hover:underline">
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <TextInput
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="h-control-lg pr-12"
            />
            <IconButton
              icon={showPassword ? EyeOff : Eye}
              label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              size="sm"
              tabIndex={-1}
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => setShowPassword((v) => !v)}
            />
          </div>
        </div>

        {sessionBlock && (
          <Notice tone="warning">
            <strong className="block">Esta conta já está em uso em outro dispositivo.</strong>
            <span className="block mt-1">
              {sessionBlock.deviceLabel ?? "Outro dispositivo"}
              {sessionBlock.claimedAt && ` · desde ${new Date(sessionBlock.claimedAt).toLocaleString("pt-BR")}`}
            </span>
            <span className="block mt-1">Saia da conta no outro dispositivo para entrar aqui.</span>
          </Notice>
        )}

        {error && <Notice tone="danger">{error}</Notice>}
        {!error && licenseNotice && <Notice tone="warning">{licenseNotice}</Notice>}

        <Button type="submit" size="lg" block loading={loading} disabled={!email || !password || loading}>
          {loading ? "Entrando…" : "Entrar"}
        </Button>
      </form>
    </AuthLayout>
  );
}
