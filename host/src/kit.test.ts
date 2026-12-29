import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BUILT_IN_THEMES, Colors, parseThemeCss, themeCss, TOKENS } from "../../shared/themes";
import { Artifacts } from "./artifacts";
import { External } from "./external";
import { compileArtifact, KIT_VERSION, kitGuide } from "./kit";
import { Notes } from "./notes";
import { PERSONAL_PROJECT, Store } from "./store";

const APP = `import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Page } from "@/components/artifact";

export default function App() {
  const [n, setN] = useState<number>(0);
  return <Page title="Count" className="max-w-[437px]"><Button onClick={() => setN(n + 1)}><Plus /> {n}</Button></Page>;
}`;

describe("compiling an artifact", () => {
  test("leaves the kit out, and makes CSS for the classes it uses", async () => {
    const { js, css } = await compileArtifact(APP);
    expect(js).toContain("__kit.mount");
    expect(js.length).toBeLessThan(3000);
    expect(css).toContain("437px");
    expect(css).toContain("var(--primary)");
    // Kit classes with quotes in them survive the scan.
    expect(css).toContain("class*='size-'");
  });

  test("says what's wrong in a way the agent can act on", async () => {
    await expect(compileArtifact(APP.replaceAll("Plus", "NotAnIcon"))).rejects.toThrow(/NotAnIcon/);
    await expect(compileArtifact(`import { sum } from "lodash";\n${APP.replace("{n}", "{sum([n])}")}`)).rejects.toThrow(/no module "lodash"/);
    await expect(compileArtifact(`import { Dial } from "@/components/ui/dial";\n${APP.replace("<Plus />", "<Dial />")}`)).rejects.toThrow(/@\/components\/ui\/dialog/);
    await expect(compileArtifact(APP.replace("</Page>", ""))).rejects.toThrow(/Line \d+/);
    await expect(compileArtifact("export const App = () => null;")).rejects.toThrow(/default/);
  });

  test("the guide names every component", () => {
    const guide = kitGuide();
    for (const name of ["ChartContainer", "SelectTrigger", "DataTable"]) expect(guide).toContain(name);
  });
});

describe("themes", () => {
  let dir: string;
  let store: Store;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "flowade-kit-"));
    store = new Store(dir);
  });
  afterEach(() => {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });

  test("built-in ones are complete", () => {
    for (const theme of BUILT_IN_THEMES) {
      expect(Colors.safeParse(theme.light).success && Colors.safeParse(theme.dark).success).toBe(true);
      expect(themeCss(theme)).toContain("--chart-5:");
    }
  });

  test("read shadcn's CSS, new and old, and leave out what isn't a color", () => {
    const parsed = parseThemeCss(`@layer base { :root { --radius: 0.75rem; --primary: oklch(0.6 0.2 250); --background: 0 0% 100%; --ring: url(https://x.y/z); --sidebar: red }
      .dark { --primary: #abc; } }`)!;
    expect(parsed.light).toEqual({ primary: "oklch(0.6 0.2 250)", background: "hsl(0 0% 100%)" });
    expect(parsed.dark).toEqual({ primary: "#abc" });
    expect(parsed.radius).toBe(0.75);
    expect(parseThemeCss("hello")).toBeNull();
    expect(Colors.shape[TOKENS[0]].safeParse("red;}</style>").success).toBe(false);
  });

  test("are saved, made the default, and forgotten by artifacts when deleted", () => {
    const { builtIn: _, ...base } = BUILT_IN_THEMES[0]!;
    expect(() => store.saveTheme(base)).toThrow(/built-in/);
    store.saveTheme({ ...base, id: "mine", name: "Mine", guidance: "Big numbers." });
    expect(store.setDefaultTheme("mine").defaultId).toBe("mine");
    const note = store.createNote({ title: "N", body: "", projectId: PERSONAL_PROJECT });
    store.createArtifact({ id: "a1", noteId: note.id, title: "A", prompt: "p" });
    expect(store.setArtifactTheme("a1", "mine").themeId).toBe("mine");
    expect(store.themeFor(null).guidance).toBe("Big numbers.");
    expect(store.deleteTheme("mine").defaultId).toBe("flowade");
    expect(store.artifact("a1")!.themeId).toBeNull();
  });

  test("an artifact saves only when it compiles, and compiles again for a new kit", async () => {
    const notes = new Notes({ store, changed: () => {}, update: () => {}, artifact: () => {} });
    const external = new External({ store, notes } as unknown as ConstructorParameters<typeof External>[0]);
    const note = store.createNote({ title: "N", body: "", projectId: PERSONAL_PROJECT });
    store.createArtifact({ id: "a1", noteId: note.id, title: "A", prompt: "p" });
    const caller = { client: "Claude", threadId: null };
    const bad = await external.call("save_artifact", { id: "a1", title: "T", code: "export default <" }, caller);
    expect(bad).toMatchObject({ isError: true });
    expect(store.artifact("a1")!.js).toBeNull();
    await external.call("save_artifact", { id: "a1", title: "T", code: APP }, caller);
    const saved = store.artifact("a1")!;
    expect(saved).toMatchObject({ title: "T", code: APP, html: null });
    store.recompiled("a1", { js: "old", css: "old", kit: "older" });
    const artifacts = new Artifacts({ store } as unknown as ConstructorParameters<typeof Artifacts>[0]);
    expect((await artifacts.list(note.id))[0]).toMatchObject({ js: saved.js, updatedAt: saved.updatedAt });
    expect(store.staleArtifacts(note.id, KIT_VERSION)).toEqual([]);
    notes.close();
  });
});
