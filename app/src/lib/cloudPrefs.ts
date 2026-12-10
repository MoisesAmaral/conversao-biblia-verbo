import { supabase } from "./supabase";

/**
 * Ordem do culto, fila do Ao vivo e recentes ficam no localStorage (rápido, funciona
 * sem rede) e são espelhados no perfil da conta (profiles.service_order /
 * live_queue / recent_items). Assim, trocar de computador ou limpar o navegador não
 * perde nada: ao entrar, o perfil repõe o localStorage.
 */
type Field = "service_order" | "live_queue" | "recent_items";

const LOCAL_KEY: Record<Field, string> = {
  service_order: "serviceOrder",
  live_queue: "liveQueue",
  recent_items: "recentItems",
};

const timers: Partial<Record<Field, number>> = {};

export function syncToCloud(field: Field, value: unknown) {
  window.clearTimeout(timers[field]);
  timers[field] = window.setTimeout(async () => {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user.id;
    if (!userId) return;
    // Silencioso de propósito: se a coluna ainda não existir no banco, o app segue
    // funcionando só com o localStorage.
    await supabase.from("profiles").update({ [field]: value }).eq("id", userId);
  }, 800);
}

/** Chamado ao carregar o perfil: o que está na nuvem vale mais que o local. */
export function hydrateCloudPrefs(profile: Partial<Record<Field, unknown>>) {
  (Object.keys(LOCAL_KEY) as Field[]).forEach((field) => {
    const value = profile[field];
    if (value === null || value === undefined) {
      // Primeiro uso com nuvem: sobe o que já existe neste computador.
      try {
        const local = localStorage.getItem(LOCAL_KEY[field]);
        if (local) syncToCloud(field, JSON.parse(local));
      } catch {}
      return;
    }
    try {
      localStorage.setItem(LOCAL_KEY[field], JSON.stringify(value));
    } catch {}
  });
}
