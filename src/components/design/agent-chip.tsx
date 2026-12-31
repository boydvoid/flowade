// Where the agents are in a project's designs, in the header of every design screen (design/components/AgentChip.html).
import { StatusMark } from "@/components/agents/parts";
import { toneOf } from "@/components/blob";
import { useBringIn, useCanvases } from "@/lib/designs";
import { placeOf, useOnDesigns } from "@/lib/design-work";
import { usePanels } from "@/lib/panels";

/** `canvasId` is the design on the screen, which isn't named again. `room` is for a header with much in it: words for one agent, or only faces. */
export function AgentChips({ projectId, canvasId, room = "all" }: { projectId: string | null; canvasId?: string; room?: "all" | "one" | "none" }) {
  const agents = useOnDesigns(projectId);
  const short = room === "none" || (room === "one" && agents.length > 1);
  const canvases = useCanvases().data ?? [];
  return agents.map((one) => {
    const go = () => {
      const place = placeOf(one, canvases);
      if (!place) return;
      // Only brought into view: picking it would offer to send it to a chat.
      if (one.canvas?.kind === "pages" && one.frame) useBringIn.setState({ canvasId: one.canvas.id, frameId: one.frame.id });
      usePanels.getState().open(place.content);
    };
    const name = `${one.says} · ${one.where}`;
    return (
      <button key={one.id} type="button" data-agent-tone title={`${name}. Go there`} aria-label={`${name}. Go there`} onClick={go} style={{ "--agent": toneOf(one.is, one.hue) } as React.CSSProperties} className="agent-chip">
        <StatusMark status={one.status} agent={one.agent} />
        {!short && (
          <>
            <strong>{one.says}</strong>
            {(!canvasId || one.canvas?.id !== canvasId || !one.says.includes(one.frame?.name ?? "\n")) && <span>{one.where}</span>}
          </>
        )}
      </button>
    );
  });
}
