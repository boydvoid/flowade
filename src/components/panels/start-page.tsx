// A fresh tab: what a new split or ⌘T shows. Pick an Area, start a thread, or reopen
// something recent.
import { FileText, Globe, MessageSquare, Plus } from "lucide-react";
import { motion } from "motion/react";
import { StatusMark } from "@/components/agents/parts";
import { useJump } from "./jump";
import { newPage } from "@/lib/browser";
import { ease } from "@/lib/motion";
import { useNotes } from "@/lib/notes";
import { AREA_ROOT, usePanelKey, usePanels, type PanelContent } from "@/lib/panels";
import { TileOf } from "@/components/project-pick";
import { sections } from "@/lib/sections";
import { ago, useThreads } from "@/lib/threads";

export function StartPage() {
  const key = usePanelKey();
  const threads = useThreads();
  const notes = useNotes();

  /** Show it in this tab. If it's already open elsewhere, go there and drop this tab. */
  const show = (content: PanelContent) => {
    const panels = usePanels.getState();
    panels.open(content, { mode: "here", from: key });
    if (key && usePanels.getState().focused !== key) panels.close(key);
  };

  const recentThreads = [...(threads.data ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  const recentNotes = [...(notes.data ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);

  return (
    <div className="flex min-w-0 flex-1 justify-center overflow-y-auto px-6">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={ease}
        className="flex w-full max-w-[520px] flex-col gap-6 pt-[min(96px,12vh)] pb-10"
      >
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[20px] font-semibold tracking-[-0.015em] text-ink">Open something</h1>
          <p className="m-0 text-ink-3">
            Or press{" "}
            <button
              type="button"
              onClick={() => useJump.getState().set(true)}
              className="rounded-xs bg-fill px-1 font-medium text-ink-2 hover:bg-fill-strong"
            >
              ⌘K
            </button>{" "}
            to find anything.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Tile icon={Plus} label="New thread" onClick={() => show({ kind: "thread", id: null })} accent />
          {sections.map((section) => (
            <Tile
              key={section.id}
              icon={section.icon}
              label={section.label}
              onClick={() => show(AREA_ROOT[section.id])}
            />
          ))}
          <Tile icon={Globe} label="Browser" onClick={() => show(newPage())} />
        </div>

        {recentThreads.length > 0 && (
          <Group label="Recent threads">
            {recentThreads.map((thread) => (
              <Row key={thread.id} onClick={() => show({ kind: "thread", id: thread.id })} hint={ago(thread.updatedAt)}>
                <StatusMark status={thread.status} />
                <span className="min-w-0 flex-1 truncate text-ink">{thread.title}</span>
                <TileOf id={thread.projectId} size={14} />
              </Row>
            ))}
          </Group>
        )}

        {recentNotes.length > 0 && (
          <Group label="Recent notes">
            {recentNotes.map((note) => (
              <Row key={note.id} onClick={() => show({ kind: "note", id: note.id })} hint={ago(note.updatedAt)}>
                <FileText size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1 truncate text-ink">{note.title || "Untitled"}</span>
                <TileOf id={note.projectId} size={14} />
              </Row>
            ))}
          </Group>
        )}
        {!recentThreads.length && !recentNotes.length && (
          <p className="m-0 flex items-center gap-2 text-[12.5px] text-ink-3">
            <MessageSquare size={13} strokeWidth={1.75} />
            Threads and notes you open show up here.
          </p>
        )}
      </motion.div>
    </div>
  );
}

function Tile({
  icon: Icon,
  label,
  onClick,
  accent = false,
}: {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      transition={ease}
      className={`flex h-[68px] flex-col items-start justify-between rounded-card border p-3 text-left ${
        accent ? "border-accent/40 bg-accent/5 text-accent" : "border-line bg-lifted text-ink-2 hover:bg-fill"
      }`}
    >
      <Icon size={16} strokeWidth={1.75} />
      <span className={`text-[13px] font-medium ${accent ? "text-accent" : "text-ink"}`}>{label}</span>
    </motion.button>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="px-2 pb-1 text-[11.5px] font-medium text-ink-3">{label}</div>
      {children}
    </div>
  );
}

function Row({ children, hint, onClick }: { children: React.ReactNode; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 items-center gap-2 rounded-control px-2 text-left hover:bg-fill"
    >
      {children}
      <span className="shrink-0 text-[11.5px] text-ink-3">{hint}</span>
    </button>
  );
}
