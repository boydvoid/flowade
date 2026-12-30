// The code and the designs of the same changes, apart (design/components/BothChanges.html and ChangeKinds.html).
// They share a branch and a pull request, and never a list. Without any designs it is the diff editor as it is.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Code, Component, FileText, Frame, Palette, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui";
import { countOf, designGroups, designName, firstKind, kindOf, KINDS, ofKind, type DesignName, type Kind } from "@/lib/design-changes";
import { useCanvases } from "@/lib/designs";
import { usePanels } from "@/lib/panels";
import { changeSettings, useSettings } from "@/lib/settings";
import type { ChangedFile, ChangesAt, More, ShotsOf } from "@shared/protocol";
import { Nothing, Segments } from "./parts";
import { usePictures } from "./pictures";
import { Review, type ReviewProps } from "./review";

const NAMES: Record<Kind, [string, LucideIcon]> = { code: ["Code", Code], design: ["Design", Frame] };
const ICONS: Record<DesignName["is"], LucideIcon> = { page: Frame, component: Component, style: Palette, file: FileText };

/** Which of the two is looked at. It stays where the person put it, and goes to a file that was asked for. */
export function useKind(files: ChangedFile[], start: string | null = null) {
  const [chosen, setKind] = useState<Kind | null>(null);
  const both = files.some((file) => file.design !== null);
  const kind = both ? (chosen ?? firstKind(files)) : "code";
  // So it doesn't move when an agent changes the first file of the other kind.
  useEffect(() => {
    if (files.length && (!chosen || (chosen === "design" && !both))) setKind(kind);
  }, [files, chosen, both, kind]);
  const began = useRef<string | null>(null);
  useEffect(() => {
    const file = start && began.current !== start && files.find((one) => one.path === start);
    if (!file) return;
    began.current = start;
    setKind(kindOf(file));
  }, [start, files]);
  return { both, kind, setKind };
}

type Props = Omit<ReviewProps, "more" | "switcher" | "naming"> & {
  more: More;
  at: ChangesAt;
  /** Which changes they are, for pictures of the designs. */
  of: ShotsOf;
  kinds: ReturnType<typeof useKind>;
  /** The code was just committed, for when only designs are left. */
  done?: boolean;
};

export function KindsReview({ files, more, kinds: { both, kind, setKind }, groups, done, menu, at, of, ...review }: Props) {
  const project = usePanels((s) => s.project);
  const open = usePanels((s) => s.open);
  const all = useCanvases().data;
  const canvases = useMemo(() => (all ?? []).filter((canvas) => canvas.projectId === project), [all, project]);
  const mine = useMemo(() => (both ? ofKind(files, kind) : files), [both, files, kind]);
  const listed = useMemo(() => (kind === "design" ? designGroups(mine, canvases) : groups?.map((group) => ({ ...group, files: ofKind(group.files, "code") }))), [kind, mine, canvases, groups]);
  const view = useSettings((s) => s.settings.changes.designs);
  const { picture, pagesOf } = usePictures({ at, of, files, canvases, view, on: kind === "design" });
  if (!both) return <Review {...{ files, groups, menu }} more={more.code} {...review} />;

  const switcher = (
    <Segments
      fill
      label="What changed"
      value={kind}
      onChange={setKind}
      options={KINDS.map((one) => {
        const [name, Icon] = NAMES[one];
        return [one, <span key={one} className="flex items-center gap-1.5"><Icon size={13} strokeWidth={1.75} />{name}<small className="text-[1em] font-normal text-ink-2 tabular-nums">{countOf(files, more, one) || ""}</small></span>];
      })}
    />
  );
  if (!mine.length) {
    // Only the code can be: without designs there is nothing to choose between.
    const left = countOf(files, more, "design");
    const what = left === 1 ? "1 design change" : `${left} design changes`;
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-lifted">
        <div className="w-[206px] p-2">{switcher}</div>
        <Nothing icon={done ? Check : undefined} title={done ? "The code is committed" : "No code has changed"} detail={done ? `${what} ${left === 1 ? "isn't" : "aren't"} yet.` : `Only designs did: ${what}.`}>
          <Button onClick={() => setKind("design")}>Go to the designs</Button>
        </Nothing>
      </div>
    );
  }
  return (
    <Review
      key={kind}
      files={mine}
      more={more[kind]}
      groups={listed}
      switcher={switcher}
      pictures={kind === "design" ? { view, onView: (designs) => void changeSettings({ changes: { designs } }), of: picture } : undefined}
      naming={kind === "code" ? undefined : (file) => {
        const { name, group, is } = designName(file.design!, canvases);
        const pages = is === "component" ? pagesOf(file) : null;
        return { name, uses: pages?.length ? (pages.length === 1 ? "1 page" : `${pages.length} pages`) : undefined, icon: ICONS[is], of: is === "component" ? "component" : is === "page" || (is === "file" && group !== "Other files") ? `in ${group}` : "" };
      }}
      menu={menu && ((file) => {
        const canvas = file.design !== null && file.status !== "deleted" ? designName(file.design, canvases) : null;
        return [canvas?.canvas && { label: "Show in Design", icon: Frame, onSelect: () => open({ kind: "canvas", id: canvas.canvas!.id, ...(canvas.is === "component" && { component: `${canvas.name}.html` }) }) }, ...menu(file)];
      })}
      {...review}
    />
  );
}
