// Editing design tokens: a color to pick, a value to type, a name to change. The Styles
// screen lists all of them, and the canvas lists those of what is selected.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Moon, Pencil, RotateCcw, Sun, Trash2 } from "lucide-react";
import { isTokenName, isTokenValue, readTokens, removeTokens, setToken, usesOf, type StyleToken } from "@shared/design-styles";
import { MoreButton } from "@/components/item-menu";
import { toast } from "@/components/overlays";
import { useLook, useStyles, useStylesEdit } from "@/lib/designs";
import { useProjectId } from "@/lib/panels";

/** The tokens one selected thing is drawn with. Changing one changes it everywhere. */
export function UsedTokens({ root, names }: { root: string; names: string[] }) {
  const projectId = useProjectId();
  const data = useStyles(projectId, root).data;
  const editor = useStylesEdit(projectId, root);
  const { look, themes } = useLook(projectId, root);
  if (!data) return null;
  const tokens = readTokens(data.css, look.theme);
  const theme = themes.find((t) => t.id === look.theme);
  const mine = names.flatMap((name) => tokens.find((t) => t.name === name) ?? []);
  if (!mine.length) return null;
  return (
    <section className="flex flex-col border-t border-line px-4 py-3">
      <h2 className="m-0 text-[12.5px] font-semibold text-ink">Styles</h2>
      <p className="m-0 pt-0.5 pb-1.5 text-[12px] leading-[1.5] text-ink-3">{theme ? `Shared. A change here is only for ${theme.name}.` : "Shared, so a change shows everywhere they're used."}</p>
      {mine.map((token) => (
        <TokenRow key={token.name} narrow theme={look.theme} token={token} tokens={tokens} uses={usesOf(data.uses, token.name)} editor={editor} />
      ))}
    </section>
  );
}

/** A value with the tokens it refers to filled in, for one appearance. */
export function resolved(value: string, tokens: StyleToken[], side: "light" | "dark", depth = 0): string {
  if (depth > 8) return value;
  return value.replace(/var\(\s*--([\w-]+)\s*(?:,[^()]*)?\)/g, (all, name: string) => {
    const other = tokens.find((t) => t.name === name);
    return other ? resolved((side === "dark" ? other.dark : null) ?? other.light, tokens, side, depth + 1) : all;
  });
}

export function TokenRow({
  token,
  tokens,
  uses,
  editor,
  theme = null,
  narrow = false,
}: {
  token: StyleToken;
  tokens: StyleToken[];
  uses: number;
  editor: ReturnType<typeof useStylesEdit>;
  /** The theme it is shown and changed in. Null is the default. */
  theme?: string | null;
  /** In the column beside a canvas: the value goes under the name. */
  narrow?: boolean;
}) {
  const [renaming, setRenaming] = useState(false);
  const { name, light, dark } = token;
  const color = token.kind === "color";
  const save = (nextLight: string, nextDark: string | null) => editor.edit((css) => setToken(css, name, nextLight, nextDark, theme));
  /** Only the default has the token itself. A theme just gives it another value. */
  const base = theme === null;
  const sides = [
    { label: dark === null ? name : `${name}, light`, value: light, shown: resolved(light, tokens, "light"), save: (value: string) => save(value, dark) },
    ...(dark === null ? [] : [{ label: `${name}, dark`, value: dark, shown: resolved(dark, tokens, "dark"), save: (value: string) => save(light, value) }]),
  ];
  const menu = () => [
    base && { label: "Rename", icon: Pencil, onSelect: () => setRenaming(true) },
    color &&
      (dark === null
        ? { label: "Set a dark color", icon: Moon, onSelect: () => save(light, light) }
        : { label: "Use the light color in dark too", icon: Sun, onSelect: () => save(light, null) }),
    "-" as const,
    !base && {
      label: "Use the default's value",
      icon: RotateCcw,
      disabled: !token.own,
      onSelect: () => editor.edit((css) => removeTokens(css, [name], theme)),
    },
    base && {
      label: "Delete",
      icon: Trash2,
      danger: true,
      onSelect: () => editor.edit((css) => removeTokens(css, [name]), uses ? `Deleted ${name}, which is still used` : `Deleted ${name}`),
    },
  ];
  const title = renaming && base ? (
    <NameField
      value={name}
      taken={tokens.map((t) => t.name)}
      onDone={(next) => {
        setRenaming(false);
        if (next) editor.rename(name, next);
      }}
    />
  ) : (
    <span
      className={`min-w-0 flex-1 truncate font-mono text-[12px] select-text ${token.own ? "text-ink" : "text-ink-3"}`}
      title={`--${name}`}
      onDoubleClick={() => base && setRenaming(true)}
    >
      {name}
    </span>
  );
  const values = sides.map((side) => (
    <span key={side.label} className="flex min-w-0 flex-1 items-center gap-1.5">
      {color && <Swatch label={side.label} color={side.shown} onPick={side.save} />}
      <Value label={side.label} value={side.value} onSave={side.save} />
    </span>
  ));
  if (narrow)
    return (
      <div className="flex flex-col gap-1 py-1.5">
        <span className="flex h-5 items-center gap-2">
          {title}
          <MoreButton entries={menu} className="flex" />
        </span>
        <span className="flex gap-2">{values}</span>
      </div>
    );
  return (
    <div className="flex min-h-10 items-center gap-3 border-t border-line py-1.5">
      {!color && <Sample token={token} value={resolved(light, tokens, "light")} />}
      <span className="flex w-[210px] min-w-0 shrink">{title}</span>
      <span className="flex min-w-0 flex-1 gap-2">{values}</span>
      <span className={`w-[52px] shrink-0 text-right text-[11.5px] ${base ? (uses ? "text-ink-3" : "text-warn") : "text-accent"}`}>
        {!base ? token.own && "Changed" : uses === 0 ? "Unused" : uses === 1 ? "1 use" : `${uses} uses`}
      </span>
      <MoreButton entries={menu} className="flex" />
    </div>
  );
}

const field = "h-control min-w-0 rounded-control border border-line-control bg-surface px-2 font-mono text-[12px] text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent";

/** Names a token. Return or leaving the field keeps it, Esc doesn't. */
export function NameField({ value, taken, onDone }: { value: string; taken: string[]; onDone: (name: string | null) => void }) {
  const [text, setText] = useState(value);
  const over = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  // Opened from a menu, which holds on to focus until it is gone.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (document.activeElement !== input.current) input.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, []);
  const finish = (keep: boolean) => {
    if (over.current) return;
    const name = text.trim().replace(/^--/, "");
    if (keep && name !== value && name) {
      if (!isTokenName(name)) return toast("Use letters, numbers and dashes for the name");
      if (taken.includes(name)) return toast(`There already is a token called ${name}`);
    }
    over.current = true;
    onDone(keep && name && name !== value ? name : null);
  };
  return (
    <input
      ref={input}
      autoFocus
      aria-label="Token name"
      placeholder="Name"
      value={text}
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
      className={`${field} w-full flex-1`}
    />
  );
}

/** Any CSS color as the "#rrggbb" a color picker takes, and its transparency as two more digits. */
function toHex(color: string): { hex: string; alpha: string } {
  const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = [...context.getImageData(0, 0, 1, 1).data].map((n) => n.toString(16).padStart(2, "0"));
  return { hex: `#${r}${g}${b}`, alpha: a === "ff" ? "" : a! };
}

/** A color that opens the system's color picker. Transparency is kept. */
export function Swatch({ label, color, none = false, onPick }: { label: string; color: string; /** There is no color yet. */ none?: boolean; onPick: (value: string) => void }) {
  const [picking, setPicking] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { hex, alpha } = useMemo(() => toHex(color), [color]);
  // The file has caught up, or was changed by someone else.
  useEffect(() => setPicking(null), [color]);
  return (
    <span className={`relative size-7 shrink-0 overflow-hidden rounded-control border border-line-control focus-within:border-accent focus-within:ring-1 focus-within:ring-accent ${none ? "bg-surface" : "bg-white"}`} title={`Pick ${label}`}>
      <span className="absolute inset-0" style={{ background: picking ?? (none ? "linear-gradient(135deg, transparent 48%, var(--line-strong) 48% 52%, transparent 52%)" : color) }} />
      <input
        type="color"
        aria-label={`Pick ${label}`}
        value={picking?.slice(0, 7) ?? hex}
        onChange={(event) => {
          // It reports every step of a drag, so the file is written when it rests.
          const next = event.target.value + alpha;
          setPicking(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onPick(next), 200);
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </span>
  );
}

/** Saves on Return or on leaving the field. Esc puts it back. */
function Value({ label, value, onSave }: { label: string; value: string; onSave: (value: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      aria-label={label}
      title={value}
      value={text}
      spellCheck={false}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => {
        const next = text.trim();
        if (next === value) return setText(value);
        if (isTokenValue(next)) return onSave(next);
        toast(next ? "That isn't a value CSS can use" : "A token needs a value");
        setText(value);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        else if (event.key === "Escape") {
          event.stopPropagation();
          setText(value);
        }
      }}
      className={`${field} flex-1`}
    />
  );
}

function Box({ children }: { children?: ReactNode }) {
  return <span className="flex h-7 w-10 shrink-0 items-center justify-center overflow-hidden">{children}</span>;
}

/** What a token other than a color looks like. */
function Sample({ token, value }: { token: StyleToken; value: string }) {
  if (token.kind === "type") {
    const style = /weight/.test(token.name)
      ? { fontWeight: value }
      : /leading|line-height|tracking/.test(token.name)
        ? {}
        : /^[\d.]+(px|rem|em)$/.test(value)
          ? { fontSize: `min(${value}, 26px)` }
          : { fontFamily: value };
    return (
      <Box>
        <span className="text-[15px] leading-none text-ink" style={style}>
          Ag
        </span>
      </Box>
    );
  }
  if (token.kind === "space")
    return (
      <Box>
        <span className="h-3 max-w-full bg-accent" style={{ width: value }} />
      </Box>
    );
  if (token.kind === "corner")
    return (
      <Box>
        <span className="mt-2 ml-2 h-8 w-10 shrink-0 border-t border-l border-ink-3 bg-fill" style={{ borderTopLeftRadius: value }} />
      </Box>
    );
  if (token.kind === "shadow")
    return (
      <Box>
        <span className="h-4 w-7 rounded-xs bg-surface" style={{ boxShadow: value }} />
      </Box>
    );
  return <Box />;
}
