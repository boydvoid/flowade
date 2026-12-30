import type { LucideIcon } from "lucide-react";

/** A button of the window: an icon, and a count of what waits behind it. */
export function ToolButton({ title, icon: Icon, onClick, count = 0 }: { title: string; icon: LucideIcon; onClick: () => void; count?: number }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="relative flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-control px-1.5 text-ink-2 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <Icon size={15} strokeWidth={1.75} />
      {count > 0 && <span className="text-[11.5px] font-semibold text-warn tabular-nums">{count}</span>}
    </button>
  );
}
