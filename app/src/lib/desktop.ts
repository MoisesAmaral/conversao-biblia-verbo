/**
 * Ponte com o app Windows (pasta desktop/). O mesmo código do web roda dentro do
 * Electron; lá o preload expõe window.bibliaDesktop. No navegador ela não existe
 * e tudo aqui vira no-op: `isDesktop` é false.
 *
 * O que muda no Windows:
 *  - licença assinada por computador (Videira 1, Cedro 2), válida offline até
 *    o fim do período pago + 7 dias, em vez da sessão única do navegador;
 *  - Bíblia baixada no computador (funciona sem internet);
 *  - cópia local de perfil, livros e departamentos para abrir offline.
 */
import type { PlanId } from "./plans";
import type { BibleBook, Verse, Version } from "./bible";

export interface LicensePayload {
  v: 1;
  sub: string;
  email: string | null;
  dev: string;
  plan: PlanId;
  iat: number;
  exp: number;
}

export type LicenseState =
  | { status: "valid"; payload: LicensePayload }
  | { status: "none" }
  | { status: "expired"; payload: LicensePayload }
  /** O relógio do computador voltou no tempo desde a última licença. */
  | { status: "clock" };

export type LicenseError =
  | "plan_no_desktop"
  | "device_limit"
  | "device_revoked"
  | "account_inactive"
  | "not_authenticated"
  | "offline"
  | "server_error";

export type LicenseResult =
  | { ok: true; payload: LicensePayload }
  | { ok: false; error: LicenseError; limit?: number; plan?: PlanId; devices?: { label: string | null; activated_at: string }[] };

export interface LocalVersionData {
  version: Version;
  books: BibleBook[];
  chapters: Record<number, Record<number, Verse[]>>;
}

export interface UpdateInfo {
  status: "available" | "downloaded";
  version: string;
}

export interface DesktopBridge {
  appVersion: string;
  deviceLabel: string;
  license: {
    get(): Promise<LicenseState>;
    /** activate=true só no login explícito: ocupa uma vaga do plano. */
    refresh(accessToken: string, activate: boolean): Promise<LicenseResult>;
    clear(): Promise<void>;
  };
  bible: {
    list(): Promise<string[]>;
    save(versionId: string, data: LocalVersionData): Promise<boolean>;
    chapter(versionId: string, bookOrderNum: number, chapter: number): Promise<Verse[] | null>;
    data(versionId: string): Promise<LocalVersionData | null>;
    remove(versionId: string): Promise<boolean>;
  };
  /** Cópia local em arquivos no computador (sem o limite de ~10 MB do localStorage). */
  cache: {
    get(key: string): string | null;
    set(key: string, json: string | null): void;
    clear(): void;
  };
  /** Cores dos botões nativos (minimizar/maximizar/fechar) para combinar com o tema. */
  setTitleBar(colors: { color: string; symbolColor: string }): void;
  onUpdate(cb: (info: UpdateInfo) => void): () => void;
  installUpdate(): void;
}

declare global {
  interface Window {
    bibliaDesktop?: DesktopBridge;
  }
}

export const desktop: DesktopBridge | undefined = typeof window !== "undefined" ? window.bibliaDesktop : undefined;
export const isDesktop = !!desktop;

/** Endereço público do app web (links de e-mail não podem apontar para app://). */
export const WEB_APP_URL = "https://app.bibliaverbo.com.br";

/** Mensagem para cada recusa da licença, mostrada na tela de login do app Windows. */
export function licenseErrorMessage(r: Extract<LicenseResult, { ok: false }>): string {
  switch (r.error) {
    case "plan_no_desktop":
      return "No plano Semente a Bíblia Verbo funciona pelo navegador, em app.bibliaverbo.com.br. Para instalar no computador, mude para o Videira ou o Cedro.";
    case "device_limit": {
      const n = r.limit ?? 1;
      const others = (r.devices ?? []).map((d) => d.label ?? "Computador").join(", ");
      return `Seu plano permite ${n} computador${n > 1 ? "es" : ""}${others ? ` (em uso: ${others})` : ""}. Desative um em app.bibliaverbo.com.br → Configurações → App para Windows${r.plan === "videira" ? ", ou mude para o Cedro" : ""}.`;
    }
    case "device_revoked":
      return "Este computador foi desativado pela sua conta. Entre de novo para ativá-lo.";
    case "account_inactive":
      return "Sua assinatura não está ativa. Renove em app.bibliaverbo.com.br para voltar a usar.";
    case "offline":
      return "Sem internet. Conecte este computador uma vez para confirmar a assinatura.";
    case "not_authenticated":
      return "Sua sessão expirou. Entre de novo.";
    default:
      return "Não foi possível confirmar a licença agora. Tente de novo em instantes.";
  }
}

/* ── Cópia local (arquivos em userData/offline-cache, no computador) ───────── */

export function cacheSet(key: string, value: unknown): void {
  desktop?.cache.set(key, JSON.stringify(value));
}

export function cacheGet<T>(key: string): T | null {
  const raw = desktop?.cache.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function cacheClear(): void {
  desktop?.cache.clear();
}

/**
 * Imagem do Supabase Storage (logo da igreja) que precisa abrir sem internet:
 * no app Windows passa pelo cache do Electron (app://bundle/__asset), que guarda
 * a última cópia. No navegador, a URL volta igual.
 */
export function offlineAsset(url: string): string {
  if (!url || !isDesktop || window.location.protocol !== "app:") return url;
  return `/__asset?u=${encodeURIComponent(url)}`;
}
