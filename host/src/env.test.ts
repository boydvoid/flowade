import { expect, test } from "bun:test";
import { loginEnv } from "./env";

test("an agent's environment leaves out FlowADE's own settings", async () => {
  const before = process.env.FLOWADE_DATA_DIR;
  process.env.FLOWADE_DATA_DIR = "/somewhere/app.flowade";
  try {
    const env = await loginEnv();
    expect(Object.keys(env).filter((key) => key.startsWith("FLOWADE_"))).toEqual([]);
    expect(env.PATH).toBeTruthy();
  } finally {
    if (before === undefined) delete process.env.FLOWADE_DATA_DIR;
    else process.env.FLOWADE_DATA_DIR = before;
  }
});
