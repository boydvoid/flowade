// Appearance: how agents look, the theme, and light or dark (src/lib/appearance.ts).
import { Monitor, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { THEMES, useAppearance, type Appearance, type BoxKind, type ThemeId } from "@/lib/appearance";

export const APPEARANCES: { id: Appearance; label: string; icon: typeof Sun }[] = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

const BOXES: { id: BoxKind; name: string; detail: string }[] = [
  { id: "character", name: "Character", detail: "The agent is in the message box. It reacts as you type and speak, and shows how the work goes." },
  { id: "plain", name: "Plain", detail: "The same, as buttons and marks that hold still." },
];

export function AppearancePage() {
  const { theme, appearance, box, set } = useAppearance();
  return (
    <>
      <div className="flex flex-col gap-1 pb-2">
        <h1 className="m-0 text-[15px] font-semibold">Appearance</h1>
        <p className="m-0 text-ink-2">How FlowADE looks in every project, unless a project has its own look.</p>
      </div>
      <h2 className="m-0 font-semibold">Agents</h2>
      <div role="group" aria-label="Agents" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-5 pb-4">
        {BOXES.map(({ id, name, detail }) => (
          <button key={id} type="button" aria-pressed={id === box} onClick={() => set({ box: id })} className="group flex flex-col gap-1 text-left outline-none">
            <DrawnBox kind={id} on={id === box} />
            <span className="mt-1.5 font-semibold text-ink">{name}</span>
            <span className="text-[12px] leading-[1.45] text-ink-2">{detail}</span>
          </button>
        ))}
      </div>
      <div className="flex items-end gap-4 pb-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="m-0 font-semibold">Theme</h2>
          <p className="m-0 text-ink-2">A theme only changes the colors. Each has a light and a dark side.</p>
        </div>
        <LightOrDark value={appearance} onChange={(appearance) => set({ appearance })} />
      </div>
      <ThemeCards value={theme} onChange={(theme) => set({ theme })} />
    </>
  );
}

/** `also` is a way before the others, for what a project leaves as it is everywhere. */
export function LightOrDark({ value, onChange, also }: { value: Appearance | null; onChange: (value: Appearance) => void; also?: ReactNode }) {
  return (
    <div role="group" aria-label="Light or dark" className="flex shrink-0 flex-wrap gap-0.5 rounded-control bg-fill p-0.5">
      {also}
      {APPEARANCES.map(({ id, label, icon: Icon }) => (
        <Way key={id} on={id === value} onClick={() => onChange(id)}>
          <Icon size={13} strokeWidth={1.75} />
          {label}
        </Way>
      ))}
    </div>
  );
}

export function Way({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-7 items-center gap-1.5 rounded-control px-2.5 text-[12.5px] font-medium ${on ? "bg-lifted text-ink shadow-[0_1px_2px_var(--shadow)]" : "text-ink-2 hover:text-ink"}`}
    >
      {children}
    </button>
  );
}

export function ThemeCards({ value, onChange }: { value: ThemeId; onChange: (theme: ThemeId) => void }) {
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
      {THEMES.map(({ id, name, detail }, i) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={`flex flex-col overflow-hidden rounded-card border bg-lifted text-left ${id === value ? "border-accent ring-1 ring-accent" : "border-line hover:border-line-strong"}`}
        >
          <Preview theme={id} />
          <span className="flex flex-col gap-0.5 border-t border-line px-3 py-2.5">
            <span className="font-medium text-ink">
              {name}
              {i === 0 && <span className="ml-1.5 text-[11.5px] font-normal text-ink-2">Default</span>}
            </span>
            <span className="text-[12px] leading-[1.45] text-ink-2">{detail}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** A message box drawn small (design/components/WindowCard.html). */
function DrawnBox({ kind, on }: { kind: BoxKind; on: boolean }) {
  const character = kind === "character";
  return (
    <span
      aria-hidden
      className={`flex h-[104px] items-end rounded-card bg-surface p-4 ${
        on ? "outline-[3px] outline-offset-2 outline-accent" : "outline-1 outline-line-strong group-hover:outline-ink-3"
      } group-focus-visible:outline-accent`}
    >
      <span className={`relative flex h-[42px] flex-1 items-center border border-line-strong bg-lifted px-3 ${character ? "rounded-[14px]" : "rounded-card"}`}>
        {character && (
          <span className="absolute bottom-full left-5 -mb-px flex h-[18px] w-[42px] justify-center gap-1.5 rounded-t-[21px] border border-b-0 border-line-strong bg-lifted pt-1.5">
            <span className="h-[9px] w-1.5 rounded-full bg-accent" />
            <span className="h-[9px] w-1.5 rounded-full bg-accent" />
          </span>
        )}
        <span className="h-[3px] w-2/5 rounded-full bg-ink-3" />
      </span>
    </span>
  );
}

/** The window drawn small, in the theme's own colors. */
function Preview({ theme }: { theme: string }) {
  return (
    <span data-theme={theme} aria-hidden className="flex h-[104px] w-full gap-2 bg-chrome p-2 font-sans text-ink">
      <span className="flex w-[34%] flex-col gap-1.5 pt-1">
        <span className="h-4 rounded-control bg-fill-strong" />
        <span className="ml-1.5 h-1 w-4/5 rounded-full bg-ink-3" />
        <span className="ml-1.5 h-1 w-3/5 rounded-full bg-ink-3" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col rounded-panel border border-line bg-surface p-2">
        <span className="text-[17px] leading-tight font-semibold">Aa</span>
        <span className="mt-1 h-1 w-4/5 rounded-full bg-ink-2" />
        <span className="mt-auto flex items-center justify-end gap-1.5 rounded-control border border-line bg-lifted p-1.5">
          <span className="size-2 rounded-full bg-ok" />
          <span className="size-2 rounded-full bg-warn" />
          <span className="h-4 w-9 rounded-control bg-accent" />
        </span>
      </span>
    </span>
  );
}
