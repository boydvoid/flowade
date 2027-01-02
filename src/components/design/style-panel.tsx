// Changes a selected element by hand: its layout, size, spacing, colors and type. Each change goes in
// the CSS rule that already says it, so the file reads as if someone wrote it (src/lib/design-edit.ts).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowRight, Palette, WrapText } from "lucide-react";
import { readTokens, type StyleToken } from "@shared/design-styles";
import { Menu, Picker } from "@/components/menu";
import { ruleFor, saidOf, type ElementStyles } from "@/lib/design-edit";
import { useLook, useStyles, type Hit } from "@/lib/designs";
import { useProjectId } from "@/lib/panels";
import { Swatch } from "./tokens";

type Set = (set: Record<string, string | null>) => void;
/** `onTry` shows it, `onSet` keeps it. */
type Props = { hit: Hit & { styles: ElementStyles }; root: string; onTry: Set; onSet: (set: Record<string, string | null>, alone: boolean) => void };

/** Numbers that don't stand for pixels. */
const BARE = new Set(["opacity", "line-height", "flex-grow", "font-weight", "z-index", "order"]);

export function StylePanel({ hit, root, onTry, onSet }: Props) {
  const projectId = useProjectId();
  const { look } = useLook(projectId, root);
  const css = useStyles(projectId, root).data?.css;
  const tokens = css === undefined ? [] : readTokens(css, look.theme);
  /** Only this element, rather than everything its rule is for. */
  const [alone, setAlone] = useState(false);
  const { styles } = hit;
  const { computed } = styles;
  const set: Set = (values) => {
    onTry(values);
    onSet(values, alone);
  };
  const rule = ruleFor(styles, hit.classes, "display", alone);
  const count = styles.rules.find((r) => r.selector === rule)?.count ?? 1;

  const display = computed.display!;
  const flex = display.endsWith("flex");
  const grid = display.endsWith("grid");
  const row = !computed["flex-direction"]!.startsWith("column");
  const field = (name: string, label: string, title: string) => <NumberField key={name} name={name} label={label} title={title} styles={styles} tokens={tokens} onTry={onTry} onSet={set} />;
  const color = (name: string, label: string, title: string) => <ColorField name={name} label={label} title={title} styles={styles} tokens={tokens} onSet={set} />;
  const border = computed["border-top-style"] !== "none" && computed["border-top-width"] !== "0px";

  return (
    <div className="flex flex-col border-t border-line">
      <div className="flex items-center gap-2 px-4 pt-3 text-[12px] text-ink-3">
        <span className="min-w-0 flex-1 truncate" title={rule ?? undefined}>
          {rule === null ? "Changes only this element" : <>Changes <span className="font-mono text-[11.5px] text-ink-2">{rule}</span>{count > 1 && `, ${count} elements`}</>}
        </span>
        <button
          type="button"
          aria-pressed={alone}
          title="Change only this element, and not the others with the same class"
          onClick={() => setAlone(!alone)}
          className={`shrink-0 rounded-xs px-1.5 py-0.5 ${alone ? "bg-accent-soft text-accent-ink" : "hover:bg-fill hover:text-ink-2"}`}
        >
          Only this
        </button>
      </div>

      <Section title="Layout">
        <Segments
          label="Layout"
          value={flex ? "flex" : grid ? "grid" : display === "none" ? "none" : "block"}
          options={[["block", "Block"], ["flex", "Flex"], ["grid", "Grid"], ["none", "Hide"]]}
          onChange={(value) => set({ display: value })}
        />
        {flex && (
          <div className="flex gap-3">
            <Alignment row={row} justify={computed["justify-content"]!} align={computed["align-items"]!} onSet={set} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex gap-1.5">
                <Segments label="Direction" value={row ? "row" : "column"} options={[["row", <ArrowRight key="r" size={13} />, "Across"], ["column", <ArrowDown key="c" size={13} />, "Down"]]} onChange={(value) => set({ "flex-direction": value })} />
                <Toggle title="Wrap onto more lines" on={computed["flex-wrap"] === "wrap"} onChange={(on) => set({ "flex-wrap": on ? "wrap" : null })}>
                  <WrapText size={13} />
                </Toggle>
              </div>
              <NumberField name="gap" look="column-gap" label="Gap" title="Space between" styles={styles} tokens={tokens} onTry={onTry} onSet={set} />
              <Choose
                label="Spread"
                value={computed["justify-content"]!}
                options={[["normal", "Packed"], ["space-between", "Space between"], ["space-around", "Space around"], ["space-evenly", "Space evenly"]]}
                onChange={(value) => set({ "justify-content": value === "normal" ? null : value })}
              />
            </div>
          </div>
        )}
        {grid && (
          <>
            <TextField name="grid-template-columns" label="Columns" styles={styles} onSet={set} />
            <NumberField name="gap" look="column-gap" label="Gap" title="Space between" styles={styles} tokens={tokens} onTry={onTry} onSet={set} />
          </>
        )}
      </Section>

      <Section title="Size">
        {(["width", "height"] as const).map((side) => (
          <div key={side} className="flex gap-1.5">
            {field(side, side === "width" ? "W" : "H", side === "width" ? "Width" : "Height")}
            <Sizing side={side} styles={styles} onSet={set} />
          </div>
        ))}
      </Section>

      <Section title="Padding">
        <Sides>{(["top", "right", "bottom", "left"] as const).map((side) => field(`padding-${side}`, side[0]!.toUpperCase(), `Padding, ${side}`))}</Sides>
      </Section>
      <Section title="Margin">
        <Sides>{(["top", "right", "bottom", "left"] as const).map((side) => field(`margin-${side}`, side[0]!.toUpperCase(), `Margin, ${side}`))}</Sides>
      </Section>

      <Section title="Position">
        <Choose
          label="Position"
          value={computed.position!}
          options={[["static", "In the layout"], ["relative", "Nudged"], ["absolute", "Free"], ["sticky", "Sticks when scrolled"], ["fixed", "Fixed to the screen"]]}
          onChange={(value) => set({ position: value === "static" ? null : value })}
        />
        {computed.position !== "static" && <Sides>{(["top", "right", "bottom", "left"] as const).map((side) => field(side, side[0]!.toUpperCase(), `From the ${side}`))}</Sides>}
      </Section>

      <Section title="Look">
        {hit.tag === "svg" ? (
          <>
            {color("fill", "Fill", "Fill")}
            {color("stroke", "Stroke", "Stroke")}
            {field("stroke-width", "Width", "Stroke width")}
          </>
        ) : (
          color("background-color", "Fill", "Fill")
        )}
        <div className="flex gap-1.5">
          <ColorField name="border-color" look="border-top-color" label="Border" title="Border" styles={styles} tokens={tokens} off={!border} onSet={(values) => set(border ? values : { border: `1px solid ${values["border-color"]}` })} />
          {border && <NumberField name="border-width" look="border-top-width" label="" title="Border width" narrow styles={styles} tokens={tokens} onTry={onTry} onSet={set} />}
        </div>
        <div className="flex gap-1.5">
          <NumberField name="border-radius" look="border-top-left-radius" label="Corner" title="Corner radius" styles={styles} tokens={tokens} onTry={onTry} onSet={set} />
          {field("opacity", "Opacity", "Opacity, from 0 to 1")}
        </div>
      </Section>

      <Section title="Text">
        {color("color", "Color", "Text color")}
        <div className="flex gap-1.5">
          {field("font-size", "Size", "Text size")}
          {field("font-weight", "Weight", "Weight, from 100 to 900")}
        </div>
        <div className="flex gap-1.5">
          {field("line-height", "Line", "Line height")}
          <Segments
            label="Align text"
            value={{ start: "left", end: "right" }[computed["text-align"]!] ?? computed["text-align"]!}
            options={[["left", <AlignLeft key="l" size={13} />, "Left"], ["center", <AlignCenter key="c" size={13} />, "Center"], ["right", <AlignRight key="r" size={13} />, "Right"]]}
            onChange={(value) => set({ "text-align": value })}
          />
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5 px-4 pt-3 last:pb-4">
      <h3 className="m-0 text-[12px] font-medium text-ink-2">{title}</h3>
      {children}
    </section>
  );
}

const Sides = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-1.5">{children}</div>;

type Option = [value: string, label: ReactNode, title?: string];

function Segments({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-7 min-w-0 flex-1 rounded-control bg-fill p-0.5">
      {options.map(([key, text, title]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={key === value}
          aria-label={title}
          title={title}
          onClick={() => key !== value && onChange(key)}
          className={`flex min-w-0 flex-1 items-center justify-center rounded-[6px] text-[12px] ${key === value ? "bg-fill-strong text-ink" : "text-ink-3 hover:text-ink-2"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Toggle({ title, on, onChange, children }: { title: string; on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" title={title} aria-label={title} aria-pressed={on} onClick={() => onChange(!on)} className={`flex size-7 shrink-0 items-center justify-center rounded-control ${on ? "bg-accent-soft text-accent-ink" : "bg-fill text-ink-3 hover:text-ink-2"}`}>
      {children}
    </button>
  );
}

function Choose({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (value: string) => void }) {
  return (
    <Menu
      width={190}
      entries={options.map(([key, text]) => ({ key, label: text, checked: key === value, onSelect: () => onChange(key) }))}
      trigger={({ toggle }) => (
        <Picker onClick={toggle} title={label}>
          {options.find(([key]) => key === value)?.[1] ?? options[0]![1]}
        </Picker>
      )}
    />
  );
}

const ENDS = ["flex-start", "center", "flex-end"];
const place = (value: string) => ({ normal: 0, start: 0, "flex-start": 0, stretch: 0, center: 1, end: 2, "flex-end": 2 })[value] ?? -1;

/** Where a flexbox puts what is in it: nine places, whichever way it goes. */
function Alignment({ row, justify, align, onSet }: { row: boolean; justify: string; align: string; onSet: Set }) {
  const [main, cross] = [place(justify), place(align)];
  const spread = main < 0;
  return (
    <div role="group" aria-label="Alignment" className="grid size-[88px] shrink-0 grid-cols-3 rounded-control bg-fill p-1">
      {[0, 1, 2].flatMap((y) =>
        [0, 1, 2].map((x) => {
          const [m, c] = row ? [x, y] : [y, x];
          const on = c === cross && (spread || m === main);
          const name = `${["Top", "Middle", "Bottom"][y]} ${["left", "center", "right"][x]}`;
          return (
            <button
              key={`${x}${y}`}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={on}
              onClick={() => onSet({ ...(spread ? {} : { "justify-content": ENDS[m]! }), "align-items": ENDS[c]! })}
              className="group/dot flex items-center justify-center rounded-xs hover:bg-fill-strong"
            >
              <span className={`rounded-full ${on ? "size-2 bg-accent" : "size-1 bg-ink-3 group-hover/dot:bg-ink-2"}`} />
            </button>
          );
        }),
      )}
    </div>
  );
}

/** How a side gets its size, in the words other design tools use. */
function Sizing({ side, styles, onSet }: { side: "width" | "height"; styles: ElementStyles; onSet: Set }) {
  const { computed, parent } = styles;
  const said = saidOf(styles, side);
  const inFlex = parent?.display.endsWith("flex") ?? false;
  const along = inFlex && (parent!.direction.startsWith("column") ? "height" : "width") === side;
  const loose = !said || said === "auto";
  const mode = along
    ? Number(computed["flex-grow"]) > 0 ? "fill" : loose || said === "fit-content" ? "hug" : "fixed"
    : said === "100%" || (inFlex && computed["align-self"] === "stretch") || (!inFlex && side === "width" && loose && /^(block|flex|grid)$/.test(computed.display!)) ? "fill" : loose || said === "fit-content" ? "hug" : "fixed";
  const change = (to: string) => {
    if (to === "fixed") return onSet({ [side]: `${Math.round(parseFloat(computed[side]!)) || 100}px`, ...(along ? { flex: "none" } : {}) });
    if (along) return onSet(to === "fill" ? { flex: "1", [`min-${side}`]: "0", [side]: null } : { flex: "none", [side]: null });
    if (inFlex) return onSet({ "align-self": to === "fill" ? "stretch" : "flex-start", [side]: null });
    onSet({ [side]: to === "fill" ? "100%" : "fit-content" });
  };
  return <Choose label={`How the ${side} is set`} value={mode} options={[["fixed", "Fixed"], ["hug", "Hug"], ["fill", "Fill"]]} onChange={change} />;
}

const box = "flex h-control min-w-0 flex-1 items-center rounded-control border border-line-control bg-surface focus-within:border-accent focus-within:ring-1 focus-within:ring-accent";
const input = "h-full min-w-0 flex-1 bg-transparent px-1.5 text-[12px] text-ink outline-none select-text placeholder:text-ink-3";
/** "var(--space-3)" reads as "space-3". */
const shown = (value: string) => /^var\(--([\w-]+)\)$/.exec(value)?.[1] ?? value.replace(/^(-?[\d.]+)px$/, "$1");
/** 11.9999 and the like come from zooming and from sizes that don't fit. */
const tidy = (value: string) => value.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));

type FieldProps = { name: string; look?: string; label: string; title: string; styles: ElementStyles; tokens: StyleToken[]; onSet: Set };

/** A length or number. Up and down change it by one, or ten with Shift. Empty takes it out. */
function NumberField({ name, look = name, label, title, styles, tokens, narrow = false, onTry, onSet }: FieldProps & { narrow?: boolean; onTry: Set }) {
  const said = saidOf(styles, look);
  // A shorthand can only be told as a whole, so what it comes to says more.
  const written = said && !/\s/.test(said) ? said : null;
  const real = tidy(styles.computed[look] ?? "");
  const value = shown(written ?? real);
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const full = (typed: string): string | null => {
    const bare = typed.trim();
    if (!bare) return null;
    if (/^-?(\d+\.?\d*|\.\d+)$/.test(bare)) return BARE.has(name) ? bare : `${bare}px`;
    return tokens.some((t) => t.name === bare) ? `var(--${bare})` : bare;
  };
  const save = (typed: string) => {
    clearTimeout(timer.current);
    if (typed.trim() === value) return setText(value);
    onSet({ [name]: full(typed) });
  };
  return (
    <label className={narrow ? `${box} max-w-[52px]` : box} title={title}>
      {label && <span className="shrink-0 pl-2 text-[11.5px] text-ink-3">{label}</span>}
      <input
        aria-label={title}
        value={text}
        spellCheck={false}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => save(text)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          else if (event.key === "Escape") {
            event.stopPropagation();
            clearTimeout(timer.current);
            setText(value);
            onTry({ [name]: null });
          } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            const from = parseFloat(Number.isFinite(parseFloat(text)) ? text : real) || 0;
            const unit = /[a-z%]+$/i.exec(text)?.[0] ?? "";
            const by = (name === "opacity" || (name === "line-height" && !unit && from < 4) ? 0.1 : name === "font-weight" ? 100 : 1) * (event.shiftKey ? 10 : 1);
            const next = `${Math.round((from + (event.key === "ArrowUp" ? by : -by)) * 100) / 100}${/^\d/.test(text) || text.startsWith("-") ? unit : ""}`;
            setText(next);
            onTry({ [name]: full(next) });
            // It shows at once, and the file is written when it rests.
            clearTimeout(timer.current);
            timer.current = setTimeout(() => onSet({ [name]: full(next) }), 350);
          }
        }}
        className={`${input} ${written ? "" : "text-ink-3"}`}
      />
    </label>
  );
}

function TextField({ name, label, styles, onSet }: { name: string; label: string; styles: ElementStyles; onSet: Set }) {
  const value = saidOf(styles, name) ?? "";
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <label className={box}>
      <span className="shrink-0 pl-2 text-[11.5px] text-ink-3">{label}</span>
      <input
        aria-label={label}
        value={text}
        placeholder="1fr 1fr"
        spellCheck={false}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => text !== value && onSet({ [name]: text.trim() || null })}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className={input}
      />
    </label>
  );
}

/** A color: one of the tokens, or any other. */
function ColorField({ name, look = name, label, title, styles, tokens, off = false, onSet }: FieldProps & { off?: boolean }) {
  const real = off ? "transparent" : styles.computed[look]!;
  const said = off ? null : saidOf(styles, look);
  const value = said ? shown(said) : /^(rgba\(0, 0, 0, 0\)|transparent|none)$/.test(real) ? "" : real;
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const colors = tokens.filter((t) => t.kind === "color");
  const save = () => {
    const typed = text.trim();
    if (typed === value) return;
    onSet({ [name]: !typed ? null : colors.some((t) => t.name === typed) ? `var(--${typed})` : typed });
  };
  return (
    <span className="flex min-w-0 flex-1 gap-1.5">
      <Swatch none={!value} label={title} color={real === "none" ? "transparent" : real} // Picking a color for something see-through is meant to make it seen.
        onPick={(color) => onSet({ [name]: value ? color : color.slice(0, 7) })} />
      <label className={box} title={title}>
        <span className="shrink-0 pl-2 text-[11.5px] text-ink-3">{label}</span>
        <input
          aria-label={title}
          value={text}
          placeholder="None"
          spellCheck={false}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setText(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            else if (event.key === "Escape") {
              event.stopPropagation();
              setText(value);
            }
          }}
          className={input}
        />
        {colors.length > 0 && (
          <Menu
            align="right"
            width={210}
            entries={[{ kind: "header", label: "Your colors" }, ...colors.map((t) => ({ key: t.name, label: t.name, checked: said === `var(--${t.name})`, onSelect: () => onSet({ [name]: `var(--${t.name})` }) }))]}
            trigger={({ toggle }) => (
              <button type="button" title="Use one of your colors" aria-label={`Use one of your colors for ${title.toLowerCase()}`} onClick={toggle} className="flex h-full w-6 shrink-0 items-center justify-center text-ink-3 hover:text-ink">
                <Palette size={12} strokeWidth={1.75} />
              </button>
            )}
          />
        )}
      </label>
    </span>
  );
}
