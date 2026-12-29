// Code's own tab: what changed since the last commit, to pick up from there.
import { Code, FileCode } from "lucide-react";
import { projectName, ProjectTile, useInOrder } from "@/components/project-pick";
import { useJump } from "@/components/panels/jump";
import { Button, EmptyState } from "@/components/ui";
import { openFile, useMarks } from "@/lib/files";
import { useOnlyProject } from "@/lib/panels";
import { useAppearance } from "@/lib/appearance";
import { nameOf, parentOf } from "@/lib/tree";
import { MARKS } from "./files";

const FEW = 100;

export function CodeIndex() {
  const only = useOnlyProject();
  const projects = useInOrder().filter((p) => p.folders.length > 0 && (!only || p.id === only));
  const inPanel = useAppearance((s) => s.window !== "sidebar");
  const marks = useMarks(projects.flatMap((p) => p.folders));
  const changed = projects
    .map((project) => ({
      project,
      files: marks.filter(({ root }) => project.folders.includes(root)).flatMap(({ root, marks }) => marks.filter((m) => m.status !== "deleted").map((m) => ({ ...m, root }))),
    }))
    .filter(({ files }) => files.length > 0);
  const find = (
    <Button onClick={() => useJump.getState().set(true, "file")}>
      Find a file <span className="text-ink-3">⌘P</span>
    </Button>
  );
  if (!changed.length)
    return (
      <section className="flex min-w-0 flex-1 flex-col items-center justify-center overflow-y-auto">
        <EmptyState
          icon={Code}
          headline="Pick a file to edit"
          detail={only ? "This project's files are at the left." : inPanel ? "Your projects' files are in the list. ⌘B shows and hides it." : "Your projects' files are in the sidebar."}
          action={find}
        />
      </section>
    );
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-[44px] shrink-0 items-center border-b border-line pr-2 pl-4">
        <span data-own-name className="flex-1 font-semibold">Code</span>
        {find}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(16px+var(--over-box,0px))]">
        <h2 className="m-0 px-2 pb-1.5 text-[11.5px] font-medium text-ink-3">Changed since the last commit</h2>
        {changed.map(({ project, files }) => (
          <section key={project.id} className="pb-3">
            {!only && (
              <h3 className="m-0 flex h-8 items-center gap-2 px-2 font-semibold text-ink">
                <ProjectTile project={project} />
                {projectName(project)}
              </h3>
            )}
        {files.slice(0, FEW).map(({ root, path, status }) => (
          <button
            key={`${root}/${path}`}
            type="button"
            onClick={(event) => openFile({ root, path }, { mode: event.metaKey ? "split" : "tab" })}
            className="flex h-8 w-full items-center gap-2 rounded-control px-2 text-left hover:bg-fill"
          >
            <FileCode size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            <span className="shrink-0 text-ink">{nameOf(path)}</span>
            <span className="min-w-0 flex-1 truncate text-[12px] text-ink-3">{parentOf(path)}</span>
            <span className={`shrink-0 text-[11.5px] ${MARKS[status].color}`}>{MARKS[status].label}</span>
          </button>
        ))}
        {files.length > FEW && <p className="m-0 px-2 py-2 text-[12px] text-ink-3">And {files.length - FEW} more.</p>}
          </section>
        ))}
      </div>
    </section>
  );
}
