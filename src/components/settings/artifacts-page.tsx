// Artifacts: the themes artifacts are drawn
// in, an editor for the person's own, and a live sample built from the real kit.
import { useEffect, useState, type ReactNode } from "react";
import { Check, ClipboardPaste, Copy, Pencil, Trash2 } from "lucide-react";
import { COLOR_ROLES, FONTS, parseThemeCss, type ArtifactTheme, type Colors, type Token } from "@shared/themes";
import { ArtifactFrame, SAMPLE } from "@/components/artifact-frame";
import { Menu, Picker } from "@/components/menu";
import { askConfirm } from "@/components/overlays";
import { Badge, Button, Spinner } from "@/components/ui";
import { themeOf, useDeleteTheme, useSaveTheme, useSetDefaultTheme, useThemes } from "@/lib/themes";

const problem = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

export function ArtifactsPage() {
  const themes = useThemes();
  const setDefault = useSetDefaultTheme();
  const remove = useDeleteTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [draft, setDraft] = useState<ArtifactTheme | null>(null);
  const shown = draft ?? themeOf(themes.data, picked);
  const isDefault = shown?.id === themes.data?.defaultId;

  const duplicate = (theme: ArtifactTheme) =>
    setDraft({ ...theme, id: crypto.randomUUID(), name: `${theme.name} copy`, builtIn: false });

  const sample = (
    <div className="overflow-hidden rounded-card border border-line">
      <ArtifactFrame artifact={SAMPLE} theme={shown} title="Theme sample" />
    </div>
  );

  return (
    <>
      <div className="flex flex-col gap-1.5 pb-2">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em]">Artifacts</h1>
        <p className="m-0 leading-[1.5] text-ink-2">
          Agents build artifacts from built-in components, drawn in the theme you pick here. Changing a theme restyles the
          artifacts that use it right away.
        </p>
      </div>

      {(themes.error || setDefault.error || remove.error) && (
        <p className="m-0 rounded-card bg-bad-soft px-3.5 py-2.5 text-bad select-text">
          {problem(themes.error ?? setDefault.error ?? remove.error)}
        </p>
      )}

      {!draft && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
          {themes.data?.themes.map((theme) => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              selected={theme.id === shown?.id}
              isDefault={theme.id === themes.data.defaultId}
              onPick={() => setPicked(theme.id)}
            />
          ))}
        </div>
      )}

      {shown && !draft && (
        <div className="flex items-center gap-1.5 pt-3">
          <h2 className="m-0 flex-1 text-[13px] font-semibold text-ink">{shown.name}</h2>
          {!shown.builtIn && (
            <>
              <Button
                icon={Trash2}
                onClick={() =>
                  askConfirm({
                    title: `Delete the theme “${shown.name}”?`,
                    detail: "Artifacts that use it go back to the default theme.",
                    confirmLabel: "Delete theme",
                    run: async () => {
                      await remove.mutateAsync(shown.id);
                      setPicked(null);
                    },
                  })
                }
              >
                Delete
              </Button>
              <Button icon={Pencil} onClick={() => setDraft(shown)}>
                Edit
              </Button>
            </>
          )}
          <Button icon={Copy} onClick={() => duplicate(shown)}>
            {shown.builtIn ? "Duplicate to edit" : "Duplicate"}
          </Button>
          <Button variant="primary" disabled={isDefault || setDefault.isPending} onClick={() => setDefault.mutate(shown.id)}>
            {isDefault ? "Default theme" : "Make default"}
          </Button>
        </div>
      )}

      {draft && (
        <Editor
          key={draft.id}
          theme={draft}
          sample={sample}
          onChange={setDraft}
          onDone={(id) => {
            if (id) setPicked(id);
            setDraft(null);
          }}
        />
      )}

      {!draft && sample}
    </>
  );
}

function useSystemDark() {
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const on = () => setDark(media.matches);
    media.addEventListener("change", on);
    return () => media.removeEventListener("change", on);
  }, []);
  return dark;
}

/** A theme in small: its page, a card, its main action and its chart colors. */
function ThemeCard({
  theme,
  selected,
  isDefault,
  onPick,
}: {
  theme: ArtifactTheme;
  selected: boolean;
  isDefault: boolean;
  onPick: () => void;
}) {
  const system = useSystemDark();
  const c = (theme.appearance === "auto" ? system : theme.appearance === "dark") ? theme.dark : theme.light;
  const corner = Math.min(theme.radius * 10, 10);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPick}
      className={`flex flex-col overflow-hidden rounded-card border text-left transition-colors ${
        selected ? "border-accent ring-1 ring-accent" : "border-line hover:border-line-strong"
      }`}
    >
      <span className="flex h-[84px] w-full flex-col gap-2 p-3" style={{ background: c.background, color: c.foreground, fontFamily: FONTS[theme.font] ?? theme.font }}>
        <span className="flex items-center justify-between">
          <span className="text-[17px] leading-none font-semibold">Aa</span>
          <span className="px-2 py-[3px] text-[10px] leading-none" style={{ background: c.primary, color: c["primary-foreground"], borderRadius: corner * 0.8 }}>
            Save
          </span>
        </span>
        <span className="flex flex-1 items-end gap-[3px] px-2 pt-1.5" style={{ background: c.card, border: `1px solid ${c.border}`, borderRadius: corner }}>
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <span key={n} className="flex-1 rounded-t-[2px]" style={{ background: c[`chart-${n}`], height: `${[62, 90, 48, 74, 58][n - 1]}%` }} />
          ))}
        </span>
      </span>
      <span className="flex h-9 w-full items-center gap-2 border-t border-line bg-surface px-3">
        <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">{theme.name}</span>
        {isDefault && <Badge>Default</Badge>}
      </span>
    </button>
  );
}

// ── Editor ──

function Editor({
  theme,
  sample,
  onChange,
  onDone,
}: {
  theme: ArtifactTheme;
  /** The live sample, kept in view beside the fields. */
  sample: ReactNode;
  onChange: (theme: ArtifactTheme) => void;
  onDone: (savedId?: string) => void;
}) {
  const save = useSaveTheme();
  const system = useSystemDark();
  const [side, setSide] = useState<"light" | "dark">(
    theme.appearance === "auto" ? (system ? "dark" : "light") : theme.appearance,
  );
  const [pasting, setPasting] = useState(false);
  const patch = (change: Partial<ArtifactTheme>) => onChange({ ...theme, ...change });
  const setColor = (tokens: Token[], value: string) => {
    const next: Colors = { ...theme[side] };
    for (const token of tokens) next[token] = value;
    patch({ [side]: next });
  };
  const submit = () => save.mutate(theme, { onSuccess: () => onDone(theme.id) });

  return (
    <div className="@container flex flex-col gap-3">
    <div className="flex items-center gap-2">
      <h2 className="m-0 text-[13px] font-semibold text-ink">Edit theme</h2>
      <span className="min-w-0 flex-1 text-[12px] text-bad select-text">
        {save.error ? "It couldn't be saved. Check that every color and the font name are valid." : ""}
      </span>
      <Button disabled={save.isPending} onClick={() => onDone()}>
        Cancel
      </Button>
      <Button variant="primary" disabled={!theme.name.trim() || save.isPending} onClick={submit}>
        {save.isPending && <Spinner />}
        Save theme
      </Button>
    </div>
    <div className="flex flex-col gap-4 @[860px]:flex-row @[860px]:items-start">
    <section className="flex min-w-0 flex-col rounded-card border border-line bg-lifted @[860px]:w-[440px] @[860px]:shrink-0">
      <Field label="Name">
        <input
          autoFocus
          value={theme.name}
          onChange={(event) => patch({ name: event.target.value })}
          className="h-control w-[220px] rounded-control border border-line-control bg-surface px-2 text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </Field>
      <Field label="Appearance" detail="System follows this device.">
        <Choices
          value={theme.appearance}
          options={[
            ["auto", "System"],
            ["light", "Light"],
            ["dark", "Dark"],
          ]}
          onChange={(appearance) => {
            patch({ appearance });
            // The sample shows this side, so edit it too.
            if (appearance !== "auto") setSide(appearance);
          }}
        />
      </Field>
      <Field label="Font" detail="Or type an installed font's name.">
        <FontField value={theme.font} onChange={(font) => patch({ font })} />
      </Field>
      <Field label="Corners">
        <input
          type="range"
          aria-label="Corner radius"
          min={0}
          max={1.5}
          step={0.125}
          value={theme.radius}
          onChange={(event) => patch({ radius: Number(event.target.value) })}
          className="w-[150px] accent-(--accent)"
        />
        <span className="w-12 text-right text-[12px] text-ink-3 tabular-nums">{Math.round(theme.radius * 16)} px</span>
      </Field>

      <div className="flex flex-col gap-3 border-b border-line px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-ink">Colors</span>
          <Button icon={ClipboardPaste} onClick={() => setPasting(!pasting)}>
            Paste theme CSS
          </Button>
          <Choices
            value={side}
            options={[
              ["light", "Light"],
              ["dark", "Dark"],
            ]}
            onChange={setSide}
          />
        </div>
        {pasting && (
          <PasteCss
            onApply={(css) => {
              patch({
                light: { ...theme.light, ...css.light },
                dark: { ...theme.dark, ...css.dark },
                ...(css.radius !== undefined ? { radius: css.radius } : {}),
              });
              setPasting(false);
            }}
            onCancel={() => setPasting(false)}
          />
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-5 gap-y-1.5">
          {COLOR_ROLES.map(({ label, tokens }) => (
            <ColorField key={`${side}:${label}`} label={label} value={theme[side][tokens[0]!]} onChange={(value) => setColor(tokens, value)} />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 px-3.5 py-3">
        <span className="text-ink">Style notes for agents</span>
        <span className="text-[12px] text-ink-3">Agents read these when they build or change an artifact in this theme.</span>
        <textarea
          value={theme.guidance}
          rows={3}
          maxLength={4000}
          onChange={(event) => patch({ guidance: event.target.value })}
          placeholder="Such as: keep it dense, no icons in buttons, dates as 4 Mar"
          className="mt-1 w-full resize-y rounded-control border border-line-control bg-surface px-2.5 py-2 text-[12.5px] leading-[1.5] text-ink outline-none select-text placeholder:text-ink-3 focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </div>

    </section>
    <div className="min-w-0 flex-1 @[860px]:sticky @[860px]:top-0">{sample}</div>
    </div>
    </div>
  );
}

function Field({ label, detail, children }: { label: string; detail?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[48px] items-center gap-3 border-b border-line px-3.5 py-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ink">{label}</span>
        {detail && <span className="text-[12px] text-ink-3">{detail}</span>}
      </div>
      {children}
    </div>
  );
}

function Choices<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <div className="flex rounded-control bg-fill p-[2px]">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={`h-6 rounded-xs px-2.5 text-[12px] transition-colors ${
            id === value ? "bg-lifted text-ink shadow-[0_1px_2px_var(--shadow-soft)]" : "text-ink-2 hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function FontField({ value, onChange }: { value: string; onChange: (font: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const commit = () => {
    const name = text.trim();
    if (name && /^[\p{L}\p{N} ._-]{1,80}$/u.test(name)) onChange(name);
    else setText(value);
  };
  return (
    <div className="flex items-center gap-1.5">
      <input
        value={text}
        aria-label="Font"
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
        className="h-control w-[150px] rounded-control border border-line-control bg-surface px-2 text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent"
      />
      <Menu
        align="right"
        width={180}
        entries={Object.keys(FONTS).map((font) => ({ key: font, label: font, checked: font === value, onSelect: () => onChange(font) }))}
        trigger={({ toggle }) => <Picker onClick={toggle}>Choose</Picker>}
      />
    </div>
  );
}

/** Any CSS color as #rrggbb, for the color well. */
function toHex(color: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return "#000000";
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  return `#${Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3), (v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const valid = CSS.supports("color", text.trim());
  return (
    <div className="flex h-7 items-center gap-2">
      <input
        type="color"
        aria-label={`${label} color`}
        value={toHex(value)}
        onChange={(event) => onChange(event.target.value)}
        className="size-5 shrink-0 cursor-pointer appearance-none overflow-hidden rounded-xs border border-line-control bg-transparent p-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
      />
      <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-2">{label}</span>
      <input
        value={text}
        aria-label={`${label} value`}
        onChange={(event) => {
          setText(event.target.value);
          if (CSS.supports("color", event.target.value.trim())) onChange(event.target.value.trim());
        }}
        onBlur={() => !valid && setText(value)}
        className={`h-6 w-[84px] rounded-xs bg-fill px-1.5 font-mono text-[11px] outline-none select-text ${valid ? "text-ink" : "text-bad"}`}
      />
    </div>
  );
}

function PasteCss({ onApply, onCancel }: { onApply: (css: NonNullable<ReturnType<typeof parseThemeCss>>) => void; onCancel: () => void }) {
  const [text, setText] = useState("");
  const parsed = text.trim() ? parseThemeCss(text) : null;
  return (
    <div className="flex flex-col gap-2 rounded-control bg-sunken p-2.5">
      <textarea
        autoFocus
        rows={6}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={":root {\n  --background: oklch(1 0 0);\n  --primary: oklch(0.2 0 0);\n}\n.dark { … }"}
        className="w-full resize-y bg-transparent font-mono text-[11.5px] leading-[1.5] text-ink outline-none select-text placeholder:text-ink-3"
      />
      <div className="flex items-center gap-2">
        <span className="flex-1 text-[12px] text-ink-3">
          {!text.trim()
            ? "Works with the CSS any shadcn theme site gives you."
            : parsed
              ? `Found ${parsed.found} colors.`
              : "No theme colors found in this."}
        </span>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" icon={Check} disabled={!parsed} onClick={() => parsed && onApply(parsed)}>
          Apply
        </Button>
      </div>
    </div>
  );
}
