// Builds FlowADE, signs it and puts it in /Applications. Safe to run from a thread
// inside the installed app: the open app isn't quit, and the new build starts the
// next time it is opened.
import { existsSync, renameSync, rmSync } from "node:fs";
import { $ } from "bun";
import { buildApp } from "./build-app";

if (process.platform !== "darwin") throw new Error("app:install only works on macOS for now");

const installed = "/Applications/FlowADE.app";
// Beside the installed app, so the swap is two renames on one disk.
const incoming = "/Applications/.FlowADE.new.app";
const outgoing = "/Applications/.FlowADE.old.app";

// Anything that fails before the swap leaves the installed app as it was.
const built = await buildApp();
await $`codesign --verify --deep --strict ${built}`;
rmSync(incoming, { recursive: true, force: true });
rmSync(outgoing, { recursive: true, force: true });
await $`ditto ${built} ${incoming}`;
if (existsSync(installed)) renameSync(installed, outgoing);
renameSync(incoming, installed);
rmSync(outgoing, { recursive: true, force: true });

console.log(`Installed ${installed}. If FlowADE is open, quit and reopen it to use this build.`);
