// Agent text as Markdown. Loaded on its own, since the Markdown parser is most of its weight.
import Markdown, { defaultUrlTransform, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { shownPath } from "@/lib/designs";
import { openLink } from "@/lib/links";
import { useProjectId } from "@/lib/panels";
import { readLink } from "@/lib/read-link";

const components: Components = { a: Anchor };
/** Keeps links to files, which look like an unknown scheme when they end in a line, "app.ts:12". */
const urlTransform = (url: string, key: string) => (key === "href" && readLink(url) ? url : defaultUrlTransform(url));

export default function Prose({ text }: { text: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={components} urlTransform={urlTransform}>
      {text}
    </Markdown>
  );
}

/** Never followed by the window itself, which would leave FlowADE. */
function Anchor({ href, title, children }: { href?: string; title?: string; children?: React.ReactNode }) {
  const projectId = useProjectId();
  const target = href ? readLink(href) : null;
  // A design's files go without their ending, as they do on the canvas.
  const design = target && "path" in target && shownPath(target.path) !== target.path;
  return (
    <a
      href={href}
      title={title}
      onClick={(event) => {
        event.preventDefault();
        if (href) void openLink(href, projectId);
      }}
    >
      {design && typeof children === "string" ? children.replace(/\.html\b/, "") : children}
    </a>
  );
}
