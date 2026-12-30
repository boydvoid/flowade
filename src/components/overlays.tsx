// What menus open on top of the window: a confirm sheet, the project sheet, and short
// toasts such as "Copied" or "Deleted · Undo". Mounted once, at the root.
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { create } from "zustand";
import type { DesignFolder, Project } from "@shared/protocol";
import { ConfirmSheet } from "@/components/ui";
import { NewDesignSheet } from "@/components/design/design-index";
import { ProjectSheet } from "@/components/projects";
import { MakeProjectSheet, type MakeProject } from "@/components/add-project";
import { ease, spring } from "@/lib/motion";

type Confirm = {
  title: string;
  detail: string;
  confirmLabel: string;
  run: () => Promise<unknown>;
  /** Nothing is lost by it, so its button isn't red. */
  safe?: boolean;
  /** A second way to go on, such as "Don't save". */
  other?: { label: string; run: () => Promise<unknown> };
  /** Once either has been done. */
  done?: () => void;
  cancelled?: () => void;
};
type Toast = {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
};

const TOAST_MS = 5000;
let nextToast = 1;
let nextConfirm = 1;

export const useOverlays = create<{
  confirm: (Confirm & { id: number }) | null;
  project: Project | null;
  /** The project a new design is being made in. */
  design: { projectId: string; folder?: DesignFolder } | null;
  /** A project being cloned or started. */
  make: MakeProject | null;
  toasts: Toast[];
  /** An image open full size, as a data URL, or a video that plays. */
  image: { src: string; video: boolean } | null;
}>(() => ({ confirm: null, project: null, design: null, make: null, toasts: [], image: null }));

/** Opens an image or a video full size over the window. Esc or a click beside it closes it, and so does one on an image. */
export function viewImage(src: string, video = false) {
  useOverlays.setState({ image: { src, video } });
}

/** Asks before something that can't be undone. */
export function askConfirm(confirm: Confirm) {
  useOverlays.setState({ confirm: { ...confirm, id: nextConfirm++ } });
}

/** Opens the project sheet for one project. */
export function editProject(project: Project) {
  useOverlays.setState({ project });
}

/** Opens the new design sheet for a project, for a design in `folder` when given. */
export function newDesign(projectId: string, folder?: DesignFolder) {
  useOverlays.setState({ design: { projectId, folder } });
}

/** A line at the bottom of the window for five seconds, with an optional action such as Undo. */
export function toast(text: string, action?: Toast["action"]) {
  const id = nextToast++;
  useOverlays.setState((s) => ({
    toasts: [...s.toasts.slice(-2), { id, text, action }],
  }));
}

function dismiss(id: number) {
  useOverlays.setState((s) => ({
    toasts: s.toasts.filter((t) => t.id !== id),
  }));
}

export function Overlays() {
  const confirm = useOverlays((s) => s.confirm);
  const project = useOverlays((s) => s.project);
  const design = useOverlays((s) => s.design);
  const make = useOverlays((s) => s.make);
  const toasts = useOverlays((s) => s.toasts);
  const image = useOverlays((s) => s.image);
  useEffect(() => {
    if (!image) return;
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && useOverlays.setState({ image: null });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [image]);
  return (
    <>
      <AnimatePresence>
        {image && (
          <motion.div
            key="image"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={ease}
            onClick={() => useOverlays.setState({ image: null })}
            className={`fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-10 ${image.video ? "" : "cursor-zoom-out"}`}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={spring}
              className="flex max-h-full max-w-full items-center justify-center"
            >
              {image.video ? (
                <video src={image.src} controls autoPlay onClick={(event) => event.stopPropagation()} className="max-h-[calc(100vh-80px)] max-w-full rounded-card shadow-sheet outline-none" />
              ) : (
                <img src={image.src} alt="" className="max-h-[calc(100vh-80px)] max-w-full rounded-card object-contain shadow-sheet" />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {confirm && (
          <ConfirmSheet
            key={confirm.id}
            title={confirm.title}
            detail={confirm.detail}
            confirmLabel={confirm.confirmLabel}
            onConfirm={confirm.run}
            safe={confirm.safe}
            other={confirm.other}
            onClose={(went) => {
              useOverlays.setState({ confirm: null });
              if (went) confirm.done?.();
              else confirm.cancelled?.();
            }}
          />
        )}
      </AnimatePresence>
      {project && (
        <ProjectSheet
          project={project}
          suggestedColor={project.color}
          onClose={() => useOverlays.setState({ project: null })}
        />
      )}
      {design && <NewDesignSheet {...design} onClose={() => useOverlays.setState({ design: null })} />}
      {make && <MakeProjectSheet {...make} onClose={() => useOverlays.setState({ make: null })} />}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <ToastView key={t.id} toast={t} />
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}

function ToastView({ toast: t }: { toast: Toast }) {
  useEffect(() => {
    const timer = setTimeout(() => dismiss(t.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [t.id]);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98, transition: ease }}
      transition={spring}
      role="status"
      className="pointer-events-auto flex min-h-9 items-center gap-3 rounded-control bg-ink pr-1.5 pl-3.5 text-[12.5px] text-surface shadow-sheet"
    >
      <span className="line-clamp-3 max-w-[360px] py-2 leading-[1.5] wrap-anywhere">{t.text}</span>
      {t.action ? (
        <button
          type="button"
          onClick={() => {
            t.action!.run();
            dismiss(t.id);
          }}
          className="h-6 rounded-xs px-2 font-medium text-surface transition-colors hover:bg-white/15"
        >
          {t.action.label}
        </button>
      ) : (
        <span className="w-1.5" />
      )}
    </motion.div>
  );
}
