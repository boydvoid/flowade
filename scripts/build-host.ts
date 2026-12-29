// Compiles the agent host into one executable where the desktop app looks for it:
// dist-desktop/flowade-host[.exe]. Pass --target <bun target> to cross-compile;
// otherwise it builds for this machine.
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2)
  args.set(process.argv[i]!.replace(/^--/, ""), process.argv[i + 1]!);

const root = join(import.meta.dir, "..");
const target = args.get("target");
const windows = target ? target.includes("windows") : process.platform === "win32";
const outDir = join(root, "dist-desktop");
const outfile = join(outDir, `flowade-host${windows ? ".exe" : ""}`);
mkdirSync(outDir, { recursive: true });

const cmd = [
  "bun",
  "build",
  join(root, "host", "src", "main.ts"),
  "--compile",
  "--minify",
  "--outfile",
  outfile,
];
if (target) cmd.push("--target", target);

const build = Bun.spawn(cmd, { stdout: "inherit", stderr: "inherit" });
const code = await build.exited;
if (code !== 0) process.exit(code);
console.log(`Built ${outfile}`);
