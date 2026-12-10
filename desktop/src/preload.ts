// Expõe window.bibliaDesktop para o app web (contrato em app/src/lib/desktop.ts).
import { contextBridge, ipcRenderer } from "electron";

const info = ipcRenderer.sendSync("bv:info") as { appVersion: string; deviceLabel: string };

contextBridge.exposeInMainWorld("bibliaDesktop", {
  appVersion: info.appVersion,
  deviceLabel: info.deviceLabel,
  license: {
    get: () => ipcRenderer.invoke("bv:license:get"),
    refresh: (accessToken: string, activate: boolean) => ipcRenderer.invoke("bv:license:refresh", accessToken, activate),
    clear: () => ipcRenderer.invoke("bv:license:clear"),
  },
  bible: {
    list: () => ipcRenderer.invoke("bv:bible:list"),
    save: (versionId: string, data: unknown) => ipcRenderer.invoke("bv:bible:save", versionId, data),
    chapter: (versionId: string, book: number, chapter: number) => ipcRenderer.invoke("bv:bible:chapter", versionId, book, chapter),
    data: (versionId: string) => ipcRenderer.invoke("bv:bible:data", versionId),
    remove: (versionId: string) => ipcRenderer.invoke("bv:bible:remove", versionId),
  },
  cache: {
    get: (key: string): string | null => ipcRenderer.sendSync("bv:cache:get", key),
    set: (key: string, json: string | null) => ipcRenderer.send("bv:cache:set", key, json),
    clear: () => ipcRenderer.send("bv:cache:clear"),
  },
  setTitleBar: (colors: { color: string; symbolColor: string }) => ipcRenderer.send("bv:titlebar", colors),
  onUpdate: (cb: (info: { status: "available" | "downloaded"; version: string }) => void) => {
    const handler = (_e: unknown, i: { status: "available" | "downloaded"; version: string }) => cb(i);
    ipcRenderer.on("bv:update", handler);
    return () => ipcRenderer.removeListener("bv:update", handler);
  },
  installUpdate: () => ipcRenderer.send("bv:install-update"),
});
