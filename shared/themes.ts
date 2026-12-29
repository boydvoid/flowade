// Artifact themes: shadcn's color names in light and dark, plus corners, a font and
// notes for the agent. The frame gets a theme as CSS variables, so changing one restyles
// every artifact that uses it without rebuilding any.
import { z } from "zod";

export const TOKENS = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground",
  "accent", "accent-foreground", "destructive", "border", "input", "ring",
  "chart-1", "chart-2", "chart-3", "chart-4", "chart-5",
] as const;
export type Token = (typeof TOKENS)[number];

/** A CSS color as written. It goes into a stylesheet, so nothing that could end the value is let in. */
const Color = z.string().max(120).regex(/^(?!.*(?:url|expression)\s*\()[#a-zA-Z0-9.,%()/\s-]+$/, "That isn't a color");
export const Colors = z.object(Object.fromEntries(TOKENS.map((t) => [t, Color])) as Record<Token, typeof Color>);
export type Colors = z.infer<typeof Colors>;

export const ArtifactTheme = z.object({
  id: z.string(),
  name: z.string(),
  builtIn: z.boolean(),
  /** "auto" follows the system. */
  appearance: z.enum(["auto", "light", "dark"]),
  light: Colors,
  dark: Colors,
  /** Corner radius in rem, as shadcn's --radius. */
  radius: z.number().min(0).max(2),
  /** One of FONTS, or the name of a font installed on this device. */
  font: z.string().max(80).regex(/^[\p{L}\p{N} ._-]+$/u, "Use the font's plain name"),
  /** Written by the person and given to the agent, such as "Keep it dense. No gradients." */
  guidance: z.string().max(4000),
});
export type ArtifactTheme = z.infer<typeof ArtifactTheme>;

/** The fonts a theme can pick by name. Geist is embedded; the rest are the system's. */
export const FONTS: Record<string, string> = {
  Geist: '"Geist Variable", system-ui, sans-serif',
  System: "system-ui, sans-serif",
  Rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
  Serif: 'ui-serif, "New York", Georgia, serif',
  Mono: 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace',
};

const fontStack = (font: string) => FONTS[font] ?? `"${font}", system-ui, sans-serif`;

/** The variables a frame uses. The frame puts "dark" on <html> when the theme is dark there. */
export function themeCss(theme: ArtifactTheme): string {
  const vars = (colors: Colors) => TOKENS.map((t) => `--${t}:${colors[t]};`).join("");
  return `:root{color-scheme:light;--radius:${theme.radius}rem;--font-body:${fontStack(theme.font)};${vars(theme.light)}}.dark{color-scheme:dark;${vars(theme.dark)}}`;
}

/** A few colors, and the names that follow each of them. What the editor shows. */
export const COLOR_ROLES: { label: string; tokens: Token[] }[] = [
  { label: "Background", tokens: ["background"] },
  { label: "Text", tokens: ["foreground", "card-foreground", "popover-foreground", "secondary-foreground", "accent-foreground"] },
  { label: "Card", tokens: ["card", "popover"] },
  { label: "Primary", tokens: ["primary", "ring"] },
  { label: "Text on primary", tokens: ["primary-foreground"] },
  { label: "Quiet fill", tokens: ["muted", "secondary", "accent"] },
  { label: "Quiet text", tokens: ["muted-foreground"] },
  { label: "Border", tokens: ["border", "input"] },
  { label: "Danger", tokens: ["destructive"] },
  { label: "Chart 1", tokens: ["chart-1"] },
  { label: "Chart 2", tokens: ["chart-2"] },
  { label: "Chart 3", tokens: ["chart-3"] },
  { label: "Chart 4", tokens: ["chart-4"] },
  { label: "Chart 5", tokens: ["chart-5"] },
];

/**
 * Reads theme CSS as shadcn and its theme sites write it: variables under :root and
 * .dark. Names it doesn't know are skipped. Null when it finds no colors.
 */
export function parseThemeCss(css: string): { light: Partial<Colors>; dark: Partial<Colors>; radius?: number; found: number } | null {
  const out = { light: {} as Partial<Colors>, dark: {} as Partial<Colors>, radius: undefined as number | undefined, found: 0 };
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const read = (body: string, into: Partial<Colors>) => {
    for (const [, name, raw] of body.matchAll(/--([\w-]+)\s*:\s*([^;}]+)/g)) {
      const value = raw!.trim();
      if (name === "radius") {
        const size = /^([\d.]+)(rem|px)?$/.exec(value);
        if (size) out.radius = Math.min(2, Number(size[1]) / (size[2] === "px" ? 16 : 1));
      } else if ((TOKENS as readonly string[]).includes(name!)) {
        // Older shadcn themes write bare HSL: "222 47% 11%".
        const color = /^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/.test(value) ? `hsl(${value})` : value;
        if (!Color.safeParse(color).success) continue;
        into[name as Token] = color;
        out.found++;
      }
    }
  };
  for (const [, selector, body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/\.dark|data-theme=["']?dark/.test(selector!)) read(body!, out.dark);
    else if (/:root|\.light|:host/.test(selector!)) read(body!, out.light);
  }
  // Bare declarations with no selector are the light colors.
  if (!out.found) read(clean, out.light);
  return out.found ? out : null;
}

// ── Built in ──

/** Fills in the names that follow a role. */
function colors(c: {
  bg: string; text: string; card: string; primary: string; onPrimary: string; quiet: string; quietText: string;
  border: string; danger: string; charts: [string, string, string, string, string];
}): Colors {
  return {
    background: c.bg, foreground: c.text, card: c.card, "card-foreground": c.text, popover: c.card, "popover-foreground": c.text,
    primary: c.primary, "primary-foreground": c.onPrimary, secondary: c.quiet, "secondary-foreground": c.text,
    muted: c.quiet, "muted-foreground": c.quietText, accent: c.quiet, "accent-foreground": c.text,
    destructive: c.danger, border: c.border, input: c.border, ring: c.primary,
    "chart-1": c.charts[0], "chart-2": c.charts[1], "chart-3": c.charts[2], "chart-4": c.charts[3], "chart-5": c.charts[4],
  };
}

// Each set of chart colors was checked in this order against its card color, for
// contrast and for color-blind readers telling neighbors apart.
export const BUILT_IN_THEMES: ArtifactTheme[] = [
  {
    id: "flowade", name: "FlowADE", builtIn: true, appearance: "auto", radius: 0.5, font: "Geist",
    guidance: "Calm and compact, like the app around it. Use the primary color for one main action, and let spacing and type do the rest.",
    light: colors({ bg: "#ffffff", text: "#1b1b1f", card: "#ffffff", primary: "#6550e0", onPrimary: "#ffffff", quiet: "#eeeef1", quietText: "#63636d", border: "#e7e7eb", danger: "#d0423a", charts: ["#6550e0", "#f47230", "#00b894", "#f2a600", "#257de0"] }),
    dark: colors({ bg: "#1a1a1e", text: "#ededf0", card: "#1f1f24", primary: "#8c7cf2", onPrimary: "#131316", quiet: "#2c2c33", quietText: "#a2a2ad", border: "#34343b", danger: "#ec6a61", charts: ["#8c7cf2", "#e76624", "#00a888", "#d28e05", "#338ced"] }),
  },
  {
    id: "neutral", name: "Neutral", builtIn: true, appearance: "auto", radius: 0.625, font: "System",
    guidance: "Black, white and gray. Color only appears in charts and errors.",
    light: colors({ bg: "#ffffff", text: "#0a0a0a", card: "#ffffff", primary: "#171717", onPrimary: "#fafafa", quiet: "#f5f5f5", quietText: "#686868", border: "#e5e5e5", danger: "#d4212a", charts: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac"] }),
    dark: colors({ bg: "#0a0a0a", text: "#fafafa", card: "#171717", primary: "#e5e5e5", onPrimary: "#171717", quiet: "#262626", quietText: "#a1a1a1", border: "#2e2e2e", danger: "#ff6467", charts: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"] }),
  },
  {
    id: "paper", name: "Paper", builtIn: true, appearance: "auto", radius: 0.25, font: "Serif",
    guidance: "Reads like a well-set printed page: generous line height, thin rules between sections rather than boxes, few buttons.",
    light: colors({ bg: "#fbf8f1", text: "#2a251d", card: "#fffdf8", primary: "#a64a24", onPrimary: "#ffffff", quiet: "#f0eadd", quietText: "#6f6656", border: "#e2dac9", danger: "#b3261e", charts: ["#b4532a", "#2f6fb5", "#b98a12", "#7a4fb0", "#0f9468"] }),
    dark: colors({ bg: "#1c1a16", text: "#ece6d9", card: "#24211c", primary: "#e08a5f", onPrimary: "#1c1a16", quiet: "#312d26", quietText: "#ada492", border: "#3b362d", danger: "#f07a6e", charts: ["#d9713f", "#4f8fd6", "#c2931f", "#9b7ad6", "#3fa57a"] }),
  },
  {
    id: "console", name: "Console", builtIn: true, appearance: "dark", radius: 0, font: "Mono",
    guidance: "A dense operator's console: small type, tight rows, square corners, numbers lined up. Show more on screen rather than hiding it behind tabs.",
    light: colors({ bg: "#f6f8f6", text: "#122017", card: "#ffffff", primary: "#0a7d3c", onPrimary: "#ffffff", quiet: "#e6ece7", quietText: "#526258", border: "#d3dcd5", danger: "#c4281c", charts: ["#0a7d3c", "#6a4ce2", "#c77a00", "#257de0", "#d9487d"] }),
    dark: colors({ bg: "#090d0a", text: "#d5e5d9", card: "#0d120e", primary: "#3ddc7a", onPrimary: "#06210f", quiet: "#18211a", quietText: "#8aa091", border: "#233027", danger: "#ff6b5e", charts: ["#0aac23", "#9887ef", "#d28e05", "#338ced", "#e24d8b"] }),
  },
];
