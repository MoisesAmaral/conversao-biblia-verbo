// Google Ads (gtag.js) — conversão de clique "Assinar" antes de ir para a Hotmart.
// Conta 565-761-9592. O mesmo ID (AW-18607474688) é carregado em index.html e baixar.html.
// Ação "Clique Assinar - Bíblia Verbo", rótulo oKYiCMX3sMwdEICQ3qhF.
// (A conversão "Compra Hotmart" rótulo muNECJDjsMwdEICQ3qhF dispara na página de
// obrigado da Hotmart, configurada no lado da Hotmart — não aqui.)
export const GOOGLE_ADS_ID = "AW-18607474688";
export const CONVERSION_LABEL = "oKYiCMX3sMwdEICQ3qhF";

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
