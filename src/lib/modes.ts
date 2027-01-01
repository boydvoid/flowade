// The modes of a project (design/components/ModesWindow.html): its thread, and one place at a time for its board,
// designs, code, changes, notes, documents, web pages and terminals. What each shows is in ./panels, and which one it is in ./places.
import { useEffect, useMemo } from "react";
import { create } from "zustand";
import type { Project } from "@shared/protocol";
import { useDescribe } from "@/components/panels/describe";
import { useAtWork } from "./at-work";
import { onBoardChange } from "./board-events";
import { useCanvases } from "./designs";
import { documentInSight, onDocumentChange, useDocuments } from "./documents";
import { useNotes } from "./notes";
import { asks, usePanels, type PanelContent } from "./panels";
import { placesOn, usePlaces, usePlacesOn, type Piece, type Tool } from "./places";
import { focusShell } from "./terminal-sessions";
import { useTerminals } from "./terminals";
import { useProjects, useThreads } from "./threads";
import { useSettings } from "./settings";
import { useWindow } from "./window";

export type Mode = "thread" | Piece;

/** The modes of the project the person is in, from left to right. */
export function useModes(): Mode[] {
  const pieces = usePlacesOn();
  return useMemo(() => ["thread", ...pieces], [pieces]);
}
export const modesNow = (): Mode[] => ["thread", ...placesOn(usePlaces.getState())];

/** The one on the screen. Null while that has Settings or the like. */
export const useMode = (): Mode | null => usePlaces((s) => (s.page ? null : (s.at ?? "thread")));

/** Goes to a mode, and adds it to the project when it isn't there. */
export function goMode(mode: Mode) {
  if (mode === "thread") {
    usePlaces.setState({ page: false, at: null });
    typeInBox();
    return;
  }
  // The keyboard leaves the mode that was there, and what was typed in the box stays.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (mode !== "terminal") usePanels.getState().fill(mode);
  else if (!useTerminals.getState().tabs.length) useTerminals.getState().add();
  usePlaces.getState().go(mode);
  if (mode === "terminal") focusShell();
}

/** Goes to the mode beside this one. */
export function stepMode(by: -1 | 1) {
  const { at, page } = usePlaces.getState();
  if (page) return;
  const all = modesNow();
  const next = all[all.indexOf(at ?? "thread") + by];
  if (next) goMode(next);
}

/** Puts the keyboard in the box, in whichever mode. One that was put away comes back. */
export function focusBox() {
  const { at, page } = usePlaces.getState();
  // The thread always has its box, so there it says nothing about the others.
  if (at && !page) useWindow.getState().setBox(true);
  typeInBox();
}
function typeInBox() {
  requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>("[data-modes-box] [data-composer] textarea")?.focus({ preventScroll: true }));
}

/** Goes to a project, as it was left. */
export function enterProject(id: string) {
  usePlaces.setState({ page: false });
  usePanels.getState().setProject(id);
}

/** Which project things are of, from what is loaded. */
const projectOfRoot = (root: string, projects: Project[]) => projects.find((p) => p.folders.includes(root))?.id ?? null;

/** Keeps what `asks.project` says up to date, and puts what is open in the project it is of. Mounted once. */
export function useOwners() {
  const describe = useDescribe();
  const projects = useProjects();
  const threads = useThreads();
  const notes = useNotes();
  const documents = useDocuments();
  const canvases = useCanvases();
  asks.project = (content: PanelContent) => {
    const id = describe({ key: "", content, pane: "" }).projectId ?? (content.kind === "changes" && content.root ? projectOfRoot(content.root, projects.data ?? []) : null);
    return projects.data?.some((p) => p.id === id) ? id : null;
  };
  const project = usePanels((s) => s.project);
  const ready = projects.isSuccess && threads.isSuccess && notes.isSuccess && documents.isSuccess && canvases.isSuccess && project !== null;
  useEffect(() => {
    if (ready) usePanels.getState().sort();
  }, [ready]);
  // The look goes by the project's name, as that is what the file has.
  const name = projects.data?.find((p) => p.id === project)?.name;
  useEffect(() => {
    if (name !== undefined) useSettings.setState({ at: name });
  }, [name]);
}

/** Where an agent did something the person hasn't seen, by project. */
export const useNews = create<Record<string, Piece[]>>(() => ({}));

/** What only looks at something is no news. */
const MAKES = /^(draw|layout|paint|run|web)$/;

/** Follows the agents. Mounted once. */
export function useFollowNews() {
  useEffect(() => {
    const seen = () => {
      const { at, page } = usePlaces.getState();
      const { project } = usePanels.getState();
      const news = project ? useNews.getState()[project] : undefined;
      if (project && at && !page && news?.includes(at)) useNews.setState({ [project]: news.filter((one) => one !== at) });
    };
    const look = () => {
      const { at, page, on } = usePlaces.getState();
      const { project, rooms } = usePanels.getState();
      for (const [id, work] of Object.entries(useAtWork.getState().byThread)) {
        const owner = asks.project({ kind: "thread", id });
        if (!owner || !work.at || !MAKES.test(work.is)) continue;
        const here = owner === project;
        const shows = here ? on : rooms[owner]?.on;
        // A command runs in a shell of its own, so the terminals have nothing new.
        if (work.at === "terminal" || (shows && !shows.includes(work.at)) || (here && at === work.at && !page)) continue;
        const known = useNews.getState()[owner] ?? [];
        if (!known.includes(work.at)) useNews.setState({ [owner]: [...known, work.at] });
      }
    };
    // What an agent did in a mode of a project, unless that is on the screen or the project doesn't have it.
    const tell = (projectId: string, mode: Tool) => {
      const { at, page, on } = usePlaces.getState();
      const { project, rooms } = usePanels.getState();
      const here = projectId === project;
      const shows = here ? on : rooms[projectId]?.on;
      if ((shows && !shows.includes(mode)) || (here && at === mode && !page)) return;
      const known = useNews.getState()[projectId] ?? [];
      if (!known.includes(mode)) useNews.setState({ [projectId]: [...known, mode] });
    };
    const stops = [
      onBoardChange((projectId, by) => by.startsWith("agent:") && tell(projectId, "board")),
      // One that is beside the thread has been seen.
      onDocumentChange(({ projectId, id }) => documentInSight()?.id !== id && tell(projectId, "documents")),
      useAtWork.subscribe(look),
      usePlaces.subscribe(seen),
      usePanels.subscribe((now, before) => now.project !== before.project && seen()),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);
}
