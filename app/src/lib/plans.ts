import type { ProjectionTheme } from "../components/projection";

export type PlanId = "semente" | "videira" | "cedro";
export type SubscriptionStatus = "active" | "past_due" | "canceled";

export interface PlanInfo {
  id: PlanId;
  name: string;
  /** Versículo/ideia que dá nome ao plano. */
  tagline: string;
  price: string;
  /** NULL = ilimitado. Precisa bater com plan_folder_limit()/plan_presentation_limit() no banco. */
  folderLimit: number | null;
  presentationLimit: number | null;
  themes: ProjectionTheme[];
  churchLogo: boolean;
  slideImages: boolean;
  prioritySupport: boolean;
  /** Computadores com o app Windows (offline). Precisa bater com plan_device_limit() no banco. */
  desktopDevices: number;
  features: string[];
  checkoutUrl: string;
}

const ALL_THEMES: ProjectionTheme[] = ["dark", "light", "blue", "sepia"];

export const PLANS: Record<PlanId, PlanInfo> = {
  semente: {
    id: "semente",
    name: "Semente",
    tagline: "Para começar a projetar a Palavra",
    price: "R$ 29,90",
    folderLimit: 3,
    presentationLimit: 10,
    themes: ["dark", "light"],
    churchLogo: false,
    slideImages: false,
    prioritySupport: false,
    desktopDevices: 0,
    features: [
      "Bíblia em todas as versões e Harpa Cristã",
      "Tela 2 com Preview e Programa",
      "Uso pelo navegador",
      "Fila Ao vivo e ordem do culto",
      "Temas Escuro e Claro",
      "3 departamentos, até 10 apresentações cada",
      "Suporte por e-mail",
    ],
    checkoutUrl: import.meta.env.VITE_CHECKOUT_SEMENTE ?? "",
  },
  videira: {
    id: "videira",
    name: "Videira",
    tagline: "Para a igreja que serve toda semana",
    price: "R$ 49,90",
    folderLimit: 10,
    presentationLimit: 20,
    themes: ALL_THEMES,
    churchLogo: true,
    slideImages: false,
    prioritySupport: false,
    desktopDevices: 1,
    features: [
      "Tudo do Semente",
      "App para Windows offline em 1 computador",
      "Logo e nome da igreja na Tela 2",
      "4 temas de projeção",
      "10 departamentos, até 20 apresentações cada",
      "Suporte por e-mail",
    ],
    checkoutUrl: import.meta.env.VITE_CHECKOUT_VIDEIRA ?? "",
  },
  cedro: {
    id: "cedro",
    name: "Cedro",
    tagline: "Para igrejas com muitos ministérios",
    price: "R$ 89,90",
    folderLimit: null,
    presentationLimit: null,
    themes: ALL_THEMES,
    churchLogo: true,
    slideImages: true,
    prioritySupport: true,
    desktopDevices: 2,
    features: [
      "Tudo do Videira",
      "App para Windows offline em 2 computadores",
      "Departamentos e apresentações ilimitados",
      "Imagem de fundo nos slides",
      "Suporte prioritário no WhatsApp",
    ],
    checkoutUrl: import.meta.env.VITE_CHECKOUT_CEDRO ?? "",
  },
};

/** Instalador do app Windows (GitHub Releases: sempre a versão mais recente). */
export const DESKTOP_DOWNLOAD_URL =
  import.meta.env.VITE_DESKTOP_DOWNLOAD_URL ||
  "https://github.com/MoisesAmaral/biblia-verbo-releases/releases/latest/download/Biblia-Verbo-Setup.exe";

export const PLAN_ORDER: PlanId[] = ["semente", "videira", "cedro"];

export const SUBSCRIPTION_URL = import.meta.env.VITE_HOTMART_SUBSCRIPTION_URL || "https://consumer.hotmart.com/";

export function planOf(id: string | null | undefined): PlanInfo {
  return PLANS[(id as PlanId) in PLANS ? (id as PlanId) : "semente"];
}

/** Menor plano que libera um recurso — usado nas mensagens "disponível a partir do plano X". */
export function minPlanFor(check: (p: PlanInfo) => boolean): PlanInfo {
  return PLANS[PLAN_ORDER.find((id) => check(PLANS[id])) ?? "cedro"];
}

export function formatLimit(n: number | null): string {
  return n === null ? "ilimitado" : String(n);
}
