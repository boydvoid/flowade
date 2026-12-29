// An app opened from the Dock or Finder gets a bare PATH, without Homebrew or the
// folders CLIs install themselves into. Ask the login shell for the PATH a terminal
// would have, once, and use it for everything the host runs.
import { homedir, userInfo } from "node:os";
import { delimiter, join } from "node:path";
import { exec } from "./exec";

let cached: Record<string, string> | null = null;

export async function loginEnv(): Promise<Record<string, string>> {
  if (cached) return cached;
  const base = Object.fromEntries(
    Object.entries(process.env).filter(
      // FlowADE's own settings stay out. An agent working on FlowADE would otherwise
      // hand this app's data folder to the tests and scripts it runs.
      (entry): entry is [string, string] =>
        entry[1] !== undefined && !entry[0].startsWith("FLOWADE_"),
    ),
  );
  // CLIs that keep their sign-in in the keychain look it up by user name.
  const user = base.USER || base.LOGNAME || userInfo().username;
  const path = await loginPath(base);
  cached = { ...base, USER: user, LOGNAME: base.LOGNAME || user, PATH: path };
  return cached;
}

async function loginPath(base: Record<string, string>): Promise<string> {
  const current = base.PATH ?? "";
  if (process.platform === "win32") return current;

  const shell = base.SHELL || "/bin/zsh";
  // Markers keep the PATH apart from anything a profile script prints.
  const result = await exec(shell, ["-ilc", 'printf "__FLOWADE__%s__FLOWADE__" "$PATH"'], {
    env: base,
    timeoutMs: 5000,
  });
  const match = /__FLOWADE__(.*?)__FLOWADE__/s.exec(result.stdout);
  const fromShell = match?.[1] ?? "";

  // Common install folders, in case the profile is slow or broken.
  const home = homedir();
  const fallbacks = [
    join(home, ".local", "bin"),
    join(home, ".bun", "bin"),
    join(home, ".opencode", "bin"),
    "/opt/homebrew/bin",
    "/usr/local/bin",
  ];
  return mergePaths([fromShell, current, fallbacks.join(delimiter)]);
}

export function mergePaths(paths: string[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of paths.flatMap((p) => p.split(delimiter))) {
    if (entry && !seen.has(entry)) {
      seen.add(entry);
      out.push(entry);
    }
  }
  return out.join(delimiter);
}
