// Speech to text: takes the microphone's sound to the desktop app, which turns it into text on
// this computer (desktop/speech.ts).
import { invoke, listen } from "./native";

/** What the model takes. */
const RATE = 16_000;
/** `sure` stays. `maybe` is the end of it, which may still change. */
export type Heard = { sure: string; maybe: string };
export type Dictation = {
  /** Stops listening, and gives everything that was said. */
  finish: () => Promise<string>;
  /** Stops listening, and forgets it. */
  drop: () => void;
};
type On = {
  heard: (words: Heard) => void;
  /** How loud it is, from 0 to 1, many times a second. */
  loud: (level: number) => void;
  /** It stopped by itself. */
  failed: (why: string) => void;
};

/** From about a quiet room to a voice close by. */
function loudness(sound: Float32Array): number {
  let sum = 0;
  for (const sample of sound) sum += sample * sample;
  const level = 10 * Math.log10(sum / sound.length + 1e-9);
  return Math.max(0, Math.min(1, (level + 48) / 30));
}

const why = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Starts to listen. "blocked" when FlowADE isn't allowed to use the microphone. */
export async function dictate(on: On): Promise<Dictation | "blocked"> {
  const started = await invoke<{ id: number } | { blocked: true }>("speech_start");
  if ("blocked" in started) return "blocked";
  const { id } = started;
  let mic: MediaStream | undefined;
  let audio: AudioContext | undefined;
  let over = false;
  const close = () => {
    over = true;
    unlisten();
    mic?.getTracks().forEach((track) => track.stop());
    void audio?.close().catch(() => {});
  };
  const drop = () => {
    if (over) return;
    close();
    void invoke("speech_drop", { id }).catch(() => {});
  };
  const fail = (error: string) => {
    if (over) return;
    drop();
    on.failed(error);
  };
  const unlisten = listen<{ id: number; words?: Heard; error?: string }>("speech", (message) => {
    if (message.id !== id) return;
    if (message.words) on.heard(message.words);
    else if (message.error) fail(message.error);
  });
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    mic.getTracks()[0]?.addEventListener("ended", () => fail("The microphone was disconnected"));
    audio = new AudioContext({ sampleRate: RATE });
    await audio.audioWorklet.addModule("/hear.js");
    const hear = new AudioWorkletNode(audio, "hear", { numberOfOutputs: 0, channelCount: 1, channelCountMode: "explicit" });
    hear.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      if (over) return;
      on.loud(loudness(data));
      invoke("speech_hear", { id, sound: data }).catch((error) => fail(why(error)));
    };
    audio.createMediaStreamSource(mic).connect(hear);
  } catch (error) {
    drop();
    const name = error instanceof DOMException ? error.name : "";
    if (name === "NotAllowedError") return "blocked";
    throw name === "NotFoundError" ? new Error("There is no microphone to listen with") : error;
  }
  return {
    finish: async () => {
      close();
      return invoke<string>("speech_finish", { id });
    },
    drop,
  };
}

export const openMicrophoneSettings = () => invoke("speech_settings");
