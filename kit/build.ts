// Builds the artifact kit into kit/dist:
//   kit.js         React, shadcn, charts and icons, loaded in every artifact's frame
//   kit.css        the kit's own classes, for the sample in Settings
//   manifest.json  what each module exports and the classes the kit uses, for the host's compiler
// It runs after `bun install` and before the host is compiled.
import { mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { buildCss, candidates } from "./css";

const dir = import.meta.dir;
const src = join(dir, "src");
const out = join(dir, "dist");
mkdirSync(out, { recursive: true });

const uiDir = join(src, "components/ui");
const names = readdirSync(uiDir)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => file.slice(0, -4))
  .sort();

// Every component in components/ui is importable, so adding one with the shadcn CLI is enough.
const list = [
  "// Written by build.ts from components/ui.",
  ...names.map((name, i) => `import * as m${i} from "@/components/ui/${name}";`),
  "",
  "export const ui: Record<string, object> = {",
  ...names.map((name, i) => `  "@/components/ui/${name}": m${i},`),
  "};",
  "",
].join("\n");
const listPath = join(src, "ui.ts");
if ((await Bun.file(listPath).exists() ? await Bun.file(listPath).text() : "") !== list) await Bun.write(listPath, list);

const result = await Bun.build({
  entrypoints: [join(src, "entry.ts")],
  target: "browser",
  format: "iife",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  throw: false,
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const js = await result.outputs[0]!.text();

const files = [...names.map((name) => join(uiDir, `${name}.tsx`)), join(src, "components/artifact/index.tsx"), join(src, "sample.tsx")];
const classes = new Set<string>();
for (const file of files) for (const name of candidates(await Bun.file(file).text())) classes.add(name);

/** A module's value exports, read from the module itself. */
const exportsOf = async (path: string) => Object.keys((await import(path)) as object).sort();
const modules: Record<string, string[]> = {
  react: await exportsOf("react"),
  "react/jsx-runtime": ["Fragment", "jsx", "jsxs"],
  recharts: await exportsOf(Bun.resolveSync("recharts", dir)),
  "lucide-react": await exportsOf(Bun.resolveSync("lucide-react", dir)),
  "@/lib/utils": ["cn"],
  "@/components/artifact": await exportsOf(join(src, "components/artifact/index.tsx")),
};
for (const name of names) modules[`@/components/ui/${name}`] = await exportsOf(join(uiDir, `${name}.tsx`));

// Only classes Tailwind knows are kept: the scan also picks up ordinary words.
const css = await buildCss([...classes]);
const version = Bun.hash(js + css + JSON.stringify(modules)).toString(36);
await Bun.write(join(out, "kit.js"), js);
await Bun.write(join(out, "kit.css"), css);
await Bun.write(join(out, "manifest.json"), JSON.stringify({ version, modules, classes: [...classes].sort() }));
console.log(`Kit ${version}: ${names.length} components, ${(js.length / 1e6).toFixed(2)} MB of code, ${(css.length / 1e3).toFixed(0)} kB of styles`);
