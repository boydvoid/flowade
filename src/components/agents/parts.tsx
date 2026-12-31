// Small pieces a thread and the lists of threads share.
import { Check, X } from "lucide-react";
import type { FileDiff, ThreadStatus } from "@shared/protocol";
import type { Character } from "@shared/characters";
import { useAppearance } from "@/lib/appearance";
import { useCharacter } from "@/lib/characters";
import { HAPPY, Shape } from "./face";

type Status = ThreadStatus | "failed";

/** How a thread stands, before its title: as the agent's face, or as a round mark for who chose the plain look. */
export function StatusMark({ status, agent }: { status: Status; /** Whose face it is, by its provider's id. Without one it is that of agents in general. */ agent?: string | null }) {
  const character = useCharacter(agent);
  return useAppearance((s) => s.box) === "character" ? <Face is={status} character={character} /> : <Mark status={status} />;
}

/** The agent's face (design/components/Face.html). How it moves is in src/styles/face.css. */
export function Face({ is, character, size }: { is: Status; character: Character | null; size?: number }) {
  return (
    <span className="face" data-is={is} style={size ? { width: size, height: size } : undefined}>
      <svg viewBox="0 0 16 16" aria-hidden>
        <Shape character={character} className="face-body">
          <g className="face-eyes">
            <path d={EYES[is]} />
          </g>
        </Shape>
      </svg>
    </span>
  );
}

const OPEN = "M5.7 5.6c.7 0 1.2.8 1.2 1.8s-.5 1.8-1.2 1.8-1.2-.8-1.2-1.8.5-1.8 1.2-1.8zm4.6 0c.7 0 1.2.8 1.2 1.8s-.5 1.8-1.2 1.8-1.2-.8-1.2-1.8.5-1.8 1.2-1.8z";
const EYES: Record<Status, string> = {
  needsYou: OPEN,
  running: OPEN,
  done: HAPPY,
  failed: "M4.7 6.3l2 2m0-2l-2 2m4.6-2l2 2m0-2l-2 2",
  idle: "M4.6 7.6c.5.7 1.6.7 2.1 0m2.6 0c.5.7 1.6.7 2.1 0",
};

function Mark({ status }: { status: Status }) {
  switch (status) {
    case "failed":
      return (
        <span className="flex size-[15px] shrink-0 items-center justify-center rounded-full bg-bad text-surface">
          <X size={9} strokeWidth={3.5} />
        </span>
      );
    case "needsYou":
      return (
        <span className="flex size-[15px] shrink-0 items-center justify-center rounded-full bg-warn text-[10px] font-bold text-surface">
          !
        </span>
      );
    case "running":
      return (
        <span className="flex size-[15px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-accent">
          <span className="size-[6px] animate-pulse rounded-full bg-accent" />
        </span>
      );
    case "done":
      return (
        <span className="flex size-[15px] shrink-0 items-center justify-center rounded-full bg-ok text-surface">
          <Check size={9} strokeWidth={3.5} />
        </span>
      );
    case "idle":
      return <span className="size-[15px] shrink-0 rounded-full border-[1.5px] border-ink-3" />;
  }
}

export const STATUS_LABELS: Record<ThreadStatus, string> = {
  needsYou: "Needs you",
  running: "Running",
  done: "Done",
  idle: "Not started",
};

export function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="shrink-0 font-mono text-[11px]">
      {added > 0 && <span className="text-ok">+{added}</span>}
      {added > 0 && removed > 0 && " "}
      {removed > 0 && <span className="text-bad">−{removed}</span>}
    </span>
  );
}

type Line = { kind: "add" | "del" | "ctx" | "hunk"; text: string; oldNo: number | null; newNo: number | null };

export function parsePatch(patch: string): Line[] {
  const lines: Line[] = [];
  let oldNo = 0;
  let newNo = 0;
  for (const raw of patch.split("\n")) {
    const header = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (header) {
      oldNo = Number(header[1]);
      newNo = Number(header[2]);
      if (lines.length) lines.push({ kind: "hunk", text: "⋯", oldNo: null, newNo: null });
      continue;
    }
    if (raw.startsWith("+")) lines.push({ kind: "add", text: raw.slice(1), oldNo: null, newNo: newNo++ });
    else if (raw.startsWith("-")) lines.push({ kind: "del", text: raw.slice(1), oldNo: oldNo++, newNo: null });
    else if (raw.startsWith("\\")) continue;
    else lines.push({ kind: "ctx", text: raw.slice(1), oldNo: oldNo++, newNo: newNo++ });
  }
  return lines;
}

/** Numbered diff lines, without a frame, for a pane that already has one. */
export function PatchLines({ patch, maxLines }: { patch: string; maxLines?: number }) {
  const lines = parsePatch(patch);
  const shown = maxLines ? lines.slice(0, maxLines) : lines;
  return (
    <div className="overflow-x-auto py-1 font-mono text-[11.5px] leading-[22px] select-text">
      {shown.map((line, index) => (
        <div
          key={index}
          className={`flex min-w-max ${line.kind === "add" ? "bg-ok-soft" : line.kind === "del" ? "bg-bad-soft" : ""}`}
        >
          <span className="w-10 shrink-0 pr-2 text-right text-ink-3">{line.newNo ?? line.oldNo ?? ""}</span>
          <span className="w-4 shrink-0 text-ink-3">{line.kind === "add" ? "+" : line.kind === "del" ? "−" : ""}</span>
          <span className={`pr-4 whitespace-pre ${line.kind === "hunk" ? "text-ink-3" : "text-ink"}`}>{line.text}</span>
        </div>
      ))}
      {lines.length > shown.length && (
        <div className="px-3 pt-1 text-[11px] text-ink-3">{lines.length - shown.length} more lines</div>
      )}
    </div>
  );
}

/** A file's diff as a card: the path and counts on top, numbered lines below. */
export function DiffCard({ diff, maxLines = 40 }: { diff: FileDiff; maxLines?: number }) {
  const lines = parsePatch(diff.patch);
  const shown = lines.slice(0, maxLines);
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex h-8 items-center gap-2 border-b border-line bg-sunken px-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink-2">{diff.path}</span>
        <Counts added={diff.added} removed={diff.removed} />
      </div>
      <div className="overflow-x-auto py-1 font-mono text-[11.5px] leading-[22px] select-text">
        {shown.map((line, index) => (
          <div
            key={index}
            className={`flex min-w-max ${
              line.kind === "add" ? "bg-ok-soft" : line.kind === "del" ? "bg-bad-soft" : ""
            }`}
          >
            <span className="w-10 shrink-0 pr-2 text-right text-ink-3">{line.newNo ?? line.oldNo ?? ""}</span>
            <span className="w-4 shrink-0 text-ink-3">
              {line.kind === "add" ? "+" : line.kind === "del" ? "−" : ""}
            </span>
            <span className={`pr-4 whitespace-pre ${line.kind === "hunk" ? "text-ink-3" : "text-ink"}`}>
              {line.text}
            </span>
          </div>
        ))}
        {lines.length > shown.length && (
          <div className="px-3 pt-1 text-[11px] text-ink-3">{lines.length - shown.length} more lines</div>
        )}
      </div>
    </div>
  );
}
