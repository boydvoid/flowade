// The settings, as they are in settings.json (host/src/settings.ts). The file is what counts. Here is what it
// said last, kept for the window to be drawn right before the host has answered.
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SettingsState } from "@shared/protocol";
import { Settings, withCharacters, type ProjectLook, type SettingsPatch } from "@shared/settings";
import { hostCall } from "./host";
import { listen } from "./native";

type Held = {
  settings: Settings;
  /** The name of the project the person is in, whose look the window has. */
  at: string | null;
  /** The file itself, once it was read. */
  file: Omit<SettingsState, "settings"> | null;
};

const NAME = "flowade.settings";
const stored = (name: string): Record<string, unknown> => {
  try {
    const { state, ...plain } = JSON.parse(localStorage.getItem(name) ?? "{}") as { state?: Record<string, unknown> };
    return state ?? plain;
  } catch {
    return {};
  }
};

/** What was set before there was a file, when each thing was kept by itself. Null once it was carried over. */
function before(): SettingsPatch | null {
  if (typeof localStorage === "undefined" || localStorage.getItem(NAME)) return null;
  const look = stored("flowade.appearance");
  const editor = stored("flowade.editor");
  const diff = stored("flowade.diff");
  const links = stored("flowade.links");
  const known = (section: Record<string, unknown>) => Object.fromEntries(Object.entries(section).filter(([, value]) => value !== undefined && value !== null));
  return {
    appearance: known({ theme: look.theme, mode: look.appearance, agents: look.box }),
    editor: known({ wrapLines: editor.wrap, minimap: editor.map }),
    changes: known({ view: diff.view }),
    links: known({ openInFlowADE: links.inApp }),
  };
}

/** Settings with a change made to them, as the host makes it. */
export function changed(settings: Settings, { projects, characters, ...sections }: SettingsPatch): Settings {
  const next: Record<string, unknown> = { ...settings };
  for (const [name, patch] of Object.entries(sections)) if (patch) next[name] = { ...(next[name] as object), ...patch };
  if (characters) next.characters = withCharacters(settings.characters, characters);
  if (projects) {
    const looks = { ...settings.projects };
    for (const [name, look] of Object.entries(projects)) {
      if (look && Object.keys(look).length) looks[name] = look;
      else delete looks[name];
    }
    next.projects = looks;
  }
  const read = Settings.safeParse(next);
  return read.success ? read.data : settings;
}

export const useSettings = create<Held>()(
  persist((): Held => ({ settings: changed(Settings.parse({}), before() ?? {}), at: null, file: null }), {
    name: NAME,
    partialize: ({ settings, at }) => ({ settings, at }),
    merge: (saved, now) => {
      const { settings, at } = (saved ?? {}) as Partial<Held>;
      const read = Settings.safeParse(settings);
      return { ...now, at: at ?? null, ...(read.success && { settings: read.data }) };
    },
  }),
);

/** How many changes the host hasn't answered yet. What it says about earlier ones would undo them for a moment. */
let going = 0;
function take({ settings, ...file }: SettingsState) {
  useSettings.setState(going ? { file } : { settings, file });
}

/** Set by the window: how to say that something couldn't be saved. */
export const settingsTell = { problem: (_text: string) => {} };

/** Changes some settings, at once here and then in the file. */
export async function changeSettings(patch: SettingsPatch): Promise<void> {
  useSettings.setState({ settings: changed(useSettings.getState().settings, patch) });
  going++;
  let state: SettingsState | null = null;
  try {
    state = await hostCall("settings.set", patch);
  } catch (failure) {
    settingsTell.problem(failure instanceof Error ? failure.message : String(failure));
    state = await hostCall("settings.get", {}).catch(() => null);
  } finally {
    going--;
  }
  if (state) take(state);
}

/** Changes how one project looks. What is undefined goes back to what every project has. */
export function changeLook(project: string, patch: Partial<ProjectLook>) {
  const look: Record<string, unknown> = { ...useSettings.getState().settings.projects[project], ...patch };
  for (const key of Object.keys(look)) if (look[key] === undefined) delete look[key];
  return changeSettings({ projects: { [project]: Object.keys(look).length ? look : null } });
}

/** Saves the text of the file. Throws what is wrong with it. */
export async function writeSettings(text: string) {
  take(await hostCall("settings.write", { text }));
}

/** Puts the last settings that worked back in the file. */
export async function repairSettings() {
  take(await hostCall("settings.repair", {}));
}

let carried = false;
async function read() {
  const state = await hostCall("settings.get", {});
  if (state.isNew && !carried) {
    carried = true;
    // As this window has them, which is what was set before there was a file. The host has the rest.
    const { appearance, editor, changes, links } = useSettings.getState().settings;
    return changeSettings({ appearance, editor, changes, links });
  }
  take(state);
}

/** Follows the file. Mounted once, at the root. */
export function useSettingsFile() {
  const client = useQueryClient();
  useEffect(() => {
    const look = () => void read().catch(() => {});
    look();
    const stop = listen<{ method: string; params: unknown }>("host:event", ({ method, params }) => {
      if (method !== "settings.changed") return;
      take(params as SettingsState);
      // These have lists of their own, which go by the file too.
      void client.invalidateQueries({ queryKey: ["external"] });
      void client.invalidateQueries({ queryKey: ["artifactThemes"] });
    });
    window.addEventListener("focus", look);
    return () => {
      stop();
      window.removeEventListener("focus", look);
    };
  }, [client]);
}
