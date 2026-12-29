// Bundles the desktop app's own code (desktop/) into dist-desktop. Electron and node-pty
// stay outside the bundle: one is the app itself and the other has a native part. So does the speech engine.
import { chmodSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { speechModel } from "./speech-model";

const root = join(import.meta.dir, "..");
for (const entry of ["main", "preload", "speech-worker"]) {
  const built = await Bun.build({
    entrypoints: [join(root, "desktop", `${entry}.ts`)],
    outdir: join(root, "dist-desktop"),
    naming: "[name].cjs",
    target: "node",
    format: "cjs",
    external: ["electron", "node-pty", "sherpa-onnx-node"],
  });
  if (!built.success) throw new AggregateError(built.logs, `desktop/${entry}.ts didn't build`);
}

await speechModel();

// node-pty is published without the execute permission its helper needs on a Mac.
const prebuilds = join(root, "node_modules/node-pty/prebuilds");
for (const platform of readdirSync(prebuilds)) {
  const helper = join(prebuilds, platform, "spawn-helper");
  if (existsSync(helper)) chmodSync(helper, 0o755);
}
