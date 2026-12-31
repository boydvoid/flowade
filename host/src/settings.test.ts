import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SettingsPatch } from "../../shared/settings";
import { SettingsFile } from "./settings";

let dir: string;
let good: string | null;
const open = (before: SettingsPatch = {}) => new SettingsFile({ dir, good: { get: () => good, set: (text) => (good = text) }, before: () => before });
const file = () => join(dir, "settings.json");
const read = () => JSON.parse(readFileSync(file(), "utf8"));

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-settings-"));
  good = null;
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

test("what was set before there was a file goes into it, with what the window had", () => {
  const settings = open({ externalAccess: { deleteFreely: true }, artifacts: { theme: "mine" } });
  expect(settings.state().isNew).toBe(true);
  settings.set({ appearance: { theme: "tide" } });
  expect(settings.state().isNew).toBe(false);
  expect(read()).toMatchObject({ appearance: { theme: "tide", mode: "system" }, externalAccess: { deleteFreely: true, read: true }, artifacts: { theme: "mine" } });
});

test("the default is FlowADE's own light and dark theme", () => {
  expect(open().get().appearance).toMatchObject({ theme: "pure", mode: "system" });
});

test("a change made in the file counts, and what isn't known is kept", () => {
  open().set({});
  writeFileSync(file(), JSON.stringify({ appearance: { theme: "folio", window: "bench", later: 1 }, mine: { a: 1 } }));
  const settings = open();
  expect(settings.get().appearance).toMatchObject({ theme: "folio", mode: "system" });
  settings.set({ links: { openInFlowADE: false } });
  expect(read()).toMatchObject({ appearance: { theme: "folio", window: "bench", later: 1 }, mine: { a: 1 }, links: { openInFlowADE: false } });
});

test("with a mistake the last settings stay, and nothing writes over the file", () => {
  const settings = open();
  settings.set({ appearance: { theme: "tide" } });
  writeFileSync(file(), '{ "appearance": { "theme": "purr" } }');
  expect(settings.state().error).toContain("“appearance → theme” can’t be \"purr\"");
  expect(settings.get().appearance.theme).toBe("tide");
  expect(() => settings.set({ appearance: { theme: "pond" } })).toThrow("mistake");
  expect(read().appearance.theme).toBe("purr");
  // Also when FlowADE starts with it.
  expect(open().get().appearance.theme).toBe("tide");
  expect(settings.repair().error).toBeNull();
  expect(read().appearance.theme).toBe("tide");
});

test("the file is saved as it was written, or not at all", () => {
  const settings = open();
  settings.set({});
  const text = '{"projects":{"Shop":{"colors":{"dark":{"accent":"#ff0000"}}}}}';
  settings.write(text);
  expect(readFileSync(file(), "utf8")).toBe(text);
  expect(() => settings.write('{"projects":{"Shop":{"colors":{"dark":{"accent":"red"}}}}}')).toThrow("isn’t a color");
  expect(() => settings.write("{,}")).toThrow("can’t be read");
  expect(() => settings.write("[]")).toThrow("begin with {");
  expect(readFileSync(file(), "utf8")).toBe(text);
});

test("a project's look follows its name and goes with it", () => {
  const settings = open();
  settings.set({ projects: { Shop: { theme: "pond" }, Empty: {} } });
  expect(read().projects).toEqual({ Shop: { theme: "pond" } });
  settings.renameProject("Shop", "Store", []);
  expect(read().projects).toEqual({ Store: { theme: "pond" } });
  settings.forgetProject("Store", []);
  expect(read().projects).toEqual({});
});

test("deleting the file puts everything back, and the file too", () => {
  open().set({ appearance: { theme: "pond" } });
  unlinkSync(file());
  expect(open().get().appearance.theme).toBe("pure");
  expect(read().appearance.theme).toBe("pure");
});

test("it says when the file changed", async () => {
  const settings = open();
  settings.set({});
  const seen: string[] = [];
  settings.follow((state) => seen.push(state.settings.appearance.theme));
  // macOS takes a moment to start watching, and what is written before that isn't seen. So it is written until it is.
  for (let i = 0; i < 15 && !seen.length; i++) {
    writeFileSync(file(), '{"appearance":{"theme":"riso"}}');
    await Bun.sleep(300);
  }
  settings.close();
  expect(seen).toEqual(["riso"]);
});

test("an agent's character is kept until it goes back to its own", () => {
  const settings = open();
  settings.set({ characters: { codex: { body: "ghost", top: "crown" }, claude: { body: "hex", top: "hat" } } });
  settings.set({ characters: { claude: null } });
  expect(read().characters).toEqual({ codex: { body: "ghost", top: "crown" } });
  writeFileSync(file(), '{ "characters": { "codex": { "body": "goat", "top": "crown" } } }');
  expect(settings.state().error).toContain("“characters → codex → body” can’t be \"goat\"");
  expect(settings.get().characters.codex?.body).toBe("ghost");
});
