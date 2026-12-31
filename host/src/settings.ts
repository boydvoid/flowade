// settings.json, in the folder with FlowADE's data: every setting, for the person to read and change in any
// editor. It is read again whenever it changes. While something in it is wrong, the last settings that
// worked stay, and nothing else writes over what the person was writing.
import { readFileSync, realpathSync, renameSync, watch, writeFileSync, type FSWatcher } from "node:fs";
import { join } from "node:path";
import type { SettingsState } from "../../shared/protocol";
import { readSettings, Settings, withCharacters, type SettingsPatch } from "../../shared/settings";

type Deps = {
  dir: string;
  /** The last settings that worked, kept beside the file for when it has a mistake as FlowADE starts. */
  good: { get: () => string | null; set: (text: string) => void };
  /** What was set before there was a file. */
  before: () => SettingsPatch;
};

export class SettingsFile {
  readonly path: string;
  private settings: Settings;
  private text = "";
  private error: string | null = null;
  private isNew = false;
  private watcher: FSWatcher | null = null;
  private changed: (state: SettingsState) => void = () => {};

  constructor(private deps: Deps) {
    this.path = join(deps.dir, "settings.json");
    const good = deps.good.get();
    this.settings = (good && readSettings(good).settings) || Settings.parse({});
    const text = this.onDisk();
    if (text !== null) this.take(text);
    else if (good === null) {
      // The window has some of them, and says so when it opens. Until then there is nothing to write.
      this.isNew = true;
      this.settings = this.with(deps.before());
      this.text = pretty(this.settings);
    } else {
      // It was deleted, which puts everything back to how FlowADE comes.
      this.settings = Settings.parse({});
      this.save(this.settings);
    }
  }

  get(): Settings {
    return this.settings;
  }

  state(): SettingsState {
    this.look();
    return { settings: this.settings, text: this.text, path: this.path, error: this.error, isNew: this.isNew };
  }

  set(patch: SettingsPatch): SettingsState {
    this.look();
    if (this.error) throw new Error(`There is a mistake in settings.json, so this can't be saved. ${this.error}`);
    this.save(this.with(patch));
    return this.tell();
  }

  write(text: string): SettingsState {
    const read = readSettings(text);
    if (!read.settings) throw new Error(read.error);
    this.put(text);
    this.take(text);
    return this.tell();
  }

  repair(): SettingsState {
    this.save(this.settings);
    return this.tell();
  }

  /** Its look goes along with a project's new name. `others` are the names the rest of the projects have. */
  renameProject(from: string, to: string, others: string[]) {
    const look = this.settings.projects[from];
    if (!look || from === to || this.error) return;
    this.set({ projects: { [to]: look, ...(others.includes(from) ? {} : { [from]: null }) } });
  }

  forgetProject(name: string, others: string[]) {
    if (this.settings.projects[name] && !others.includes(name) && !this.error) this.set({ projects: { [name]: null } });
  }

  /** Follows the file. The folder is watched, as most editors put a new file in the place of the old one. */
  follow(changed: (state: SettingsState) => void) {
    this.changed = changed;
    let due: ReturnType<typeof setTimeout> | undefined;
    this.watcher = watch(this.deps.dir, (_event, name) => {
      if (name !== "settings.json") return;
      clearTimeout(due);
      due = setTimeout(() => this.look() && this.tell(), 120);
    });
  }

  close() {
    this.watcher?.close();
    this.watcher = null;
  }

  private tell(): SettingsState {
    const state = { settings: this.settings, text: this.text, path: this.path, error: this.error, isNew: this.isNew };
    this.changed(state);
    return state;
  }

  /** Reads the file again when it isn't what was read last. True when it changed. */
  private look(): boolean {
    if (this.isNew) return false;
    const text = this.onDisk();
    if (text === this.text) return false;
    if (text === null) this.save(this.settings);
    else this.take(text);
    return true;
  }

  private take(text: string) {
    const { settings, error } = readSettings(text);
    this.text = text;
    this.error = error;
    this.isNew = false;
    if (!settings) return;
    this.settings = settings;
    this.deps.good.set(text);
  }

  private save(settings: Settings) {
    const text = pretty(settings);
    this.put(text);
    this.take(text);
  }

  /** In one step, so nobody ever reads half a file. */
  private put(text: string) {
    // It can be a link to a file kept elsewhere, such as with the rest of someone's dotfiles.
    let to = this.path;
    try {
      to = realpathSync(this.path);
    } catch {
      // There is none yet.
    }
    writeFileSync(`${to}.new`, text, { mode: 0o600 });
    renameSync(`${to}.new`, to);
  }

  private onDisk(): string | null {
    try {
      return readFileSync(this.path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  private with({ projects, characters, ...sections }: SettingsPatch): Settings {
    const next: Record<string, unknown> = { ...this.settings };
    for (const [name, patch] of Object.entries(sections)) if (patch) next[name] = { ...(next[name] as object), ...patch };
    if (characters) next.characters = withCharacters(this.settings.characters, characters);
    if (projects) {
      const looks = { ...this.settings.projects };
      for (const [name, look] of Object.entries(projects)) {
        if (look && Object.keys(look).length) looks[name] = look;
        else delete looks[name];
      }
      next.projects = looks;
    }
    return Settings.parse(next);
  }
}

const pretty = (settings: Settings) => `${JSON.stringify(settings, null, 2)}\n`;
