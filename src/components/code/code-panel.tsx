// A file in the editor: its text in Monaco, or a picture of it. The text itself is kept in
// ./buffers, so this only shows it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileX2, GitCompareArrows, Save, WrapText, Map as MapIcon, FolderOpen, Copy, ExternalLink } from "lucide-react";
import type { FileContent } from "@shared/protocol";
import { MoreButton } from "@/components/item-menu";
import { toast } from "@/components/overlays";
import { Button, EmptyState } from "@/components/ui";
import { committedKey, openKey, useCodeSelections, useMarks, useReveal, useUnsaved } from "@/lib/files";
import { hostCall } from "@/lib/host";
import { usePanels } from "@/lib/panels";
import { changeSettings, useSettings } from "@/lib/settings";
import { openBuffer, resolve, save, useConflicts, type Buffer, type Conflict } from "./buffers";
import { monaco, optionsIn } from "./monaco";

/** How the person likes the editor, for every file. */
const useLook = () => useSettings((s) => s.settings.editor);

const messageOf = (failure: unknown) => (failure instanceof Error ? failure.message : String(failure));

type FileProps = { root: string; path: string; panelKey: string };

export function CodePanel({ root, path, panelKey }: FileProps) {
  const file = useQuery({
    queryKey: openKey(root, path),
    queryFn: () => openBuffer(root, path),
    // The text is kept elsewhere, and this is only the way to it.
    structuralSharing: false,
    staleTime: 0,
    gcTime: 0,
  });
  if (file.error) return <EmptyState icon={FileX2} headline="This file can't be opened" detail={messageOf(file.error)} />;
  if (!file.data) return null;
  if (!("model" in file.data)) return <NotText root={root} path={path} content={file.data} />;
  return <Editor buffer={file.data} panelKey={panelKey} />;
}

function NotText({ root, path, content }: { root: string; path: string; content: FileContent }) {
  if (content.kind === "image")
    return (
      <div className="flex min-w-0 flex-1 items-center justify-center overflow-auto bg-sunken p-8">
        <img src={`data:${content.type};base64,${content.base64}`} alt={path} className="max-h-full max-w-full object-contain" />
      </div>
    );
  if (content.kind === "gone") return <EmptyState icon={FileX2} headline="This file is gone" detail="It was moved or deleted. It shows here again if it comes back." />;
  const mb = "bytes" in content ? `${(content.bytes / 1_000_000).toFixed(1)} MB` : "";
  return (
    <EmptyState
      icon={FileX2}
      headline={content.kind === "large" ? "This file is too big to edit here" : "This file isn't text"}
      detail={content.kind === "large" ? `It is ${mb}. The editor takes files up to 10 MB.` : "It can be opened in its own app."}
      action={
        <Button icon={ExternalLink} onClick={() => openOutside(root, path, "app")}>
          Open in its app
        </Button>
      }
    />
  );
}

const openOutside = (root: string, path: string, where: "finder" | "app") =>
  void hostCall("system.open", { path: `${root}/${path}`, in: where }).catch((failure) => toast(messageOf(failure)));

/** Keys that are FlowADE's even while the editor has the keyboard. Monaco starts its own two-key shortcuts with ⌘K. */
function isAppKey(event: KeyboardEvent): boolean {
  if (!event.metaKey || event.ctrlKey) return false;
  if (event.altKey) return event.key === "ArrowLeft" || event.key === "ArrowRight" || (event.shiftKey && /^Arrow(Up|Down)$/.test(event.key));
  if (event.shiftKey) return event.code === "BracketLeft" || event.code === "BracketRight";
  return /^[knopstwj,\\1-9]$/.test(event.key.toLowerCase());
}

/** Hands those keys to the window before Monaco sees them. */
function useAppKeys(box: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = box.current!;
    const onKey = (event: KeyboardEvent) => {
      if (!isAppKey(event)) return;
      event.preventDefault();
      event.stopPropagation();
      window.dispatchEvent(new KeyboardEvent("keydown", event));
    };
    el.addEventListener("keydown", onKey, true);
    return () => el.removeEventListener("keydown", onKey, true);
  }, [box]);
}

function Editor({ buffer, panelKey }: { buffer: Buffer; panelKey: string }) {
  const { root, path, key, model } = buffer;
  const [comparing, setComparing] = useState<"commit" | "disk" | null>(null);
  const [at, setAt] = useState({ line: 1, column: 1 });
  const unsaved = useUnsaved((s) => Boolean(s.keys[key]));
  const conflict = useConflicts((s) => s.byFile[key]);
  const mark = useMarks([root])[0]?.marks.find((m) => m.path === path)?.status;
  const look = useLook();
  const committed = useQuery({
    queryKey: committedKey(root, path),
    queryFn: async () => (await hostCall("files.committed", { root, path })).text,
    enabled: comparing === "commit",
  });
  // Nothing is left to compare with once it is settled.
  useEffect(() => {
    if (comparing === "disk" && conflict?.kind !== "changed") setComparing(null);
  }, [comparing, conflict]);
  const box = useRef<HTMLDivElement>(null);
  useAppKeys(box);
  const act = (work: Promise<unknown>) => void work.catch((failure) => toast(messageOf(failure)));
  const other = comparing === "disk" ? (conflict?.kind === "changed" ? conflict.text : null) : comparing === "commit" ? (committed.data ?? null) : null;
  const language = monaco.languages.getLanguages().find((l) => l.id === model.getLanguageId())?.aliases?.[0] ?? model.getLanguageId();
  const canCompare = comparing === "commit" || (mark && mark !== "untracked" && mark !== "added") || (unsaved && mark !== "untracked" && mark !== "added");

  return (
    <section ref={box} className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-9 shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-3 select-text" title={`${root}/${path}`}>
          {path.replaceAll("/", " / ")}
        </span>
        {unsaved && !conflict && (
          <Button variant="ghost" icon={Save} title="Save (⌘S)" onClick={() => act(save(root, path))}>
            Save
          </Button>
        )}
        {canCompare && (
          <Button variant="ghost" icon={GitCompareArrows} aria-pressed={comparing === "commit"} onClick={() => setComparing(comparing === "commit" ? null : "commit")}>
            {comparing === "commit" ? "Hide changes" : "Changes"}
          </Button>
        )}
        <MoreButton
          entries={() => [
            { label: "Wrap long lines", icon: WrapText, checked: look.wrapLines, onSelect: () => void changeSettings({ editor: { wrapLines: !look.wrapLines } }) },
            { label: "Show the map", icon: MapIcon, checked: look.minimap, onSelect: () => void changeSettings({ editor: { minimap: !look.minimap } }) },
            "-",
            { label: "Copy path", icon: Copy, onSelect: () => void navigator.clipboard.writeText(`${root}/${path}`).then(() => toast("Copied")) },
            { label: "Show in Finder", icon: FolderOpen, onSelect: () => openOutside(root, path, "finder") },
            { label: "Open in its app", icon: ExternalLink, onSelect: () => openOutside(root, path, "app") },
          ]}
        />
      </header>
      {conflict && <ConflictBar conflict={conflict} comparing={comparing === "disk"} onCompare={() => setComparing(comparing === "disk" ? null : "disk")} act={act} root={root} path={path} />}
      {comparing && other !== null ? (
        <Compare key={comparing} buffer={buffer} other={other} />
      ) : (
        <Text buffer={buffer} panelKey={panelKey} onPlace={setAt} />
      )}
      <footer data-file-foot className="flex h-6 shrink-0 items-center gap-4 border-t border-line px-4 text-[11px] text-ink-3">
        <span className="flex-1">
          {comparing === "disk" ? "On disk, and yours" : comparing === "commit" ? "The last commit, and now" : `Line ${at.line}, column ${at.column}`}
        </span>
        <span>{model.getEOL() === "\r\n" ? "CRLF" : "LF"}</span>
        <span>{language}</span>
      </footer>
    </section>
  );
}

/** Says a file changed on disk under what was typed, and asks which to keep. */
function ConflictBar({
  conflict,
  comparing,
  onCompare,
  act,
  root,
  path,
}: {
  conflict: Conflict;
  comparing: boolean;
  onCompare: () => void;
  act: (work: Promise<unknown>) => void;
  root: string;
  path: string;
}) {
  return (
    <div role="alert" className="flex min-h-10 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-warn-soft px-4 py-1.5">
      <span className="min-w-[180px] flex-1 text-[12.5px] text-ink">
        {conflict.kind === "gone" ? "This file was deleted. Its text is still here." : "This file changed on disk, and you have changes here that aren't saved."}
      </span>
      {conflict.kind === "gone" ? (
        <Button onClick={() => act(save(root, path))}>Save it again</Button>
      ) : (
        <>
          <Button onClick={onCompare}>{comparing ? "Hide" : "Compare"}</Button>
          <Button onClick={() => act(resolve(root, path, "disk"))}>Use the one on disk</Button>
          <Button onClick={() => act(resolve(root, path, "mine"))}>Keep mine</Button>
        </>
      )}
    </div>
  );
}

function Text({ buffer, panelKey, onPlace }: { buffer: Buffer; panelKey: string; onPlace: (at: { line: number; column: number }) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor | null>(null);
  const look = useLook();
  useLayoutEffect(() => {
    const made = monaco.editor.create(box.current!, { ...optionsIn(box.current!), model: buffer.model });
    if (buffer.view) made.restoreViewState(buffer.view);
    const place = () => {
      const chosen = made.getSelection();
      if (!chosen || !made.getModel()) return;
      onPlace({ line: chosen.positionLineNumber, column: chosen.positionColumn });
      // A selection that ends at the start of a line doesn't take that line in.
      const to = chosen.endColumn === 1 && chosen.endLineNumber > chosen.startLineNumber ? chosen.endLineNumber - 1 : chosen.endLineNumber;
      const selection = chosen.isEmpty() ? null : { from: chosen.startLineNumber, to, text: buffer.model.getValueInRange(chosen) };
      const { byFile } = useCodeSelections.getState();
      if (selection || byFile[buffer.key]) useCodeSelections.setState({ byFile: { ...byFile, [buffer.key]: selection } });
    };
    place();
    const listening = made.onDidChangeCursorSelection(place);
    setEditor(made);
    return () => {
      buffer.view = made.saveViewState() ?? buffer.view;
      listening.dispose();
      made.dispose();
      const { [buffer.key]: _, ...rest } = useCodeSelections.getState().byFile;
      useCodeSelections.setState({ byFile: rest });
    };
  }, [buffer, onPlace]);
  useEffect(() => editor?.updateOptions({ wordWrap: look.wrapLines ? "on" : "off", minimap: { enabled: look.minimap } }), [editor, look]);

  // The tab in front has the keyboard, so typing can start at once.
  const focused = usePanels((s) => s.focused === panelKey);
  useEffect(() => {
    const active = document.activeElement;
    // Unless the person is moving through a list or typing somewhere else.
    if (editor && focused && (!active || active === document.body)) editor.focus();
  }, [editor, focused]);

  const reveal = useReveal();
  useEffect(() => {
    if (!editor || reveal.key !== buffer.key) return;
    const place = { lineNumber: reveal.line, column: reveal.column };
    editor.setPosition(place);
    if (reveal.quiet) editor.revealPositionInCenterIfOutsideViewport(place);
    else {
      editor.revealPositionInCenter(place);
      editor.focus();
    }
    useReveal.setState({ key: null });
  }, [editor, reveal, buffer]);
  return <div ref={box} className="min-h-0 min-w-0 flex-1 select-text" />;
}

/** The file beside another version of it. The file's side can still be edited. */
function Compare({ buffer, other }: { buffer: Buffer; other: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [original, setOriginal] = useState<monaco.editor.ITextModel | null>(null);
  useLayoutEffect(() => {
    const model = monaco.editor.createModel("", buffer.model.getLanguageId());
    const editor = monaco.editor.createDiffEditor(box.current!, { ...optionsIn(box.current!), originalEditable: false, renderOverviewRuler: false, renderSideBySideInlineBreakpoint: 760, minimap: { enabled: false } });
    editor.setModel({ original: model, modified: buffer.model });
    setOriginal(model);
    let shown = false;
    const first = editor.onDidUpdateDiff(() => {
      if (!shown && editor.getLineChanges()?.length) editor.revealFirstDiff();
      shown = true;
    });
    return () => {
      first.dispose();
      editor.setModel(null);
      editor.dispose();
      model.dispose();
    };
  }, [buffer]);
  useLayoutEffect(() => original?.setValue(other), [original, other]);
  return <div ref={box} className="min-h-0 min-w-0 flex-1 select-text" />;
}
