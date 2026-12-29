// Compiles an artifact's TSX against the kit (kit/): shadcn components, charts, icons and
// React. The kit itself is loaded by the frame, so the result is only the artifact's own
// code and the CSS it needs. Runs inside the compiled host binary, with nothing on disk.
import manifest from "../../kit/dist/manifest.json";
import { buildCss, candidates } from "../../kit/css";

const modules = manifest.modules as Record<string, string[]>;
/** Changes whenever the kit does, so artifacts built on an older one are compiled again. */
export const KIT_VERSION: string = manifest.version;

export type Compiled = { js: string; css: string };

/** Modules an agent might reach for by another name. */
const ALIASES: Record<string, string> = {
  "react/jsx-dev-runtime": "react/jsx-runtime",
  "@/components/ui/utils": "@/lib/utils",
  cn: "@/lib/utils",
};

/**
 * Compiles `code`, whose default export is the artifact. Throws an error the agent can
 * act on: a syntax error with its line, or an import the kit doesn't have.
 */
export async function compileArtifact(code: string): Promise<Compiled> {
  const words = new Set(code.match(/[A-Za-z_$][\w$]*/g));
  const problems: string[] = [];
  const result = await Bun.build({
    entrypoints: ["artifact:entry"],
    target: "browser",
    format: "iife",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    throw: false,
    plugins: [
      {
        name: "flowade-kit",
        setup(build) {
          build.onResolve({ filter: /.*/ }, ({ path }) => {
            if (path === "artifact:entry") return { path: "entry.tsx", namespace: "artifact" };
            if (path === "artifact:app") return { path: "artifact.tsx", namespace: "artifact" };
            const name = ALIASES[path] ?? path.replace(/\.tsx?$/, "");
            if (modules[name]) return { path: name, namespace: "kit" };
            problems.push(`There is no module "${path}". ${suggest(path)}`);
            return { path, namespace: "missing" };
          });
          build.onLoad({ filter: /^entry\.tsx$/, namespace: "artifact" }, () => ({
            contents: `import App from "artifact:app"; globalThis.__kit.mount(App);`,
            loader: "js",
          }));
          build.onLoad({ filter: /^artifact\.tsx$/, namespace: "artifact" }, () => ({ contents: code, loader: "tsx" }));
          // Only names the code mentions, so an artifact doesn't carry a list of every icon.
          build.onLoad({ filter: /.*/, namespace: "kit" }, ({ path }) => ({
            contents: [
              `const m = globalThis.__kit.modules[${JSON.stringify(path)}];`,
              `export default m;`,
              ...modules[path]!
                .filter((name) => name !== "default" && (words.has(name) || path === "react/jsx-runtime"))
                .map((name) => `export const ${name} = m[${JSON.stringify(name)}];`),
            ].join("\n"),
            loader: "js",
          }));
          build.onLoad({ filter: /.*/, namespace: "missing" }, () => ({ contents: "module.exports = {}", loader: "js" }));
        },
      },
    ],
  });
  if (!result.success)
    problems.push(
      ...result.logs.map((log) => {
        const at = log.position;
        const message = log.message.replace(/ in "kit:([^"]+)"/, ' in "$1"');
        return at ? `Line ${at.line}: ${message}${at.lineText ? `\n    ${at.lineText.trim().slice(0, 160)}` : ""}` : message;
      }),
    );
  if (problems.length) throw new Error([...new Set(problems)].slice(0, 10).join("\n"));
  const js = await result.outputs[0]!.text();
  const css = await buildCss([...new Set([...manifest.classes, ...candidates(code)])]);
  return { js, css };
}

function suggest(path: string): string {
  if (/^@\/components|shadcn|^@radix-ui|^radix-ui/.test(path))
    return `The components are: ${Object.keys(modules).filter((m) => m.startsWith("@/components")).join(", ")}.`;
  return "An artifact can import react, recharts, lucide-react, @/lib/utils, @/components/artifact and @/components/ui/*. Write anything else in the artifact itself.";
}

/** What the kit has, for the agent's instructions. */
export function kitGuide(): string {
  const parts = Object.keys(modules)
    .filter((name) => name.startsWith("@/components/ui/"))
    .map((name) => `- ${name}: ${modules[name]!.join(", ")}`);
  return [
    "Write it as one TSX file whose default export is a React component that takes no props. It can import:",
    "- react",
    '- @/components/artifact, FlowADE\'s own pieces: Page ({ title?, description?, actions?, children }) is the outer shell with padding; Section ({ title, description?, actions?, children }); StatGrid around Stat ({ label, value, change?, trend?: "good" | "bad" | "neutral" }); DataTable ({ columns: { key, label?, align?: "right", render?(row) }[], rows, searchable? }), which sorts and searches by itself',
    ...parts,
    "- recharts, inside ChartContainer from @/components/ui/chart",
    "- lucide-react, for icons",
    "- @/lib/utils: cn",
    "",
    "Style it with Tailwind classes, and take every color from the theme: bg-background, bg-card, bg-muted, text-foreground, text-muted-foreground, bg-primary, text-primary-foreground, border-border, text-destructive, and var(--chart-1) to var(--chart-5) in charts, used in that order. Don't write hex colors, palette classes such as bg-blue-500, font families or dark: variants. The person's theme sets those, in light and dark, and can change later. Build from the components rather than restyling plain elements. Give every chart a tooltip, a legend when it has two or more series, and its key values as text.",
  ].join("\n");
}
