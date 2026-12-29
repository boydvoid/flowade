// The workbench's sidebar (design/components/ProjectsSidebar.html): one list at a time, of threads, designs,
// files or notes, with every project in it. Picking a thread changes the chat, and picking anything else puts it on the bench.
import { useEffect } from "react";
import { Inbox, PanelLeft, Plus, Search, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { useRenaming } from "@/components/menus";
import { useJump } from "@/components/panels/jump";
import { useWaiting } from "@/components/project-pick";
import { AreaList } from "@/components/sidebar-list";
import { ThemeMenu } from "@/components/theme-menu";
import { LISTS, useBench, type ListId } from "@/lib/bench";
import { useApp } from "@/lib/store";
import { useWindow } from "@/lib/window";

const NAMES: Record<ListId, string> = { agents: "Threads", design: "Design", code: "Files", notes: "Notes" };

/** Where something is named: the start of its key, as in "note:12". */
const NAMED_IN: Record<string, ListId> = { thread: "agents", note: "notes", folder: "notes", canvas: "design", designFolder: "design", canvasFolder: "design" };

export function BenchList() {
  const shown = useWindow((s) => s.list);
  const setList = useWindow((s) => s.setList);
  const list = useBench((s) => s.list);
  const set = useBench((s) => s.set);
  const { openSection, openSettings, newThread } = useApp();
  const waiting = useWaiting();

  // Naming happens in the list, so that list shows.
  const naming = useRenaming((s) => s.key);
  useEffect(() => {
    const list = naming && NAMED_IN[naming.split(":")[0]!];
    if (!list) return;
    if (!useWindow.getState().list) setList(true);
    set({ list });
  }, [naming, set, setList]);

  return (
    <>
      {/* ⌥⌘↑ and ⌥⌘↓ step through the threads whether they show or not. */}
      {!(shown && list === "agents") && (
        <div hidden>
          <AreaList area="agents" tab />
        </div>
      )}
      {shown && (
        <aside className="flex w-[264px] shrink-0 flex-col">
          <div data-drag-region className="flex h-[46px] shrink-0 items-center justify-end pr-2">
            <ToolButton title="Hide the list (⌘B)" icon={PanelLeft} onClick={() => setList(false)} />
          </div>
          <div role="tablist" aria-label="Lists" className="mx-2 flex shrink-0 gap-0.5 rounded-control bg-fill p-0.5">
            {LISTS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={list === id}
                onClick={() => set({ list: id })}
                className={`flex h-[25px] flex-auto items-center justify-center gap-1.5 rounded-xs px-1 text-[12px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  list === id ? "bg-lifted text-ink shadow-[0_0_0_1px_var(--line)]" : "text-ink-2 hover:text-ink"
                }`}
              >
                {NAMES[id]}
                {id === "agents" && waiting > 0 && <span title={waiting === 1 ? "One needs you" : `${waiting} need you`} className="size-1.5 rounded-full bg-warn" />}
              </button>
            ))}
          </div>
          <AreaList key={list} area={list} tab />
          <div className="flex h-11 shrink-0 items-center gap-0.5 px-2">
            <ToolButton title="New thread (⌘N)" icon={Plus} onClick={() => newThread()} />
            <ToolButton title="Search (⌘K)" icon={Search} onClick={() => useJump.getState().set(true)} />
            <ToolButton title={waiting ? `Inbox. ${waiting} to answer` : "Inbox"} icon={Inbox} onClick={() => openSection("inbox")} count={waiting} />
            <span className="flex-1" />
            <ThemeMenu />
            <ToolButton title="Settings (⌘,)" icon={SlidersHorizontal} onClick={() => openSettings()} />
          </div>
        </aside>
      )}
    </>
  );
}

export function ToolButton({ title, icon: Icon, onClick, count = 0 }: { title: string; icon: LucideIcon; onClick: () => void; count?: number }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="relative flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-control px-1.5 text-ink-2 outline-none hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <Icon size={15} strokeWidth={1.75} />
      {count > 0 && <span className="text-[11.5px] font-semibold text-warn tabular-nums">{count}</span>}
    </button>
  );
}
