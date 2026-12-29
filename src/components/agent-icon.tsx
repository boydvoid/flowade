// The agent as an icon (`agent` in design/components/Icon.html), for everything it does or can be asked to do.
// It is the face of a thread that is done, in the color of the text around it, and takes the place of a Lucide icon.
import { forwardRef, useId } from "react";
import type { LucideIcon } from "lucide-react";
import { BODY, HAPPY } from "@/components/agents/face";

export const AgentIcon: LucideIcon = forwardRef(function AgentIcon({ size = 24, color = "currentColor", className, style }, ref) {
  const eyes = useId();
  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 16 16" className={className} style={style} aria-hidden>
      {/* Its eyes are cut out, so what is behind it shows through, as on a button. */}
      <mask id={eyes}>
        <path fill="white" d="M0 0h16v16H0z" />
        <path fill="none" stroke="black" strokeWidth={1.5} strokeLinecap="round" d={HAPPY} />
      </mask>
      <path fill={color} mask={`url(#${eyes})`} d={BODY} />
    </svg>
  );
});
