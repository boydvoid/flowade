// The small parts of the changes: the way to main at the top, the next step at the bottom, and the boxes between
// (design/components/Trail.html, NextStep.html, Boxed.html, Need.html and CommitRow.html).
import type { ReactNode } from "react";
import { Check, GitCommitHorizontal, Minus, X, type LucideIcon } from "lucide-react";
import { ago } from "@/lib/threads";
import type { Commit } from "@shared/protocol";

export function Tick({ on, label, size = 16, onChange }: { on: boolean | "mixed"; label: string; size?: number; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => onChange(on !== true)}
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-[4px] border outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${on ? "border-accent bg-accent text-on-accent" : "border-line-strong bg-lifted hover:border-ink-3"}`}
    >
      {on === "mixed" ? <Minus size={size - 5} strokeWidth={3} /> : on && <Check size={size - 5} strokeWidth={3} />}
    </button>
  );
}

export function IconButton({ icon: Icon, title, onClick, size = 14, className = "", disabled }: { icon: LucideIcon; title: string; onClick: () => void; size?: number; className?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-[26px] shrink-0 items-center justify-center rounded-control text-ink-3 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-40 ${className}`}
    >
      <Icon size={size} strokeWidth={1.75} />
    </button>
  );
}

/** `fill` makes them as wide as there is room, each the same. */
export function Segments<T extends string>({ label, value, options, onChange, fill = false }: { fill?: boolean; label: string; value: T; options: [T, ReactNode][]; onChange: (value: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex rounded-control bg-fill p-0.5 ${fill ? "" : "shrink-0"}`}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={key === value}
          onClick={() => onChange(key)}
          className={`flex h-[22px] items-center gap-1.5 rounded-xs text-[12px] whitespace-nowrap ${fill ? "min-w-0 flex-1 justify-center px-1" : "px-2"} ${key === value ? "bg-surface font-medium text-ink shadow-[0_1px_2px_var(--shadow-soft)]" : "text-ink-2 hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A place on the way to main: `here` holds something, `ok` is fine, `bad` needs something, and null is empty. */
export type StopIs = "here" | "ok" | "bad" | null;
const DOTS = { here: "border-accent bg-accent", ok: "border-ok bg-ok", bad: "border-bad bg-bad" };

export function Trail({ stops, base, behind, merged }: { stops: { key: string; name: string; is: StopIs; count: number | null; on: boolean; onSelect: () => void }[]; base: string; behind: number; merged: boolean }) {
  return (
    <nav aria-label={`From your files to ${base}`} className="flex h-11 shrink-0 items-center border-b border-line pr-3 pl-1.5 whitespace-nowrap">
      {stops.map(({ key, name, is, count, on, onSelect }, i) => (
        <span key={key} className="flex shrink-0 items-center">
          {i > 0 && <span className="w-3.5 border-t-2 border-line-strong @max-[520px]:w-1.5" />}
          <button type="button" title={name} aria-current={on || undefined} onClick={onSelect} className={`flex h-[30px] items-center gap-2 rounded-control pr-2.5 pl-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 @max-[520px]:gap-1.5 @max-[520px]:px-1.5 ${on ? "bg-fill-strong font-semibold text-ink" : "text-ink-2 hover:bg-fill"}`}>
            <i className={`size-2.5 rounded-full border-2 ${is ? DOTS[is] : "border-ink-3"}`} />
            {/* Without room, only the one that is open says its name. */}
            <span className={on ? "" : "@max-[400px]:sr-only"}>{name}</span>
            {count !== null && <small className="text-[0.94em] font-normal text-ink-2 tabular-nums">{count}</small>}
          </button>
        </span>
      ))}
      <span className="ml-1 flex min-w-0 flex-1 items-center overflow-hidden">
        <span className={`min-w-2 flex-1 border-t-2 ${merged ? "border-ok" : "border-dotted border-ink-3"}`} />
        <i className={`mr-2 ml-1 size-2.5 shrink-0 rounded-full ${merged ? "bg-ok" : "bg-ink-3"}`} />
        <b className="truncate font-semibold text-ink">{base}</b>
        {behind > 0 && <small className="ml-2 text-[0.94em] text-warn @max-[620px]:hidden">{behind} behind</small>}
      </span>
    </nav>
  );
}

/** What to do next, always at the bottom. The main button is last. */
export function NextStep({ above, about, children }: { above?: ReactNode; about: ReactNode; children?: ReactNode }) {
  return (
    <footer className="grid shrink-0 gap-2 border-t border-line bg-surface px-3 py-2.5">
      {above && <div className="flex items-end gap-1.5">{above}</div>}
      <div className="flex min-h-7 flex-wrap items-center gap-2">
        <span className="flex min-w-[120px] flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap text-ink-2">{about}</span>
        <span className="ml-auto flex flex-wrap items-center justify-end gap-2">{children}</span>
      </div>
    </footer>
  );
}

export const Mono = ({ children }: { children: ReactNode }) => <code className="min-w-0 truncate font-mono text-[0.94em]">{children}</code>;

export function Boxed({ name, actions, children }: { name: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <header className="mb-2 flex min-h-6 items-center gap-2">
        <h3 className="m-0 flex-1 text-[1em] font-semibold">{name}</h3>
        {actions}
      </header>
      <div className="overflow-hidden rounded-card border border-line bg-lifted *:border-t *:border-line *:first:border-t-0">{children}</div>
    </section>
  );
}

const MARKS = { ok: "bg-ok text-surface", bad: "bg-bad text-surface", you: "border-2 border-warn", wait: "border-2 border-dotted border-ink-3" };
export function Need({ is, name, says, actions, children }: { is: keyof typeof MARKS; name: string; says: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="px-3.5 py-[7px]">
      <div className="flex min-h-[30px] items-center gap-2.5">
        <span className={`flex size-4 shrink-0 items-center justify-center rounded-full ${MARKS[is]}`}>{is === "ok" ? <Check size={10} strokeWidth={3} /> : is === "bad" && <X size={10} strokeWidth={3} />}</span>
        <span className="min-w-0 flex-1 truncate">
          <strong className="font-semibold">{name}</strong> <span className="ml-1.5 text-ink-2">{says}</span>
        </span>
        {actions}
      </div>
      {children && <div className="pt-0.5 pb-1.5 pl-[26px]">{children}</div>}
    </div>
  );
}

export function CommitRow({ commit, onOpen }: { commit: Commit; onOpen?: () => void }) {
  return (
    <button type="button" onClick={onOpen} disabled={!onOpen} title={commit.title} className="flex min-h-9 w-full items-center gap-2.5 px-3 text-left whitespace-nowrap enabled:hover:bg-fill">
      <GitCommitHorizontal size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1 truncate">{commit.title}</span>
      <small className="max-w-[120px] truncate text-[0.94em] text-ink-2">{commit.by}</small>
      <code className="font-mono text-[0.92em] text-ink-2">{commit.short}</code>
      <time className="text-[0.94em] text-ink-2">{ago(commit.at)}</time>
    </button>
  );
}

const BANNERS = { plain: "border-line bg-surface", bad: "border-transparent bg-bad-soft", info: "border-transparent bg-accent-soft" };
/** What is in the way, with the one button that gets past it. */
export function Banner({ tone = "plain", icon: Icon, title, detail, children }: { tone?: keyof typeof BANNERS; icon?: LucideIcon; title: string; detail?: ReactNode; children?: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : undefined} className={`flex items-center gap-3 rounded-card border px-3.5 py-2.5 ${BANNERS[tone]}`}>
      {Icon && <Icon size={16} strokeWidth={1.75} className={`shrink-0 ${tone === "bad" ? "text-bad" : "text-ink-2"}`} />}
      <div className="min-w-0 flex-1">
        <strong className="font-semibold text-ink">{title}</strong>
        {detail && <p className="m-0 leading-[1.45] whitespace-pre-line text-ink-2 select-text">{detail}</p>}
      </div>
      {children}
    </div>
  );
}

/** With nothing to show, why that is. */
export function Nothing({ icon: Icon, title, detail, children }: { icon?: LucideIcon; title: string; detail: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 bg-lifted p-6 text-center text-ink-2">
      {Icon && <span className="mb-2 flex size-10 items-center justify-center rounded-card bg-fill"><Icon size={16} strokeWidth={1.75} /></span>}
      <strong className="font-semibold text-ink">{title}</strong>
      <span className="max-w-[380px] leading-[1.5]">{detail}</span>
      {children && <span className="mt-2.5 flex flex-wrap justify-center gap-2">{children}</span>}
    </div>
  );
}

export const FIELD = "w-full min-w-0 rounded-control border border-line-strong bg-lifted px-3 py-[6px] leading-[1.45] text-ink outline-none select-text placeholder:text-ink-3 focus:border-accent";
