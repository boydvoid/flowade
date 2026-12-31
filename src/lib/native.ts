// The UI's side of the desktop app (desktop/). Everything the window can't do by itself
// goes through here: calls, events, file dialogs and opening links outside FlowADE.
import type { Bridge } from "../../desktop/preload";

const bridge = () => {
  const found = (globalThis as { flowade?: Bridge }).flowade;
  if (!found) throw new Error("This only works in the FlowADE app");
  return found;
};

/** Calls the desktop app. What goes wrong is thrown as an error whose message is for the person. */
export async function invoke<T = void>(command: string, args: Record<string, unknown> = {}): Promise<T> {
  const sent = Object.fromEntries(Object.entries(args).map(([key, value]) => [key, value instanceof Channel ? value.id : value]));
  const reply = await bridge().invoke(command, sent);
  if (!reply.ok) throw new Error(reply.error);
  return reply.value as T;
}

export function listen<T>(event: string, handler: (payload: T) => void): () => void {
  return bridge().on(event, (payload) => handler(payload as T));
}

/** Carries what one call sends back over time, in order. Passed to `invoke` as an argument. */
export class Channel<T> {
  readonly id = crypto.randomUUID();
  /** Stops listening. */
  readonly close: () => void;

  constructor(onMessage: (message: T) => void) {
    this.close = listen(`channel:${this.id}`, onMessage);
  }
}

/** The Chromium the app runs on. */
export const chromiumVersion = () => bridge().chromium;

/** Opens a link in the person's browser, or their mail app. */
export const openUrl = (url: string) => invoke("open_url", { url });

type Picker = { title?: string; filters?: { name: string; extensions: string[] }[] };
export function openDialog(options: Picker & { multiple: true }): Promise<string[] | null>;
export function openDialog(options: Picker & { directory: true }): Promise<string | null>;
export function openDialog(options: Picker & { multiple?: boolean; directory?: boolean }) {
  return invoke<string | string[] | null>("open_dialog", options);
}

/** Where a file dragged into the window is on disk. */
export const pathOf = (file: File) => bridge().pathOf(file);
