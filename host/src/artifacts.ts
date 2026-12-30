// Artifacts: small apps an agent writes for a note. Asking for one starts a FlowADE
// thread, linked to the note, whose prompt says what to build and how to save it; the
// agent saves the app with the save_artifact tool (see external.ts). Asking for a
// change sends it to the same thread, so the agent keeps what it learned.
// An agent can also show one in its own thread, whenever a picture says it better, with
// show_artifact. That one has no note and goes with the thread.
import type { Artifact, ExternalSettings, Note, Thread } from "../../shared/protocol";
import type { ArtifactTheme } from "../../shared/themes";
import { compileArtifact, KIT_VERSION, kitGuide } from "./kit";
import type { Store } from "./store";
import type { Engine } from "./threads";

export type ArtifactsDeps = {
  store: Store;
  engine: Pick<Engine, "create" | "send">;
  external: () => ExternalSettings;
  /** The provider a new artifact uses when the editor doesn't pick one. */
  defaultProvider: () => Promise<string | null>;
  changed: (artifact: Artifact, deleted: boolean) => void;
};

const short = (text: string, max = 60) => {
  const line = text.trim().split("\n")[0]!.trim();
  return line.length <= max ? line : `${line.slice(0, max - 1).trimEnd()}…`;
};

/** What the agent is told when it builds a new artifact. */
export function buildPrompt(note: Note, artifact: Artifact, request: string, theme: ArtifactTheme): string {
  const current = artifact.code ?? artifact.html;
  return [
    `You're building an artifact for the FlowADE note “${note.title}”. An artifact is a small, self-contained web app shown inside the note: a live view, a chart or a tool.`,
    "",
    "What the person asked for:",
    request.trim(),
    "",
    "The note, in Markdown:",
    "<note>",
    note.body,
    "</note>",
    "",
    "Read files in this project if the artifact needs real data, but don't change the project's code unless the request asks for it.",
    "",
    `When it's ready, save it with FlowADE's save_artifact tool, using id "${artifact.id}", a short title, and the whole app as \`code\`. If it doesn't compile, the tool says why and you can fix it and save again. It runs in a sandboxed frame with no network access, so embed any data it needs. Keep it compact (about 240 to 560 pixels tall). It must fit any width from 320 to 900 pixels without scrolling sideways, so let long text and tables wrap. You can save again as you improve it, and the note shows the newest version.`,
    "",
    kitGuide(),
    ...styleNotes(theme),
    ...(current
      ? ["", "Its current version, to start from:", artifact.code ? "```tsx" : "```html", current, "```"]
      : []),
  ].join("\n");
}

/** The person's own words about how artifacts in a theme should look. */
function styleNotes(theme: ArtifactTheme): string[] {
  return theme.guidance.trim() ? ["", `How the person wants it to look (their “${theme.name}” theme):`, theme.guidance.trim()] : [];
}

/** How to write an artifact to show in a thread, for the agent that is about to. */
export function threadGuide(theme: ArtifactTheme): string {
  return [
    "An artifact is a small, self-contained web app, shown in the thread where you call show_artifact. It runs in a sandboxed frame with no network access and can't read files, so put the real data it shows in the code. It is as wide as the chat, 320 to 640 pixels, and can be opened over the whole window: let it fit any width without scrolling sideways. It grows with its content up to 900 pixels tall, so keep it compact. The title is over it already.",
    "",
    kitGuide(),
    ...styleNotes(theme),
  ].join("\n");
}

/** What the agent is told when the person asks for a change. */
export function changePrompt(artifact: Artifact, request: string, theme: ArtifactTheme): string {
  return [
    `Change the artifact “${artifact.title}” (id "${artifact.id}"): ${request.trim()}`,
    "",
    // One made before the kit moves to it with its next change.
    ...(artifact.html ? ["Rebuild it with FlowADE's component kit while you're at it.", "", kitGuide(), ""] : []),
    "Save the new version with save_artifact.",
    ...styleNotes(theme),
  ].join("\n");
}

export class Artifacts {
  constructor(private deps: ArtifactsDeps) {}

  async ask(params: {
    id: string;
    noteId: string;
    prompt: string;
    providerId?: string;
    model?: string | null;
    projectId?: string;
  }): Promise<{ artifact: Artifact; thread: Thread }> {
    const { store, engine } = this.deps;
    const rights = this.deps.external();
    if (!rights.enabled || !rights.write) {
      throw new Error("Agents save artifacts through External access. Turn it on, with Write, in Settings → External access.");
    }
    const note = store.note(params.noteId);
    if (!note) throw new Error("That note doesn't exist");

    const existing = store.artifact(params.id);
    if (existing && existing.noteId !== note.id) throw new Error("That artifact belongs to another note");
    const live = existing?.threadId ? store.thread(existing.threadId) : null;
    if (existing && live) {
      const artifact = store.updateArtifact(existing.id, { prompt: params.prompt.trim() });
      await engine.send(live.id, changePrompt(artifact, params.prompt, store.themeFor(artifact.themeId)));
      this.deps.changed(artifact, false);
      return { artifact, thread: store.thread(live.id)! };
    }

    const projectId = note.projectId ?? params.projectId;
    if (!projectId || !store.project(projectId)) {
      throw new Error("Pick a project for the agent to work in. This note doesn't have one.");
    }
    const providerId = params.providerId ?? (await this.deps.defaultProvider());
    if (!providerId) throw new Error("Connect Claude Code or Codex in Settings → Providers to build artifacts.");

    let artifact =
      existing ?? store.createArtifact({ id: params.id, noteId: note.id, title: "New artifact", prompt: params.prompt.trim() });
    const thread = await engine.create({
      projectId,
      prompt: buildPrompt(note, artifact, params.prompt, store.themeFor(artifact.themeId)),
      providerId,
      model: params.model ?? null,
      mode: "canEdit",
      branch: { kind: "current" },
      title: `Artifact: ${short(params.prompt)}`,
    });
    artifact = store.updateArtifact(artifact.id, { threadId: thread.id, prompt: params.prompt.trim() });
    store.addLink(thread.id, { kind: "note", id: note.id });
    this.deps.changed(artifact, false);
    return { artifact, thread };
  }

  /** A note's artifacts, compiled again first when the kit has changed since. */
  async list(noteId: string): Promise<Artifact[]> {
    const { store } = this.deps;
    for (const { id, code } of store.staleArtifacts(noteId, KIT_VERSION)) {
      await this.compileAgain(id, code);
    }
    return store.artifacts(noteId);
  }

  /** One artifact, compiled again first when the kit has changed since. */
  async get(id: string): Promise<Artifact | null> {
    const { store } = this.deps;
    const code = store.staleArtifact(id, KIT_VERSION);
    if (code !== null) await this.compileAgain(id, code);
    return store.artifact(id);
  }

  private async compileAgain(id: string, code: string) {
    try {
      this.deps.store.recompiled(id, { ...(await compileArtifact(code)), kit: KIT_VERSION });
    } catch {
      // Something it used has left the kit. Its last build may still run, and asking for a change fixes it.
    }
  }

  setTheme(id: string, themeId: string | null): Artifact {
    const artifact = this.deps.store.setArtifactTheme(id, themeId);
    this.deps.changed(artifact, false);
    return artifact;
  }

  delete(id: string) {
    const artifact = this.deps.store.artifact(id);
    if (!artifact) return;
    this.deps.store.deleteArtifact(id);
    this.deps.changed(artifact, true);
  }
}
