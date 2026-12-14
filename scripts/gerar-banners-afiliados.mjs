// Gera os 6 banners de afiliado (PNG) em public/afiliados/.
// SVG montado por código e convertido com @resvg/resvg-js; fontes medidas com fontkit
// para centralizar e quebrar linha sem corte. Reproduzível: `node scripts/gerar-banners-afiliados.mjs`.
//
// Identidade da marca (mesma do site): fundo radial #34346a→#1b1b2e→#0e0e16,
// lilás #8e98ff, dourado #e8bc62, texto #ffffff / secundário #b8b8cc, "NO AR" #e5383b.

import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import * as fontkit from "fontkit";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const MARCA = join(RAIZ, "src/assets/brand");
const CACHE_FONTES = join(AQUI, ".fonts");
const SAIDA = join(RAIZ, "public/afiliados");

const CORES = {
  lilas: "#8e98ff",
  dourado: "#e8bc62",
  branco: "#ffffff",
  sec: "#b8b8cc",
  noar: "#e5383b",
  ctaTexto: "#11111c",
  tv: "#0a0a12",
  tvBorda: "#2b2b47",
  versiculo: "#f3f4f7",
};

const VERSICULO = "O Senhor é o meu pastor, nada me faltará.";
const REFERENCIA = "SALMOS 23:1";

// ---- Fontes -----------------------------------------------------------------
const FONTES = [
  { arquivo: "Figtree_800ExtraBold.ttf", url: "https://cdn.jsdelivr.net/npm/@expo-google-fonts/figtree/Figtree_800ExtraBold.ttf", peso: 800, estilo: "normal", papel: "sans800" },
  { arquivo: "Figtree_700Bold.ttf", url: "https://cdn.jsdelivr.net/npm/@expo-google-fonts/figtree/Figtree_700Bold.ttf", peso: 700, estilo: "normal", papel: "sans700" },
  { arquivo: "Figtree_600SemiBold.ttf", url: "https://cdn.jsdelivr.net/npm/@expo-google-fonts/figtree/Figtree_600SemiBold.ttf", peso: 600, estilo: "normal", papel: "sans600" },
  { arquivo: "Literata_600SemiBold_Italic.ttf", url: "https://cdn.jsdelivr.net/npm/@expo-google-fonts/literata/Literata_600SemiBold_Italic.ttf", peso: 600, estilo: "italic", papel: "serifItalic" },
];

async function baixarFontes() {
  mkdirSync(CACHE_FONTES, { recursive: true });
  for (const f of FONTES) {
    const dest = join(CACHE_FONTES, f.arquivo);
    if (!existsSync(dest)) {
      process.stdout.write(`baixando ${f.arquivo}... `);
      const res = await fetch(f.url);
      if (!res.ok) throw new Error(`falha ao baixar ${f.arquivo}: HTTP ${res.status}`);
      writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
      console.log("ok");
    }
    f.buffer = readFileSync(dest);
    f.fk = fontkit.create(f.buffer);
    f.family = f.fk.familyName;
  }
}

const papel = (p) => FONTES.find((f) => f.papel === p);

/** Largura do texto em px, medida na fonte real. */
function larguraTexto(txt, p, size) {
  const f = papel(p);
  const run = f.fk.layout(txt);
  return (run.advanceWidth / f.fk.unitsPerEm) * size;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Um segmento de texto posicionado. */
function txt(x, y, s, { p, size, fill, anchor = "start" }) {
  const f = papel(p);
  return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-family="${esc(f.family)}" font-weight="${f.peso}" font-style="${f.estilo}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
}

// ---- Marca (SVG vetorial embutido) -----------------------------------------
const b64 = (nome) => readFileSync(join(MARCA, nome)).toString("base64");
const LOGO = b64("verbo-horizontal-fundo-escuro.svg"); // 266x88
const SIMBOLO = b64("verbo-marca-fundo-escuro.svg"); // 64x64
const LOGO_RATIO = 266 / 88;

function imgLogo(x, y, h) {
  const w = h * LOGO_RATIO;
  return { w, svg: `<image x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h}" href="data:image/svg+xml;base64,${LOGO}"/>` };
}
function imgSimbolo(x, y, s) {
  return `<image x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${s}" height="${s}" href="data:image/svg+xml;base64,${SIMBOLO}"/>`;
}

// ---- Fundo radial -----------------------------------------------------------
function fundo(W, H) {
  return `<defs><radialGradient id="bg" cx="50%" cy="40%" r="78%"><stop offset="0" stop-color="#34346a"/><stop offset="0.55" stop-color="#1b1b2e"/><stop offset="1" stop-color="#0e0e16"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#bg)"/>`;
}

// ---- Botão (pílula) ---------------------------------------------------------
function cta(cx, cy, label, size) {
  const padX = size * 0.95;
  const w = larguraTexto(label, "sans700", size) + padX * 2;
  const h = size + size * 0.9;
  const x = cx - w / 2;
  const y = cy - h / 2;
  return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${(h / 2).toFixed(2)}" fill="${CORES.lilas}"/>${txt(cx, cy + size * 0.35, label, { p: "sans700", size, fill: CORES.ctaTexto, anchor: "middle" })}`;
}

// ---- Selo NO AR -------------------------------------------------------------
function seloNoAr(x, y, size) {
  const label = "NO AR";
  const dot = size * 0.42;
  const gap = size * 0.4;
  const padX = size * 0.6;
  const padY = size * 0.45;
  const tw = larguraTexto(label, "sans700", size);
  const w = padX * 2 + dot + gap + tw;
  const h = size + padY * 2;
  const cyDot = y + h / 2;
  return `<rect x="${x}" y="${y}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${(h / 2).toFixed(2)}" fill="rgba(229,56,59,0.16)"/><circle cx="${(x + padX + dot / 2).toFixed(2)}" cy="${cyDot.toFixed(2)}" r="${(dot / 2).toFixed(2)}" fill="${CORES.noar}"/>${txt(x + padX + dot + gap, cyDot + size * 0.35, label, { p: "sans700", size, fill: CORES.branco })}`;
}

/** Quebra o texto em linhas que cabem em maxW, medindo na fonte. */
function quebrar(texto, p, size, maxW) {
  const palavras = texto.split(" ");
  const linhas = [];
  let atual = "";
  for (const w of palavras) {
    const tent = atual ? `${atual} ${w}` : w;
    if (larguraTexto(tent, p, size) <= maxW || !atual) atual = tent;
    else { linhas.push(atual); atual = w; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

// ---- TV com versículo -------------------------------------------------------
function tv(x, y, w, h, { versiculoSize, refSize, noarSize }) {
  const padX = w * 0.07;
  const innerW = w - padX * 2;
  const linhas = quebrar(VERSICULO, "serifItalic", versiculoSize, innerW);
  let partes = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(10, w * 0.05).toFixed(2)}" fill="${CORES.tv}" stroke="${CORES.tvBorda}" stroke-width="1.5"/>`;
  // Selo no topo-esquerdo dentro da TV
  partes += seloNoAr(x + padX, y + h * 0.1, noarSize);
  // Versículo centralizado verticalmente abaixo do selo
  const lh = versiculoSize * 1.28;
  const blocoH = linhas.length * lh + refSize * 1.6;
  let ty = y + h * 0.1 + noarSize * 2 + (h - h * 0.1 - noarSize * 2 - blocoH) / 2 + versiculoSize;
  const cx = x + w / 2;
  for (const ln of linhas) {
    partes += txt(cx, ty, ln, { p: "serifItalic", size: versiculoSize, fill: CORES.versiculo, anchor: "middle" });
    ty += lh;
  }
  partes += txt(cx, ty + refSize * 0.3, REFERENCIA, { p: "sans700", size: refSize, fill: CORES.dourado, anchor: "middle" });
  return partes;
}

// ---- Título "A Palavra na tela" (Palavra = serifada itálica dourada) --------
/** Desenha o título centrado em cx; devolve o SVG. Uma linha. */
function tituloUmaLinha(cx, y, size) {
  const a = "A ";
  const palavra = "Palavra";
  const resto = " na tela";
  const wa = larguraTexto(a, "sans800", size);
  const wp = larguraTexto(palavra, "serifItalic", size);
  const wr = larguraTexto(resto, "sans800", size);
  const total = wa + wp + wr;
  let x = cx - total / 2;
  let out = txt(x, y, a, { p: "sans800", size, fill: CORES.branco });
  x += wa;
  out += txt(x, y, palavra, { p: "serifItalic", size, fill: CORES.dourado });
  x += wp;
  out += txt(x, y, resto, { p: "sans800", size, fill: CORES.branco });
  return { svg: out, total };
}

// =============================================================================
// Layouts por tamanho
// =============================================================================
function quadrado(W, H) {
  // 250x250, 300x250, 336x280: logo, título, TV, botão
  const pad = Math.round(W * 0.07);
  let s = fundo(W, H);
  const logoH = Math.round(H * 0.15);
  const { w: logoW, svg: logo } = imgLogo(0, 0, logoH);
  s += `<g transform="translate(${((W - logoW) / 2).toFixed(2)}, ${pad})">${logo.replace(/x="0" y="0"/, 'x="0" y="0"')}</g>`;
  const tSize = Math.max(16, Math.round(W * 0.085));
  const tY = pad + logoH + tSize + H * 0.03;
  s += tituloUmaLinha(W / 2, tY, tSize).svg;
  const btnSize = Math.max(13, Math.round(W * 0.056));
  const btnH = btnSize * 1.9;
  const tvTop = tY + tSize * 0.5 + H * 0.03;
  const tvBottom = H - pad - btnH - H * 0.04;
  const tvH = tvBottom - tvTop;
  const tvW = W - pad * 2;
  s += tv(pad, tvTop, tvW, tvH, {
    versiculoSize: Math.max(12, Math.round(W * 0.055)),
    refSize: Math.max(11, Math.round(W * 0.044)),
    noarSize: Math.max(11, Math.round(W * 0.038)),
  });
  s += cta(W / 2, H - pad - btnH / 2, "Conheça", btnSize);
  return s;
}

function faixa(W, H, { comTV }) {
  // 728x90 e 468x60: símbolo + texto + botão à direita (TV opcional)
  let s = fundo(W, H);
  const padX = Math.round(W * 0.02);
  const simb = Math.round(H * 0.56);
  const simbY = (H - simb) / 2;
  s += imgSimbolo(padX, simbY, simb);
  // Botão à direita
  const btnSize = Math.max(12, Math.round(H * 0.2));
  const btnLabel = "Teste agora";
  const btnW = larguraTexto(btnLabel, "sans700", btnSize) + btnSize * 1.9;
  const btnCx = W - padX - btnW / 2;
  s += cta(btnCx, H / 2, btnLabel, btnSize);
  let dirLimite = btnCx - btnW / 2 - padX;
  // TV opcional antes do botão
  if (comTV) {
    const tvH = H - 10;
    const tvW = Math.round(tvH * 2.45);
    const tvX = dirLimite - tvW;
    s += tv(tvX, (H - tvH) / 2, tvW, tvH, {
      versiculoSize: 11,
      refSize: 11,
      noarSize: 11,
    });
    dirLimite = tvX - padX;
  }
  // Texto no meio, entre o símbolo e o limite direito
  const txtX = padX + simb + padX;
  const faixaW = dirLimite - txtX;
  const cx = txtX + faixaW / 2;
  const tSize = Math.max(12, Math.round(H * 0.2));
  const frase1 = "A ";
  const pal = "Palavra";
  const frase2 = " na tela da igreja";
  const linha2 = "com 1 tecla";
  // Linha 1 (com Palavra dourada) + linha 2, centralizadas no bloco
  const w1 = larguraTexto(frase1, "sans800", tSize) + larguraTexto(pal, "serifItalic", tSize) + larguraTexto(frase2, "sans800", tSize);
  let x = cx - w1 / 2;
  const y1 = H / 2 - tSize * 0.15;
  let bloco = txt(x, y1, frase1, { p: "sans800", size: tSize, fill: CORES.branco });
  x += larguraTexto(frase1, "sans800", tSize);
  bloco += txt(x, y1, pal, { p: "serifItalic", size: tSize, fill: CORES.dourado });
  x += larguraTexto(pal, "serifItalic", tSize);
  bloco += txt(x, y1, frase2, { p: "sans800", size: tSize, fill: CORES.branco });
  bloco += txt(cx, y1 + tSize * 1.1, linha2, { p: "sans700", size: tSize * 0.92, fill: CORES.sec, anchor: "middle" });
  s += bloco;
  return s;
}

function vertical(W, H) {
  // 160x600: logo topo, título 3 linhas, TV, "Bíblia · Harpa Cristã", botão
  const pad = Math.round(W * 0.09);
  let s = fundo(W, H);
  const logoH = Math.round(W * 0.26);
  const { w: logoW, svg: logo } = imgLogo(0, 0, logoH);
  s += `<g transform="translate(${((W - logoW) / 2).toFixed(2)}, ${pad * 1.6})">${logo}</g>`;
  // Título em 3 linhas: "A" / "Palavra" (dourado serif) / "na tela"
  const tSize = Math.max(22, Math.round(W * 0.17));
  let ty = pad * 1.6 + logoH + tSize * 1.6;
  s += txt(W / 2, ty, "A", { p: "sans800", size: tSize, fill: CORES.branco, anchor: "middle" });
  ty += tSize * 1.05;
  s += txt(W / 2, ty, "Palavra", { p: "serifItalic", size: tSize * 1.02, fill: CORES.dourado, anchor: "middle" });
  ty += tSize * 1.05;
  s += txt(W / 2, ty, "na tela", { p: "sans800", size: tSize, fill: CORES.branco, anchor: "middle" });
  // TV
  const tvW = W - pad * 2;
  const tvH = Math.round(tvW * 0.92);
  const tvTop = ty + tSize * 0.7;
  s += tv(pad, tvTop, tvW, tvH, { versiculoSize: 13, refSize: 12, noarSize: 12 });
  // Linha "Bíblia · Harpa Cristã"
  const sub = "Bíblia · Harpa Cristã";
  const subSize = Math.max(12, Math.round(W * 0.082));
  const subY = tvTop + tvH + subSize * 2.2;
  s += txt(W / 2, subY, sub, { p: "sans600", size: subSize, fill: CORES.sec, anchor: "middle" });
  // Botão embaixo
  const btnSize = Math.max(13, Math.round(W * 0.1));
  s += cta(W / 2, H - pad * 1.5 - btnSize, "Teste agora", btnSize);
  return s;
}

// =============================================================================
const BANNERS = [
  { nome: "banner-250x250.png", W: 250, H: 250, build: () => quadrado(250, 250) },
  { nome: "banner-300x250.png", W: 300, H: 250, build: () => quadrado(300, 250) },
  { nome: "banner-336x280.png", W: 336, H: 280, build: () => quadrado(336, 280) },
  { nome: "banner-468x60.png", W: 468, H: 60, build: () => faixa(468, 60, { comTV: false }) },
  { nome: "banner-728x90.png", W: 728, H: 90, build: () => faixa(728, 90, { comTV: true }) },
  { nome: "banner-160x600.png", W: 160, H: 600, build: () => vertical(160, 600) },
];

async function main() {
  await baixarFontes();
  mkdirSync(SAIDA, { recursive: true });
  const fontBuffers = FONTES.map((f) => f.buffer);
  console.log("");
  for (const b of BANNERS) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${b.W}" height="${b.H}" viewBox="0 0 ${b.W} ${b.H}">${b.build()}</svg>`;
    const resvg = new Resvg(svg, {
      fitTo: { mode: "original" },
      font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: papel("sans700").family },
    });
    const png = resvg.render().asPng();
    const dest = join(SAIDA, b.nome);
    writeFileSync(dest, png);
    const kb = statSync(dest).size / 1024;
    const alerta = kb > 150 ? "  ⚠️ >150KB" : "";
    console.log(`${b.nome.padEnd(22)} ${b.W}x${b.H}  ${kb.toFixed(1)} KB${alerta}`);
  }
  console.log(`\nGerados em ${SAIDA}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
