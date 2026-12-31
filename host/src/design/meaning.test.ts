import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Designs } from "./designs";
import { fewer, Meaning, meaningText, namedIn, thingsIn, type SmallAsk } from "./meaning";
import { DesignText } from "./text";

let dir: string;
let designs: Designs;
const project = { id: "p1", folders: [] as string[] };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "flowade-meaning-"));
  const design = join(dir, "repo", "design");
  mkdirSync(join(design, "remote", "pages"), { recursive: true });
  mkdirSync(join(design, "components"), { recursive: true });
  writeFileSync(join(design, "remote", "pages", "Compare.html"), "<title>Compare</title>\n<!-- Both devices show\n a number. -->\n<h1>Is it the same?</h1>");
  writeFileSync(join(design, "remote", "pages", "Lost.html"), "<title>Lost</title><h1>No connection</h1>");
  writeFileSync(join(design, "components", "Knob.html"), "<!-- Turns something up or down. -->\n<b>Volume</b>");
  writeFileSync(join(design, "remote", "canvas.json"), JSON.stringify({ version: 1, id: "remote", name: "Remote", frames: [] }));
  project.folders = [join(dir, "repo")];
  designs = new Designs({ projects: () => [project] as never, dataDir: join(dir, "data") });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const list = () => designs.list();
const things = () => thingsIn(list(), "p1", new DesignText());
const meaning = (ask: SmallAsk | null) => new Meaning(list, new DesignText(), async () => ask);
/** The number a thing has in what was sent. */
const numberOf = (sent: string, name: string) => Number(new RegExp(`^(\\d+)\\. \\w+ "${name}"`, "m").exec(sent)![1]);
const find = { text: "where you pair a phone", projectId: "p1", from: "list" };

test("sends a short line for each design, page and component", () => {
  const sent = meaningText(things(), "pair a\nphone");
  expect(sent).toMatch(/^\d+\. page "Compare" in .+: Both devices show a number\. Is it the same\?$/m);
  expect(sent).toMatch(/^\d+\. component "Knob": Turns something up or down\. Volume$/m);
  expect(sent).toEndWith("<search>pair a phone</search>");
  expect(thingsIn(list(), "another", new DesignText())).toEqual([]);
});

test("only what is in the list comes back, once and best first", () => {
  const all = things();
  expect(namedIn("Here: [2, 1, 2, 99, 0, -1, 1.5, \"1\", null]", all)).toEqual([all[1]!.hit, all[0]!.hit]);
  for (const answer of ["", "none", "{}", "[1,", '{"a": 1}']) expect(namedIn(answer, all)).toEqual([]);
});

test("too many to send leaves out what shares no word first", () => {
  expect(fewer(things(), "a volume knob", 1).map((t) => t.hit.name)).toEqual(["Knob"]);
});

test("finds a page by what the model says it means", async () => {
  const found = await meaning(async (_, sent) => `[${numberOf(sent, "Compare")}]`).find(find);
  expect(found.asked).toBe(true);
  expect(found.hits).toMatchObject([{ kind: "design", of: "page", name: "Compare", frameId: "pages/Compare.html" }]);
});

test("nothing is said when no model can be asked, or it fails", async () => {
  const nothing = { hits: [], asked: false };
  expect(await meaning(null).find(find)).toEqual(nothing);
  expect(await meaning(async () => { throw new Error("Signed out"); }).find(find)).toEqual(nothing);
});

test("a newer search stops the older one, but not another search's", async () => {
  const signals: AbortSignal[] = [];
  const answers: ((answer: string) => void)[] = [];
  const looks = meaning((_, __, signal) => {
    signals.push(signal);
    return new Promise((resolve) => answers.push(resolve));
  });
  const old = looks.find(find);
  const jump = looks.find({ ...find, from: "jump" });
  await Bun.sleep(1);
  const next = looks.find({ ...find, text: "no internet" });
  await Bun.sleep(1);
  expect(signals.map((s) => s.aborted)).toEqual([true, false, false]);
  answers.forEach((answer) => answer("[1]"));
  expect(await old).toEqual({ hits: [], asked: false });
  expect((await jump).hits).toHaveLength(1);
  expect((await next).hits).toHaveLength(1);
});
