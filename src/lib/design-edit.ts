// Changes to a design by hand: what a change to an element goes into, making it, and undoing it.
import { useQueryClient } from "@tanstack/react-query";
import type { DesignEdit, DesignPlace } from "@shared/protocol";
import { toast } from "@/components/overlays";
import { hostCall } from "./host";

/** An element in a file of the design folder. */
export type Written = DesignPlace & { file: string };

/** A picked element's styles, as its page tells them (host/src/design/inspector.ts). */
export type ElementStyles = {
  /** What everything comes to. */
  computed: Record<string, string>;
  /** The rules for it in the file it is written in, the strongest last. `count` is how many elements each is for. */
  rules: { selector: string; count: number; set: Record<string, string> }[];
  inline: Record<string, string>;
  parent: { display: string; direction: string } | null;
};

/** What a property is written as, when a rule for the element says it. */
export function saidOf(styles: ElementStyles, name: string): string | null {
  return styles.inline[name] ?? styles.rules.findLast((r) => r.set[name] !== undefined)?.set[name] ?? null;
}

/** A rule meant for this kind of element, such as ".row", rather than one that depends on where it is. */
const plain = (selector: string) => /^\.[\w-]+$/.test(selector);

/**
 * The rule a change goes in, or null for the element itself. A property that is already
 * set is changed where it is, as anywhere weaker wouldn't show.
 */
export function ruleFor(styles: ElementStyles, classes: string[], name: string, alone: boolean): string | null {
  if (alone || styles.inline[name] !== undefined) return null;
  const says = styles.rules.findLast((r) => r.set[name] !== undefined);
  if (says) return says.selector;
  const own = styles.rules.findLast((r) => plain(r.selector)) ?? styles.rules.at(-1);
  if (own) return own.selector;
  return classes[0] ? `.${classes[0]}` : null;
}

/** The edits that set some properties, each in its own rule. */
export function styleEdits(at: DesignPlace, styles: ElementStyles, classes: string[], set: Record<string, string | null>, alone = false): DesignEdit[] {
  const byRule = new Map<string | null, Record<string, string | null>>();
  for (const [name, value] of Object.entries(set)) {
    // Set together, they are found by one of their sides.
    const rule = ruleFor(styles, classes, LOOK[name] ?? name, alone);
    byRule.set(rule, { ...byRule.get(rule), [name]: value });
  }
  return [...byRule].map(([rule, group]) => ({ kind: "style", at, rule, set: group }));
}
const LOOK: Record<string, string> = {
  gap: "column-gap",
  padding: "padding-top",
  margin: "margin-top",
  flex: "flex-grow",
  background: "background-color",
  border: "border-top-width",
  "border-radius": "border-top-left-radius",
};

/** What can be added by hand. `{class}` is where the class of its own goes. */
export const PARTS = {
  row: { label: "Row", html: '<div class="{class}"></div>', name: "row", css: { display: "flex", "align-items": "center", gap: "12px", padding: "12px", "min-height": "48px" } },
  column: { label: "Column", html: '<div class="{class}"></div>', name: "column", css: { display: "flex", "flex-direction": "column", gap: "12px", padding: "12px", "min-height": "48px" } },
  text: { label: "Text", html: "<p>Text</p>", name: "text", css: {} },
  box: { label: "Box", html: '<div class="{class}"></div>', name: "box", css: { width: "120px", height: "80px", background: "light-dark(#d9d9de, #3a3a42)", "border-radius": "8px" } },
} as const;
export type PartName = keyof typeof PARTS;

/** What something can go inside. */
export const HOLDS = /^(div|section|main|header|footer|article|aside|nav|form|ul|ol|li|figure|fieldset|body)$/;

// ── Making them ──

type Done = { projectId: string; root: string; file: string; before: string; after: string };
/** Undo and redo, for each design folder, for as long as FlowADE is open. */
const history = new Map<string, { done: Done[]; undone: Done[] }>();
const historyOf = (root: string) => {
  if (!history.has(root)) history.set(root, { done: [], undone: [] });
  return history.get(root)!;
};
/** Changes wait for each other, so each is made to what the last one left. */
let last: Promise<unknown> = Promise.resolve();

export function useDesignEdit(projectId: string, root: string) {
  const client = useQueryClient();
  const run = <T,>(work: () => Promise<T>): Promise<T | null> => {
    const next = last.then(work).then(
      (value) => {
        // The canvas picks it up right away.
        void client.invalidateQueries({ queryKey: ["canvases"] });
        return value;
      },
      (failure: unknown) => {
        toast(failure instanceof Error ? failure.message : String(failure));
        void client.invalidateQueries({ queryKey: ["canvases"] });
        return null;
      },
    );
    last = next;
    return next;
  };
  const step = (from: "done" | "undone") =>
    run(async () => {
      const all = historyOf(root);
      const one = all[from].at(-1);
      if (!one) return toast(from === "done" ? "Nothing to undo" : "Nothing to redo");
      const [text, was] = from === "done" ? [one.before, one.after] : [one.after, one.before];
      // It is taken off either way: when it can't be undone now, it never can be.
      all[from].pop();
      await hostCall("design.putBack", { projectId, root, file: one.file, text, was });
      all[from === "done" ? "undone" : "done"].push(one);
    });
  return {
    /** Resolves to the number of the element it left, if any. False when it can't be made, which it says. */
    edit: async (file: string, edits: DesignEdit[]): Promise<{ n: number | null } | false> =>
      (await run(async () => {
        const { before, after, n } = await hostCall("design.edit", { projectId, root, file, edits });
        if (before === after) return { n };
        const all = historyOf(root);
        all.done = [...all.done.slice(-199), { projectId, root, file, before, after }];
        all.undone = [];
        return { n };
      })) ?? false,
    undo: () => void step("done"),
    redo: () => void step("undone"),
  };
}
export type DesignEditor = ReturnType<typeof useDesignEdit>;
