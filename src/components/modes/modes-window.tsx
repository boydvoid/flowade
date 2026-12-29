// The window with modes (design/components/ModesWindow.html): one mode of a project has the whole screen, and the box
// to write in, which is the agent, stays in every one of them. A project has its own threads, designs, files, notes
// and modes, and comes back as it was left. What you are in is joined to the screen: src/styles/modes.css.
import { useEscape } from "@/components/bench/bench-window";
import { useFolderSource } from "@/components/terminal/dock";
import { useFollowNews, useMode } from "@/lib/modes";
import { usePanels } from "@/lib/panels";
import { useHomes } from "@/lib/standing";
import { projectColor, useProjects } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { ModesList } from "./list";
import { Stage } from "./stage";
import { ModeTabs } from "./tabs";

export function ModesWindow() {
  const list = useWindow((s) => s.list);
  const mode = useMode();
  const project = usePanels((s) => s.project);
  const color = projectColor(useProjects().data?.find((p) => p.id === project)?.color);
  useHomes();
  useFollowNews();
  // New terminals open where the thread works, also while there is none to see.
  useFolderSource();
  useEscape();
  return (
    <div className="modes-window" data-mode={mode ?? "page"} data-list={list ? undefined : "hidden"} style={{ "--project": color } as React.CSSProperties}>
      <ModesList shown={list} />
      <ModeTabs />
      <Stage />
    </div>
  );
}
