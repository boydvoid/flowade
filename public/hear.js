// Runs where the browser handles sound, and passes on what the microphone hears, 50 ms at a time (src/lib/speech.ts).
const SIZE = 800;

registerProcessor(
  "hear",
  class extends AudioWorkletProcessor {
    sound = new Float32Array(SIZE);
    at = 0;

    process([input]) {
      for (const sample of input[0] ?? []) {
        this.sound[this.at++] = sample;
        if (this.at < SIZE) continue;
        this.port.postMessage(this.sound, [this.sound.buffer]);
        this.sound = new Float32Array(SIZE);
        this.at = 0;
      }
      return true;
    }
  },
);
