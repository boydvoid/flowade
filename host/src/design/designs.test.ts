import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Canvas, Project } from "../../../shared/protocol";
import { addTheme, addToken, applyTemplate, countUses, isTokenValue, readThemes, readTokens, removeTheme, removeTokens, renameTheme, setToken, usesOf } from "../../../shared/design-styles";
import { STYLE_TEMPLATES } from "../../../shared/design-templates";
import { Designs } from "./designs";
import { composePage, playsThrough } from "./compose";

let folder: string;
let designs: Designs;

beforeEach(() => {
  folder = realpathSync(mkdtempSync(join(tmpdir(), "flowade-design-")));
  designs = new Designs({ projects: () => [{ id: "p", folders: [folder] } as unknown as Project], dataDir: join(folder, ".data") });
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

const make = (name = "Accounts redesign") => designs.create({ projectId: "p", root: folder, name });
const page = (canvas: Canvas, file: string, text = "<p>x</p>") => {
  mkdirSync(join(canvas.folder, file, ".."), { recursive: true });
  writeFileSync(join(canvas.folder, file), text);
};
const canvasFile = (canvas: Canvas) => JSON.parse(readFileSync(join(canvas.folder, "canvas.json"), "utf8"));
const only = () => designs.list().find((c) => c.kind === "pages")!;
const parts = () => designs.list().find((c) => c.kind === "components")!;
const component = (name: string, text: string) => {
  mkdirSync(join(folder, "design/components"), { recursive: true });
  writeFileSync(join(folder, "design/components", `${name}.html`), text);
};

test("a component is always listed, even one taken off the canvas they used to share", () => {
  make();
  component("Button", "<button>Hi</button>");
  designs.removeFrame(parts().id, "Button.html");
  expect(parts()).toMatchObject({ frames: [{ name: "Button" }], hidden: [] });
});

describe("folders designs are listed in", () => {
  const file = () => JSON.parse(readFileSync(join(folder, "design/folders.json"), "utf8"));
  const add = (name: string, parentId: string | null = null) => designs.createFolder({ projectId: "p", root: folder, name, parentId });

  test("hold designs without moving their files or making them look changed", () => {
    const canvas = make();
    const flows = add(" Flows ");
    const inner = add("Import", flows.id);
    expect(designs.folders()).toMatchObject([{ name: "Flows", parentId: null, root: folder, projectId: "p" }, { name: "Import", parentId: flows.id }]);
    const long = new Date("2026-01-01T00:00:00Z");
    utimesSync(join(canvas.folder, "canvas.json"), long, long);
    expect(designs.move(canvas.id, inner.id)).toMatchObject({ folderId: inner.id, folder: canvas.folder, updatedAt: long.toISOString() });
    expect(canvasFile(canvas).folderId).toBe(file().folders[1].id);
    expect(designs.move(canvas.id, null).folderId).toBeNull();
    expect(canvasFile(canvas)).not.toHaveProperty("folderId");
    expect(designs.create({ projectId: "p", root: folder, name: "In it", folderId: flows.id }).folderId).toBe(flows.id);
    expect(() => designs.move(parts().id, flows.id)).toThrow(/stay beside/);
  });

  test("can be renamed and moved, but not into themselves", () => {
    const a = add("A");
    const b = add("B", a.id);
    expect(designs.setFolder(a.id, { name: "Flows" })).toMatchObject({ name: "Flows", parentId: null });
    expect(() => designs.setFolder(a.id, { parentId: b.id })).toThrow(/inside itself/);
    expect(() => designs.setFolder(a.id, { parentId: a.id })).toThrow(/inside itself/);
    expect(designs.setFolder(b.id, { parentId: null })).toMatchObject({ name: "B", parentId: null });
  });

  test("give what they hold to the folder above when deleted", () => {
    const top = add("Top");
    const mid = add("Mid", top.id);
    const low = add("Low", mid.id);
    const canvas = make();
    designs.move(canvas.id, mid.id);
    designs.deleteFolder(mid.id);
    expect(only().folderId).toBe(top.id);
    expect(designs.folders().find((f) => f.id === low.id)!.parentId).toBe(top.id);
    designs.deleteFolder(top.id);
    expect(only().folderId).toBeNull();
  });

  test("read what an agent or a merge left behind, and never overwrite what can't be read", () => {
    const canvas = make();
    const at = join(folder, "design/folders.json");
    const folders = [{ id: "a", name: "A", parentId: "b" }, { id: "b", name: "B", parentId: "a" }, { id: "c", name: "C", parentId: "gone" }, { id: "d", name: "D" }, { id: "d", name: "Again" }];
    writeFileSync(at, JSON.stringify({ version: 1, folders, note: "kept" }));
    expect(designs.folders().map((f) => [f.name, f.parentId])).toEqual([["A", null], ["B", null], ["C", null], ["D", null]]);
    writeFileSync(join(canvas.folder, "canvas.json"), JSON.stringify({ ...canvasFile(canvas), folderId: "d" }));
    expect(only().folderId).toBe(designs.folders()[3]!.id);
    add("E");
    expect(file().note).toBe("kept");
    writeFileSync(join(canvas.folder, "canvas.json"), JSON.stringify({ ...canvasFile(canvas), folderId: 7 }));
    expect(only().folderId).toBeNull();
    writeFileSync(at, "<<<<<<< HEAD");
    expect(designs.folders()).toEqual([]);
    expect(() => add("F")).toThrow(/can't be read/);
    expect(readFileSync(at, "utf8")).toBe("<<<<<<< HEAD");
  });
});

describe("folders pages and components are listed in", () => {
  const add = (id: string, name: string, parentId: string | null = null) => ({ id, name, parentId });
  const at = (name: string) => parts().frames.find((f) => f.name === name)!.folderId ?? null;
  const setUp = () => {
    make();
    for (const name of ["Button", "Input", "Menu"]) component(name, `<!-- A ${name}. -->\n<i></i>`);
    return parts().id;
  };

  test("hold them without moving files, also ones that have no place on the canvas yet", () => {
    const id = setUp();
    const made = designs.arrange({ id, add: [add("c", " Controls ")], put: { "Button.html": "c", "Input.html": "c" } });
    expect(made.folders).toEqual([add("c", "Controls")]);
    expect([at("Button"), at("Input"), at("Menu")]).toEqual(["c", "c", null]);
    expect(existsSync(join(folder, "design/components/Button.html"))).toBe(true);
    designs.arrange({ id, put: { "Button.html": null } });
    expect(at("Button")).toBeNull();
    // Placing it on the canvas keeps its folder.
    designs.saveFrame(id, { ...parts().frames.find((f) => f.name === "Input")!, width: 500 });
    expect(at("Input")).toBe("c");
  });

  test("work for a design's pages, which then doesn't look changed", () => {
    const canvas = make("Second");
    page(canvas, "pages/One.html");
    const long = new Date("2026-01-01T00:00:00Z");
    for (const file of ["canvas.json", "pages/One.html"]) utimesSync(join(canvas.folder, file), long, long);
    expect(designs.arrange({ id: canvas.id, add: [add("f", "First")], put: { "pages/One.html": "f" } })).toMatchObject({ updatedAt: long.toISOString(), frames: [{ folderId: "f" }], changed: { "pages/One.html": long.toISOString() } });
    designs.arrange({ id: canvas.id, remove: ["f"] });
    expect(canvasFile(canvas)).not.toHaveProperty("folders");
    expect(canvasFile(canvas).frames[0]).not.toHaveProperty("folderId");
  });

  test("give what they hold to the folder above when they go, and can come back as they were", () => {
    const id = setUp();
    designs.arrange({ id, add: [add("a", "A"), add("b", "B", "a"), add("c", "C", "b")], put: { "Button.html": "b" } });
    designs.arrange({ id, remove: ["b"] });
    expect(at("Button")).toBe("a");
    expect(parts().folders.find((f) => f.id === "c")!.parentId).toBe("a");
    designs.arrange({ id, add: [add("b", "B", "a")], set: [{ id: "c", parentId: "b" }], put: { "Button.html": "b" } });
    expect(at("Button")).toBe("b");
    designs.arrange({ id, remove: ["a", "b"] });
    expect(at("Button")).toBeNull();
    expect(parts().folders).toEqual([add("c", "C")]);
  });

  test("can't go inside themselves, or hold things in a folder that isn't there", () => {
    const id = setUp();
    designs.arrange({ id, add: [add("a", "A"), add("b", "B", "a")] });
    expect(() => designs.arrange({ id, set: [{ id: "a", parentId: "b" }] })).toThrow(/inside itself/);
    expect(() => designs.arrange({ id, put: { "Button.html": "gone" } })).toThrow(/doesn't exist/);
    expect(() => designs.arrange({ id, add: [add("a", "Again")] })).toThrow(/there already/);
    expect(parts().folders).toEqual([add("a", "A"), add("b", "B", "a")]);
  });

  test("are sorted from a model's answer, which only counts for what is there", async () => {
    const id = setUp();
    designs.arrange({ id, add: [add("m", "Menus")] });
    let asked = "";
    await designs.sort(id, async (_, text) => ((asked = text), 'Here: {"Controls": ["Button", "Input", "Nothing"], "menus": ["Menu", "Button"], "Empty": []}'));
    expect(asked).toContain("Folders there already: Menus");
    expect(asked).toContain("Button: A Button.");
    expect(parts().folders.map((f) => f.name)).toEqual(["Menus", "Controls"]);
    expect(at("Menu")).toBe("m");
    expect(at("Button")).toBe(at("Input"));
    component("Tab", "<i></i>");
    await expect(designs.sort(id, async () => "I can't do that")).rejects.toThrow(/couldn't be sorted/);
  });
});

describe("a design's folder", () => {
  test("is made beside the styles every design shares, which is then left alone", () => {
    expect(make()).toMatchObject({ folder: join(folder, "design/accounts-redesign"), frames: [] });
    const styles = join(folder, "design/styles.css");
    expect(readFileSync(styles, "utf8")).toContain("--primary");
    writeFileSync(styles, "mine");
    expect(make().slug).toBe("accounts-redesign-2");
    expect(readFileSync(styles, "utf8")).toBe("mine");
    expect(designs.list().map((c) => c.name)).toEqual(["Accounts redesign", "Accounts redesign", "Components"]);
    expect(make("Components").slug).toBe("components-2");
    expect(() => designs.create({ projectId: "p", root: "/", name: "x" })).toThrow(/isn't in this project/);
  });

  test("shows new pages by itself, and keeps where they are put", async () => {
    const canvas = make();
    page(canvas, "pages/Accounts.html");
    await Bun.sleep(5);
    page(canvas, "pages/ImportFlow.html");
    await Bun.sleep(5);
    page(canvas, "pages/Button.html");
    page(canvas, "pages/notes.txt");
    const [accounts, flow, button] = only().frames;
    expect([accounts!.name, flow!.name, button!.name]).toEqual(["Accounts", "Import Flow", "Button"]);
    expect(flow!.x).toBeGreaterThan(accounts!.x + accounts!.width);
    // A new one doesn't move the others.
    await Bun.sleep(5);
    page(canvas, "pages/Aaa.html");
    expect(only().frames.find((f) => f.id === flow!.id)!.x).toBe(flow!.x);
    designs.saveFrame(canvas.id, { ...flow!, x: -900 });
    expect(only().frames.find((f) => f.id === flow!.id)!.x).toBe(-900);
    // Off the canvas, with the file still there, and back.
    expect(designs.removeFrame(canvas.id, button!.id)).toMatchObject({ hidden: [{ id: button!.id }] });
    expect(existsSync(join(canvas.folder, "pages/Button.html"))).toBe(true);
    expect(designs.saveFrame(canvas.id, button!).hidden).toEqual([]);
    rmSync(join(canvas.folder, "pages/ImportFlow.html"));
    expect(only().frames.map((f) => f.name)).not.toContain("Import Flow");
  });

  test("keeps what others wrote in canvas.json, and waits out a broken edit", () => {
    const canvas = make();
    page(canvas, "pages/Import.html");
    const frame = { id: "two", name: "Import", file: "pages/Import.html", x: 0, y: 0, width: 390, height: 844 };
    writeFileSync(join(canvas.folder, "canvas.json"), JSON.stringify({ ...canvasFile(canvas), flows: ["a"], frames: [{ ...frame, seed: "empty" }] }));
    designs.saveFrame(canvas.id, { ...frame, x: 50 });
    expect(canvasFile(canvas)).toMatchObject({ flows: ["a"], frames: [{ x: 50, seed: "empty" }] });
    writeFileSync(join(canvas.folder, "canvas.json"), "{ half");
    expect(only()).toBeUndefined();
  });

  test("a frame that can't be shown is placed again, instead of taking the design with it", () => {
    const canvas = make();
    page(canvas, "pages/Good.html");
    page(canvas, "pages/Flat.html");
    const at = { x: 7, y: 0, width: 300 };
    writeFileSync(
      join(canvas.folder, "canvas.json"),
      JSON.stringify({
        ...canvasFile(canvas),
        frames: [
          { ...at, id: "pages/Good.html", name: "Good", file: "pages/Good.html", height: 200 },
          { ...at, id: "pages/Flat.html", name: "Flat", file: "pages/Flat.html", height: 90 },
          { ...at, id: "old", name: "Old", file: "pages/Old.tsx", height: 200 },
        ],
      }),
    );
    expect(only().frames.map((f) => [f.name, f.x])).toEqual([["Good", 7], ["Flat", 427]]);
  });

  test("comes back after it is deleted, files and all", () => {
    const canvas = make();
    page(canvas, "pages/Accounts.html");
    designs.delete(canvas.id);
    expect(existsSync(canvas.folder)).toBe(false);
    designs.restore(canvas.id);
    expect(only()).toMatchObject({ id: canvas.id, frames: [{ name: "Accounts" }] });
    expect(() => designs.restore("../x")).toThrow();
  });

  test("a frame's version follows its own page and the styles it can use", () => {
    const canvas = make();
    page(canvas, "pages/A.html");
    page(canvas, "pages/B.html");
    const old = new Date(Date.now() - 60_000);
    for (const file of ["styles.css", "accounts-redesign/pages/A.html", "accounts-redesign/pages/B.html"]) utimesSync(join(folder, "design", file), old, old);
    const before = only().versions;
    writeFileSync(join(canvas.folder, "pages/A.html"), "<p>new</p>");
    const after = only().versions;
    expect(after["pages/A.html"]).not.toBe(before["pages/A.html"]);
    expect(after["pages/B.html"]).toBe(before["pages/B.html"]!);
    writeFileSync(join(folder, "design/styles.css"), ":root {}");
    expect(only().versions["pages/B.html"]).not.toBe(before["pages/B.html"]);
  });

  test("and the components in it, however deep, but no others", () => {
    const canvas = make();
    component("Icon", "<i></i>");
    component("Button", "<button><Icon/></button>");
    page(canvas, "pages/A.html", "<Button/>");
    page(canvas, "pages/B.html", "<p>plain</p>");
    const before = only().versions;
    component("Icon", "<i>new</i>");
    const after = only().versions;
    expect(after["pages/A.html"]).not.toBe(before["pages/A.html"]);
    expect(after["pages/B.html"]).toBe(before["pages/B.html"]!);
    // One taken away, or added later, changes what a page shows too.
    rmSync(join(folder, "design/components/Icon.html"));
    expect(only().versions["pages/A.html"]).not.toBe(after["pages/A.html"]);
  });
});

describe("showing a page", () => {
  test("hands out the design folder's files by relative path, and nothing else", () => {
    const canvas = make();
    page(canvas, "pages/A.html", "<!doctype html><title>A</title><p>hi");
    writeFileSync(join(folder, "secret.css"), "no");
    writeFileSync(join(folder, "design/.env"), "no");
    symlinkSync(join(folder, "secret.css"), join(canvas.folder, "link.css"));
    const get = (path: string) => designs.file(new URL(path, `design://localhost${canvas.address}pages/A.html`).pathname);
    const html = get("A.html")!;
    expect(html.type).toStartWith("text/html");
    expect(Buffer.from(html.base64, "base64").toString()).toContain("flowadeAsk");
    expect(get("../../styles.css")!.type).toStartWith("text/css");
    for (const path of ["B.html", "../../.env", "../link.css", "../../../secret.css"]) expect(get(path)).toBeNull();
    const key = canvas.address.split("/")[1];
    for (const path of [`/${key}/../secret.css`, `/${key}/%2e%2e/secret.css`, `/${key}/..%2fsecret.css`, "/0000000000000000/styles.css", "/%", ""]) expect(designs.file(path)).toBeNull();
  });

  test("marks each element with its line, and leaves scripts, styles and comments alone", () => {
    const html = `<!doctype html>
<html><head><title>a < b</title>
<style>a > b { content: "<i>" }</style></head>
<body>
<!-- <p>old</p> -->
<a title="1 > 0"
  href=x>go</a><br/>
<script>if (a<b) x = "<p>"</script>
<p>end {x}</p>`;
    const out = composePage(html, "a/pages/A.html", () => null, "<script>(1)</script>");
    expect(out).toContain('<a data-flowade-at="a/pages/A.html:6:3" title="1 > 0"');
    expect(out).toContain('<br data-flowade-at="a/pages/A.html:7:4"/>');
    expect(out).toContain('<p data-flowade-at="a/pages/A.html:9:5">end {x}');
    for (const same of ["<title>a < b</title>", 'content: "<i>"', "<!-- <p>old</p> -->", 'if (a<b) x = "<p>"']) expect(out).toContain(same);
    expect(out).toMatch(/<head[^>]*><script>\(/);
  });
});

describe("components", () => {
  const files: Record<string, string> = {
    Button: `<style>.button { background: url(images/b.svg) }</style>
<button class="button {variant|primary}" disabled="{disabled}" title="{title}"><slot name="icon"></slot><slot>Button</slot></button>
<examples>
  <example name="Primary"><Button>Save</Button></example>
  <example name="Quiet" width="200"><Button variant="quiet">Cancel</Button></example>
</examples>`,
    Icon: `<style>.icon{}</style><i class="icon {name}"></i>`,
    Card: `<style>.card{}</style><section class="card"><h2>{title}</h2><slot></slot><Button variant="quiet"><slot name="action">Close</slot></Button></section><script>card()</script>`,
    Loop: "<div><Loop /></div>",
    Box: "<Card title='{t}'><slot></slot></Card>",
  };
  const compose = (html: string, file = "a/pages/A.html") => composePage(html, file, (name) => files[name] ?? null);
  /** Without the marks, to read what came out. */
  const plain = (html: string, file?: string) => compose(html, file).replace(/ data-flowade-\w+="[^"]*"/g, "");

  test("take props with defaults, and an attribute without its prop goes away", () => {
    expect(plain("<Button />")).toContain('<button class="button primary">Button</button>');
    expect(plain('<Button variant="quiet" disabled title="A &amp; &quot;b&quot; <c>">Go</Button>')).toContain('<button class="button quiet" disabled="" title="A &amp; &quot;b&quot; &lt;c&gt;">Go</button>');
  });

  test("hold other components, in their own markup and in what they are given", () => {
    const out = plain('<Card title="Plan"><p>{as written}</p><Button><Icon slot="icon" name="plus"/>Add</Button><b slot="action">Done</b></Card><Card title="Two"></Card>');
    expect(out).toContain('<h2>Plan</h2><p>{as written}</p><button class="button primary"><i class="icon plus"></i>Add</button><button class="button quiet"><b>Done</b></button></section>');
    expect(out).toContain('<h2>Two</h2><button class="button quiet">Close</button></section>');
    // Styles and scripts once each, and a component's own after those it is made of.
    expect(out.match(/\.button \{/g)).toHaveLength(1);
    expect(out.match(/card\(\)/g)).toHaveLength(1);
    expect(out.indexOf(".button {")).toBeLessThan(out.indexOf(".card{}"));
    expect(plain('<Box t="In">x</Box>')).toContain("<h2>In</h2>x<button");
  });

  test("remember where they are used and written", () => {
    const out = compose('\n<Box t="In">x</Box>');
    expect(out).toContain('data-flowade-use="Box|a/pages/A.html:2:0;Card|components/Box.html:1:0"');
    expect(out).toContain('data-flowade-at="components/Button.html:2:0" class="button quiet"');
  });

  test("find their own images from any page", () => {
    expect(compose("<Button/>")).toContain('url("../../components/images/b.svg")');
    expect(compose(files.Button!, "components/Button.html")).toContain('url("../components/images/b.svg")');
    expect(compose("<Button/>")).toContain('href="../../styles.css"');
  });

  test("say so when they are missing or hold themselves", () => {
    expect(plain("<Nope/><p>after</p>")).toMatch(/no component called Nope<\/span><p>after/);
    expect(plain("<Loop/>")).toContain("Loop is made of itself");
  });

  test("have a page of their own with each example, and a canvas of them all", () => {
    const sheet = plain(files.Button!, "components/Button.html");
    expect(sheet).toMatch(/<figcaption>Primary<\/figcaption><button class="button primary">Save.*style="width:200px"><figcaption>Quiet<\/figcaption><button class="button quiet">Cancel/);
    expect(plain(files.Icon!, "components/Icon.html")).toContain('<i class="icon "></i></figure>');

    const canvas = make();
    page(canvas, "pages/Cart.html", '<Card title="x"/>');
    for (const name of ["Button", "Card"]) component(name, files[name]!);
    expect(parts()).toMatchObject({ name: "Components", slug: "components", usedIn: { Button: ["components/Card.html"], Card: ["accounts-redesign/pages/Cart.html"] } });
    const [first, second] = parts().frames;
    expect(second!.x).toBeGreaterThan(first!.x + first!.width);
    designs.saveFrame(parts().id, { ...first!, x: 40 });
    expect(parts().frames.find((f) => f.id === first!.id)!.x).toBe(40);
    const shown = Buffer.from(designs.file(`${canvas.address}pages/Cart.html`)!.base64, "base64").toString();
    expect(shown).toContain(".button {");
    expect(shown).toContain('<h2 data-flowade-at="components/Card.html:1:1">x</h2>');
    expect(() => designs.delete(parts().id)).toThrow(/can't be deleted/);
  });
});

describe("styles", () => {
  const css = `@font-face { font-family: "G"; src: url(g.woff2) }
:root {
  /* Colors; --old: red; */
  --ink: light-dark(#111, rgb(1, 2, 3));
  --brand: oklch(0.5 0.1 20);
  --link: var(--brand);
  --font: "A; B", serif;
  --raised: 0 1px 2px var(--shade);
  --shade: #0001;
  --radius: 8px;
}
body { color: var(--ink) }`;

  test("are read as tokens, light and dark", () => {
    const tokens = readTokens(css);
    expect(tokens.map((t) => [t.name, t.kind])).toEqual([["ink", "color"], ["brand", "color"], ["link", "color"], ["font", "type"], ["raised", "shadow"], ["shade", "color"], ["radius", "corner"]]);
    expect(tokens[0]).toMatchObject({ light: "#111", dark: "rgb(1, 2, 3)", line: 4 });
    expect(tokens[3]!.value).toBe('"A; B", serif');
  });

  test("change in place, one token at a time", () => {
    expect(setToken(css, "ink", "#222", null)).toBe(css.replace("light-dark(#111, rgb(1, 2, 3))", "#222"));
    expect(setToken(css, "radius", "2px", "4px")).toContain("--radius: light-dark(2px, 4px);");
    expect(removeTokens(css, ["brand", "radius"])).toBe(css.replace("  --brand: oklch(0.5 0.1 20);\n", "").replace("  --radius: 8px;\n", ""));
    for (const bad of ["", "red; }", "a(b", "url(x))", '"x', "/* x"]) expect(isTokenValue(bad)).toBe(false);
    expect(isTokenValue('"G", serif')).toBe(true);
  });

  test("can be added, next to others of their kind", () => {
    expect(addToken(css, "radius-big", "16px", "corner")).toBe(css.replace("  --radius: 8px;\n", "  --radius: 8px;\n  --radius-big: 16px;\n"));
    expect(readTokens(addToken(css, "space-1", "4px", "space")).at(-1)).toMatchObject({ name: "space-1", kind: "space" });
    expect(addToken("", "ink", "#111", "color")).toBe(":root {\n  --ink: #111;\n}\n");
    expect(readTokens(addToken(":root { --a: 1px }", "ink", "#111", "color")).map((t) => t.name)).toEqual(["a", "ink"]);
    expect(readTokens(addToken(":root {}", "ink", "#111", "color")).map((t) => t.name)).toEqual(["ink"]);
    // A dark color only works once the page says it has both.
    expect(setToken(":root {\n  --ink: #111;\n}", "ink", "#111", "#eee")).toContain("color-scheme: light dark;");
  });

  test("are renamed in every file that uses them, and nothing else is", () => {
    const canvas = make();
    page(canvas, "pages/A.html", "<style>p { color: var(--primary); --primary-x: 1 }</style><p class='card--primary'>");
    component("Tag", "<i style='color: var(--tag-{color})'></i>");
    const next = designs.renameToken({ projectId: "p", root: folder, from: "primary", to: "brand" });
    expect(readTokens(next.css).map((t) => t.name)).toContain("brand");
    expect(readFileSync(join(canvas.folder, "pages/A.html"), "utf8")).toBe("<style>p { color: var(--brand); --primary-x: 1 }</style><p class='card--primary'>");
    const rename = (from: string, to: string) => () => designs.renameToken({ projectId: "p", root: folder, from, to });
    expect(rename("brand", "text")).toThrow(/already/);
    expect(rename("brand", "a b")).toThrow(/letters/);
    designs.saveStyles({ projectId: "p", root: folder, css: addToken(next.css, "tag-red", "red", "color"), was: next.css });
    expect(rename("tag-red", "x")).toThrow(/by its name/);
  });

  test("start again from any template, keeping what is still used", () => {
    for (const template of STYLE_TEMPLATES) {
      const tokens = readTokens(template.css);
      expect(tokens.length).toBeGreaterThan(8);
      expect(tokens.filter((t) => !isTokenValue(t.value) || t.kind === "other").map((t) => t.name)).toEqual([]);
      const next = applyTemplate(css, template.css, { raised: 2 });
      const names = readTokens(next).map((t) => t.name);
      expect(names).toContain("raised");
      expect(names).toContain("shade");
      expect(names).not.toContain("link");
      expect(next).toStartWith("@font-face");
    }
  });

  test("have themes, which only hold what they change", () => {
    const { css: made, id } = addTheme(css, "Midnight blue");
    expect(made).toBe(`${css}\n\n[data-theme="midnight-blue"] {\n  --theme-name: "Midnight blue";\n}\n`);
    expect(readTokens(made)).toEqual(readTokens(css));
    expect(readTokens(made, id).some((t) => t.own)).toBe(false);
    const dark = setToken(setToken(made, "brand", "#00f", null, id), "ink", "#222", "#eee", id);
    expect(readTokens(dark)).toMatchObject([{ light: "#111" }, { value: "oklch(0.5 0.1 20)" }, {}, {}, {}, {}, {}]);
    const inTheme = readTokens(dark, id);
    expect(inTheme.map((t) => [t.name, t.kind])).toEqual(readTokens(css).map((t) => [t.name, t.kind]));
    expect(inTheme.filter((t) => t.own).map((t) => [t.name, t.light, t.dark])).toEqual([["ink", "#222", "#eee"], ["brand", "#00f", null]]);
    expect(setToken(dark, "brand", "#0f0", null, id)).toBe(dark.replace("--brand: #00f", "--brand: #0f0"));
    // Back to the default's value, and gone with the token itself.
    expect(readTokens(removeTokens(dark, ["ink"], id), id)[0]).toMatchObject({ own: false, light: "#111" });
    expect(removeTokens(dark, ["brand"])).not.toContain("--brand:");
    // A copy, a new name that keeps the id, and a name that would end the text.
    const copy = addTheme(dark, "Midnight blue", id);
    expect(copy.id).toBe("midnight-blue-2");
    expect(readTokens(copy.css, copy.id).filter((t) => t.own).length).toBe(2);
    expect(readThemes(renameTheme(copy.css, id, 'No"on; }'))).toEqual([{ id, name: "Noon" }, { id: copy.id, name: "Midnight blue" }]);
    expect(removeTheme(removeTheme(copy.css, copy.id), id).trimEnd()).toBe(setToken(css, "ink", "#111", "rgb(1, 2, 3)"));
    expect(removeTheme(dark, "gone")).toBe(dark);
  });

  test("find themes someone else wrote, and only those", () => {
    const written = `@import "x.css";\n${css}\n/* [data-theme="no"] {} */\nhtml[data-theme='sea-side'] { --brand: teal /* last */ }\n[data-theme="x"] .card { --brand: red }\n:root[data-theme=dim]{}`;
    expect(readThemes(written)).toEqual([{ id: "sea-side", name: "Sea side" }, { id: "dim", name: "Dim" }]);
    const next = setToken(setToken(written, "ink", "navy", null, "sea-side"), "ink", "gray", null, "dim");
    expect(readTokens(next, "sea-side").filter((t) => t.own).map((t) => [t.name, t.value])).toEqual([["ink", "navy"], ["brand", "teal"]]);
    expect(readTokens(next, "dim")[0]).toMatchObject({ value: "gray", own: true });
    expect(next).toContain("/* last */");
  });

  test("keep their themes when they start again from a template", () => {
    const { css: made, id } = addTheme(css, "Sea");
    const themed = setToken(setToken(made, "raised", "none", null, id), "link", "teal", null, id);
    const next = applyTemplate(themed, STYLE_TEMPLATES[0]!.css, { raised: 1 });
    expect(readThemes(next)).toEqual([{ id, name: "Sea" }]);
    expect(readTokens(next, id).filter((t) => t.own).map((t) => t.name)).toEqual(["raised"]);
  });

  test("count where they are used, and refuse to write over a newer file", () => {
    const canvas = make();
    page(canvas, "pages/A.html", "<style>p { color: var(--primary) }</style><p style='color: var( --primary )'>");
    const now = designs.styles("p", folder);
    expect(now.uses).toMatchObject({ primary: 2, background: 1 });
    const saved = designs.saveStyles({ projectId: "p", root: folder, css: "a", was: now.css });
    expect(saved.css).toBe("a");
    expect(() => designs.saveStyles({ projectId: "p", root: folder, css: "b", was: now.css })).toThrow(/changed in the meantime/);
    expect(() => designs.styles("p", "/")).toThrow();
    // One a component picks with a prop is used too.
    const picked = countUses(["<i style='color: var(--tag-{color|red})'>"]);
    expect([usesOf(picked, "tag-blue"), usesOf(picked, "ink")]).toEqual([1, 0]);
  });
});

describe("a design made to show an animation", () => {
  const css = (text: string) => playsThrough(`<style>${text}</style><p>x</p>`);

  test("is told from one that only has a spinner", () => {
    const canvas = make();
    page(canvas, "pages/Still.html");
    expect(only().animated).toBe(false);
    page(canvas, "pages/Hop.html", "<style>.a { animation: hop 1s both; }</style>");
    expect(only().animated).toBe(true);
    designs.removeFrame(canvas.id, "pages/Hop.html");
    expect(only().animated).toBe(false);
  });

  test("goes by what plays, in styles or a script", () => {
    expect(css(".a { color: red; animation: spin 1s linear infinite }")).toBe(false);
    expect(css(".a { animation-name: spin; animation-iteration-count: infinite }")).toBe(false);
    expect(css(".a { animation: spin 1s cubic-bezier(0, 0, 1, 1) infinite, in 1s both }")).toBe(true);
    expect(css("@media (width > 1px) { .a { animation-name: in } }")).toBe(true);
    expect(css(".a { animation: none } /* .b { animation: in 1s } */ @keyframes in {}")).toBe(false);
    expect(css(".a { animation: in 1s both; &:hover { color: red } }")).toBe(true);
    expect(css(".a { transition: color 1s }")).toBe(false);
    expect(playsThrough("<script>el.animate([{ opacity: 0 }], 300)</script>")).toBe(true);
    expect(playsThrough("<script>el.animate(k, { iterations: Infinity }) // el.animate(\n</script>")).toBe(false);
    expect(playsThrough("<p>Set animation: in 1s; and call el.animate(</p>")).toBe(false);
  });
});
