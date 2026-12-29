// Run by scripts/check-desktop.ts in Electron's own Node, since Bun can't load node-pty.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { afterEach, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { shell, Terminals } from "./terminals";

const unix = (name: string, run: () => Promise<void>) => test(name, { skip: process.platform === "win32" }, run);
const terminals = new Terminals();
afterEach(() => terminals.closeAll());

async function open(cwd: string, paced = false) {
  const seen = { text: "", bytes: 0, code: undefined as number | null | undefined };
  const program = { ...(await shell(cwd, "0")), file: "/bin/sh", args: [] };
  const id = terminals.open(program, 80, 24, paced, (_id, event) => {
    if (event.type === "exit") return void (seen.code = event.code);
    const data = Buffer.from(event.data, "base64");
    seen.text += data.toString();
    seen.bytes += data.length;
  });
  return { id, seen };
}

async function until(what: string, check: () => boolean | Promise<boolean>) {
  for (const end = Date.now() + 4000; Date.now() < end; await sleep(30)) if (await check()) return;
  throw new Error(`Never happened: ${what}`);
}

unix("a shell runs what is typed and reports its exit", async () => {
  const { id, seen } = await open("/");
  terminals.write(id, "echo $((40 + 2))é; exit 3\r");
  await until("the exit", () => seen.code !== undefined);
  assert.ok(seen.text.includes("42é"));
  assert.equal(seen.code, 3);
  assert.throws(() => terminals.write(id, "x"), /closed/);
});

unix("info follows the folder and the program in front", async () => {
  const { id } = await open("/");
  const folder = realpathSync(tmpdir());
  terminals.write(id, `cd '${folder}'\r`);
  await until("the folder", async () => (await terminals.info(id))?.cwd === folder);
  assert.equal((await terminals.info(id))?.running, null);
  terminals.write(id, "sleep 30\r");
  await until("sleep in front", async () => (await terminals.info(id))?.running === "sleep");
});

unix("closing ends the program in front", async () => {
  const { id, seen } = await open("/");
  terminals.write(id, "sleep 31.4159\r");
  await until("sleep in front", async () => (await terminals.info(id))?.running === "sleep");
  await terminals.close(id);
  await until("the exit", () => seen.code !== undefined);
  assert.equal(spawnSync("pgrep", ["-f", "sleep 31.4159"]).stdout.toString(), "");
});

unix("output waits for the UI", async () => {
  const { id, seen } = await open("/", true);
  terminals.write(id, "yes flowade | head -c 6000000; echo END\r");
  await until("a megabyte", () => seen.bytes > 1024 * 1024);
  await sleep(400);
  assert.ok(seen.bytes < 3 * 1024 * 1024);
  let drawn = 0;
  await until("the end", () => {
    terminals.drawn(id, seen.bytes - drawn);
    drawn = seen.bytes;
    return seen.text.includes("END\r\n");
  });
});

test("a missing folder is refused", async () => {
  await assert.rejects(shell("/no/such/folder", "0"), /isn't there anymore/);
});
