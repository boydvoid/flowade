// How FlowADE itself looks: a theme from src/styles/themes.css, and light, dark or as the
// system has it. A theme only changes colors. A project can have a look of its own, which the window has while you are
// in it. All of it is in the settings (./settings). Imported first, so the window is drawn right from the start.
import { create } from "zustand";
import type { LightOrDark, OwnColors, ProjectLook, Settings, ThemeId } from "@shared/settings";
import { invoke } from "./native";
import { changeSettings, useSettings } from "./settings";

export type { ThemeId };

/** The first is the default. */
export const THEMES: { id: ThemeId; name: string; detail: string }[] = [
  { id: "pure", name: "Pure", detail: "Pure white by day, pure black by night." },
  { id: "classic", name: "Classic", detail: "Quiet greys and FlowADE's purple." },
  { id: "tide", name: "Tide", detail: "Lavender by day, deep violet by night." },
  { id: "transit", name: "Transit", detail: "Cool greys and the blue of a line map." },
  { id: "multitrack", name: "Multitrack", detail: "The warm greys of a studio recorder." },
  { id: "greenbar", name: "Greenbar", detail: "Printer paper by day, a green screen by night." },
  { id: "cyanotype", name: "Cyanotype", detail: "A blueprint, and just as blue in the dark." },
  { id: "riso", name: "Riso", detail: "Navy and fluorescent pink ink." },
  { id: "pond", name: "Pond", detail: "Quiet greens, pale by day and deep by night." },
  { id: "folio", name: "Folio", detail: "Cool paper and wine red." },
  { id: "clear", name: "Clear", detail: "The most contrast." },
];
export type Appearance = LightOrDark;
/** Where you write to an agent: the agent itself, or a plain box. */
export type BoxKind = "character" | "plain";
export type Side = "light" | "dark";

/** What the window has on: the look of every project, with that of the one you are in on top. */
export type Worn = { theme: ThemeId; mode: LightOrDark; colors: { light?: OwnColors; dark?: OwnColors } };
type Look = { theme: ThemeId; appearance: Appearance; box: BoxKind; worn: Worn };
type State = Look & { set: (look: Partial<Omit<Look, "worn">>) => void };

export function lookOf(settings: Settings, project: string | null): Worn {
  const { theme, mode } = settings.appearance;
  const own: ProjectLook = (project !== null && settings.projects[project]) || {};
  return { theme: own.theme ?? theme, mode: own.mode ?? mode, colors: own.colors ?? {} };
}

let last: Worn | null = null;
function look({ settings, at }: { settings: Settings; at: string | null }): Look {
  const { theme, mode, agents } = settings.appearance;
  const worn = lookOf(settings, at);
  if (JSON.stringify(worn) !== JSON.stringify(last)) last = worn;
  return { theme, appearance: mode, box: agents, worn: last! };
}

export const useAppearance = create<State>(() => ({
  ...look(useSettings.getState()),
  set: ({ theme, appearance, box }) =>
    void changeSettings({ appearance: Object.fromEntries(Object.entries({ theme, mode: appearance, agents: box }).filter(([, value]) => value !== undefined)) }),
}));
useSettings.subscribe((now) => useAppearance.setState(look(now)));

/** The colors a project can change, and what they are in the styles. */
export const COLORS = { window: "--chrome", screen: "--surface", text: "--ink", accent: "--accent" } as const;
export type ColorName = keyof typeof COLORS;

/** Black or white, whichever reads better on a color. */
export function readableOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => (parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#000000" : "#ffffff";
}

/** A project's own colors, over those of the theme it has. */
export function ownStyles({ light, dark }: Worn["colors"]): string {
  const rules = (own: OwnColors | undefined) => {
    if (!own) return "";
    const set = (Object.keys(COLORS) as ColorName[]).flatMap((name) => (own[name] ? [`${COLORS[name]}: ${own[name]};`] : []));
    // The rest of the theme was made for its own colors, so what depends on these follows them.
    if (own.window || own.screen || own.text) set.push("--line-control: color-mix(in srgb, var(--ink) 55%, var(--surface));");
    if (own.accent) set.push(`--accent-soft: color-mix(in srgb, ${own.accent} 16%, transparent);`, `--on-accent: ${readableOn(own.accent)};`, `--accent-ink: color-mix(in srgb, ${own.accent} 80%, var(--ink));`);
    // Twice, so it wins from the theme. Themes that are only shown in the window keep their colors.
    return set.length ? `:root:root { ${set.join(" ")} }` : "";
  };
  const [day, night] = [rules(light), rules(dark)];
  return [day && `@media (prefers-color-scheme: light) { ${day} }`, night && `@media (prefers-color-scheme: dark) { ${night} }`].filter(Boolean).join("\n");
}

function apply({ theme, mode, colors }: Worn) {
  document.documentElement.dataset.theme = theme;
  let own = document.getElementById("own-colors");
  if (!own) {
    own = document.createElement("style");
    own.id = "own-colors";
    document.head.append(own);
  }
  own.textContent = ownStyles(colors);
  // The app tells Chromium, so the editor, the terminal, artifacts and designs follow too.
  void invoke("set_appearance", { appearance: mode }).catch(() => {});
}
// Tests have no page.
if (typeof document !== "undefined") {
  apply(useAppearance.getState().worn);
  useAppearance.subscribe((now, before) => now.worn !== before.worn && apply(now.worn));
}

/** For what reads the colors once and draws with them, such as the terminal. Called after they change. */
export function onColorsChange(redraw: () => void) {
  useAppearance.subscribe((now, before) => now.worn !== before.worn && redraw());
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
}
