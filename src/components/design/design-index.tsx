// Design's own tab, and the sheet that makes a design.
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Component, Folder, Frame, Palette, Plus } from "lucide-react";
import { PERSONAL_PROJECT, type Canvas, type DesignFolder, type Project } from "@shared/protocol";
import { projectName, ProjectTile, useInOrder } from "@/components/project-pick";
import { ItemMenu, useFocusAfterMenu, type MenuEntry } from "@/components/item-menu";
import { STYLE_TEMPLATES } from "@shared/design-templates";
import { stylesMenu, useCanvasMenu } from "@/components/menus";
import { newDesign } from "@/components/overlays";
import { Button, EmptyState, Spinner } from "@/components/ui";
import { AgentChips } from "./agent-chip";
import { Blob, toneOf } from "@/components/blob";
import { useOnDesigns, type OnDesign } from "@/lib/design-work";
import { designIcon, useCanvases, useCreateCanvas, useDesignFolders } from "@/lib/designs";
import { folderLabel, folderRows, useClosedFolders } from "@/lib/folders";
import { usePanels, useProjectId } from "@/lib/panels";
import { ago, useProjects } from "@/lib/threads";
import { fit, toScreen } from "@/lib/viewport";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] content-start gap-5";

/** The designs of one project, or of every one that has some. */
export function DesignIndex() {
  // A design an agent just made shows up, with the agent on it.
  const canvases = useCanvases(true);
  useDesignFolders(true);
  const last = useProjectId();
  const only = usePanels((s) => s.project);
  const projects = useInOrder().filter((p) => (!only || p.id === only) && canvases.data?.some((c) => c.projectId === p.id));
  if (canvases.isLoading) return null;
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line pr-2 pl-4">
        <span data-own-name className="flex-1 font-semibold">Design</span>
        <AgentChips projectId={only ?? null} />
      </header>
      {projects.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon={Frame}
            headline="No designs yet"
            detail="Set the styles, build components from them, and make pages from those. Then export to the UI framework your app uses. It is all HTML and CSS in the repo, so Git tracks it like the rest of your code."
            action={
              last && last !== PERSONAL_PROJECT && (
                <Button variant="primary" onClick={() => newDesign(last)}>
                  New design
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-9 overflow-y-auto p-6 pb-[calc(24px+var(--over-box,0px))]">
          {projects.map((project) => (
            <ProjectDesigns key={project.id} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectDesigns({ project }: { project: Project }) {
  const canvases = useCanvases();
  const projectId = project.id;
  const open = usePanels((s) => s.open);
  const menu = useCanvasMenu();
  const mine = (canvases.data ?? []).filter((c) => c.projectId === projectId);
  const designs = mine.filter((c) => c.kind === "pages");
  const shared = mine.filter((c) => c.kind === "components");
  const folders = useDesignFolders().data ?? [];
  const known = new Set(folders.map((f) => f.id));
  const loose = designs.filter((c) => !c.folderId || !known.has(c.folderId));
  const filed = folderRows(folders, projectId)
    .map(({ folder }) => ({ folder, designs: designs.filter((c) => c.folderId === folder.id) }))
    .filter((group) => group.designs.length > 0);
  const agents = useOnDesigns(projectId);
  const Animated = designIcon({ kind: "pages", animated: true });
  const card = (canvas: Canvas) => {
    const here = agents.filter((one) => one.canvas?.id === canvas.id);
    return (
    <ItemMenu key={canvas.id} entries={() => menu(canvas)}>
      <button
        type="button"
        onClick={() => open({ kind: "canvas", id: canvas.id })}
        {...workedOn(here)}
      >
        <Sketch canvas={canvas} agents={here} />
        <span className="flex flex-col gap-0.5 border-t border-line px-4 py-3">
          <span className="flex items-center gap-1.5">
            {canvas.animated && <Animated size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" aria-label="Has animations" />}
            <span className="truncate font-semibold text-ink">{canvas.name}</span>
          </span>
          <Detail agents={here}>
            {canvas.frames.length === 1 ? "1 page" : `${canvas.frames.length} pages`} · {ago(canvas.updatedAt)}
          </Detail>
        </span>
      </button>
    </ItemMenu>
    );
  };
  const where = (canvas: Canvas) => (shared.length > 1 ? ` in ${canvas.root.split("/").pop()}` : "");
  return (
        <section aria-label={projectName(project)} className="flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <ProjectTile project={project} />
            <h2 className="m-0 min-w-0 flex-1 truncate font-semibold text-ink">{projectName(project)}</h2>
            <Button icon={Plus} onClick={() => newDesign(projectId)}>
              New design
            </Button>
          </div>
          <div className={GRID}>
            {shared.map((canvas) => (
              <Fragment key={canvas.id}>
                <Shared
                  icon={Palette}
                  title="Styles"
                  agents={agents.filter((one) => !one.canvas && one.root === canvas.root)}
                  detail={`The tokens everything${where(canvas)} uses`}
                  menu={() => stylesMenu(canvas.root)}
                  onOpen={() => open({ kind: "styles", root: canvas.root })}
                />
                <Shared
                  icon={Component}
                  title="Components"
                  agents={agents.filter((one) => one.canvas?.id === canvas.id)}
                  detail={`${canvas.frames.length === 1 ? "1 component" : `${canvas.frames.length} components`}${where(canvas)}`}
                  menu={() => menu(canvas)}
                  onOpen={() => open({ kind: "canvas", id: canvas.id })}
                />
              </Fragment>
            ))}
            {loose.map(card)}
          </div>
          {filed.map(({ folder, designs }) => (
            <section key={folder.id} className="flex flex-col gap-3">
              <h3 className="m-0 flex items-center gap-2 text-[12.5px] font-medium text-ink-2">
                <Folder size={13} strokeWidth={1.75} className="text-ink-3" />
                {folderLabel(folders, folder.id)}
              </h3>
              <div className={GRID}>{designs.map(card)}</div>
            </section>
          ))}
        </section>
  );
}

/** What every design shares. */
function Shared({
  icon: Icon,
  title,
  detail,
  agents,
  menu,
  onOpen,
}: {
  icon: typeof Frame;
  title: string;
  detail: string;
  agents: OnDesign[];
  menu: () => MenuEntry[];
  onOpen: () => void;
}) {
  return (
    <ItemMenu entries={menu}>
      <button
        type="button"
        onClick={onOpen}
        {...workedOn(agents)}
      >
        <span className="flex min-h-[96px] w-full flex-1 items-center justify-center bg-sunken text-ink-3">
          {agents.length ? agents.map((one) => <Blob key={one.id} is={one.is} hue={one.hue} size={52} />) : <Icon size={26} strokeWidth={1.5} />}
        </span>
        <span className="flex w-full flex-col gap-0.5 border-t border-line px-4 py-3">
          <span className="truncate font-semibold text-ink">{title}</span>
          <Detail agents={agents}>{detail}</Detail>
        </span>
      </button>
    </ItemMenu>
  );
}

const CARD = "relative flex flex-col overflow-hidden rounded-card border border-line text-left transition-colors hover:border-line-strong";

/** A card is lit while an agent is on what it opens. */
const workedOn = (agents: OnDesign[]) =>
  agents[0] ? { "data-agent-tone": "", className: `${CARD} design-worked`, style: { "--agent": toneOf(agents[0].is, agents[0].hue) } as React.CSSProperties } : { className: CARD };

/** What the agent does there, in place of what is always said. */
function Detail({ agents, children }: { agents: OnDesign[]; children: ReactNode }) {
  const [one] = agents;
  if (!one) return <span className="truncate text-[12px] text-ink-3">{children}</span>;
  const said = one.frame && !one.says.endsWith(one.frame.name) ? `${one.says} · ${one.frame.name}` : one.says;
  return <span className="truncate text-[12px] font-medium text-(--agent)">{agents.length > 1 ? `${said}, and ${agents.length - 1} more` : said}</span>;
}

const SKETCH = { width: 320, height: 160 };
/** How large an agent is on a sketch, and how far it stays from the edges. */
const [AGENT, CLEAR] = [44, 24];

/** How the frames sit on the canvas, and the agents on the ones they are on. */
function Sketch({ canvas, agents }: { canvas: Canvas; agents: OnDesign[] }) {
  const { width, height } = SKETCH;
  const view = fit(canvas.frames, SKETCH, 20);
  const first = agents.find((one) => one.frame)?.frame;
  // A long design doesn't all fit, so the page that is worked on is brought in.
  if (first) {
    const box = toScreen(view, first);
    const into = (at: number, size: number, room: number) => Math.max(CLEAR, Math.min(room - CLEAR, at + size / 2)) - (at + size / 2);
    view.x += into(box.x, box.width, width);
    view.y += into(box.y, box.height, height);
  }
  const on = new Set(agents.map((one) => one.frame?.id));
  return (
    <span className="relative block w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="block w-full bg-sunken" aria-hidden>
        {canvas.frames.map((frame) => (
          <rect key={frame.id} {...toScreen(view, frame)} rx={3} data-on={on.has(frame.id) || undefined} className="fill-surface stroke-line-strong" />
        ))}
      </svg>
      {agents.map((one, i) => {
        // A page that isn't there yet has no place, so the agent is in the middle.
        const box = one.frame ? toScreen(view, one.frame) : { x: width / 2, y: height / 2, width: 0, height: 0 };
        const keep = (at: number, room: number) => `${(Math.max(CLEAR, Math.min(room - CLEAR, at)) / room) * 100}%`;
        return (
          <span key={one.id} className="absolute -translate-1/2 drop-shadow-md" style={{ left: keep(box.x + box.width + i * 12, width), top: keep(box.y + box.height / 2, height) }}>
            <Blob is={one.is} hue={one.hue} size={AGENT} />
          </span>
        );
      })}
    </span>
  );
}

export function NewDesignSheet({ projectId, folder, onClose }: { projectId: string; folder?: DesignFolder; onClose: () => void }) {
  const project = useProjects().data?.find((p) => p.id === projectId);
  const make = useCreateCanvas();
  const [name, setName] = useState("");
  const field = useRef<HTMLInputElement>(null);
  useFocusAfterMenu(field);
  const [picked, setPicked] = useState<string | null>(null);
  const [template, setTemplate] = useState(STYLE_TEMPLATES[0]!.id);
  const canvases = useCanvases();
  // A folder only takes designs from its own project folder.
  const roots = folder ? [folder.root] : (project?.folders ?? []);
  const root = picked ?? roots[0];
  // The first design in a folder also decides what its styles start from.
  const styled = !canvases.data || canvases.data.some((c) => c.kind === "components" && c.root === root);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async () => {
    if (!root || !name.trim() || make.isPending) return;
    const canvas = await make.mutateAsync({ projectId, root, name: name.trim(), folderId: folder?.id ?? null, ...(styled ? {} : { template }) }).catch(() => null);
    if (!canvas) return;
    onClose();
    if (folder) useClosedFolders.getState().setOpen(folder.id, true);
    usePanels.getState().open({ kind: "canvas", id: canvas.id });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onMouseDown={onClose}>
      <form
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="flex w-full max-w-[480px] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-[15px] font-semibold text-ink">{folder ? `New design in ${folder.name}` : "New design"}</h2>
            <p className="m-0 leading-[1.5] text-ink-2">
              A folder of pages in {project?.name ?? "the project"}'s repo. It stays apart from the app's code until you export it.
            </p>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-2">Name</span>
            <input
              ref={field}
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-control rounded-control border border-line-control bg-surface px-3 text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent"
            />
          </label>
          {project && roots.length === 0 && <p className="m-0 leading-[1.5] text-ink-3">This project has no folder yet. Add one in Projects first.</p>}
          {roots.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-ink-2">Save in</span>
              <div role="radiogroup" aria-label="Save in" className="flex max-h-[220px] flex-col overflow-y-auto rounded-card border border-line">
                {roots.map((folder) => (
                  <label key={folder} className="flex cursor-default items-center gap-3 border-b border-line px-3 py-2 last:border-b-0 hover:bg-fill">
                    <input type="radio" name="root" checked={folder === root} onChange={() => setPicked(folder)} className="accent-[var(--accent)]" />
                    <span className="min-w-0 flex-1 truncate text-ink">{folder.split("/").pop()}</span>
                    <span className="max-w-[60%] truncate text-[12px] text-ink-3">{folder}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {root && !styled && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-ink-2">Start styles from</span>
              <div role="radiogroup" aria-label="Start styles from" className="flex flex-col overflow-hidden rounded-card border border-line">
                {STYLE_TEMPLATES.map((t) => (
                  <label key={t.id} className="flex cursor-default items-center gap-3 border-b border-line px-3 py-2 last:border-b-0 hover:bg-fill">
                    <input type="radio" name="template" checked={t.id === template} onChange={() => setTemplate(t.id)} className="accent-[var(--accent)]" />
                    <span className="shrink-0 text-ink">{t.name}</span>
                    <span className="min-w-0 flex-1 truncate text-right text-[12px] text-ink-3">{t.detail}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {make.error && <p className="m-0 text-[12.5px] text-bad select-text">{make.error.message}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-line bg-sunken px-5 py-3">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!root || !name.trim() || make.isPending}>
            {make.isPending && <Spinner />}
            Create design
          </Button>
        </div>
      </form>
    </div>
  );
}
