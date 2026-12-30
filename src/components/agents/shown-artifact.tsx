// An artifact the agent shows in its thread (design/components/Artifact.html). It is as tall as what is in it, and
// opens over the whole window. A change is asked for in the chat, like anything else.
import { useState } from "react";
import { Code2, Maximize2, MoreHorizontal } from "lucide-react";
import { isBuilt, type ItemOf } from "@shared/protocol";
import { ArtifactFrame, ArtifactHeader, FullView } from "@/components/artifact-frame";
import { Menu } from "@/components/menu";
import { toast } from "@/components/overlays";
import { useArtifact } from "@/lib/notes";
import { themeOf, useSetArtifactTheme, useThemes } from "@/lib/themes";
import { useThreadActions } from "@/lib/threads";

const BUTTON = "flex size-6 items-center justify-center rounded-xs text-ink-3 hover:bg-fill hover:text-ink";

export default function ShownArtifact({ item, threadId, running }: { item: ItemOf<"artifact">; threadId: string; running: boolean }) {
  const { data: artifact, isPending, isError, refetch } = useArtifact(item.artifactId);
  const themes = useThemes();
  const setTheme = useSetArtifactTheme();
  const { send } = useThreadActions(threadId);
  const [full, setFull] = useState(false);
  if (isPending) return <div className="h-40 animate-pulse rounded-card border border-line bg-fill" />;
  if (!artifact || !isBuilt(artifact))
    return (
      <p className="m-0 text-[12.5px] text-ink-3">
        “{item.title}” {isError ? "couldn't be loaded." : "isn't there any more."}{" "}
        {isError && <button type="button" className="underline" onClick={() => void refetch()}>Try again</button>}
      </p>
    );
  const theme = themeOf(themes.data, artifact.themeId);
  const pick = (themeId: string | null) => setTheme.mutate({ id: artifact.id, themeId }, { onError: (failure) => toast(failure.message) });
  const source = artifact.code ?? artifact.html ?? "";
  return (
    // The menu can be taller than the artifact, so only the frame is cut to the corners.
    <section aria-label={artifact.title} className="rounded-card border border-line bg-lifted">
      <ArtifactHeader icon={<Code2 size={14} strokeWidth={1.75} className="text-accent" />} title={artifact.title}>
        <button type="button" title="Open full size" aria-label="Open full size" onClick={() => setFull(true)} className={BUTTON}>
          <Maximize2 size={13} strokeWidth={1.75} />
        </button>
        <Menu
          align="right"
          width={200}
          entries={[
            { key: "copy", label: "Copy its code", onSelect: () => void navigator.clipboard.writeText(source).then(() => toast("Copied"), () => toast("It couldn't be copied")) },
            ...(artifact.js && themes.data
              ? [
                  { kind: "divider" as const },
                  { kind: "header" as const, label: "Theme" },
                  { key: "theme:default", label: "Default", hint: themeOf(themes.data, null)?.name, checked: !artifact.themeId, onSelect: () => pick(null) },
                  ...themes.data.themes.map((t) => ({ key: `theme:${t.id}`, label: t.name, checked: t.id === artifact.themeId, onSelect: () => pick(t.id) })),
                ]
              : []),
          ]}
          trigger={({ toggle }) => (
            <button type="button" title="More" aria-label="More" onClick={toggle} className={BUTTON}>
              <MoreHorizontal size={14} strokeWidth={1.75} />
            </button>
          )}
        />
      </ArtifactHeader>
      <div className="overflow-hidden rounded-b-card">
        <ArtifactFrame
          artifact={artifact}
          theme={theme}
          title={artifact.title}
          onFix={running ? undefined : (error) => void send.mutateAsync(`The artifact “${artifact.title}” (id ${artifact.id}) hits an error when it runs: ${error}\nFix it in place.`).catch((failure: unknown) => toast(failure instanceof Error ? failure.message : String(failure)))}
        />
      </div>
      {full && <FullView artifact={artifact} theme={theme} onClose={() => setFull(false)} />}
    </section>
  );
}
