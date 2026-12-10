import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

/** Aviso discreto de limite do plano, com atalho para a tela de planos. */
export function PlanHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-brand/30 bg-brand-soft px-4 py-3 text-body-sm text-fg">
      <Sparkles size={18} strokeWidth={1.75} className="text-brand shrink-0" />
      <span className="flex-1">{children}</span>
      <Link to="/settings?secao=plano" className="font-semibold text-brand hover:underline whitespace-nowrap">
        Ver planos
      </Link>
    </div>
  );
}
