// Runs desktop/*.check.ts in the Node inside Electron, as the app itself runs them.
import { join } from "node:path";
import { Glob } from "bun";

const root = join(import.meta.dir, "..");
await import("./build-desktop");
const outdir = join(root, "dist-desktop/checks");
const entrypoints = [...new Glob("desktop/*.check.ts").scanSync(root)].map((file) => join(root, file));
const built = await Bun.build({ entrypoints, outdir, naming: "[name].cjs", target: "node", format: "cjs", external: ["electron", "node-pty", "sherpa-onnx-node"] });
if (!built.success) throw new AggregateError(built.logs, "The checks didn't build");
const run = Bun.spawn([join(root, "node_modules/.bin/electron"), "--test", ...built.outputs.map((file) => file.path)], {
  cwd: root,
  env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  stdout: "inherit",
  stderr: "inherit",
});
process.exit(await run.exited);
