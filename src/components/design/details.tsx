// The column beside a canvas: the selected
// element, its component and where both are written, the selected frame, or the frames.
import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Code, Component, Trash2 } from "lucide-react";
import { StartActions, type Start } from "./comments";
import type { Canvas, CanvasFrame } from "@shared/protocol";
import { Menu } from "@/components/menu";
import { StatusMark } from "@/components/agents/parts";
import { toneOf } from "@/components/blob";
import { useOnDesigns } from "@/lib/design-work";
import { openFile } from "@/lib/files";
import { Button } from "@/components/ui";
import { designPlace, useCanvases, type ComponentPlace, type Place, type Selection } from "@/lib/designs";
import { usePanels } from "@/lib/panels";
import { UsedTokens } from "./tokens";

/** Sizes to start from. Picking one only fills in the width and height (design/components/SizeFields.html). */
const SIZES = [
  { label: "Phone", width: 390, height: 844 },
  { label: "Tablet", width: 820, height: 1180 },
  { label: "Laptop", width: 1280, height: 800 },
  { label: "Desktop", width: 1920, height: 1080 },
];

type OnStart = (to: Start) => void;

export function Details({
  canvas,
  selection,
  frame,
  onSelect,
  onSave,
  onRemove,
  onStart,
  goTo,
  onGo,
  styles,
  children,
}: {
  canvas: Canvas;
  selection: Selection | null;
  frame: CanvasFrame | null;
  onSelect: (frameId: string | null) => void;
  onSave: (frame: CanvasFrame) => void;
  /** Not for components, which aren't placed on a canvas. */
  onRemove?: (frame: CanvasFrame) => void;
  /** Starts a chat with an agent about what is selected, or a comment on it. */
  onStart: OnStart;
  /** The component to go to from what is selected. */
  goTo: ComponentPlace | null;
  onGo: () => void;
  /** The styles of the selected element, when they can be changed here. */
  styles: ReactNode;
  /** The layers of the frame, below. */
  children?: ReactNode;
}) {
  const agents = useOnDesigns(canvas.projectId).filter((one) => one.canvas?.id === canvas.id);
  const hit = frame && selection?.hit;
  return (
    <aside className="flex w-[270px] shrink-0 flex-col border-l border-line">
      <header data-drag-region className="flex h-[44px] shrink-0 items-center border-b border-line px-4 font-semibold">
        {hit ? (selection.more?.length ? `${selection.more.length + 1} selected` : "Selection") : frame ? (canvas.kind === "components" ? "Component" : "Frame") : "Frames"}
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {hit ? (
          <Element selection={selection} frame={frame} root={canvas.root} onFrame={() => onSelect(frame.id)} onStart={onStart} goTo={goTo} onGo={onGo} styles={styles} />
        ) : frame ? (
          <FrameFields key={frame.id} frame={frame} onSave={onSave} onRemove={onRemove} onStart={onStart} canvas={canvas} />
        ) : (
          <div className="flex flex-col p-2">
            {canvas.frames.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelect(f.id)}
                className="flex h-8 items-center gap-2 rounded-control px-2 text-left hover:bg-fill"
              >
                <span className="min-w-0 flex-1 truncate text-ink">{f.name}</span>
                {agents.filter((one) => one.frame?.id === f.id).map((one) => (
                  <span key={one.id} data-agent-tone title={one.says} style={{ "--agent": toneOf(one.is, one.hue) } as React.CSSProperties} className="flex shrink-0">
                    <StatusMark status={one.status} agent={one.agent} />
                  </span>
                ))}
              </button>
            ))}
            <p className="m-0 px-2 pt-2 text-[12px] leading-[1.5] text-ink-3">Click anything on the canvas to see which component it is and where it is written. Shift-click adds to the selection. Then / sends it to the open chat, N starts a new chat about it, C leaves a comment and G goes to its component.</p>
          </div>
        )}
      </div>
      {children}
    </aside>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[28px] items-center gap-3">
      <span className="w-[74px] shrink-0 text-[12px] text-ink-3">{label}</span>
      <span className="flex min-w-0 flex-1 text-[12.5px] text-ink">{children}</span>
    </div>
  );
}

const baseOf = (file: string) => file.split("/").pop()!.replace(".html", "");
const nameOf = (frame: CanvasFrame) => baseOf(frame.file);
export const usedCount = (canvas: Canvas, frame: CanvasFrame) => {
  const count = canvas.usedIn[nameOf(frame)]?.length ?? 0;
  return count ? `Used in ${count}` : "Not used";
};

// In FlowADE, since a browser can't put a page's components in.
const openPlace = (root: string, place: Place) => openFile({ root, path: `design/${place.file}`, line: place.line });

/** Goes to a page on its canvas, or to a component. */
function useShow(root: string) {
  const canvases = useCanvases().data ?? [];
  return (file: string) => {
    const place = designPlace(canvases, root, `design/${file}`);
    if (!place) return openPlace(root, { file, line: 1 });
    place.select();
    usePanels.getState().open(place.content);
  };
}

function PlaceLink({ root, place }: { root: string; place: Place }) {
  return (
    <button
      type="button"
      title="View the code"
      onClick={() => openPlace(root, place)}
      className="truncate font-mono text-[11.5px] text-ink hover:text-accent"
    >
      {baseOf(place.file)}:{place.line}
    </button>
  );
}

function Element({
  selection,
  frame,
  root,
  onFrame,
  onStart,
  goTo,
  onGo,
  styles,
}: {
  selection: Selection;
  frame: CanvasFrame;
  root: string;
  onFrame: () => void;
  onStart: OnStart;
  goTo: ComponentPlace | null;
  onGo: () => void;
  styles: ReactNode;
}) {
  const hit = selection.hit!;
  return (
    <>
      <section className="flex flex-col px-4 py-3">
        {hit.component && (
          <Line label="Component">
            <ComponentLink root={root} name={hit.component.name} />
          </Line>
        )}
        {hit.component?.usedAt && (
          <Line label="Used at">
            <PlaceLink root={root} place={hit.component.usedAt} />
          </Line>
        )}
        <Line label="Element">
          <span className="truncate font-mono text-[11.5px]">&lt;{hit.tag}&gt;</span>
        </Line>
        {hit.classes.length > 0 && (
          <Line label="Class">
            <span className="truncate font-mono text-[11.5px] select-text" title={hit.classes.join(" ")}>
              {hit.classes.join(" ")}
            </span>
          </Line>
        )}
        {hit.text && (
          <Line label="Text">
            <span className="truncate" title={hit.text}>
              {hit.text}
            </span>
          </Line>
        )}
        {hit.at && (
          <Line label="Source">
            <PlaceLink root={root} place={hit.at} />
          </Line>
        )}
        <Line label="Frame">
          <button type="button" onClick={onFrame} className="truncate hover:text-accent">
            {frame.name}
          </button>
        </Line>
        <div className="flex flex-wrap gap-2 pt-2">
          <StartActions onStart={onStart} />
          {goTo && (
            <Button icon={Component} onClick={onGo} title={`Go to ${goTo.name} (G)`}>
              Go to component
            </Button>
          )}
          {hit.at && (
            <Button icon={Code} onClick={() => openPlace(root, hit.at!)}>
              View code
            </Button>
          )}
        </div>
      </section>
      {styles ?? (
        <p className="m-0 border-t border-line px-4 py-3 text-[12px] leading-[1.5] text-ink-3">
          {hit.at?.file.startsWith("components/") ? <>Its look comes from <ComponentLink root={root} name={baseOf(hit.at.file)} />, which is shared. Open it to change it everywhere.</> : "A script made this, so its look can only be changed in the code."}
        </p>
      )}
      <UsedTokens root={root} names={hit.tokens} />
    </>
  );
}

/** Goes to a component. */
function ComponentLink({ root, name }: { root: string; name: string }) {
  const show = useShow(root);
  return (
    <button
      type="button"
      title="Show the component"
      onClick={() => show(`components/${name}.html`)}
      className="truncate font-medium text-accent hover:underline"
    >
      {name}
    </button>
  );
}

const field =
  "h-control w-full min-w-0 rounded-control border border-line-control bg-surface px-2 text-[12.5px] text-ink outline-none select-text focus:border-accent focus:ring-1 focus:ring-accent";

/** Saves on Return or on leaving the field. Esc, or a value that won't do, puts it back. */
function Field({ value, parse, label }: { value: string; parse: (text: string) => boolean; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <input
      aria-label={label}
      value={text}
      spellCheck={false}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => text !== value && !parse(text) && setText(value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        else if (event.key === "Escape") {
          event.stopPropagation();
          setText(value);
        }
      }}
      className={field}
    />
  );
}

function FrameFields({
  frame,
  canvas,
  onSave,
  onRemove,
  onStart,
}: {
  frame: CanvasFrame;
  canvas: Canvas;
  onSave: (frame: CanvasFrame) => void;
  onRemove?: (frame: CanvasFrame) => void;
  onStart: OnStart;
}) {
  const size = (side: "width" | "height") => (text: string) => {
    const value = Math.round(Number(text));
    if (!(value >= 100 && value <= 6000)) return false;
    onSave({ ...frame, [side]: value });
    return true;
  };
  const show = useShow(canvas.root);
  return (
    <section className="flex flex-col gap-1.5 px-4 py-3">
      <Line label="Name">
        <Field label="Name" value={frame.name} parse={(text) => Boolean(text.trim()) && (onSave({ ...frame, name: text.trim() }), true)} />
      </Line>
      <Line label="Code">
        <PlaceLink root={canvas.root} place={{ file: `${canvas.slug}/${frame.file}`, line: 1 }} />
      </Line>
      {canvas.kind === "components" && (
        <Line label="Used in">
          <span className="flex min-w-0 flex-col items-start gap-0.5 py-1">
            {(canvas.usedIn[nameOf(frame)] ?? []).map((file) => (
              <button
                key={file}
                type="button"
                title="Show it"
                onClick={() => show(file)}
                className="max-w-full truncate text-left hover:text-accent"
              >
                {baseOf(file)}
              </button>
            ))}
            {!canvas.usedIn[nameOf(frame)]?.length && <span className="text-ink-3">Nothing yet</span>}
          </span>
        </Line>
      )}
      <Line label="Size">
        <span className="flex min-w-0 flex-1 items-center gap-1">
          <Field label="Width" value={String(frame.width)} parse={size("width")} />
          <span className="text-ink-3">×</span>
          <Field label="Height" value={String(frame.height)} parse={size("height")} />
          {/* Fills in both. */}
          <Menu
            align="right"
            width={200}
            entries={SIZES.map((s) => ({
              key: s.label,
              label: s.label,
              hint: `${s.width} × ${s.height}`,
              checked: s.width === frame.width && s.height === frame.height,
              onSelect: () => onSave({ ...frame, width: s.width, height: s.height }),
            }))}
            trigger={({ toggle }) => (
              <button type="button" title="Common sizes" aria-label="Common sizes" onClick={toggle} className="flex h-7 w-5 shrink-0 items-center justify-center rounded-control text-ink-3 hover:bg-fill hover:text-ink">
                <ChevronDown size={13} strokeWidth={1.75} />
              </button>
            )}
          />
        </span>
      </Line>
      <div className="flex flex-wrap gap-2 pt-2">
          <StartActions onStart={onStart} />
        {onRemove && (
          <Button icon={Trash2} onClick={() => onRemove(frame)}>
            Remove
          </Button>
        )}
      </div>
    </section>
  );
}
