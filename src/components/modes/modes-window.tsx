// The window (design/components/ModesWindow.html): one mode of a project has the whole screen, and the box
// to write in, which is the agent, stays in every one of them. A project has its own threads, designs, files, notes
// and modes, and comes back as it was left. What you are in is joined to the screen: src/styles/modes.css.
import { useEffect } from "react";
import { DocumentsPanel } from "@/components/documents";
import { useFolderSource } from "@/components/terminal/panel";
import { useDocumentsPanel, useShownDocument } from "@/lib/documents";
import { useFollowNews, useMode } from "@/lib/modes";
import { usePanels } from "@/lib/panels";
import { usePlaces } from "@/lib/places";
import { projectColor, useProjects } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { ModesList } from "./list";
import { Stage } from "./stage";
import { ModeTabs } from "./tabs";

export function ModesWindow() {
  const list = useWindow((s) => s.list);
  const box = useWindow((s) => s.box);
  const mode = useMode();
  const project = usePanels((s) => s.project);
  const documents = useShownDocument() !== undefined && mode !== null;
  const wide = useDocumentsPanel((s) => s.width);
  const color = projectColor(useProjects().data?.find((p) => p.id === project)?.color);
  useFollowNews();
  // New terminals open where the thread works, also while there is none to see.
  useFolderSource();
  useEscape();
  return (
    <div className="modes-window" data-mode={mode ?? "page"} data-list={list ? undefined : "hidden"} data-box={box ? undefined : "hidden"} data-documents={documents || undefined} style={{ "--project": color, "--documents-width": `${wide}px` } as React.CSSProperties}>
      <ModesList shown={list} />
      <ModeTabs />
      <Stage />
      {documents && <DocumentsPanel />}
    </div>
  );
}

const TYPING = "input, textarea, select, [contenteditable=true], .xterm";
const OVER = "[role=dialog], [role=alertdialog], [role=menu], [data-menu]";

/** Esc closes Settings and the like. */
function useEscape() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target as Element | null;
      const typing = target?.closest?.(TYPING) && !target.closest("[data-composer]");
      if (typing || document.querySelector(OVER)) return;
      // After whatever else listens, such as a menu that closes first.
      setTimeout(() => {
        const { panes, close } = usePanels.getState();
        const open = !event.defaultPrevented && usePlaces.getState().page && panes.find((p) => p.id === "page");
        if (open) close(open.active);
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
