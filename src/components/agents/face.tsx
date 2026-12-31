// The agent's face, 16 by 16 (design/components/Face.html).
import type { ReactNode } from "react";
import type { Character } from "@shared/characters";
import { drawnOf, eyesTransform, SHADE, transformOf } from "@/lib/characters";

/** The body of agents in general. */
const BODY = "M8 1.6c3.6 0 6.2 2.7 6.2 6.4v3.6c0 1.8-1 2.8-2.7 2.8h-7c-1.7 0-2.7-1-2.7-2.8V8c0-3.7 2.6-6.4 6.2-6.4z";
export const HAPPY = "M4.4 8.4c.3-1.3 2-1.3 2.4 0m2.4 0c.3-1.3 2-1.3 2.4 0";

/** An agent's character inside an svg, with its eyes in it. Without one it is agents in general. */
export function Shape({ character, className, fill, children }: { character: Character | null; className?: string; fill?: string; children?: ReactNode }) {
  if (!character)
    return (
      <>
        <path className={className} fill={fill} d={BODY} />
        {children}
      </>
    );
  const { body, top, eyes, floats } = drawnOf(character);
  return (
    <>
      {floats && <path className={className} fill={fill} d={SHADE} />}
      {top.path && <path className={className} fill={fill} d={top.path} transform={transformOf(top)} />}
      <path className={className} fill={fill} d={body.path} transform={transformOf(body)} />
      <g transform={eyesTransform(eyes)}>{children}</g>
    </>
  );
}
