// What the person can put on the bench, with ⌘1 to ⌘6 in this order, and what the keys do there.
import { Code, FileText, Frame, GitBranch, Globe, SquareTerminal, type LucideIcon } from "lucide-react";
import { strip, useBench, type Piece } from "@/lib/bench";
import { usePanels } from "@/lib/panels";
import { focusShell } from "@/lib/terminal-sessions";

export const RACK: { id: Piece; name: string; icon: LucideIcon }[] = [
  { id: "design", name: "Design", icon: Frame },
  { id: "code", name: "Code", icon: Code },
  { id: "changes", name: "Changes", icon: GitBranch },
  { id: "note", name: "Note", icon: FileText },
  { id: "web", name: "Web", icon: Globe },
  { id: "terminal", name: "Terminal", icon: SquareTerminal },
];

/** The keyboard leaves a panel that isn't the current one any more. */
function leave(piece: Piece) {
  const typing = document.activeElement?.closest<HTMLElement>("[data-piece]");
  if (typing && typing.dataset.piece !== piece) (document.activeElement as HTMLElement).blur();
}

/** Goes to a panel, and puts it on the strip when it isn't. */
export function goTo(piece: Piece) {
  leave(piece);
  if (piece !== "terminal") usePanels.getState().fill(piece);
  useBench.getState().go(piece);
  if (piece === "terminal") focusShell();
}

/** Goes to the panel beside the current one, or carries the current one there. */
export function stepPiece(by: -1 | 1, carry: boolean) {
  const bench = useBench.getState();
  if (bench.page) return;
  const pieces = strip(bench);
  const at = bench.at && pieces.includes(bench.at) ? bench.at : pieces[0];
  if (!at) return;
  if (carry) {
    bench.carry(at, by);
    bench.go(at);
    return;
  }
  const next = pieces[pieces.indexOf(at) + by];
  if (next) goTo(next);
}

/** Makes the current panel wider or narrower. */
export function stepWidth(by: -1 | 1) {
  const { at, page, step } = useBench.getState();
  if (at && !page) step(at, by);
}

/** Moves the chat from over a panel to the side of the window. */
export function talkAside() {
  const { talk } = useBench.getState();
  if (!talk) return;
  useBench.setState({ talk: null });
  usePanels.getState().setChat({ open: true, threadId: talk.threadId });
  focusChat();
}

/** Puts a chat that is over a panel at the side. Otherwise hides the one there, or brings it back. On a clear bench it is all there is, so it only gets the keyboard. */
export function toggleChat() {
  const bench = useBench.getState();
  if (bench.talk) return talkAside();
  const { chat, setChat } = usePanels.getState();
  if (chat.open && !bench.page && !strip(bench).length) focusChat();
  else setChat({ open: !chat.open });
}

/** Puts the keyboard in the message box of the chat at the side, once it is there. */
export function focusChat() {
  requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>("[data-bench-chat] [data-composer] textarea")?.focus());
}
