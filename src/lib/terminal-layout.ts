// How a terminal tab's shells share its space: a tree of splits, and where each shell and
// each draggable edge lands. All positions are fractions of the tab's area.

/** "row" puts the two sides beside each other, "column" one above the other. */
export type SplitDirection = "row" | "column";

export type TerminalNode =
  | { kind: "shell"; id: string }
  | { kind: "split"; id: string; direction: SplitDirection; ratio: number; a: TerminalNode; b: TerminalNode };

export type Box = { x: number; y: number; w: number; h: number };
export type ShellBox = Box & { id: string };
/** An edge between two sides. `area` is the space they share, which its ratio divides. */
export type Edge = { id: string; direction: SplitDirection; ratio: number; area: Box };
export type Step = "left" | "right" | "up" | "down";

const WHOLE: Box = { x: 0, y: 0, w: 1, h: 1 };

export function shellIds(node: TerminalNode): string[] {
  return node.kind === "shell" ? [node.id] : [...shellIds(node.a), ...shellIds(node.b)];
}

/** Puts a new shell beside or below another, each with half its space. */
export function splitShell(
  node: TerminalNode,
  target: string,
  direction: SplitDirection,
  ids: { shell: string; split: string },
): TerminalNode {
  if (node.kind === "shell") {
    if (node.id !== target) return node;
    return { kind: "split", id: ids.split, direction, ratio: 0.5, a: node, b: { kind: "shell", id: ids.shell } };
  }
  return { ...node, a: splitShell(node.a, target, direction, ids), b: splitShell(node.b, target, direction, ids) };
}

/** Takes a shell out. Its neighbour grows into the space. Null when it was the last one. */
export function removeShell(node: TerminalNode, target: string): TerminalNode | null {
  if (node.kind === "shell") return node.id === target ? null : node;
  const a = removeShell(node.a, target);
  const b = removeShell(node.b, target);
  if (!a || !b) return a ?? b;
  return a === node.a && b === node.b ? node : { ...node, a, b };
}

export function setRatio(node: TerminalNode, split: string, ratio: number): TerminalNode {
  if (node.kind === "shell") return node;
  if (node.id === split) return { ...node, ratio };
  return { ...node, a: setRatio(node.a, split, ratio), b: setRatio(node.b, split, ratio) };
}

export function layoutOf(node: TerminalNode, area: Box = WHOLE): { shells: ShellBox[]; edges: Edge[] } {
  if (node.kind === "shell") return { shells: [{ id: node.id, ...area }], edges: [] };
  const { direction, ratio } = node;
  const first: Box = direction === "row" ? { ...area, w: area.w * ratio } : { ...area, h: area.h * ratio };
  const second: Box =
    direction === "row"
      ? { ...area, x: area.x + first.w, w: area.w - first.w }
      : { ...area, y: area.y + first.h, h: area.h - first.h };
  const a = layoutOf(node.a, first);
  const b = layoutOf(node.b, second);
  return {
    shells: [...a.shells, ...b.shells],
    edges: [{ id: node.id, direction, ratio, area }, ...a.edges, ...b.edges],
  };
}

/** The shell next to another on one side: the one that shares the most of that edge. */
export function shellBeside(node: TerminalNode, from: string, step: Step): string | null {
  const { shells } = layoutOf(node);
  const here = shells.find((s) => s.id === from);
  if (!here) return null;
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const touching = shells.filter((s) => {
    if (step === "left") return near(s.x + s.w, here.x);
    if (step === "right") return near(s.x, here.x + here.w);
    if (step === "up") return near(s.y + s.h, here.y);
    return near(s.y, here.y + here.h);
  });
  const shared = (s: ShellBox) =>
    step === "left" || step === "right"
      ? Math.min(s.y + s.h, here.y + here.h) - Math.max(s.y, here.y)
      : Math.min(s.x + s.w, here.x + here.w) - Math.max(s.x, here.x);
  let best: ShellBox | null = null;
  for (const shell of touching) {
    if (shared(shell) > 1e-6 && (!best || shared(shell) > shared(best) + 1e-6)) best = shell;
  }
  return best?.id ?? null;
}
