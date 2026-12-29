// Tailwind for artifacts: turns the classes some source uses into CSS. The host runs it
// inside its compiled binary, so the stylesheets it starts from are bundled as text.
import { compile } from "tailwindcss";
import tailwind from "tailwindcss/index.css" with { type: "text" };
import animate from "../node_modules/tw-animate-css/dist/tw-animate.css" with { type: "text" };
import kit from "./src/kit.css" with { type: "text" };

const sheets: Record<string, string> = {
  tailwindcss: tailwind,
  "tw-animate-css": animate,
};

/** Everything in `source` that could be a Tailwind class. Tailwind ignores what isn't one. */
export function candidates(source: string): string[] {
  const out = new Set<string>();
  // Once with ' as part of a class, for [&_svg:not([class*='size-'])]:size-4, and once with it as a quote.
  for (const pattern of [/[\s"`;]+/, /[\s"'`<>;]+/])
    for (const part of source.split(pattern))
      if (part.length > 1 && part.length < 200 && /^[-!@*a-z[]/.test(part)) out.add(part);
  return [...out];
}

export async function buildCss(classes: string[]): Promise<string> {
  const compiler = await compile(kit, {
    loadStylesheet: async (id, base) => {
      const content = sheets[id];
      if (content === undefined) throw new Error(`The kit's styles import ${id}, which isn't bundled`);
      return { path: id, base, content };
    },
  });
  return compiler.build(classes);
}
