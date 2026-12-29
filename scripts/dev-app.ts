// The development app: Vite serves the UI, and Electron opens it with a host built from
// this checkout. Changes to the UI show by themselves; run it again after changing host/ or desktop/.
import { join } from "node:path";
import { $ } from "bun";

const root = join(import.meta.dir, "..");
const URL = "http://127.0.0.1:1460";
$.cwd(root);
await $`bun run host:build`;
await $`bun run desktop:build`;

const vite = Bun.spawn(["bun", "run", "dev"], { cwd: root, stdout: "inherit", stderr: "inherit" });
for (let tries = 0; !(await fetch(URL).then((r) => r.ok, () => false)); tries++) {
  if (vite.exitCode !== null || tries > 100) {
    console.error("Vite didn't start");
    vite.kill();
    process.exit(1);
  }
  await Bun.sleep(100);
}
const app = Bun.spawn([join(root, "node_modules/.bin/electron"), root], { cwd: root, stdout: "inherit", stderr: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => app.kill());
const code = await app.exited;
vite.kill();
process.exit(code ?? 0);
