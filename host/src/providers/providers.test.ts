import { describe as group, expect, test } from "bun:test";
import { describe } from "./detect";
import {
  helpMentionsAcp,
  parseAntigravityAuth,
  parseClaudeAuth,
  parseCodexAuth,
  parseOpencodeAuth,
  specs,
} from "./specs";

const spec = (id: string) => specs.find((s) => s.id === id)!;

group("sign-in parsers", () => {
  test("claude: subscription becomes the plan", () => {
    expect(
      parseClaudeAuth(
        JSON.stringify({ loggedIn: true, authMethod: "claude.ai", subscriptionType: "max" }),
      ),
    ).toEqual({
      signedIn: true,
      plan: "Max plan",
    });
  });

  test("claude: signed out, and output that isn't JSON", () => {
    expect(parseClaudeAuth(JSON.stringify({ loggedIn: false }))).toEqual({
      signedIn: false,
      plan: null,
    });
    expect(parseClaudeAuth("Usage: claude auth")).toEqual({ signedIn: null, plan: null });
  });

  test("codex: ChatGPT, API key and signed out", () => {
    expect(parseCodexAuth("Logged in using ChatGPT", 0)).toEqual({
      signedIn: true,
      plan: "ChatGPT",
    });
    expect(parseCodexAuth("Logged in using an API key - sk-***", 0)).toEqual({
      signedIn: true,
      plan: "API key",
    });
    expect(parseCodexAuth("Not logged in", 1)).toEqual({ signedIn: false, plan: null });
  });

  test("opencode: counts credentials", () => {
    expect(
      parseOpencodeAuth(
        "┌  Credentials ~/.local/share/opencode/auth.json\n●  Anthropic oauth\n└  2 credentials",
      ),
    ).toEqual({
      signedIn: true,
      plan: null,
    });
    expect(parseOpencodeAuth("└  0 credentials")).toEqual({ signedIn: false, plan: null });
  });

  // `agy login --status` exits 0 when signed in and 1 otherwise. The plan is shown on screen,
  // so the account's address must not reach it.
  test("antigravity: Google account without its address, API key, gateway and signed out", () => {
    expect(parseAntigravityAuth("Signed in as someone@example.com (Google OAuth).", 0)).toEqual({
      signedIn: true,
      plan: "Google account",
    });
    expect(parseAntigravityAuth("Signed in via Gemini API key (AIza***).", 0)).toEqual({
      signedIn: true,
      plan: "API key",
    });
    expect(
      parseAntigravityAuth("Signed in via Enterprise LLM Gateway (https://llm.example.com).", 0),
    ).toEqual({ signedIn: true, plan: null });
    expect(parseAntigravityAuth("Error: not signed in; run 'agy login' to sign in", 1)).toEqual({
      signedIn: false,
      plan: null,
    });
  });

  test("antigravity: a check that timed out or failed says nothing about sign-in", () => {
    const unknown = { signedIn: null, plan: null };
    expect(parseAntigravityAuth("", null)).toEqual(unknown);
    expect(parseAntigravityAuth("Error: unknown flag: --status", 1)).toEqual(unknown);
  });
});

group("ACP support from help text", () => {
  test("finds an acp command or flag", () => {
    expect(helpMentionsAcp("  opencode acp      start ACP (Agent Client Protocol) server")).toBe(
      true,
    );
    expect(helpMentionsAcp("  --experimental-acp  Starts the agent in ACP mode")).toBe(true);
  });

  test("ignores words that only contain the letters", () => {
    expect(helpMentionsAcp("  --workspace   Pick a workspace\n  capacity")).toBe(false);
  });
});

group("rows", () => {
  test("not installed", () => {
    const row = describe(spec("copilot"), {
      path: null,
      version: null,
      supported: false,
      auth: null,
    });
    expect(row.state).toBe("notInstalled");
    expect(row.detail).toBe("Not found on your PATH");
  });

  test("too old to connect", () => {
    const row = describe(spec("gemini"), {
      path: "/opt/homebrew/bin/gemini",
      version: "0.1.7",
      supported: false,
      auth: null,
    });
    expect(row.state).toBe("updateNeeded");
    expect(row.detail).toBe("gemini 0.1.7 is too old to connect");
  });

  test("no adapter yet", () => {
    const row = describe(spec("pi"), {
      path: "/opt/homebrew/bin/pi",
      version: "0.85.0",
      supported: false,
      auth: null,
    });
    expect(row.state).toBe("unsupported");
  });

  test("connected with a plan", () => {
    const row = describe(spec("claude"), {
      path: "/usr/local/bin/claude",
      version: "2.1.340",
      supported: true,
      auth: { signedIn: true, plan: "Max plan" },
    });
    expect(row).toMatchObject({
      state: "connected",
      detail: "Max plan · claude 2.1.340",
      canSignIn: true,
    });
  });

  test("signed out keeps the sign-in action", () => {
    const row = describe(spec("opencode"), {
      path: "/x/opencode",
      version: "1.19.5",
      supported: true,
      auth: { signedIn: false, plan: null },
    });
    expect(row).toMatchObject({
      state: "signedOut",
      detail: "opencode 1.19.5 · not signed in",
      canSignIn: true,
    });
  });

  test("antigravity runs agy over ACP and signs in with its login command", () => {
    const antigravity = spec("antigravity");
    const row = describe(antigravity, {
      path: "/opt/homebrew/bin/agy",
      version: "1.6.6",
      supported: true,
      auth: { signedIn: false, plan: null },
    });
    expect(row).toMatchObject({
      name: "Antigravity CLI",
      adapter: "antigravity",
      detail: "agy 1.6.6 · not signed in",
      canSignIn: true,
    });
    expect(antigravity.signInArgs).toEqual(["login"]);
  });
});
