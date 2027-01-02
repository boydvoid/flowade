// Small controls the whole app uses.
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { ease, spring } from "@/lib/motion";

type ButtonVariant = "default" | "primary" | "ghost" | "danger";

type ButtonSize = "small" | "control" | "large";

const buttonSizes: Record<ButtonSize, string> = {
  small: "h-small px-2 text-[12px]",
  control: "h-control px-3 text-[13px]",
  large: "h-large px-4 text-[13px]",
};

const buttonStyles: Record<ButtonVariant, string> = {
  default: "border border-line-control bg-lifted text-ink enabled:hover:bg-fill",
  primary: "border border-accent bg-accent text-on-accent enabled:hover:brightness-110",
  ghost: "border border-transparent text-ink-2 enabled:hover:bg-fill enabled:hover:text-ink",
  danger: "border border-bad bg-bad text-surface enabled:hover:brightness-110",
};

/** A spinner sized for a button, shown while its action runs. */
export function Spinner() {
  return <Loader2 size={14} strokeWidth={1.75} className="animate-spin" aria-hidden />;
}

/**
 * Asks before something that can't be undone, such as deleting. The confirm button
 * spins while `onConfirm` runs and the sheet shows its error if it fails.
 */
export function ConfirmSheet({
  title,
  detail,
  confirmLabel,
  onConfirm,
  safe,
  other,
  onClose,
}: {
  title: string;
  detail: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  /** Nothing is lost by it, so its button isn't red. */
  safe?: boolean;
  /** A second way to go on, on the left. */
  other?: { label: string; run: () => Promise<unknown> };
  /** `went` is true once one of them has been done, and false when it was cancelled. */
  onClose: (went: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !busy && onClose(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);
  const go = async (run: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await run();
      onClose(true);
    } catch (failure) {
      setError(String(failure instanceof Error ? failure.message : failure));
      setBusy(false);
    }
  };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={ease}
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-6"
      onMouseDown={() => !busy && onClose(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 4, transition: ease }}
        transition={spring}
        role="alertdialog"
        onMouseDown={(event) => event.stopPropagation()}
        className="flex w-full max-w-[420px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex flex-col gap-1.5 p-5">
          <h2 className="m-0 text-[15px] font-semibold text-ink">{title}</h2>
          <div className="leading-[1.5] text-ink-2">{detail}</div>
          {error && <p role="alert" className="m-0 pt-1 text-[12.5px] text-bad select-text">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-sunken px-5 py-3">
          {other && (
            <span className="mr-auto">
              <Button onClick={() => void go(other.run)} disabled={busy}>
                {other.label}
              </Button>
            </span>
          )}
          <Button onClick={() => onClose(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant={other || safe ? "primary" : "danger"} autoFocus disabled={busy} aria-busy={busy} onClick={() => void go(onConfirm)}>
            {busy && <Spinner />}
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Button({
  variant = "default",
  size = "control",
  icon: Icon,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control font-medium disabled:opacity-50 ${buttonSizes[size]} ${buttonStyles[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={14} strokeWidth={1.75} />}
      {children}
    </button>
  );
}

export type BadgeTone = "neutral" | "accent" | "ok" | "warn" | "bad";

const badgeStyles: Record<BadgeTone, string> = {
  neutral: "bg-fill text-ink-2",
  accent: "bg-accent-soft text-accent-ink",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded-xs px-1.5 text-[11px] font-medium ${badgeStyles[tone]}`}
    >
      {children}
    </span>
  );
}

/** A provider's mark: a plain lettered tile, never the provider's logo. */
export function ProviderMark({ letters }: { letters: string }) {
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-fill-strong text-[13px] font-semibold text-ink">
      {letters}
    </span>
  );
}

/** What a view shows when it has nothing to show, or cannot go on. */
export function EmptyState({
  icon: Icon,
  headline,
  detail,
  action,
}: {
  icon: LucideIcon;
  headline: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="flex size-10 items-center justify-center rounded-card bg-fill text-ink-2">
        <Icon size={18} strokeWidth={1.75} />
      </span>
      <h2 className="m-0 text-[15px] font-semibold tracking-[-0.005em] text-ink">{headline}</h2>
      <p className="m-0 max-w-[360px] leading-[1.5] text-ink-2">{detail}</p>
      {action}
    </div>
  );
}
