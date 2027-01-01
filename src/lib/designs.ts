// Designs in the UI, and what is selected on each canvas.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { Component, Frame, SquarePlay, type LucideIcon } from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { readThemes, type StyleTheme } from "@shared/design-styles";
import type { Canvas, CanvasFrame, DesignComment, DesignFolder, DesignPin, DesignStyles, Params } from "@shared/protocol";
import { toast } from "@/components/overlays";
import type { DrawnPath } from "@/components/design/vector";
import type { ElementStyles, Written } from "./design-edit";
import { hostCall } from "./host";
import type { PanelContent } from "./panels";
import type { Box } from "./viewport";

export const canvasesKey = ["canvases"] as const;

/** `watch` while a canvas is open: agents and git change the files too. */
export function useCanvases(watch = false) {
  return useQuery({
    queryKey: canvasesKey,
    queryFn: async () => (await hostCall("design.list", {})).canvases,
    refetchInterval: watch ? 1000 : false,
    refetchOnWindowFocus: true,
  });
}

const put = (client: QueryClient, canvas: Canvas) =>
  client.setQueryData<Canvas[]>(canvasesKey, (list = []) =>
    list.some((c) => c.id === canvas.id) ? list.map((c) => (c.id === canvas.id ? canvas : c)) : [...list, canvas],
  );

// ── Folders ──

const foldersKey = ["design-folders"] as const;

/** Kept fresh the way the designs are, since folders.json is in the repo too. */
export function useDesignFolders(watch = false) {
  return useQuery({
    queryKey: foldersKey,
    queryFn: async () => (await hostCall("design.folders", {})).folders,
    refetchInterval: watch ? 1000 : false,
    refetchOnWindowFocus: true,
  });
}

export function useDesignFolderActions() {
  const client = useQueryClient();
  const onError = (failure: Error) => toast(failure.message);
  const onSuccess = (folder: DesignFolder) =>
    client.setQueryData<DesignFolder[]>(foldersKey, (list = []) => [...list.filter((f) => f.id !== folder.id), folder]);
  return {
    create: useMutation({ mutationFn: (p: Params<"design.createFolder">) => hostCall("design.createFolder", p), onSuccess, onError }),
    set: useMutation({ mutationFn: (p: Params<"design.setFolder">) => hostCall("design.setFolder", p), onSuccess, onError }),
    remove: useMutation({
      mutationFn: (id: string) => hostCall("design.deleteFolder", { id }),
      // The designs first, so none of them is in a folder that isn't there.
      onSuccess: () => client.invalidateQueries({ queryKey: canvasesKey }).then(() => client.invalidateQueries({ queryKey: foldersKey })),
    }),
    /** Lists a design in a folder, or in none. */
    move: useMutation({ mutationFn: (p: Params<"design.move">) => hostCall("design.move", p), onSuccess: (canvas) => put(client, canvas), onError }),
  };
}

/** Changes the folders a design's pages, or the components, are listed in. */
export function useArrange() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"design.arrange">) => hostCall("design.arrange", p),
    onSuccess: (canvas) => put(client, canvas),
    onError: (failure: Error) => toast(failure.message),
  });
}

const stylesKey = (projectId: string | null, root: string) => ["design-styles", projectId, root] as const;

/** A folder's tokens. Kept fresh while they are open, since agents and git change the file too. */
export function useStyles(projectId: string | null, root: string) {
  return useQuery({
    queryKey: stylesKey(projectId, root),
    queryFn: () => hostCall("design.styles", { projectId: projectId!, root }),
    enabled: projectId !== null,
    refetchInterval: 1500,
    placeholderData: (before) => before,
  });
}

/** Changes to styles wait for each other, so quick ones don't overwrite one another. */
let lastEdit: Promise<unknown> = Promise.resolve();

/** Edits a folder's tokens. Each change is made to the file as it is now, which an agent may have changed. */
export function useStylesEdit(projectId: string | null, root: string) {
  const client = useQueryClient();
  const at = { projectId: projectId!, root };
  const run = (work: () => Promise<DesignStyles>) => {
    lastEdit = lastEdit
      .then(async () => {
        const styles = await work();
        await client.cancelQueries({ queryKey: stylesKey(projectId, root) });
        client.setQueryData(stylesKey(projectId, root), styles);
        // The canvas picks up the change right away.
        void client.invalidateQueries({ queryKey: canvasesKey });
      })
      .catch((failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure)));
  };
  return {
    /** With `done`, says so and offers Undo. */
    edit: (change: (css: string) => string, done?: string) =>
      run(async () => {
        const before = await hostCall("design.styles", at);
        const css = change(before.css);
        if (css === before.css) return before;
        const after = await hostCall("design.saveStyles", { ...at, css, was: before.css });
        if (done) toast(done, { label: "Undo", run: () => run(() => hostCall("design.saveStyles", { ...at, css: before.css, was: after.css })) });
        return after;
      }),
    rename: (from: string, to: string) => run(() => hostCall("design.renameToken", { ...at, from, to })),
  };
}

// ── Themes ──

/** How designs are shown: a theme from the styles, or null for the default, and light or dark, or null to follow the system. */
export type Look = { theme: string | null; appearance: "light" | "dark" | null };
export const PLAIN: Look = { theme: null, appearance: null };

/** Per project folder, so its styles and every canvas show the same. Only how things are shown: no file says it. */
export const useLooks = create<{ byRoot: Record<string, Look>; set: (root: string, look: Partial<Look>) => void }>()(
  persist(
    (set) => ({
      byRoot: {},
      set: (root, look) => set((s) => ({ byRoot: { ...s.byRoot, [root]: { ...(s.byRoot[root] ?? PLAIN), ...look } } })),
    }),
    { name: "flowade.looks" },
  ),
);

/** The look of a folder's designs, and the themes there are. One that was deleted counts as the default. */
export function useLook(projectId: string | null, root: string): { look: Look; themes: StyleTheme[]; set: (look: Partial<Look>) => void } {
  const css = useStyles(projectId, root).data?.css;
  const themes = useMemo(() => readThemes(css ?? ""), [css]);
  const saved = useLooks((s) => s.byRoot[root]) ?? PLAIN;
  const set = useLooks((s) => s.set);
  const theme = css === undefined || themes.some((t) => t.id === saved.theme) ? saved.theme : null;
  return { look: useMemo(() => ({ theme, appearance: saved.appearance }), [theme, saved.appearance]), themes, set: (look) => set(root, look) };
}

export function useCreateCanvas() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (p: Params<"design.create">) => hostCall("design.create", p),
    onSuccess: (canvas) => put(client, canvas),
  });
}

export function useDeleteCanvas() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("design.delete", { id }),
    onSuccess: (_, id) => client.setQueryData<Canvas[]>(canvasesKey, (list = []) => list.filter((c) => c.id !== id)),
  });
}

export function useRestoreCanvas() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hostCall("design.restore", { id }),
    onSettled: () => client.invalidateQueries({ queryKey: canvasesKey }),
  });
}

/** Saves and removes frames. The canvas shows the change at once and goes back if it fails. */
export function useFrameActions(id: string) {
  const client = useQueryClient();
  const apply = async (edit: (frames: CanvasFrame[]) => CanvasFrame[]) => {
    await client.cancelQueries({ queryKey: canvasesKey });
    client.setQueryData<Canvas[]>(canvasesKey, (list = []) =>
      list.map((c) => (c.id === id ? { ...c, frames: edit(c.frames) } : c)),
    );
  };
  const onError = () => client.invalidateQueries({ queryKey: canvasesKey });
  const onSuccess = (canvas: Canvas) => put(client, canvas);
  const save = useMutation({
    mutationFn: (frame: CanvasFrame) => hostCall("design.saveFrame", { id, frame }),
    onMutate: (frame) =>
      apply((frames) => (frames.some((f) => f.id === frame.id) ? frames.map((f) => (f.id === frame.id ? frame : f)) : [...frames, frame])),
    onError,
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: (frameId: string) => hostCall("design.removeFrame", { id, frameId }),
    onMutate: (frameId) => apply((frames) => frames.filter((f) => f.id !== frameId)),
    onError,
    onSuccess,
  });
  return { save, remove };
}

// ── Comments ──

const commentsKey = (canvasId: string) => ["design-comments", canvasId] as const;

/** The comments on a canvas that aren't resolved, oldest first. */
export function useComments(canvasId: string) {
  return useQuery({
    queryKey: commentsKey(canvasId),
    queryFn: async () => (await hostCall("comments.list", { canvasId })).comments,
  });
}

export function useCommentActions(canvasId: string) {
  const client = useQueryClient();
  const onSuccess = (comment: DesignComment) =>
    client.setQueryData<DesignComment[]>(commentsKey(canvasId), (list = []) => {
      const others = list.filter((c) => c.id !== comment.id);
      return comment.pin.resolvedAt ? others : [...others, comment].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  return {
    create: useMutation({ mutationFn: (p: Params<"comments.create">) => hostCall("comments.create", p), onSuccess }),
    reply: useMutation({ mutationFn: (p: Params<"comments.reply">) => hostCall("comments.reply", p), onSuccess }),
    resolve: useMutation({ mutationFn: (p: Params<"comments.resolve">) => hostCall("comments.resolve", p), onSuccess }),
    remove: useMutation({
      mutationFn: (id: string) => hostCall("comments.delete", { id }),
      onSuccess: (_, id) => client.setQueryData<DesignComment[]>(commentsKey(canvasId), (list = []) => list.filter((c) => c.id !== id)),
    }),
  };
}

// ── Selection ──

/** What the inspector in a frame says about an element (host/src/design/inspector.ts). */
export type Hit = {
  /** What moving, repeating or deleting it changes: where it is written, or where it is used when it is a whole component. */
  written: Written | null;
  /** Whether `at` is this element, rather than what holds one a script made. */
  own: boolean;
  /** Only for a picked one. */
  styles: ElementStyles | null;
  /** Of a picked drawing. */
  paths: DrawnPath[];
  /** All it says, when it holds nothing but text. */
  says: string | null;
  /** What its page calls it for as long as it is picked. */
  key: string;
  tag: string;
  text: string;
  /** The way to it from the body, to find it again. */
  path: string;
  /** In the page, so relative to the frame's corner. */
  box: Box;
  classes: string[];
  /** Where it is written, from the design folder: a page, or the component it is in. */
  at: Place | null;
  /** The nearest component it is in, and where that one is used. */
  component: { name: string; usedAt: Place | null } | null;
  /** The names of the tokens it and its component are drawn with. Only known once picked. */
  tokens: string[];
};
export type Place = { file: string; line: number; n?: number };

/** A design's icon. One made to show animations has its own. */
export const designIcon = ({ kind, animated }: Pick<Canvas, "kind" | "animated">): LucideIcon => (kind === "components" ? Component : animated ? SquarePlay : Frame);

/** What to call an element: "Button", or "button.primary" when no component made it. */
export const hitName = (hit: Hit) => (hit.component && hit.at?.file === `components/${hit.component.name}.html` ? hit.component.name : [hit.tag, ...hit.classes].join("."));

/** An element of a frame. */
export type Picked = { frameId: string; hit: Hit };
/** A frame, or an element in one. `more` is what was picked before it with Shift. */
export type Selection = { frameId: string; hit: Hit | null; more?: Picked[] };

/** Every selected element, the last one picked at the end. */
export const pickedIn = (selection: Selection | null | undefined): Picked[] =>
  selection?.hit ? [...(selection.more ?? []), { frameId: selection.frameId, hit: selection.hit }] : [];

/** The selection these elements make. With none left, the frame is what stays selected. */
export function selectionOf(picked: Picked[], frameId: string | null): Selection | null {
  const last = picked.at(-1);
  if (last) return { ...last, more: picked.slice(0, -1) };
  return frameId ? { frameId, hit: null } : null;
}

export const anchorOf = ({ path, tag, classes, text }: Hit) => ({ path, tag, classes, text });

/** What a comment or chat about the selection is pinned to. The element picked last comes first, since the pin goes there. */
export function pinOf(canvas: Canvas, selection: Selection): DesignPin | null {
  const frame = canvas.frames.find((f) => f.id === selection.frameId);
  if (!frame) return null;
  const picked = pickedIn(selection).reverse();
  const elements = picked.length
    ? picked.map(({ frameId, hit }) => ({ frameId, name: hitName(hit), anchor: anchorOf(hit), box: hit.box }))
    : [{ frameId: frame.id, name: frame.name, anchor: null, box: { x: 0, y: 0, width: frame.width, height: frame.height } }];
  return { canvasId: canvas.id, elements, resolvedAt: null };
}

/** A design file's path as it is shown. They are all HTML, so the ending says nothing. */
export const shownPath = (path: string) => (/(^|\/)design\//.test(path) ? path.replace(/\.html$/, "") : path);

/** What is open on a canvas: a design, or one of the components. */
export const viewKey = (canvasId: string, component?: string) => (component ? `${canvasId}/${component}` : canvasId);

/** Every component, by name. */
export const byName = (frames: CanvasFrame[]) => frames.toSorted((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

/** Per canvas or component (viewKey), so the chat can say what is selected. */
export const useSelections = create<{
  byCanvas: Record<string, Selection | null>;
  set: (canvasId: string, selection: Selection | null) => void;
}>((set, get) => ({
  byCanvas: {},
  set: (id, selection) => set({ byCanvas: { ...get().byCanvas, [id]: selection } }),
}));

/** A page its canvas should bring into view, once it is there. */
export const useBringIn = create<{ canvasId: string | null; frameId: string | null }>(() => ({ canvasId: null, frameId: null }));

/** How a design folder works, for the agent. */
export const DESIGN_FORMAT = [
  `Designs are plain HTML and CSS files in the project's Git repo, kept apart from the app's own code. FlowADE puts them together and shows them, so there is nothing to build or start. They have three parts, each made from the one before:`,
  `1. Styles, design/styles.css: the design tokens, as CSS variables in :root, grouped by comments. Define only tokens the design uses, and use them instead of one-off values. Write light-dark(light, dark) for a color that changes, with color-scheme: light dark on :root. It may start from a template such as Tailwind CSS or shadcn/ui: keep that system's names, and take its own published value when you add another of its tokens. After the tokens it only has the rule for body and other plain elements. No classes.`,
  `Styles can have themes, which the person switches between on the canvas and in Styles. A theme is a block after :root in design/styles.css, [data-theme="midnight"] { --theme-name: "Midnight"; --surface: light-dark(#fff, #10131f); }, that gives only the tokens it changes another value. :root is the default theme. Never define a token in a theme that :root doesn't have. A token made of others, such as --raised: 0 1px 2px var(--shadow), follows by itself. Keep a theme's id when its name changes. Keep text readable in every theme, light and dark. FlowADE puts data-theme on <html> for the theme being shown, so don't write it in a page unless that page is only ever for one theme, and use tokens for everything a theme should change.`,
  `2. Components, design/components/<Name>.html, shared by every design. One file each: a <style>, the markup, a <script> only if it needs one, and <examples>:
<style>
  .button { background: var(--primary); }
  .button.quiet { background: none; }
</style>
<button class="button {variant}" disabled="{disabled}"><slot name="icon"></slot><slot>Button</slot></button>
<examples>
  <example name="Primary"><Button>Save</Button></example>
  <example name="Quiet" width="240"><Button variant="quiet">Cancel</Button></example>
</examples>`,
  `Use a component by its capitalized name in pages, in examples and in other components: <Button variant="quiet" disabled>Cancel</Button>, or <Icon name="plus" />. {prop} is filled in from its attribute and {prop|fallback} has a default. An attribute that is only a {prop} disappears when the prop isn't given. Props are plain text, with no logic, so variants are classes. What is inside goes in <slot></slot>, and a child with slot="icon" goes in <slot name="icon"></slot>. An example for each variant and state (default, hover, disabled, loading, empty, error) shows them side by side on the component's own page in FlowADE. These take the place of Storybook stories. A component's styles come along by themselves. Prefix class names with the component's, since styles aren't scoped, and don't rely on a page's styles.`,
  `3. Pages, design/<design>/pages/<Name>.html: <title>, then a <style> with only the layout of this page, then markup made mostly of components. Don't link styles.css or repeat a component's markup or styles. If something appears twice, or another design would want it, make it a component first. Look at the components there are before you make one.`,
  `Write basic, semantic HTML and hand-written CSS with clear class names. No frameworks, no build step, no packages and nothing from the network: icons are inline SVG in an Icon component, and images and fonts are files in the design folder, written relative to the file that uses them. A short plain <script> is fine where a prototype needs to react, such as opening a menu. A component's script runs once per page, so it should handle every copy. Browser storage and cookies are not available on the canvas. Follow the system's appearance only if the tokens have dark colors.`,
  `Motion can be designed too. Write it as CSS animations with @keyframes, or element.animate() in a script, that all start as the page loads, and place each step with animation-delay on one timeline. FlowADE then gives the frame controls to play it again, pause it, go to any moment and slow it down, for all the frames at once. Transitions, timers and requestAnimationFrame play too but can't be controlled that way, and an animation that repeats forever isn't part of the timeline. On a canvas with several pages, scripts and endless animations only run on the page the person points at or has selected, and the others hold still, so a page should look right at any moment. Hold still for about 400ms before it starts, so the starting state can be read, and use animation-fill-mode: both so it stays where it ends. Easings and lengths the app uses belong in the tokens; a spring can be written with linear(). To offer versions of an animation, make a page for each, small and the same size, showing only the part of the screen that moves, with the same content and starting moment, so they can be compared side by side. Don't switch the animation off for prefers-reduced-motion in the design, as FlowADE waits to play it then; say in your answer what should happen instead.`,
  `Look at the app for its content and brand if that helps. This folder is the design tool: don't use Figma or any other design app, skill or file format for it, and never FlowADE's artifact components or save_artifact. Pages link to each other with a plain relative link, <a href="Checkout.html">. Write files with your file editing tool rather than the shell, so each one can go ahead without asking. New files and edits show on the canvas by themselves.`,
  `A new page gets a 1280×800 frame and a component 640×400. For another size or arrangement, such as a phone screen or a component whose examples need more width, edit "frames" in canvas.json, in design/<design>/ or design/components/, and keep its other fields. A page's frame is {"id": "pages/Cart.html", "name": "Cart", "file": "pages/Cart.html", "x": 0, "y": 0, "width": 390, "height": 844} and a component's has "Button.html" as its id and file. Leave about 120 between pages, with sides from 100 to 6000. Each component is shown by itself, so only its size matters: its frame grows to hold all its examples, and its height is what 100vh is in them.`,
  `design/folders.json only groups the designs in FlowADE's list, for the person: {"version": 1, "folders": [{"id": "onboarding", "name": "Onboarding", "parentId": null}]}. A design is in one when its canvas.json has that id as "folderId". The components, and the pages of one design, are listed in folders the same way, but in their own canvas.json: "folders" beside "frames", in the same form, and "folderId" on each frame. When asked to organize any of them, change those and never move a file, which would break links.`,
  `The person sees the result on the canvas. Leave the app's own code alone while designing.`,
  `When they ask to export, write the design again in the framework they name, as someone fluent in it would: its own layout, controls, navigation and state, not a line by line copy of the HTML. Carry the tokens over as that framework's theme, and every theme in the styles along with a way to switch between them while the app runs, and each component as a component there, with its props and every state in its examples. Links between pages become its navigation. If the project already has an app in that framework, follow its structure and reuse what it has. If it isn't clear where the code should go, ask first. An export never changes the design folder and nothing in it refers there. Build or type check it when the tools are there, and say what you couldn't check.`,
];

/**
 * Where FlowADE shows a file of a design folder: a page or component on its canvas, or
 * the styles. `path` is from the project folder. Null for anything else.
 */
export function designPlace(canvases: Canvas[], root: string, path: string): { content: PanelContent; select: () => void } | null {
  if (path === "design/styles.css") return { content: { kind: "styles", root }, select: () => {} };
  const folder = canvases.find((canvas) => canvas.root === root && `design/${canvas.slug}` === path.replace(/\/$/, ""));
  if (folder) return { content: { kind: "canvas", id: folder.id }, select: () => {} };
  for (const canvas of canvases) {
    const frame = canvas.root === root && canvas.frames.find((f) => `design/${canvas.slug}/${f.file}` === path);
    if (frame) return framePlace(canvas.id, canvas.kind === "components", frame.id);
  }
  return null;
}

/** The component to go to from what is selected, unless it is the one that is open. Several elements have none. */
export function componentToShow(canvases: Canvas[], root: string, selection: Selection | null, open?: string): ComponentPlace | null {
  const name = selection?.more?.length ? null : selection?.hit?.component?.name;
  if (!name || open === `${name}.html`) return null;
  const place = designPlace(canvases, root, `design/components/${name}.html`);
  return place && { name, content: place.content };
}
export type ComponentPlace = { name: string; content: PanelContent };

/** Where a page or a component is shown. `select` also brings a page into view. */
export function framePlace(canvasId: string, component: boolean, frameId: string): { content: PanelContent; select: () => void } {
  if (component) return { content: { kind: "canvas", id: canvasId, component: frameId }, select: () => {} };
  return {
    content: { kind: "canvas", id: canvasId },
    select: () => {
      useSelections.getState().set(canvasId, { frameId, hit: null });
      useBringIn.setState({ canvasId, frameId });
    },
  };
}

const placeText = (place: Place) => `line ${place.line} of design/${place.file}`;
const elementText = (hit: Hit) =>
  `<${hit.tag}${hit.classes.length ? ` class="${hit.classes.join(" ")}"` : ""}>${hit.text ? ` with the text “${hit.text}”` : ""}${hit.at ? `, written at ${placeText(hit.at)}` : ""}`;

/** One element of a design, or a whole page or component, for the agent. */
export function pickedText(canvas: Canvas, frameId: string, hit: Hit | null): string {
  const frame = canvas.frames.find((f) => f.id === frameId);
  const place = `the ${canvas.kind === "components" ? "component" : "page"} “${frame?.name}”${canvas.kind === "components" ? "" : ` of the design “${canvas.name}”`}, ${canvas.folder}/${frame?.file}`;
  if (!hit) return `${place}.`;
  const { component } = hit;
  return `${elementText(hit)}. It is on ${place}.${component ? ` It is in the component ${component.name}${component.usedAt ? `, used at ${placeText(component.usedAt)}` : ""}. Changing the component's file changes it everywhere.` : ""}`;
}

/** Sent ahead of the first message of a chat started on the canvas. */
export const askText = (canvas: Canvas, selection: Selection) =>
  [
    "<flowade-context>",
    `This message is about what the person selected in FlowADE's Design. When they say "this" without naming something, they mean the selection. They have open ${canvasText(canvas, selection)}`,
    "</flowade-context>",
  ].join("\n");

/** Which theme the person is looking at, for the agent. */
function lookText(root: string): string[] {
  const { theme, appearance } = useLooks.getState().byRoot[root] ?? PLAIN;
  if (!theme && !appearance) return [];
  return [`FlowADE is showing the designs in ${theme ? `the theme data-theme="${theme}"` : "the default theme"}${appearance ? `, held to ${appearance}` : ""}.`];
}

/** What is open and selected, for the agent. `component` is the one that is open, when it is one. */
export function canvasText(canvas: Canvas, selection: Selection | null | undefined, component?: string): string {
  const one = canvas.frames.find((f) => f.id === component);
  const frame = canvas.frames.find((f) => f.id === selection?.frameId);
  const hit = selection?.hit;
  const list = canvas.frames.map((f) => `${f.name} (${f.file})`).join(", ");
  const parts = [
    one
      ? `the component “${one.name}”, ${canvas.folder}/${one.file}, which every design in ${canvas.root} can use.`
      : canvas.kind === "components"
      ? `the components every design in ${canvas.root} shares, in ${canvas.folder}.`
      : `the design “${canvas.name}” in ${canvas.folder}.`,
    ...DESIGN_FORMAT,
    canvas.kind === "components" ? `The components: ${list || "none yet"}.` : list ? `On the canvas: ${list}.` : "The canvas is empty.",
    ...lookText(canvas.root),
  ];
  if (frame) parts.push(`Selected: ${hit ? "an element in " : ""}${canvas.kind === "components" ? "the component" : "the page"} “${frame.name}”, from ${canvas.folder}/${frame.file} (${frame.width}×${frame.height}).`);
  if (frame && hit) {
    parts.push(`The element is ${elementText(hit)}.`);
    if (hit.component)
      parts.push(`It is in the component ${hit.component.name}${hit.component.usedAt ? `, used at ${placeText(hit.component.usedAt)}` : ""}. Changing the component's file changes it everywhere. To change only this one, edit where it is used.`);
    if (selection.more?.length)
      parts.push(
        "Selected along with it, so what they ask is about all of these:",
        ...selection.more.map(({ frameId, hit }) => {
          const { component } = hit;
          return `- ${elementText(hit)}, on “${canvas.frames.find((f) => f.id === frameId)?.name}”${component ? `, in the component ${component.name}${component.usedAt ? `, used at ${placeText(component.usedAt)}` : ""}` : ""}`;
        }),
      );
  }
  return parts.join("\n");
}

/** The same, with the styles open. */
export const stylesText = (root: string): string => [`the styles every design in ${root} shares, ${root}/design/styles.css.`, ...DESIGN_FORMAT, ...lookText(root)].join("\n");
