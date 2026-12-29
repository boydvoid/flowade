// The note document, shared by the editor (in the webview) and the host. Both build
// the same ProseMirror schema from these extensions, so a note's Yjs document reads
// the same on either side, and both turn it into the same Markdown.
//
// A note body is a Yjs document holding one XML fragment, `default` (the field Tiptap's
// Collaboration extension uses). Markdown is derived from it: for search, for agents,
// which read and write notes as Markdown, and for version history.
import {
  createAtomBlockMarkdownSpec,
  createInlineMarkdownSpec,
  getSchema,
  mergeAttributes,
  Node,
  type AnyExtension,
  type JSONContent,
} from "@tiptap/core";
import CodeBlock from "@tiptap/extension-code-block";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

/** The Yjs field the editor binds to. */
export const NOTE_FIELD = "default";

export type RefKind = "thread" | "note" | "design";

/**
 * A link to a thread, note or design frame, shown with the target's live status.
 * In Markdown: `[ref kind="thread" id="…" label="…"]`.
 */
export const Ref = Node.create({
  name: "ref",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      kind: { default: "note" },
      id: { default: null },
      label: { default: "" },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-ref]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-ref": node.attrs.kind, "data-id": node.attrs.id }),
      `@${node.attrs.label}`,
    ];
  },
  renderText({ node }) {
    return `@${node.attrs.label}`;
  },
  ...createInlineMarkdownSpec({ nodeName: "ref", selfClosing: true, allowedAttributes: ["kind", "id", "label"] }),
});

/**
 * A small app an agent wrote, run in a sandboxed frame. The code lives in the
 * artifacts table; the note holds only its id. In Markdown: `:::artifact {#<id>} :::`.
 */
export const Artifact = Node.create({
  name: "artifact",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() {
    return { id: { default: null } };
  },
  parseHTML() {
    return [{ tag: "div[data-artifact]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-artifact": node.attrs.id })];
  },
  ...createAtomBlockMarkdownSpec({ nodeName: "artifact", requiredAttributes: ["id"], allowedAttributes: ["id"] }),
});

/** A code block whose language shows as a label, as in the design. */
const LabelledCodeBlock = CodeBlock.extend({
  renderHTML({ node, HTMLAttributes }) {
    return ["pre", mergeAttributes(HTMLAttributes, { "data-language": node.attrs.language ?? "" }), ["code", {}, 0]];
  },
});

/**
 * The extensions that define a note. The editor adds its own on top (placeholder,
 * collaboration, menus, node views) without changing the schema.
 */
export function noteExtensions(): AnyExtension[] {
  return [
    StarterKit.configure({
      // Collaboration brings its own undo, which skips changes that came from agents.
      undoRedo: false,
      codeBlock: false,
      link: { openOnClick: false, autolink: true },
    }),
    LabelledCodeBlock,
    TaskList,
    TaskItem.configure({ nested: true }),
    Ref,
    Artifact,
  ];
}

export const noteSchema = () => getSchema(noteExtensions());

let manager: MarkdownManager | null = null;
const markdown = () => (manager ??= new MarkdownManager({ extensions: noteExtensions() }));

export function toMarkdown(doc: JSONContent): string {
  return markdown().serialize(doc).trim();
}

export function fromMarkdown(text: string): JSONContent {
  const doc = markdown().parse(text);
  // An empty note is still one empty paragraph, so the editor has a line to type on.
  if (!doc.content?.length) return { type: "doc", content: [{ type: "paragraph" }] };
  return doc;
}

/** The ids of every artifact a note holds, in order. */
export function artifactIds(doc: JSONContent): string[] {
  const ids: string[] = [];
  const walk = (node: JSONContent) => {
    if (node.type === "artifact" && typeof node.attrs?.id === "string") ids.push(node.attrs.id);
    node.content?.forEach(walk);
  };
  walk(doc);
  return ids;
}

/** Words in a note's Markdown, for the details panel. */
export function wordCount(text: string): number {
  return (text.replace(/:::artifact[^\n]*?:::|\[ref [^\]]*\]|[#>*_`~\-[\]()]/g, " ").match(/\S+/g) ?? []).length;
}
