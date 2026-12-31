// The agent as an icon (`agent` in design/components/Icon.html), for everything it does or can be asked to do.
// It is the face of a thread that is done, in the color of the text around it, and takes the place of a Lucide icon.
import { forwardRef, useId, type CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import type { Character } from "@shared/characters";
import { HAPPY, Shape } from "@/components/agents/face";
import { useCharacter } from "@/lib/characters";

type Props = { size?: number | string; color?: string; className?: string; style?: CSSProperties; character: Character | null };

const Drawn = forwardRef<SVGSVGElement, Props>(function Drawn({ size = 24, color = "currentColor", className, style, character }, ref) {
  const eyes = useId();
  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 16 16" overflow="visible" className={className} style={style} aria-hidden>
      {/* Its eyes are cut out, so what is behind it shows through, as on a button. */}
      <mask id={eyes} maskUnits="userSpaceOnUse" x={-2} y={-2} width={20} height={20}>
        <path fill="white" d="M-2-2h20v20H-2z" />
        <Shape character={character} fill="none">
          <path fill="none" stroke="black" strokeWidth={1.5} strokeLinecap="round" d={HAPPY} />
        </Shape>
      </mask>
      <g mask={`url(#${eyes})`}>
        <Shape character={character} fill={color} />
      </g>
    </svg>
  );
});

/** Agents in general. */
export const AgentIcon: LucideIcon = forwardRef(function AgentIcon({ size, color, className, style }, ref) {
  return <Drawn ref={ref} size={size} color={color} className={className} style={style} character={null} />;
});

/** One agent, by its provider's id. */
export function IconOf({ agent, ...look }: { agent: string | null } & Omit<Props, "character">) {
  return <Drawn {...look} character={useCharacter(agent)} />;
}
