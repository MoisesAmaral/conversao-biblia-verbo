/**
 * Bíblia Verbo para Windows — processo principal do Electron.
 *
 * A interface é o próprio app web (../app), servido de dentro do instalador pelo
 * protocolo app://bundle (origem fixa: rotas, BroadcastChannel da Tela 2 e
 * localStorage funcionam como no navegador). Aqui ficam só as partes do Windows:
 *  - licença assinada por computador (offline até o fim do período pago + 7 dias);
 *  - Bíblias baixadas em userData/bible-data;
 *  - Tela 2 abrindo em tela cheia no segundo monitor;
 *  - atualização automática pelo GitHub Releases.
 */
import { app, BrowserWindow, ipcMain, Menu, net, protocol, screen, shell, type BrowserWindowConstructorOptions } from "electron";
import { autoUpdater } from "electron-updater";
import { createHash, createPublicKey, randomBytes, verify } from "crypto";
import { execFileSync } from "child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "fs";
import { hostname } from "os";
import { join, normalize, sep } from "path";
import { pathToFileURL } from "url";
import publicKeyJwk from "./license-public-key.json";

/** Em desenvolvimento: BV_DEV_URL=http://localhost:5173 (vite do app). */
const DEV_URL = process.env.BV_DEV_URL?.replace(/\/$/, "");
const ORIGIN = DEV_URL ?? "app://bundle";
const LICENSE_API = process.env.BV_LICENSE_API ?? "https://app.bibliaverbo.com.br/api/license";
const RENDERER_DIR = join(__dirname, "..", "renderer");
const ICON = join(__dirname, "..", "resources", "icon.ico");
const SPLASH = join(__dirname, "..", "resources", "splash@2x.png");
const PRELOAD = join(__dirname, "preload.js");

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

// O Electron põe o nome do app ("Bíblia Verbo") no User-Agent. O acento quebra o
// login: o Supabase grava o User-Agent na sessão e o banco recusa o byte inválido
// ("Database error granting user"). Só ASCII daqui em diante.
app.userAgentFallback = app.userAgentFallback
  .replace(/B[^\s/]*bliaVerbo/g, "BibliaVerbo")
  .replace(/[^ -~]/g, "");

if (!app.requestSingleInstanceLock()) app.quit();

let mainWindow: BrowserWindow | null = null;

/* ───────────────────────────── Identidade da máquina ───────────────────────────── */

function machineGuid(): string | null {
  try {
    const out = execFileSync("reg", ["query", "HKLM\\SOFTWARE\\Microsoft\\Cryptography", "/v", "MachineGuid"], {
      encoding: "utf8",
      windowsHide: true,
    });
    return /MachineGuid\s+REG_SZ\s+(\S+)/.exec(out)?.[1] ?? null;
  } catch {
    return null;
  }
}

let cachedDeviceId: string | null = null;
/** Hash estável por computador (MachineGuid do Windows; reserva: id aleatório guardado). */
function deviceId(): string {
  if (cachedDeviceId) return cachedDeviceId;
  let seed = machineGuid();
  if (!seed) {
    const file = join(app.getPath("userData"), "device-seed");
    if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString("hex"));
    seed = readFileSync(file, "utf8").trim();
  }
  cachedDeviceId = createHash("sha256").update(`biblia-verbo:${seed}`).digest("hex");
  return cachedDeviceId;
}

const deviceLabel = () => `${hostname()} · Windows`;

/* ───────────────────────────────────── Licença ───────────────────────────────────── */

interface LicensePayload { v: 1; sub: string; email: string | null; dev: string; plan: string; iat: number; exp: number }
interface LicenseFile { license: string; lastSeen: number }

const publicKey = createPublicKey({ key: publicKeyJwk as unknown as import("crypto").JsonWebKey, format: "jwk" });
const licensePath = () => join(app.getPath("userData"), "license.json");
/** Tolerância para o relógio do Windows andar para trás (fuso, sincronização). */
const CLOCK_SKEW_S = 60 * 60;
const HARD_ERRORS = new Set(["plan_no_desktop", "device_limit", "device_revoked", "account_inactive"]);

function decodeLicense(license: string): LicensePayload | null {
  const [body, sig] = license.split(".");
  if (!body || !sig) return null;
  const data = Buffer.from(body, "base64url");
  const ok = verify("sha256", data, { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url"));
  if (!ok) return null;
  try {
    const p = JSON.parse(data.toString("utf8")) as LicensePayload;
    return p.v === 1 && p.dev === deviceId() ? p : null;
  } catch {
    return null;
  }
}

function readLicenseFile(): LicenseFile | null {
  try {
    return JSON.parse(readFileSync(licensePath(), "utf8")) as LicenseFile;
  } catch {
    return null;
  }
}

function writeLicenseFile(f: LicenseFile) {
  const tmp = licensePath() + ".tmp";
  writeFileSync(tmp, JSON.stringify(f));
  renameSync(tmp, licensePath());
}

function clearLicense() {
  try { unlinkSync(licensePath()); } catch {}
}

function licenseState() {
  const file = readLicenseFile();
  const payload = file ? decodeLicense(file.license) : null;
  if (!file || !payload) return { status: "none" as const };
  const now = Math.floor(Date.now() / 1000);
  // Relógio voltou no tempo desde a última vez: não dá para confiar no prazo.
  if (now < file.lastSeen - CLOCK_SKEW_S) return { status: "clock" as const };
  if (now > file.lastSeen) writeLicenseFile({ ...file, lastSeen: now });
  return now < payload.exp ? { status: "valid" as const, payload } : { status: "expired" as const, payload };
}

async function refreshLicense(accessToken: string, activate: boolean) {
  if (typeof accessToken !== "string" || !accessToken) return { ok: false, error: "not_authenticated" };
  let res: Response;
  try {
    res = await net.fetch(LICENSE_API, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ deviceId: deviceId(), label: deviceLabel(), activate: activate === true }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { ok: false, error: "offline" };
  }
  if (res.status === 401) return { ok: false, error: "not_authenticated" };
  let body: { ok?: boolean; error?: string; license?: string } & Record<string, unknown>;
  try {
    body = await res.json();
  } catch {
    return { ok: false, error: "server_error" };
  }
  if (!res.ok) return { ok: false, error: "server_error" };
  if (!body.ok) {
    if (body.error && HARD_ERRORS.has(body.error)) clearLicense();
    return body;
  }
  const payload = body.license ? decodeLicense(body.license) : null;
  if (!payload) return { ok: false, error: "server_error" };
  writeLicenseFile({ license: body.license!, lastSeen: Math.floor(Date.now() / 1000) });
  return { ok: true, payload };
}

/* ───────────────────────────────── Bíblia offline ───────────────────────────────── */

const bibleDir = () => join(app.getPath("userData"), "bible-data");
const bibleCache = new Map<string, any>();
const safeId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{1,64}$/.test(id);

function bibleData(versionId: string): any | null {
  if (!safeId(versionId)) return null;
  if (bibleCache.has(versionId)) return bibleCache.get(versionId);
  const file = join(bibleDir(), `${versionId}.json`);
  if (!existsSync(file)) return null;
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    bibleCache.set(versionId, data);
    return data;
  } catch {
    return null;
  }
}

/* ─────────────────────────── Cópia local (perfil, departamentos…) ─────────────────────────── */

// Em arquivo, não no localStorage: slides com imagem de fundo passariam do limite dele.
const cacheDir = () => join(app.getPath("userData"), "offline-cache");
const cacheFile = (key: string) => join(cacheDir(), `${key}.json`);
const safeKey = (k: unknown): k is string => typeof k === "string" && /^[\w-]{1,64}$/.test(k);

/* ───────────────────────── Imagens do Supabase Storage (logo da igreja) ───────────────────────── */

// app://bundle/__asset?u=<url pública do Storage>: busca na rede e guarda; sem internet, serve a cópia.
const assetDir = () => join(app.getPath("userData"), "assets");
const STORAGE_URL = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//;

async function serveAsset(remote: string): Promise<Response> {
  if (!STORAGE_URL.test(remote)) return new Response(null, { status: 404 });
  const base = join(assetDir(), createHash("sha256").update(remote).digest("hex"));
  try {
    const res = await net.fetch(remote, { signal: AbortSignal.timeout(8_000) });
    if (res.ok) {
      const body = Buffer.from(await res.arrayBuffer());
      const type = res.headers.get("content-type") ?? "application/octet-stream";
      mkdirSync(assetDir(), { recursive: true });
      writeFileSync(base, body);
      writeFileSync(base + ".type", type);
      return new Response(body, { headers: { "Content-Type": type } });
    }
  } catch {}
  if (!existsSync(base)) return new Response(null, { status: 404 });
  const type = existsSync(base + ".type") ? readFileSync(base + ".type", "utf8") : "application/octet-stream";
  return new Response(readFileSync(base), { headers: { "Content-Type": type } });
}

/* ───────────────────────────────────── Janelas ───────────────────────────────────── */

/** Tela 2: monitor que não é o principal, se houver. */
function presentationOptions(): BrowserWindowConstructorOptions {
  const primary = screen.getPrimaryDisplay();
  const external = screen.getAllDisplays().find((d) => d.id !== primary.id);
  const b = (external ?? primary).bounds;
  return {
    x: external ? b.x : undefined,
    y: external ? b.y : undefined,
    width: external ? b.width : 1280,
    height: external ? b.height : 720,
    fullscreen: !!external,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: "#000000",
    title: "Tela 2 — Bíblia Verbo",
    icon: ICON,
    webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true },
  };
}

function isAppUrl(url: string) {
  return url === ORIGIN || url.startsWith(`${ORIGIN}/`);
}

function guardNavigation(win: BrowserWindow) {
  win.webContents.on("will-navigate", (e, url) => {
    if (isAppUrl(url)) return;
    e.preventDefault();
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`${ORIGIN}/presentation`)) return { action: "allow", overrideBrowserWindowOptions: presentationOptions() };
    // Checkout, Hotmart, download etc. abrem no navegador do Windows.
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("did-create-window", (child) => {
    child.setMenu(null);
    guardNavigation(child);
  });
}

/** Tela de abertura (docs/Bíblia Verbo - logo/desktop) enquanto o app carrega. */
function createSplash(): BrowserWindow {
  const splash = new BrowserWindow({
    width: 640,
    height: 400,
    frame: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    backgroundColor: "#111318",
    icon: ICON,
    webPreferences: { sandbox: true },
  });
  splash.once("ready-to-show", () => splash.show());
  const html = `<html><body style="margin:0;overflow:hidden;background:#111318"><img src="${pathToFileURL(SPLASH)}" style="width:100vw;height:100vh;object-fit:cover"></body></html>`;
  void splash.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  return splash;
}

function createMainWindow() {
  const splash = createSplash();
  const shownAt = Date.now();
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    title: "Bíblia Verbo",
    icon: ICON,
    backgroundColor: "#111318",
    titleBarStyle: "hidden",
    titleBarOverlay: { color: "#1a1d24", symbolColor: "#bec2ce", height: 32 },
    webPreferences: { preload: PRELOAD, contextIsolation: true, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  guardNavigation(mainWindow);
  mainWindow.once("ready-to-show", () => {
    // Splash fica pelo menos 1,2 s para não piscar.
    setTimeout(() => {
      mainWindow?.show();
      if (!splash.isDestroyed()) splash.close();
    }, Math.max(0, 1200 - (Date.now() - shownAt)));
  });
  // Fechar a janela principal fecha a Tela 2 junto.
  mainWindow.on("closed", () => {
    mainWindow = null;
    app.quit();
  });
  void mainWindow.loadURL(`${ORIGIN}/`);
}

/* ─────────────────────────────────────── IPC ─────────────────────────────────────── */

function registerIpc() {
  ipcMain.on("bv:info", (e) => {
    e.returnValue = { appVersion: app.getVersion(), deviceLabel: deviceLabel() };
  });

  ipcMain.handle("bv:license:get", () => licenseState());
  ipcMain.handle("bv:license:refresh", (_e, token: unknown, activate: unknown) => refreshLicense(String(token ?? ""), activate === true));
  ipcMain.handle("bv:license:clear", () => clearLicense());

  ipcMain.handle("bv:bible:list", () => {
    if (!existsSync(bibleDir())) return [];
    return readdirSync(bibleDir()).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
  });
  ipcMain.handle("bv:bible:save", (_e, versionId: unknown, data: unknown) => {
    if (!safeId(versionId) || !data || typeof data !== "object") return false;
    mkdirSync(bibleDir(), { recursive: true });
    const file = join(bibleDir(), `${versionId}.json`);
    writeFileSync(file + ".tmp", JSON.stringify(data));
    renameSync(file + ".tmp", file);
    bibleCache.set(versionId, data);
    return true;
  });
  ipcMain.handle("bv:bible:chapter", (_e, versionId: unknown, book: unknown, chapter: unknown) => {
    const data = safeId(versionId) ? bibleData(versionId) : null;
    return data?.chapters?.[Number(book)]?.[Number(chapter)] ?? null;
  });
  ipcMain.handle("bv:bible:data", (_e, versionId: unknown) => (safeId(versionId) ? bibleData(versionId) : null));
  ipcMain.handle("bv:bible:remove", (_e, versionId: unknown) => {
    if (!safeId(versionId)) return false;
    bibleCache.delete(versionId);
    try { unlinkSync(join(bibleDir(), `${versionId}.json`)); } catch {}
    return true;
  });

  ipcMain.on("bv:cache:get", (e, key: unknown) => {
    try {
      e.returnValue = safeKey(key) && existsSync(cacheFile(key)) ? readFileSync(cacheFile(key), "utf8") : null;
    } catch {
      e.returnValue = null;
    }
  });
  ipcMain.on("bv:cache:set", (_e, key: unknown, json: unknown) => {
    if (!safeKey(key)) return;
    mkdirSync(cacheDir(), { recursive: true });
    if (json === null) {
      try { unlinkSync(cacheFile(key)); } catch {}
      return;
    }
    if (typeof json !== "string") return;
    writeFileSync(cacheFile(key) + ".tmp", json);
    renameSync(cacheFile(key) + ".tmp", cacheFile(key));
  });
  ipcMain.on("bv:cache:clear", () => {
    try {
      for (const f of readdirSync(cacheDir())) unlinkSync(join(cacheDir(), f));
    } catch {}
  });

  ipcMain.on("bv:titlebar", (e, colors: { color?: unknown; symbolColor?: unknown }) => {
    const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && win === mainWindow) win.setTitleBarOverlay({ color: hex(colors?.color), symbolColor: hex(colors?.symbolColor), height: 32 });
  });

  ipcMain.on("bv:install-update", () => autoUpdater.quitAndInstall());
}

/* ─────────────────────────────── Atualização automática ─────────────────────────────── */

function setupUpdates() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  const send = (status: "available" | "downloaded", version: string) => mainWindow?.webContents.send("bv:update", { status, version });
  autoUpdater.on("update-available", (i) => send("available", i.version));
  autoUpdater.on("update-downloaded", (i) => send("downloaded", i.version));
  autoUpdater.on("error", () => {}); // sem internet: tenta de novo mais tarde
  const check = () => void autoUpdater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, 6 * 60 * 60_000);
}

/* ──────────────────────────────────────── Início ──────────────────────────────────────── */

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  // app://bundle/<caminho> → arquivo do build; rota sem arquivo → index.html (SPA).
  protocol.handle("app", (req) => {
    const { pathname, searchParams } = new URL(req.url);
    if (pathname === "/__asset") return serveAsset(searchParams.get("u") ?? "");
    let file = normalize(join(RENDERER_DIR, decodeURIComponent(pathname)));
    if (!file.startsWith(RENDERER_DIR + sep) || !existsSync(file) || statSync(file).isDirectory()) {
      file = join(RENDERER_DIR, "index.html");
    }
    return net.fetch(pathToFileURL(file).toString());
  });
  registerIpc();
  createMainWindow();
  setupUpdates();
});

app.on("window-all-closed", () => app.quit());
