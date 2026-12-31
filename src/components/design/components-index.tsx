// The components of a design folder: a preview of each, which opens the component on its own page.
import { Component, Plus } from "lucide-react";
import type { Canvas } from "@shared/protocol";
import { ItemMenu, MoreButton } from "@/components/item-menu";
import { useCanvasMenu, useFrameMenu } from "@/components/menus";
import { Button, EmptyState } from "@/components/ui";
import { draftChat } from "@/lib/chat-draft";
import { byName, useLook } from "@/lib/designs";
import { designUrl } from "@/lib/host";
import { usePanels } from "@/lib/panels";
import { projectColor, useProjects } from "@/lib/threads";
import { AgentChips } from "./agent-chip";
import { Export } from "./canvas";
import { usedCount } from "./details";
import { lookName } from "./frames";
import { ThemePicker } from "./themes";

export function ComponentsIndex({ canvas }: { canvas: Canvas }) {
  const project = useProjects().data?.find((p) => p.id === canvas.projectId);
  const { look } = useLook(canvas.projectId, canvas.root);
  const open = usePanels((s) => s.open);
  const menu = useCanvasMenu();
  const componentMenu = useFrameMenu();
  const askNew = () => draftChat("Make a component for ");
  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
        <span data-own-name data-mode-name className="mr-1.5 size-2 shrink-0 rounded-[2px]" style={{ background: projectColor(project?.color) }} />
        <span data-own-name data-mode-name className="min-w-0 flex-1 truncate font-semibold">Components</span>
        <AgentChips projectId={canvas.projectId} />
        <Button variant="ghost" icon={Plus} title="Ask an agent for a component" onClick={askNew}>
          Add
        </Button>
        {canvas.frames.length > 0 && <Export frame={null} components />}
        <ThemePicker projectId={canvas.projectId} root={canvas.root} />
        <MoreButton entries={() => menu(canvas)} className="flex" />
      </header>
      {canvas.frames.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon={Component}
            headline="No components yet"
            detail="Components are the parts pages are made of, such as a button or a card. Describe one and an agent makes it from your styles, with its variants side by side."
            action={
              <Button variant="primary" onClick={askNew}>
                Ask for a component
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid auto-rows-max grid-cols-[repeat(auto-fill,minmax(220px,1fr))] content-start gap-5 overflow-y-auto p-6">
          {byName(canvas.frames).map((frame) => (
            <ItemMenu key={frame.id} entries={() => componentMenu(canvas, frame)}>
              <button
                type="button"
                onClick={() => open({ kind: "canvas", id: canvas.id, component: frame.id })}
                className="flex flex-col overflow-hidden rounded-card border border-line text-left transition-colors hover:border-line-strong"
              >
                {/* The component's own page, drawn a little smaller to fit the card. What still doesn't is cut off, so it stays readable. */}
                <span className="@container relative block h-[132px] w-full overflow-hidden bg-sunken" aria-hidden>
                  <iframe
                    // It is told its look before it loads, so another look loads it again.
                    key={lookName(look)}
                    name={lookName(look)}
                    title={frame.name}
                    tabIndex={-1}
                    loading="lazy"
                    scrolling="no"
                    src={designUrl(`${canvas.address}${frame.file}?v=${canvas.versions[frame.id] ?? ""}`)}
                    sandbox="allow-scripts"
                    className="pointer-events-none absolute top-0 left-0 block origin-top-left border-0"
                    style={{ width: frame.width, height: Math.max(frame.height, 400), scale: `clamp(0.65, calc(100cqw / ${frame.width}px), 1)` }}
                  />
                </span>
                <span className="flex w-full flex-col gap-0.5 border-t border-line px-4 py-3">
                  <span className="truncate font-semibold text-ink">{frame.name}</span>
                  <span className="truncate text-[12px] text-ink-3">{usedCount(canvas, frame)}</span>
                </span>
              </button>
            </ItemMenu>
          ))}
        </div>
      )}
    </section>
  );
}
