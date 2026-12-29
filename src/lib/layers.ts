// The elements of a design's page as a tree, for the column beside the canvas.
import type { Written } from "./design-edit";

/** An element, as its page lists them: each one right before what is in it. */
export type Layer = {
  /** What moving or deleting it changes. Null for one a script made. */
  at: Written | null;
  /** The way to it from the body, as a hit has it. */
  path: string;
  depth: number;
  tag: string;
  classes: string[];
  /** What it says itself, without what is in it. */
  text: string;
  /** The component it is the outside of. */
  component: string | null;
  /** It isn't shown now, such as a closed menu. */
  hidden: boolean;
};
export type LayerRow = Layer & { parent: boolean; open: boolean };

/** Opened or closed by hand, by path. */
export type Folds = Record<string, boolean>;

/** What starts closed: what is inside a component that is only used here, and anything deep. */
const startsOpen = (layer: Layer, own: string | null) => layer.depth < 5 && (!layer.component || layer.component === own);

/** The rows on show. `own` is the component whose page it is. */
export function layerRows(layers: Layer[], folds: Folds, own: string | null): LayerRow[] {
  const rows: LayerRow[] = [];
  /** Everything deeper than this is in one that is closed. */
  let closed = Infinity;
  layers.forEach((layer, i) => {
    if (layer.depth > closed) return;
    const parent = (layers[i + 1]?.depth ?? 0) > layer.depth;
    const open = parent && (folds[layer.path] ?? startsOpen(layer, own));
    closed = parent && !open ? layer.depth : Infinity;
    rows.push({ ...layer, parent, open });
  });
  return rows;
}

/** The ones an element is in, from the outside. */
export function pathsAbove(path: string): string[] {
  const steps = path.split("/");
  return steps.slice(1).map((_, i) => steps.slice(0, i + 1).join("/"));
}
