// The model that turns speech into text, which goes in the app. It is fetched once, checked, and
// kept in dist-desktop/speech. To use another, change this and the recognizer in desktop/speech-worker.ts.
import { cpSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";

const RELEASE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models";
const PARTS = [
  // Moonshine base, English. MIT licensed.
  { name: "sherpa-onnx-moonshine-base-en-quantized-2026-02-27.tar.bz2", sha256: "43232c1d13013d37317163baec3135bd771a186a4356f28c889bab453bb0e891" },
  // Silero VAD, which tells speech from silence. MIT licensed.
  { name: "silero_vad.onnx", sha256: "9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6" },
];
export const SPEECH_FILES = ["encoder_model.ort", "decoder_model_merged.ort", "tokens.txt", "silero_vad.onnx", "LICENSE"];

/** Makes sure the model is there, and returns its folder. */
export async function speechModel(): Promise<string> {
  const out = join(import.meta.dir, "../dist-desktop/speech");
  if (SPEECH_FILES.every((file) => existsSync(join(out, file)))) return out;
  console.log("Fetching the speech model (107 MB)…");
  const work = `${out}.part`;
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  for (const { name, sha256 } of PARTS) {
    const reply = await fetch(`${RELEASE}/${name}`);
    if (!reply.ok) throw new Error(`Couldn't fetch ${name}: ${reply.status}`);
    const bytes = await reply.arrayBuffer();
    if (new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !== sha256) throw new Error(`${name} isn't the file it should be`);
    await Bun.write(join(work, name), bytes);
    if (!name.endsWith(".tar.bz2")) continue;
    const tar = Bun.spawn(["tar", "xjf", name], { cwd: work, stderr: "inherit" });
    if ((await tar.exited) !== 0) throw new Error(`Couldn't unpack ${name}`);
    cpSync(join(work, name.replace(/\.tar\.bz2$/, "")), work, { recursive: true });
  }
  const ready = `${out}.ready`;
  rmSync(ready, { recursive: true, force: true });
  mkdirSync(ready);
  for (const file of SPEECH_FILES) cpSync(join(work, file), join(ready, file));
  rmSync(out, { recursive: true, force: true });
  renameSync(ready, out);
  rmSync(work, { recursive: true, force: true });
  return out;
}

if (import.meta.main) console.log(await speechModel());
