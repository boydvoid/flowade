// The sidebar: every project with its threads. The one you are in is lit, and its thread is
// joined to the screen. A project's name goes to it, and its arrow folds it.
import { useEffect, useRef } from "react";
import { ChevronRight, FolderPlus, Inbox, MessageSquarePlus, Palette, PanelLeft, Plus, Search, Settings, Sparkles, type LucideIcon } from "lucide-react";
import { ADD_WAYS, useAddProject, useFresh } from "@/components/add-project";
import { StatusMark } from "@/components/agents/parts";
import { ItemMenu, MoreButton, type MenuEntry } from "@/components/item-menu";
import { Menu } from "@/components/menu";
import { useProjectMenu, useRenaming } from "@/components/menus";
import { useJump } from "@/components/panels/jump";
import { projectName, ProjectTile, useWaiting, useWaitingByProject } from "@/components/project-pick";
import { Finished, Groups, useTick, type GroupProps } from "@/components/sidebar-list";
import { useCanvases } from "@/lib/designs";
import { enterProject } from "@/lib/modes";
import { useNotes } from "@/lib/notes";
import { usePanels } from "@/lib/panels";
import { usePlaces } from "@/lib/places";
import { useApp } from "@/lib/store";
import { useThreads } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { ToolButton } from "./tool-button";

export function ModesList({ shown }: { shown: boolean }) {
  const setList = useWindow((s) => s.setList);
  const newThread = useApp((s) => s.newThread);
  const current = usePanels((s) => s.project);
  const notes = useNotes().data;
  const canvases = useCanvases().data;
  useTick();
  // A thread is named in the list, so that shows.
  const naming = useRenaming((s) => s.key);
  useEffect(() => {
    if (naming && !useWindow.getState().list) setList(true);
  }, [naming, setList]);
  // What is in no project has a place here too, as there is no other list of it.
  const loose = (id: string) => id === current || Boolean(notes?.some((n) => (n.projectId ?? PERSONAL_PROJECT) === id) || canvases?.some((c) => c.projectId === id));

  return (
    // ⌥⌘↑ and ⌥⌘↓ step through the threads whether they show or not.
    <nav className="list" aria-label="Projects and their threads" hidden={!shown}>
      <header data-drag-region>
        <ToolButton title="Search (⌘K)" icon={Search} onClick={() => useJump.getState().set(true)} />
        <ToolButton title="Hide the sidebar (⌘B)" icon={PanelLeft} onClick={() => setList(false)} />
      </header>
      <button type="button" className="new-thread" title="New thread (⌘N)" onClick={() => newThread()}>
        <MessageSquarePlus size={15} strokeWidth={1.75} />
        New thread
      </button>
      <div className="threads" data-list>
        <Groups Group={ModeGroup} always={loose} />
      </div>
      <Finished />
      <Footer />
    </nav>
  );
}

function ModeGroup({ project, open, onOpen, children }: GroupProps) {
  const newThread = useApp((s) => s.newThread);
  const openSettings = useApp((s) => s.openSettings);
  const projectMenu = useProjectMenu();
  const threads = useThreads().data;
  const count = (threads ?? []).filter((t) => t.projectId === project.id).length;
  const waiting = useWaitingByProject()[project.id] ?? 0;
  const on = usePanels((s) => s.project === project.id);
  const isNew = usePanels((s) => s.chat.threadId === null) && on;
  // A new sub thread is under its parent.
  const subOf = useApp((s) => s.subOf);
  const begins = isNew && !threads?.some((t) => t.id === subOf && t.projectId === project.id && !t.finishedAt);
  const page = usePlaces((s) => s.page);
  const fresh = useFresh((s) => s.id === project.id);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fresh) section.current?.scrollIntoView({ block: "nearest" });
  }, [fresh]);
  const name = projectName(project);
  const enter = () => {
    onOpen(true);
    enterProject(project.id);
  };
  const menu = (): MenuEntry[] => [...projectMenu(project, count), "-", project.id !== PERSONAL_PROJECT && { label: "Its look", icon: Palette, onSelect: () => openSettings(`project:${project.id}`) }];
  return (
    <section ref={section} aria-label={name} className="project-group" data-on={on || undefined} data-open={open || undefined}>
      <ItemMenu entries={menu}>
        <div className={`project-line group/project ${fresh ? "project-fresh" : ""}`}>
          <button type="button" className="fold" aria-expanded={open} title={open ? `Fold ${name}` : `Unfold ${name}`} onClick={() => onOpen(!open)}>
            <ChevronRight size={11} strokeWidth={2} />
          </button>
          <button type="button" className="project-name" aria-current={on || undefined} title={on && !page ? name : `Go to ${name}`} onClick={enter}>
            <ProjectTile project={project} />
            <span>{name}</span>
          </button>
          {!open && waiting > 0 && <span className="waiting" title={waiting === 1 ? "One needs you" : `${waiting} need you`}>{waiting}</span>}
          <span className="does">
            <MoreButton entries={menu} className="size-6" />
            <button type="button" title={`New thread in ${name}`} aria-label={`New thread in ${name}`} onClick={() => (onOpen(true), newThread(project.id))} className="flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill-strong hover:text-ink-2">
              <Plus size={14} strokeWidth={1.75} />
            </button>
          </span>
        </div>
      </ItemMenu>
      {open && (
        <div style={{ "--start": "28px" } as React.CSSProperties}>
          {begins && (
            <div data-row data-current className="beginning flex items-center gap-2">
              <span className="relative flex shrink-0 scale-[0.87]">
                <StatusMark status="idle" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px]">New thread</span>
            </div>
          )}
          {children}
        </div>
      )}
    </section>
  );
}

function Footer() {
  const add = useAddProject();
  const { newThread, openSection, openSettings } = useApp();
  const waiting = useWaiting();
  return (
    <footer>
      <Menu
        placement="above"
        width={240}
        entries={ADD_WAYS.map(({ way, label, icon }) => ({ key: way, label, icon, onSelect: () => void add(way, (project) => newThread(project.id)) }))}
        trigger={({ toggle }) => <ToolButton title="Add a project" icon={FolderPlus as LucideIcon} onClick={toggle} />}
      />
      <span className="flex-1" />
      <ToolButton title="Skills and hooks" icon={Sparkles} onClick={toggleSkills} />
      <ToolButton title={waiting ? `Inbox. ${waiting} to answer` : "Inbox, from every project"} icon={Inbox} onClick={() => openSection("inbox")} count={waiting} />
      <ToolButton title="Settings (⌘,)" icon={Settings} onClick={toggleSettings} />
    </footer>
  );

  function toggleSettings() {
    if (!closeSettings()) openSettings("appearance");
  }

  /** Goes to their page in Settings, also from another one, and back from it. */
  function toggleSkills() {
    if (settingsShown()?.content.tab !== "skills" || !closeSettings()) openSettings("skills");
  }
}

/** Settings, when they are what is on the screen. */
function settingsShown() {
  const { panels, panes } = usePanels.getState();
  const page = usePlaces.getState().page && panels.find((p) => p.key === panes.find((pane) => pane.id === "page")?.active);
  return page && page.content.kind === "settings" ? { key: page.key, content: page.content } : null;
}

/** Closes Settings when they are what is on the screen. Returns whether they were. */
export function closeSettings(): boolean {
  const page = settingsShown();
  if (!page) return false;
  usePanels.getState().close(page.key);
  return true;
}
