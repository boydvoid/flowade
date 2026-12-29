// Running CLIs without a terminal: no stdin, no colors, and a hard timeout so a CLI
// that decides to prompt can never hang detection.

export type ExecResult = { code: number | null; stdout: string; stderr: string; timedOut: boolean };

export async function exec(
  command: string,
  args: string[],
  opts: { env: Record<string, string>; timeoutMs?: number; cwd?: string },
): Promise<ExecResult> {
  const timeoutMs = opts.timeoutMs ?? 8000;
  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn([command, ...args], {
      cwd: opts.cwd,
      env: { ...opts.env, NO_COLOR: "1", FORCE_COLOR: "0", CI: "1", TERM: "dumb" },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
    });
  } catch (error) {
    return { code: null, stdout: "", stderr: String(error), timedOut: false };
  }

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    proc.kill();
  }, timeoutMs);

  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout as ReadableStream).text(),
    new Response(proc.stderr as ReadableStream).text(),
    proc.exited,
  ]);
  clearTimeout(timer);
  return {
    code: timedOut ? null : code,
    stdout: stripAnsi(stdout),
    stderr: stripAnsi(stderr),
    timedOut,
  };
}

// Matching escape codes is the point here.
// oxlint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]|\u001b\][^\u0007]*\u0007/g;

export function stripAnsi(text: string): string {
  return text.replace(ANSI, "");
}
