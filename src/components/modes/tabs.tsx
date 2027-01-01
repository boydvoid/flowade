// The modes of the project, over the screen (design/components/ModeTab.html). The one you are in is joined to the
// screen under it. A dot says that an agent did something in another one, and Changes has how much code isn't committed.
import { Code, FileText, Frame, GitBranch, Globe, MessageSquare, PanelLeft, Plus, ScrollText, SquareKanban, SquareTerminal, X, type LucideIcon } from "lucide-react";
import { BranchMenu, FetchButtons } from "@/components/branch-menu";
import { ItemMenu } from "@/components/item-menu";
import { Menu } from "@/components/menu";
import { linesIn, short, useChanges, useChangesAt } from "@/lib/changes";
import { ofKind } from "@/lib/design-changes";
import { useDocumentsPanel, useShownDocument } from "@/lib/documents";
import { goMode, useMode, useModes, useNews, type Mode } from "@/lib/modes";
import { usePanels } from "@/lib/panels";
import { PIECES, usePlaces, type Piece } from "@/lib/places";
import { useThreads } from "@/lib/threads";
import { useWindow } from "@/lib/window";
import { ToolButton } from "./tool-button";

export const MODES: Record<Mode, { name: string; icon: LucideIcon }> = {
  thread: { name: "Thread", icon: MessageSquare },
  board: { name: "Board", icon: SquareKanban },
  design: { name: "Design", icon: Frame },
  code: { name: "Code", icon: Code },
  changes: { name: "Changes", icon: GitBranch },
  note: { name: "Notes", icon: FileText },
  web: { name: "Web", icon: Globe },
  terminal: { name: "Terminal", icon: SquareTerminal },
};
const NONE: Piece[] = [];

/** The lines of code that aren't committed yet, and not those of designs, of what the Changes show. It looks less often than they do themselves. */
function Lines() {
  const content = usePanels((s) => s.panels.find((p) => p.key === s.panes.find((pane) => pane.id === "changes")?.active)?.content);
  const files = useChanges(useChangesAt(content?.kind === "changes" ? content : null), 12_000).data?.files ?? [];
  const { added, removed } = linesIn(ofKind(files, "code"));
  if (!added && !removed) return null;
  return (
    <small className="counts" title={`Code not committed yet: ${added.toLocaleString()} added, ${removed.toLocaleString()} removed`}>
      {added > 0 && <span className="text-ok">+{short(added)}</span>}
      {removed > 0 && <span className="text-bad">−{short(removed)}</span>}
    </small>
  );
}

export function ModeTabs() {
  const modes = useModes();
  const mode = useMode();
  const list = useWindow((s) => s.list);
  const setList = useWindow((s) => s.setList);
  const project = usePanels((s) => s.project);
  const news = useNews((s) => (project ? s[project] : undefined)) ?? NONE;
  const threadId = usePanels((s) => s.chat.threadId);
  const thread = useThreads().data?.find((t) => t.id === threadId);
  const missing = PIECES.filter((id) => !modes.includes(id));
  return (
    <div className="modes" data-drag-region>
      {!list && (
        // Room for the traffic lights.
        <span className="show-list">
          <ToolButton title="Show the sidebar (⌘B)" icon={PanelLeft} onClick={() => setList(true)} />
        </span>
      )}
      <div role="tablist" aria-label="Modes">
        {modes.map((id, i) => {
          const { name, icon: Icon } = MODES[id];
          const has = id !== "thread" && news.includes(id);
          const tab = (
            <button key={id} type="button" role="tab" aria-selected={id === mode} className="mode-tab" title={`${name} (⌘${i + 1})${has ? ". Something new" : ""}`} onClick={() => goMode(id)}>
              <Icon size={15} strokeWidth={1.75} />
              <span>{name}</span>
              {id === "changes" && <Lines />}
              {has && <i className="news" />}
            </button>
          );
          if (id === "thread") return tab;
          return (
            <ItemMenu key={id} entries={() => [{ label: `Remove ${name} from this project`, icon: X, onSelect: () => usePlaces.getState().drop(id) }]}>
              {tab}
            </ItemMenu>
          );
        })}
      </div>
      {project !== null && missing.length > 0 && (
        <span className="mode-add">
          <Menu
            width={230}
            entries={[{ kind: "header", label: "Add to this project" }, ...missing.map((id) => ({ key: id, label: MODES[id].name, icon: MODES[id].icon, onSelect: () => goMode(id) }))]}
            trigger={({ toggle }) => <ToolButton title="Add a mode to this project" icon={Plus} onClick={toggle} />}
          />
        </span>
      )}
      {thread?.branch && (
        <div className="branch">
          <BranchMenu thread={thread} placement="below" align="right" className="on-branch" />
          <FetchButtons thread={thread} />
        </div>
      )}
      {project !== null && mode !== null && <DocumentsButton project={project} />}
    </div>
  );
}

/** Opens what agents wrote for this project beside the screen, and closes it. */
function DocumentsButton({ project }: { project: string }) {
  const on = useShownDocument() !== undefined;
  const { show, close } = useDocumentsPanel.getState();
  return (
    <span className="documents-button" data-on={on || undefined}>
      <ToolButton title={on ? "Hide Documents" : "Documents"} icon={ScrollText} onClick={() => (on ? close(project) : show(project))} />
    </span>
  );
}
