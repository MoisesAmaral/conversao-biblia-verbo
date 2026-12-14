// Google Ads (gtag.js) — conversão de clique "Assinar" antes de ir para a Hotmart.
//
// SUBSTITUIR pelos valores reais da conta (Google Ads → Conversões):
//   - GOOGLE_ADS_ID: o mesmo ID do gtag carregado em index.html e baixar.html.
//   - CONVERSION_LABEL: o rótulo da conversão de clique.
// Enquanto estiverem como placeholder, o disparo é inofensivo e o link da Hotmart
// continua funcionando normalmente.
export const GOOGLE_ADS_ID = "AW-XXXXXXX";
export const CONVERSION_LABEL = "RÓTULO_CLIQUE";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

/** gclid + utm_* da URL atual, para repassar ao checkout da Hotmart. */
function forwardedParams(): URLSearchParams {
  const out = new URLSearchParams();
  if (typeof window === "undefined") return out;
  const atual = new URLSearchParams(window.location.search);
  atual.forEach((valor, chave) => {
    const k = chave.toLowerCase();
    if (k === "gclid" || k.startsWith("utm_")) out.set(chave, valor);
  });
  return out;
}

/**
 * Acrescenta gclid e utm_* à URL de destino (sem sobrescrever o que já houver nela).
 * Se a URL for inválida/relativa, devolve como está — o link nunca quebra.
 */
export function withTracking(url: string): string {
  if (!url) return url;
  const extra = forwardedParams();
  let tem = false;
  extra.forEach(() => { tem = true; });
  if (!tem) return url;
  try {
    const u = new URL(url);
    extra.forEach((valor, chave) => {
      if (!u.searchParams.has(chave)) u.searchParams.set(chave, valor);
    });
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * Clique no botão de plano. Dispara a conversão do Google Ads e segue para `url`.
 * Navega de qualquer jeito (callback do gtag ou timeout). Se o gtag não carregou
 * (ex.: bloqueador), não faz preventDefault e o próprio href leva à Hotmart.
 */
export function trackCheckoutClick(
  e: { preventDefault: () => void },
  url: string,
  value: number,
): void {
  if (typeof window === "undefined") return;
  const g = window.gtag;
  if (typeof g !== "function") return; // sem gtag: deixa o href normal navegar

  e.preventDefault();
  let navegou = false;
  const ir = () => {
    if (navegou) return;
    navegou = true;
    window.location.href = url;
  };

  try {
    g("event", "conversion", {
      send_to: `${GOOGLE_ADS_ID}/${CONVERSION_LABEL}`,
      value,
      currency: "BRL",
      event_callback: ir,
    });
  } catch {
    ir();
    return;
  }
  // Rede do gtag pode falhar sem chamar o callback: garante a ida ao checkout.
  window.setTimeout(ir, 1200);
}
