// Runs the speech model, in a process of its own so that nothing else waits for it. Started by
// ./speech.ts with the model's folder. Sound comes in and text goes out; neither is kept.
import { join } from "node:path";
import { Listening, RATE, type Words } from "./listening";

export type Asked = { type: "start"; id: number } | { type: "hear"; id: number; sound: Float32Array } | { type: "finish" | "drop"; id: number };
export type Answered = { type: "words"; id: number; words: Words } | { type: "done"; id: number; text: string } | { type: "failed"; id: number; error: string };

type Stream = { acceptWaveform: (wave: { sampleRate: number; samples: Float32Array }) => void };
type Sherpa = {
  OfflineRecognizer: new (config: object) => { createStream: () => Stream; decode: (stream: Stream) => void; getResult: (stream: Stream) => { text: string } };
  Vad: new (config: object, seconds: number) => { acceptWaveform: (samples: Float32Array) => void; isDetected: () => boolean; isEmpty: () => boolean; pop: () => void; reset: () => void };
};

export function speechTools(folder: string) {
  const sherpa = require("sherpa-onnx-node") as Sherpa;
  const recognizer = new sherpa.OfflineRecognizer({
    modelConfig: {
      moonshine: { encoder: join(folder, "encoder_model.ort"), mergedDecoder: join(folder, "decoder_model_merged.ort") },
      tokens: join(folder, "tokens.txt"),
      numThreads: 4,
      provider: "cpu",
    },
  });
  const vad = new sherpa.Vad(
    { sileroVad: { model: join(folder, "silero_vad.onnx"), threshold: 0.5, minSpeechDuration: 0.15, minSilenceDuration: 0.6, maxSpeechDuration: 60, windowSize: 512 }, sampleRate: RATE, numThreads: 1 },
    70,
  );
  return {
    reset: () => vad.reset(),
    speaking: (step: Float32Array) => {
      vad.acceptWaveform(step);
      // It also collects the speech itself, which Listening does.
      while (!vad.isEmpty()) vad.pop();
      return vad.isDetected();
    },
    write: (speech: Float32Array) => {
      const stream = recognizer.createStream();
      // Cut off in the middle of a word, the model says the last ones over and over. A silence after it prevents that.
      const calm = new Float32Array(speech.length + RATE / 2);
      calm.set(speech);
      stream.acceptWaveform({ sampleRate: RATE, samples: calm });
      recognizer.decode(stream);
      return recognizer.getResult(stream).text;
    },
  };
}

const port = process.parentPort;
if (port) {
  let tools: ReturnType<typeof speechTools> | null = null;
  let now: { id: number; listening: Listening } | null = null;
  const answer = (message: Answered) => port.postMessage(message);
  port.on("message", ({ data }: { data: Asked }) => {
    const { id } = data;
    try {
      if (data.type === "start") {
        tools ??= speechTools(process.argv[2]!);
        tools.reset();
        now = { id, listening: new Listening({ ...tools, onWords: (words) => answer({ type: "words", id, words }) }) };
      } else if (now?.id !== id) return;
      else if (data.type === "hear") now.listening.hear(data.sound);
      else {
        if (data.type === "finish") answer({ type: "done", id, text: now.listening.finish() });
        now = null;
      }
    } catch (error) {
      now = null;
      answer({ type: "failed", id, error: error instanceof Error ? error.message : String(error) });
    }
  });
}
