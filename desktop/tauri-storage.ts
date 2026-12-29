// FlowADE was a Tauri app before, and its open tabs and layout were in WebKit's storage.
// The first start in Electron reads them once, so the window opens as it was left.
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

/** The old window's saved state, the first time only. */
export function takeTauriStorage(userData: string): Record<string, string> {
  const done = join(userData, "tauri-storage-read");
  if (process.platform !== "darwin" || existsSync(done)) return {};
  writeFileSync(done, "");
  try {
    const root = join(homedir(), "Library/WebKit/app.flowade/WebsiteData");
    const files = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith("localstorage.sqlite3"))
      .map((file) => join(root, file))
      .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs);
    const found: Record<string, string> = {};
    for (const file of files) {
      const db = new DatabaseSync(file, { readOnly: true });
      for (const row of db.prepare("SELECT key, value FROM ItemTable").all()) {
        const key = String(row.key);
        if (key.startsWith("flowade.") && row.value instanceof Uint8Array) found[key] = Buffer.from(row.value).toString("utf16le");
      }
      db.close();
    }
    return found;
  } catch (error) {
    console.error(`[storage] the old window's state wasn't read: ${String(error)}`);
    return {};
  }
}
