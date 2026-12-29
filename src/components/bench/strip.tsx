// The line over the bench and the chat. At the left are the tools (design/components/BenchTool.html), which
// are the map of the strip: in the same order, lit while their panel is in sight, and with the face of an
// agent that does something there. At the right is the thread over its chat.
import { PanelLeft, PanelRight, Plus, type LucideIcon } from "lucide-react";
import { StatusMark } from "@/components/agents/parts";
import { ThreadPicker } from "@/components/agents/thread-picker";
import { MoreButton } from "@/components/item-menu";
import { useThreadMenu } from "@/components/menus";
import { useWaiting } from "@/components/project-pick";
import { useBench, useStrip } from "@/lib/bench";
import type { Agent } from "@/lib/standing";
import { usePages } from "@/lib/browser";
import { usePanels } from "@/lib/panels";
import { useApp } from "@/lib/store";
import { changedFiles, useThread, useThreads } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { ToolButton } from "./list";
import { goTo, RACK, toggleChat } from "./tools";

/** The one of several that shows on a tool. */
const FIRST = { ask: 0, failed: 1, work: 2, done: 3, sleep: 4 };
const MARKS = { ask: "needsYou", failed: "failed", work: "running", done: "done", sleep: "idle" } as const;

/** `chat` is the width of the chat, or null while it is hidden. */
export function Strip({ chat, agents }: { chat: number | null; agents: Agent[] }) {
  const list = useWindow((s) => s.list);
  const setList = useWindow((s) => s.setList);
  const threadId = usePanels((s) => s.chat.threadId);
  const threads = useThreads().data;
  const thread = threads?.find((t) => t.id === threadId) ?? null;
  const items = useThread(threadId).data?.items ?? [];
  const threadMenu = useThreadMenu();
  const { newThread, openThread } = useApp();
  const pieces = useStrip();
  const order = useBench((s) => s.order);
  const seen = useBench((s) => s.seen);
  const page = useBench((s) => s.page);
  // An agent opened a page that isn't out.
  const agent = usePages((pages) => Object.values(pages).some((page) => page.agent)) && !pieces.includes("web");

  const clear = !pieces.length && !page;
  const waiting = useWaiting();

  const files = changedFiles(items);
  const added = files.reduce((sum, f) => sum + f.added, 0);
  const removed = files.reduce((sum, f) => sum + f.removed, 0);

  return (
    // The heads of the agents on the panels come up over its lower half.
    <div data-drag-region className="pointer-events-none relative z-1 flex h-[46px] shrink-0 items-center gap-1 *:pointer-events-auto">
      {!list && (
        // Room for the traffic lights.
        <div className="flex shrink-0 items-center gap-1 pl-[78px]">
          <ToolButton title="Show the list (⌘B)" icon={PanelLeft} onClick={() => setList(true)} />
        </div>
      )}
      <div role="group" aria-label="On the bench" className="flex shrink-0 gap-1">
        {RACK.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).map((tool) => {
          const { id, name, icon } = tool;
          const [face] = agents.filter((one) => one.at === id).sort((a, b) => FIRST[a.is] - FIRST[b.is]);
          const key = `⌘${RACK.indexOf(tool) + 1}${id === "terminal" ? " or ⌃`" : ""}`;
          return (
          <RackButton key={id} name={name} icon={icon} title={`${name} (${key})${face ? `. ${face.title}: ${face.says}` : ""}`} on={!page && pieces.includes(id) && seen.includes(id)} off={!pieces.includes(id)} onClick={() => goTo(id)}>
            {face && <StatusMark status={MARKS[face.is]} />}
            {id === "changes" && added + removed > 0 && (
              <span title="Changed in this thread" className="text-[11.5px] font-normal tabular-nums">
                <span className="text-ok">+{added}</span> <span className="text-bad">−{removed}</span>
              </span>
            )}
            {id === "web" && agent && !face && <span title="An agent is using a page" className="size-1.5 rounded-full bg-accent" />}
          </RackButton>
          );
        })}
      </div>
      {/* As wide as the chat under it. On a clear bench the chat takes the room, and this stays where it was. With the chat over the panels only its button is here. */}
      <div className="ml-auto flex min-w-0 items-center gap-1" style={{ flex: chat === null ? "0 1 auto" : `0 1 ${chat}px` }}>
        {chat !== null && <ThreadPicker current={thread} onPick={(t) => openThread(t.id)} onNew={() => newThread()} />}
        {chat !== null && thread && (
          <>
            <MoreButton title="More for this thread" entries={() => threadMenu(thread)} className="size-7 rounded-control" />
          </>
        )}
        <ToolButton title="New thread (⌘N)" icon={Plus} onClick={() => newThread()} />
        {!clear && (
          <span className={chat === null ? "" : "ml-auto"}>
            <ToolButton
              title={chat !== null ? "Hide the chat at the side (⌘J)" : waiting ? `Put the chat at the side (⌘J). ${waiting} to answer` : "Put the chat at the side (⌘J)"}
              icon={PanelRight}
              onClick={toggleChat}
              count={chat === null ? waiting : 0}
            />
          </span>
        )}
      </div>
    </div>
  );
}

function RackButton({ name, icon: Icon, title, on, off, onClick, children }: { name: string; icon: LucideIcon; title: string; on: boolean; off: boolean; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={name}
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-[30px] shrink-0 items-center gap-[7px] rounded-control border px-[11px] text-[13px] font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-accent/40 max-[1080px]:px-2 ${
        on ? "border-line bg-surface text-ink shadow-[0_1px_2px_var(--shadow-soft)]" : "border-transparent text-ink-2 hover:bg-fill hover:text-ink"
      } `}
    >
      <Icon size={15} strokeWidth={1.75} className={off ? "opacity-45" : ""} />
      <span className={`max-[1080px]:hidden ${off ? "opacity-45" : ""}`}>{name}</span>
      {children}
    </button>
  );
}
