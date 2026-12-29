// Hands a path to the platform: shown in the file manager, opened in its app, or a terminal opened there.
import { existsSync, statSync } from "node:fs";
import { dirname } from "node:path";

export type Where = "finder" | "terminal" | "app";

export async function openIn(path: string, where: Where) {
  if (!existsSync(path)) throw new Error(`${path} doesn't exist`);
  const folder = statSync(path).isDirectory() ? path : dirname(path);
  const command = commandFor(process.platform, path, folder, where);
  const child = Bun.spawn(command, { stdout: "ignore", stderr: "pipe" });
  if ((await child.exited) !== 0) {
    const message = (await new Response(child.stderr).text()).trim();
    throw new Error(message || `Couldn't open ${path}`);
  }
}

export function commandFor(platform: string, path: string, folder: string, where: Where): string[] {
  if (where === "app") {
    if (platform === "darwin") return ["open", path];
    if (platform === "win32") return ["cmd.exe", "/c", "start", "", path];
    return ["xdg-open", path];
  }
  if (platform === "darwin") return where === "finder" ? ["open", "-R", path] : ["open", "-a", "Terminal", folder];
  if (platform === "win32")
    return where === "finder" ? ["explorer.exe", `/select,${path}`] : ["cmd.exe", "/c", "start", "", "cmd.exe", "/K", `cd /d "${folder}"`];
  return where === "finder" ? ["xdg-open", folder] : ["x-terminal-emulator", "--working-directory", folder];
}
