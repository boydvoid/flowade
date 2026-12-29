// Builds FlowADE into release/: the UI, the agent host and the desktop app, packaged
// with Electron and, on a Mac, signed.
import { cpSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { packager } from "@electron/packager";
import { $ } from "bun";
import pkg from "../package.json";

const root = join(import.meta.dir, "..");
const mac = process.platform === "darwin";
const windows = process.platform === "win32";

/** The certificate's hash, since two certificates can share a name. "-" signs for this Mac only. */
async function identity(): Promise<string> {
  if (process.env.APPLE_SIGNING_IDENTITY) return process.env.APPLE_SIGNING_IDENTITY;
  const list = await $`security find-identity -v -p codesigning`.quiet().nothrow().text();
  return /([0-9A-F]{40}) "Developer ID Application:/.exec(list)?.[1] ?? "-";
}

/** Builds the app and returns where it is. */
export async function buildApp(): Promise<string> {
  $.cwd(root);
  await $`bun run build`;
  await $`bun run host:build`;
  await $`bun run desktop:build`;

  // Only what runs goes in: the UI's own packages are already bundled into dist.
  const stage = join(root, "release/stage");
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  const { name, version, main } = pkg;
  await Bun.write(join(stage, "package.json"), JSON.stringify({ name, productName: "FlowADE", version, main }));
  cpSync(join(root, "dist"), join(stage, "dist"), { recursive: true });
  for (const file of ["main.cjs", "preload.cjs", "speech-worker.cjs"]) cpSync(join(root, "dist-desktop", file), join(stage, "dist-desktop", file));
  const pty = join("node_modules", "node-pty");
  for (const part of ["package.json", "LICENSE", "lib", process.platform === "linux" ? "build/Release" : `prebuilds/${process.platform}-${process.arch}`])
    cpSync(join(root, pty, part), join(stage, pty, part), { recursive: true });

  // The speech engine: its own code, and the native part for this platform.
  const engine = `sherpa-onnx-${windows ? "win" : process.platform}-${process.arch}`;
  // Bun keeps the native part beside the package that needs it.
  const engines = dirname(realpathSync(join(root, "node_modules/sherpa-onnx-node")));
  for (const part of ["sherpa-onnx-node", engine]) cpSync(join(engines, part), join(stage, "node_modules", part), { recursive: true, dereference: true });

  const hostFile = `flowade-host${windows ? ".exe" : ""}`;
  const [out] = await packager({
    dir: stage,
    out: join(root, "release"),
    name: "FlowADE",
    overwrite: true,
    prune: false,
    asar: { unpackDir: "node_modules/{node-pty,sherpa-onnx-*}" },
    extraResource: [join(root, "dist-desktop/speech")],
    electronVersion: pkg.devDependencies.electron,
    icon: join(root, "desktop/icons/icon"),
    appBundleId: "app.flowade",
    appCategoryType: "public.app-category.developer-tools",
    // Packager renames Electron.app after this. The host sits beside the app's own executable, where agent CLIs already know to find it.
    afterExtract: [
      async ({ buildPath }) => {
        const beside = mac ? join(buildPath, "Electron.app/Contents/MacOS") : buildPath;
        cpSync(join(root, "dist-desktop", hostFile), join(beside, hostFile));
      },
    ],
    ...(mac && {
      usageDescription: { Microphone: "FlowADE turns what you say into text on this Mac. The sound isn't saved or sent anywhere." },
      osxSign: {
        identity: await identity(),
        identityValidation: false,
        optionsForFile: () => ({ entitlements: join(root, "desktop/entitlements.plist"), hardenedRuntime: true }),
      },
    }),
  });
  rmSync(stage, { recursive: true, force: true });
  if (!out) throw new Error("Nothing was packaged");
  return mac ? join(out, "FlowADE.app") : out;
}

if (import.meta.main) console.log(`Built ${await buildApp()}`);
