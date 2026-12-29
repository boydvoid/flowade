// Themes: named sets of values for the tokens (shared/design-styles.ts). The Styles screen
// makes and changes them, and a canvas switches between them while its pages keep running.
import { useEffect, useRef, useState } from "react";
import { Copy, Monitor, Moon, Palette, Pencil, Plus, Sun, Trash2 } from "lucide-react";
import { addTheme, readTokens, removeTheme, renameTheme, type StyleTheme, type StyleToken } from "@shared/design-styles";
import { MoreButton, useFocusAfterMenu } from "@/components/item-menu";
import { Menu, Picker } from "@/components/menu";
import { Button } from "@/components/ui";
import { draftChat } from "@/lib/chat-draft";
import { useLook, type Look, type useStylesEdit } from "@/lib/designs";
import { usePanels } from "@/lib/panels";
import { resolved } from "./tokens";

const APPEARANCES: { value: Look["appearance"]; label: string; icon: typeof Sun }[] = [
  { value: null, label: "Follow the system", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** On a canvas: the theme its pages are shown in, and light or dark. */
export function ThemePicker({ projectId, root }: { projectId: string; root: string }) {
  const { look, themes, set } = useLook(projectId, root);
  const theme = themes.find((t) => t.id === look.theme);
  const appearance = APPEARANCES.find((a) => a.value === look.appearance)!;
  return (
    <Menu
      align="right"
      width={220}
      entries={[
        { kind: "header", label: "Theme" },
        { key: "default", label: "Default", checked: !theme, keepOpen: true, onSelect: () => set({ theme: null }) },
        ...themes.map((t) => ({ key: `theme:${t.id}`, label: t.name, checked: t === theme, keepOpen: true, onSelect: () => set({ theme: t.id }) })),
        { kind: "divider" },
        ...APPEARANCES.map((a) => ({ key: a.label, label: a.label, icon: a.icon, checked: a === appearance, keepOpen: true, onSelect: () => set({ appearance: a.value }) })),
        { kind: "divider" },
        { key: "edit", label: "Edit themes", icon: Palette, onSelect: () => usePanels.getState().open({ kind: "styles", root }, { mode: "split" }) },
      ]}
      trigger={({ toggle }) => (
        <Picker onClick={toggle} title="Theme and appearance">
          <span className="max-w-[140px] truncate">{theme?.name ?? "Default"}</span>
          {appearance.value && <appearance.icon size={12} strokeWidth={1.75} aria-label={appearance.label} className="ml-0.5 text-ink-3" />}
        </Picker>
      )}
    />
  );
}

/** In Styles: every theme as a card. The chosen one is what the tokens below show, and what the canvases do. */
export function Themes({ projectId, root, css, editor }: { projectId: string | null; root: string; css: string; editor: ReturnType<typeof useStylesEdit> }) {
  const { look, themes, set } = useLook(projectId, root);
  const [naming, setNaming] = useState<string | null>(null);
  /** One just made, which nothing refers to yet, so its first name also becomes its id. */
  const [fresh, setFresh] = useState<string | null>(null);
  const make = (name: string, from: string | null) =>
    editor.edit((now) => {
      const made = addTheme(now, name, from);
      set({ theme: made.id });
      setNaming(made.id);
      setFresh(made.id);
      return made.css;
    });
  const rename = (theme: StyleTheme, name: string) =>
    editor.edit((now) => {
      if (theme.id !== fresh) return renameTheme(now, theme.id, name);
      const made = addTheme(now, name, theme.id);
      set({ theme: made.id });
      return removeTheme(made.css, theme.id);
    });
  const remove = (theme: StyleTheme) => editor.edit((now) => removeTheme(now, theme.id), `Deleted ${theme.name}`);
  const side = look.appearance ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  return (
    <div className="flex max-w-[860px] flex-col">
      <div className="flex h-8 items-center justify-between pb-1">
        <h2 className="m-0 text-[12.5px] font-semibold text-ink">Themes</h2>
        <Menu
          align="right"
          width={240}
          entries={[
            { kind: "header", label: "Start from" },
            { key: "default", label: "Default", onSelect: () => make("New theme", null) },
            ...themes.map((t) => ({ key: `theme:${t.id}`, label: t.name, onSelect: () => make(`${t.name} copy`, t.id) })),
            { kind: "divider" },
            { key: "agent", label: "Describe it to an agent", onSelect: () => draftChat("Add a theme to the styles that ") },
          ]}
          trigger={({ toggle }) => (
            <Button variant="ghost" icon={Plus} onClick={toggle}>
              New theme
            </Button>
          )}
        />
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <ThemeCard name="Default" colors={colorsOf(readTokens(css), side)} chosen={look.theme === null} onChoose={() => set({ theme: null })} />
        {themes.map((theme) => (
          <ThemeCard
            key={theme.id}
            name={theme.name}
            colors={colorsOf(readTokens(css, theme.id), side)}
            chosen={look.theme === theme.id}
            onChoose={() => set({ theme: theme.id })}
            naming={naming === theme.id}
            onName={(name) => {
              setNaming(null);
              setFresh(null);
              if (name) rename(theme, name);
            }}
            menu={() => [
              { label: "Rename", icon: Pencil, onSelect: () => setNaming(theme.id) },
              { label: "Duplicate", icon: Copy, onSelect: () => make(`${theme.name} copy`, theme.id) },
              "-",
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => remove(theme) },
            ]}
          />
        ))}
      </div>
    </div>
  );
}

/** What a card is painted with: what is behind, what is on it, and what stands out. The names are the usual ones; others go by their order. */
function colorsOf(tokens: StyleToken[], side: "light" | "dark"): string[] {
  const colors = tokens.filter((t) => t.kind === "color");
  const pick = (names: RegExp) => colors.find((t) => names.test(t.name));
  const chosen = [
    pick(/^(color-)?(background|bg|canvas|chrome|surface)$/) ?? pick(/background|surface|chrome/),
    pick(/^(color-)?(text|ink|foreground|on-surface)$/) ?? pick(/text|ink|foreground/),
    pick(/^(color-)?(primary|accent|brand)$/) ?? pick(/primary|accent|brand/),
  ];
  const others = colors.filter((t) => !chosen.includes(t));
  return chosen.flatMap((t) => t ?? others.shift() ?? []).map((t) => resolved((side === "dark" ? t.dark : null) ?? t.light, tokens, side));
}

function ThemeCard({
  name,
  colors: [back = "transparent", ink = "transparent", accent = "transparent"],
  chosen,
  onChoose,
  naming = false,
  onName,
  menu,
}: {
  name: string;
  colors: string[];
  chosen: boolean;
  onChoose: () => void;
  naming?: boolean;
  onName?: (name: string | null) => void;
  menu?: Parameters<typeof MoreButton>[0]["entries"];
}) {
  return (
    <div className={`group flex w-[152px] flex-col rounded-card border bg-lifted ${chosen ? "border-accent ring-1 ring-accent" : "border-line-strong"}`}>
      <button type="button" aria-pressed={chosen} aria-label={`Show ${name}`} onClick={onChoose} className="m-1 flex h-14 flex-col justify-between rounded-[6px] border border-line p-2" style={{ background: back }}>
        <span className="h-1.5 w-3/5 rounded-full" style={{ background: ink }} />
        <span className="h-4 w-10 rounded-[4px]" style={{ background: accent }} />
      </button>
      <span className="flex h-8 items-center gap-1 pr-1 pl-2.5">
        {naming ? (
          <ThemeName value={name} onDone={onName!} />
        ) : (
          <button type="button" onClick={onChoose} title={name} className="min-w-0 flex-1 truncate text-left text-[12.5px] font-medium text-ink">
            {name}
          </button>
        )}
        {menu && !naming && <MoreButton entries={menu} className="flex" />}
      </span>
    </div>
  );
}

/** Return or leaving the field keeps the name, Esc doesn't. */
function ThemeName({ value, onDone }: { value: string; onDone: (name: string | null) => void }) {
  const [text, setText] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  const over = useRef(false);
  useFocusAfterMenu(input);
  useEffect(() => input.current?.select(), []);
  const finish = (keep: boolean) => {
    if (over.current) return;
    over.current = true;
    const name = text.trim();
    onDone(keep && name && name !== value ? name : null);
  };
  return (
    <input
      ref={input}
      autoFocus
      aria-label="Theme name"
      value={text}
      maxLength={40}
      spellCheck={false}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish(true);
        else if (event.key === "Escape") {
          event.stopPropagation();
          finish(false);
        }
      }}
      className="h-6 w-full min-w-0 rounded-xs border border-accent bg-surface px-1.5 text-[12.5px] text-ink outline-none select-text"
    />
  );
}
