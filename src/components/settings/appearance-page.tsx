// Appearance: which window FlowADE has, its theme, and light or dark (src/lib/appearance.ts).
import { Monitor, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
import { THEMES, useAppearance, type Appearance, type BoxKind, type ThemeId, type WindowKind } from "@/lib/appearance";

export const APPEARANCES: { id: Appearance; label: string; icon: typeof Sun }[] = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

const WINDOWS: { id: WindowKind; name: string; detail: string; isNew?: boolean }[] = [
  { id: "modes", name: "Modes", detail: "One project at a time, with its thread, designs, code or notes on the whole screen, and the agent always there.", isNew: true },
  { id: "bench", name: "Workbench", detail: "Designs, code, notes and the terminal side by side on one long strip, each with an agent to talk to." },
  { id: "bar", name: "Top bar", detail: "Areas across the top. Threads open over the window, and the list shows when you want it." },
  { id: "sidebar", name: "Sidebar", detail: "Areas and their lists down the left." },
];

const BOXES: { id: BoxKind; name: string; detail: string }[] = [
  { id: "character", name: "Character", detail: "The agent sits on your panels and in the message box. It reacts as you type and speak, and shows how the work goes." },
  { id: "plain", name: "Plain", detail: "The same, as buttons and marks that hold still." },
];

export function AppearancePage() {
  const { theme, appearance, window: kind, box, set } = useAppearance();
  return (
    <>
      <div className="flex flex-col gap-1 pb-2">
        <h1 className="m-0 text-[15px] font-semibold">Appearance</h1>
        <p className="m-0 text-ink-2">How FlowADE looks{kind === "modes" ? " in every project, unless a project has its own look" : " on this Mac"}.</p>
      </div>
      <h2 className="m-0 font-semibold">Window</h2>
      <div role="group" aria-label="Window" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-5 pb-4">
        {WINDOWS.map(({ id, name, detail, isNew }) => (
          <button key={id} type="button" aria-pressed={id === kind} onClick={() => set({ window: id })} className="group flex flex-col gap-1 text-left outline-none">
            <Drawn kind={id} on={id === kind} />
            <span className="mt-1.5 flex h-5 items-center gap-2 font-semibold text-ink">
              {name}
              {isNew && <span className="rounded-xs bg-accent-soft px-1.5 text-[11.5px] font-medium text-accent">New</span>}
            </span>
            <span className="text-[12px] leading-[1.45] text-ink-2">{detail}</span>
          </button>
        ))}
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
          <p className="m-0 text-ink-2">Each theme has a light and a dark side.</p>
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

/** A window drawn small (design/components/WindowCard.html). */
function Drawn({ kind, on }: { kind: WindowKind; on: boolean }) {
  const panel = "rounded-[min(5px,var(--corner-panel))] bg-surface";
  const line = "h-[3px] rounded-full bg-ink-3";
  if (kind === "modes")
    return (
      <span aria-hidden className={`flex h-32 rounded-card bg-chrome p-[7px] ${on ? "outline-[3px] outline-offset-2 outline-accent" : "outline-1 outline-line-strong group-hover:outline-ink-3"} group-focus-visible:outline-accent`}>
        <span className="flex w-1/4 flex-col gap-[7px] pt-5">
          <span className={`${line} w-3/5`} />
          <span className={`${line} w-4/5`} />
          {/* The thread and the mode are joined to the screen. */}
          <span className="flex h-[13px] items-center rounded-l-[5px] bg-surface pl-1">
            <span className="h-[3px] w-3/5 rounded-full bg-ink-2" />
          </span>
          <span className={`${line} w-3/5`} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex h-[13px] items-center gap-2 pl-2">
            <span className="flex h-full w-8 items-center justify-center rounded-t-[5px] bg-surface">
              <span className="h-[3px] w-4 rounded-full bg-ink-2" />
            </span>
            <span className={`${line} w-4`} />
            <span className={`${line} w-4`} />
          </span>
          <span className="relative flex-1 rounded-[min(7px,var(--corner-panel))] bg-surface">
            <span className="absolute bottom-2 left-1/2 h-[14px] w-3/5 -translate-x-1/2 rounded-[7px] border border-line-strong bg-lifted">
              <span className="absolute bottom-full left-2 -mb-px flex h-[9px] w-[22px] justify-center gap-1 rounded-t-[11px] border border-b-0 border-line-strong bg-lifted pt-[3px]">
                <span className="h-[4px] w-[3px] rounded-full bg-accent" />
                <span className="h-[4px] w-[3px] rounded-full bg-accent" />
              </span>
            </span>
          </span>
        </span>
      </span>
    );
  return (
    <span
      aria-hidden
      className={`grid h-32 gap-[5px] rounded-card bg-chrome p-[7px] ${kind === "bench" ? "grid-cols-[1fr_4fr] overflow-hidden" : kind === "bar" ? "grid-cols-[2fr_3fr] grid-rows-[12px_1fr]" : "grid-cols-[1fr_2fr_2fr]"} ${
        on ? "outline-[3px] outline-offset-2 outline-accent" : "outline-1 outline-line-strong group-hover:outline-ink-3"
      } group-focus-visible:outline-accent`}
    >
      {kind === "bench" ? (
        <>
          <span className="flex flex-col gap-[7px] px-0.5 py-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`${line} w-4/5`} />
            ))}
          </span>
          {/* The strip goes on past the side of the window. */}
          <span className="-mr-[7px] flex gap-[5px] overflow-hidden pt-[7px]">
            {["w-[62%]", "w-[58%]"].map((wide) => (
              <span key={wide} className={`${panel} relative shrink-0 ${wide}`}>
                <span className="absolute -top-[5px] left-1/2 flex h-[13px] w-[26px] -translate-x-1/2 justify-center gap-1 rounded-t-[13px] rounded-b-[5px] border border-line-strong bg-lifted pt-[3px]">
                  <span className="h-[5px] w-[3px] rounded-full bg-accent" />
                  <span className="h-[5px] w-[3px] rounded-full bg-accent" />
                </span>
              </span>
            ))}
          </span>
        </>
      ) : kind === "bar" ? (
        <span className="col-span-2 flex items-center rounded-[min(5px,var(--corner-panel))] bg-fill-strong px-1.5">
          <span className={`${line} w-1/3`} />
        </span>
      ) : (
        <span className="flex flex-col gap-[9px] rounded-[min(5px,var(--corner-panel))] bg-fill px-1.5 py-2.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`${line} w-3/5`} />
          ))}
        </span>
      )}
      {kind !== "bench" && (
        <>
          <span className={panel} />
          <span className={panel} />
        </>
      )}
    </span>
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

/** The window drawn small, in the theme's own colors and corners. */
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
