// Keeping provider CLIs current. A CLI only offers the models it knows, so an old
// Claude Code hides newer models such as Opus 5.6 until it is updated.
import type { Provider } from "../../../shared/protocol";

/** Where each CLI's newest version is published, and how it updates itself. */
const SOURCES: Record<string, { npm: string; update: string[] }> = {
  claude: { npm: "@anthropic-ai/claude-code", update: ["update"] },
};

const latestCache = new Map<string, { at: number; version: string | null }>();
const LATEST_MS = 6 * 60 * 60 * 1000;

/** 2.1.340 → [2, 1, 340]. Anything after the numbers is ignored. */
export function versionParts(version: string): number[] {
  return (/\d+(?:\.\d+)*/.exec(version)?.[0] ?? "").split(".").filter(Boolean).map(Number);
}

/** True when `latest` is a later version than `installed`. */
export function isNewer(latest: string, installed: string): boolean {
  const a = versionParts(latest);
  const b = versionParts(installed);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff) return diff > 0;
  }
  return false;
}

/** The newest published version, checked at most every few hours. Null when unknown or offline. */
export async function latestVersion(id: string, fetcher: typeof fetch = fetch): Promise<string | null> {
  const source = SOURCES[id];
  if (!source) return null;
  const cached = latestCache.get(id);
  if (cached && Date.now() - cached.at < LATEST_MS) return cached.version;
  let version: string | null = null;
  try {
    const res = await fetcher(`https://registry.npmjs.org/${source.npm}/latest`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) version = ((await res.json()) as { version?: string }).version ?? null;
  } catch {
    version = null;
  }
  latestCache.set(id, { at: Date.now(), version });
  return version;
}

export function canUpdate(provider: Provider): boolean {
  return Boolean(SOURCES[provider.id] && provider.path);
}

/** Runs the CLI's own updater. Throws with what it said when it fails. */
export async function updateCli(provider: Provider, env: Record<string, string>): Promise<void> {
  const source = SOURCES[provider.id];
  if (!source || !provider.path) throw new Error(`FlowADE can't update ${provider.name}`);
  const child = Bun.spawn([provider.path, ...source.update], { env, stdout: "pipe", stderr: "pipe" });
  const timer = setTimeout(() => child.kill(), 180_000);
  const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  clearTimeout(timer);
  if (code !== 0) throw new Error((err || out).trim().split("\n").slice(-3).join(" ") || `${provider.name} couldn't update`);
  latestCache.delete(provider.id);
}
