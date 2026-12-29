// JSON-RPC 2.0 over stdio, one message per line. Stdout carries only protocol
// messages; anything for a person goes to stderr, which the Rust core logs.
import { methods, type Method, type Params, type Result } from "../../shared/protocol";

type Handler<M extends Method> = (params: Params<M>) => Promise<Result<M>>;
export type Handlers = { [M in Method]: Handler<M> };

type Request = { jsonrpc: "2.0"; id?: number | string | null; method: string; params?: unknown };

export const ErrorCode = {
  parse: -32700,
  invalidRequest: -32600,
  notFound: -32601,
  invalidParams: -32602,
  internal: -32603,
};

function send(message: unknown) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

/** Sends a notification the UI can listen for. */
export function notify(method: string, params: unknown) {
  send({ jsonrpc: "2.0", method, params });
}

export async function handleLine(line: string, handlers: Handlers): Promise<unknown | null> {
  let request: Request;
  try {
    request = JSON.parse(line) as Request;
  } catch {
    return { jsonrpc: "2.0", id: null, error: { code: ErrorCode.parse, message: "Not JSON" } };
  }
  const id = request.id ?? null;
  const isNotification = request.id === undefined;
  const reply = (body: object) => (isNotification ? null : { jsonrpc: "2.0", id, ...body });

  if (request.jsonrpc !== "2.0" || typeof request.method !== "string") {
    return reply({
      error: { code: ErrorCode.invalidRequest, message: "Not a JSON-RPC 2.0 request" },
    });
  }
  if (!(request.method in methods)) {
    return reply({ error: { code: ErrorCode.notFound, message: `No method ${request.method}` } });
  }
  const method = request.method as Method;
  const parsed = methods[method].params.safeParse(request.params ?? {});
  if (!parsed.success) {
    return reply({ error: { code: ErrorCode.invalidParams, message: parsed.error.message } });
  }
  try {
    const handler = handlers[method] as Handler<Method>;
    const result = await handler(parsed.data as Params<Method>);
    return reply({ result });
  } catch (error) {
    return reply({
      error: {
        code: ErrorCode.internal,
        message: error instanceof Error ? error.message : String(error),
      },
    });
  }
}

export async function serve(handlers: Handlers) {
  for await (const line of console) {
    if (!line.trim()) continue;
    // Requests run concurrently; each reply carries its id.
    void handleLine(line, handlers).then((response) => {
      if (response) send(response);
    });
  }
}
