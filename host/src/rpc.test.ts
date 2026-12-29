import { expect, test } from "bun:test";
import { ErrorCode, handleLine, type Handlers } from "./rpc";

const handlers = {
  "host.ping": async () => ({ version: "test", pid: 1 }),
  "providers.list": async () => ({ providers: [], scannedAt: "now" }),
  "providers.signIn": async ({ id }) => {
    throw new Error(`${id} has no sign-in command`);
  },
} as Partial<Handlers> as Handlers;

test("answers a request with its id", async () => {
  const reply = await handleLine(
    JSON.stringify({ jsonrpc: "2.0", id: 7, method: "host.ping" }),
    handlers,
  );
  expect(reply).toEqual({ jsonrpc: "2.0", id: 7, result: { version: "test", pid: 1 } });
});

test("rejects bad params, unknown methods and broken JSON", async () => {
  const bad = (await handleLine(
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "providers.signIn", params: {} }),
    handlers,
  )) as {
    error: { code: number };
  };
  expect(bad.error.code).toBe(ErrorCode.invalidParams);

  const missing = (await handleLine(
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "nope" }),
    handlers,
  )) as { error: { code: number } };
  expect(missing.error.code).toBe(ErrorCode.notFound);

  const broken = (await handleLine("{", handlers)) as { error: { code: number } };
  expect(broken.error.code).toBe(ErrorCode.parse);
});

test("turns a thrown error into an error reply", async () => {
  const reply = (await handleLine(
    JSON.stringify({ jsonrpc: "2.0", id: 3, method: "providers.signIn", params: { id: "pi" } }),
    handlers,
  )) as { error: { message: string } };
  expect(reply.error.message).toBe("pi has no sign-in command");
});

test("never replies to a notification", async () => {
  expect(
    await handleLine(JSON.stringify({ jsonrpc: "2.0", method: "host.ping" }), handlers),
  ).toBeNull();
});
