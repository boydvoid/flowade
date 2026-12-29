// What the UI can reach of the desktop app: window.flowade, used through src/lib/native.ts.
import { contextBridge, ipcRenderer, webUtils } from "electron";

export type Reply = { ok: true; value: unknown } | { ok: false; error: string };

const bridge = {
  platform: process.platform,
  chromium: process.versions.chrome,
  invoke: (command: string, args: unknown): Promise<Reply> => ipcRenderer.invoke("invoke", command, args),
  on: (event: string, handler: (payload: unknown) => void) => {
    const listener = (_event: unknown, name: string, payload: unknown) => {
      if (name === event) handler(payload);
    };
    ipcRenderer.on("event", listener);
    return () => void ipcRenderer.off("event", listener);
  },
  pathOf: (file: File) => webUtils.getPathForFile(file),
};
export type Bridge = typeof bridge;

// Before the page's own scripts, which read their saved state as they load.
for (const [key, value] of Object.entries(ipcRenderer.sendSync("tauri-storage") as Record<string, string>))
  if (localStorage.getItem(key) === null) localStorage.setItem(key, value);

contextBridge.exposeInMainWorld("flowade", bridge);
