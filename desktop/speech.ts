// Speech to text for the message box. The sound comes from the window, and ./speech-worker.ts
// turns it into text on this computer. Nothing is sent anywhere or saved.
import { shell, systemPreferences, utilityProcess, type UtilityProcess } from "electron";
import type { Answered, Asked } from "./speech-worker";

/** The model takes about half a gigabyte of memory, so it goes when it isn't used for this long. */
const IDLE = 5 * 60_000;
type Waiting = { done: (text: string) => void; failed: (error: Error) => void };

export class Speech {
  private worker: UtilityProcess | null = null;
  private idle: NodeJS.Timeout | null = null;
  private last = 0;
  private waiting = new Map<number, Waiting>();

  constructor(private options: { worker: string; model: string; emit: (event: string, payload: unknown) => void }) {}

  /** Gets ready to listen. `blocked` when the person doesn't let FlowADE use the microphone. */
  async start(): Promise<{ id: number } | { blocked: true }> {
    if (process.platform === "darwin" && !(await systemPreferences.askForMediaAccess("microphone"))) return { blocked: true };
    const id = ++this.last;
    this.send({ type: "start", id });
    return { id };
  }

  hear(id: number, sound: Float32Array) {
    if (this.worker) this.send({ type: "hear", id, sound });
  }

  finish(id: number): Promise<string> {
    return new Promise((done, failed) => {
      if (!this.worker) return failed(new Error("Speech to text stopped. Try again."));
      this.waiting.set(id, { done, failed });
      this.send({ type: "finish", id });
    });
  }

  drop(id: number) {
    if (this.worker) this.send({ type: "drop", id });
  }

  async openSettings() {
    if (process.platform === "darwin") await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone");
    else if (process.platform === "win32") await shell.openExternal("ms-settings:privacy-microphone");
  }

  stop() {
    this.worker?.kill();
  }

  private send(message: Asked) {
    this.worker ??= this.open();
    this.worker.postMessage(message);
    if (this.idle) clearTimeout(this.idle);
    this.idle = setTimeout(() => this.stop(), IDLE);
  }

  private open(): UtilityProcess {
    const worker = utilityProcess.fork(this.options.worker, [this.options.model], { serviceName: "FlowADE Speech", stdio: "inherit" });
    worker.on("message", (message: Answered) => {
      const waiting = this.waiting.get(message.id);
      if (message.type === "words") return this.options.emit("speech", { id: message.id, words: message.words });
      this.waiting.delete(message.id);
      if (message.type === "done") waiting?.done(message.text);
      else if (waiting) waiting.failed(new Error(message.error));
      else this.options.emit("speech", { id: message.id, error: message.error });
    });
    worker.on("exit", (code) => {
      if (this.worker !== worker) return;
      this.worker = null;
      for (const { failed } of this.waiting.values()) failed(new Error("Speech to text stopped. Try again."));
      this.waiting.clear();
      if (code) this.options.emit("speech", { id: this.last, error: "Speech to text stopped. Try again." });
    });
    return worker;
  }
}
