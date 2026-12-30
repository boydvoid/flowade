// Every agent CLI FlowADE knows how to find. Each one says how to read its version,
// how to tell whether this version can connect, and how to read its sign-in state
// without ever starting a login.
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Provider } from "../../../shared/protocol";
import { exec } from "../exec";

export type Ctx = { env: Record<string, string> };

/** What a sign-in check found. `null` means it can't be read without side effects. */
export type Auth = { signedIn: boolean | null; plan: string | null };

export type Spec = {
  id: string;
  name: string;
  mark: string;
  adapter: Provider["adapter"];
  bins: string[];
  versionArgs: string[];
  parseVersion: (output: string) => string | null;
  /** Whether this installed version can connect, read from its own help text. */
  supports: (bin: string, ctx: Ctx) => Promise<boolean>;
  /** When `supports` is false: a newer version fixes it, or FlowADE has no adapter for it. */
  whenUnsupported: "update" | "unsupported";
  auth?: (bin: string, ctx: Ctx) => Promise<Auth>;
  /** Arguments for the CLI's own login, run in a terminal sheet. */
  signInArgs: string[] | null;
  helpUrl: string | null;
};

const firstVersion = (output: string) => /(\d+\.\d+(?:\.\d+)?)/.exec(output)?.[1] ?? null;

/** True when the CLI's help mentions an ACP mode, as a word, not inside another one. */
export function helpMentionsAcp(help: string): boolean {
  return /(^|[^a-z])acp([^a-z]|$)/im.test(help);
}

async function helpText(bin: string, ctx: Ctx): Promise<string> {
  const result = await exec(bin, ["--help"], { env: ctx.env });
  return `${result.stdout}\n${result.stderr}`;
}

const acpInHelp = async (bin: string, ctx: Ctx) => helpMentionsAcp(await helpText(bin, ctx));

/** Reads `claude auth status`, which prints JSON. */
export function parseClaudeAuth(output: string): Auth {
  try {
    const status = JSON.parse(output) as {
      loggedIn?: boolean;
      authMethod?: string;
      subscriptionType?: string;
    };
    if (!status.loggedIn) return { signedIn: false, plan: null };
    const plans: Record<string, string> = {
      max: "Max plan",
      pro: "Pro plan",
      team: "Team plan",
      enterprise: "Enterprise plan",
    };
    const plan =
      (status.subscriptionType && plans[status.subscriptionType]) ??
      (status.authMethod && status.authMethod !== "claude.ai" ? "API key" : null);
    return { signedIn: true, plan };
  } catch {
    return { signedIn: null, plan: null };
  }
}

/** Reads `codex login status`: "Logged in using ChatGPT", "Logged in using an API key", or "Not logged in". */
export function parseCodexAuth(output: string, code: number | null): Auth {
  if (/not logged in/i.test(output)) return { signedIn: false, plan: null };
  if (code === 0 && /logged in/i.test(output)) {
    return {
      signedIn: true,
      plan: /chatgpt/i.test(output) ? "ChatGPT" : /api key/i.test(output) ? "API key" : null,
    };
  }
  return { signedIn: null, plan: null };
}

/**
 * Reads `agy login --status`: "Signed in as <address> (Google OAuth).", "Signed in via Gemini
 * API key (…)." or "Error: not signed in". The address is left out, since the plan is shown.
 */
export function parseAntigravityAuth(output: string, code: number | null): Auth {
  if (/not signed in/i.test(output)) return { signedIn: false, plan: null };
  if (code === 0 && /signed in/i.test(output)) {
    return {
      signedIn: true,
      plan: /\(Google OAuth\)/i.test(output)
        ? "Google account"
        : /via Gemini API key/i.test(output)
          ? "API key"
          : null,
    };
  }
  return { signedIn: null, plan: null };
}

/** Reads `opencode auth list`, which ends with "N credentials". */
export function parseOpencodeAuth(output: string): Auth {
  const count = /(\d+)\s+credentials?/i.exec(output);
  if (!count) return { signedIn: null, plan: null };
  return { signedIn: Number(count[1]) > 0, plan: null };
}

export const specs: Spec[] = [
  {
    id: "claude",
    name: "Claude Code",
    mark: "Cl",
    adapter: "claude",
    bins: ["claude"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: async () => true,
    whenUnsupported: "update",
    auth: async (bin, ctx) => {
      const result = await exec(bin, ["auth", "status"], { env: ctx.env });
      return parseClaudeAuth(result.stdout);
    },
    signInArgs: ["auth", "login"],
    helpUrl: "https://github.com/anthropics/claude-code",
  },
  {
    id: "codex",
    name: "Codex",
    mark: "Cx",
    adapter: "codex",
    bins: ["codex"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    // Threads run through `codex app-server`.
    supports: async (bin, ctx) => /app-server/.test(await helpText(bin, ctx)),
    whenUnsupported: "update",
    auth: async (bin, ctx) => {
      const result = await exec(bin, ["login", "status"], { env: ctx.env });
      return parseCodexAuth(`${result.stdout}\n${result.stderr}`, result.code);
    },
    signInArgs: ["login"],
    helpUrl: "https://github.com/openai/codex",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    mark: "Ge",
    adapter: "acp",
    bins: ["gemini"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    // Gemini has no status command. Its Google sign-in leaves a credentials file; an API key can come from the environment.
    auth: async (_bin, ctx) => {
      if (ctx.env.GEMINI_API_KEY || ctx.env.GOOGLE_API_KEY)
        return { signedIn: true, plan: "API key" };
      const signedIn = existsSync(join(homedir(), ".gemini", "oauth_creds.json"));
      return { signedIn, plan: signedIn ? "Google account" : null };
    },
    // Gemini signs in from its own first screen.
    signInArgs: [],
    helpUrl: "https://github.com/google-gemini/gemini-cli",
  },
  {
    id: "antigravity",
    name: "Antigravity CLI",
    mark: "An",
    adapter: "antigravity",
    bins: ["agy"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    auth: async (bin, ctx) => {
      const result = await exec(bin, ["login", "--status"], { env: ctx.env });
      return parseAntigravityAuth(`${result.stdout}\n${result.stderr}`, result.code);
    },
    signInArgs: ["login"],
    helpUrl: "https://antigravity.google/docs/install/?tab=cli",
  },
  {
    id: "opencode",
    name: "OpenCode",
    mark: "Op",
    adapter: "acp",
    bins: ["opencode"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    auth: async (bin, ctx) => {
      const result = await exec(bin, ["auth", "list"], { env: ctx.env });
      return parseOpencodeAuth(`${result.stdout}\n${result.stderr}`);
    },
    signInArgs: ["auth", "login"],
    helpUrl: "https://opencode.ai",
  },
  {
    id: "cursor",
    name: "Cursor Agent",
    mark: "Cu",
    adapter: "acp",
    bins: ["cursor-agent"],
    versionArgs: ["--version"],
    parseVersion: (output) => /(\d{4}\.\d{2}\.\d{2}|\d+\.\d+\.\d+)/.exec(output)?.[1] ?? null,
    supports: acpInHelp,
    whenUnsupported: "update",
    // `cursor-agent status` can begin a login flow, so it is never run here.
    signInArgs: ["login"],
    helpUrl: "https://cursor.com/cli",
  },
  {
    id: "copilot",
    name: "GitHub Copilot CLI",
    mark: "Co",
    adapter: "acp",
    bins: ["copilot"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    signInArgs: ["login"],
    helpUrl: "https://github.com/github/copilot-cli",
  },
  {
    id: "qwen",
    name: "Qwen Code",
    mark: "Qw",
    adapter: "acp",
    bins: ["qwen"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    signInArgs: [],
    helpUrl: "https://github.com/QwenLM/qwen-code",
  },
  {
    id: "goose",
    name: "Goose",
    mark: "Go",
    adapter: "acp",
    bins: ["goose"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    supports: acpInHelp,
    whenUnsupported: "update",
    signInArgs: ["configure"],
    helpUrl: "https://github.com/block/goose",
  },
  {
    id: "pi",
    name: "pi",
    mark: "Pi",
    adapter: "acp",
    bins: ["pi"],
    versionArgs: ["--version"],
    parseVersion: firstVersion,
    // pi has its own RPC mode, not ACP. It needs an adapter of its own.
    supports: acpInHelp,
    whenUnsupported: "unsupported",
    signInArgs: null,
    helpUrl: null,
  },
];
