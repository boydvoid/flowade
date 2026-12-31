import { useEffect, useRef, useState } from "react";
import { invoke, listen } from "@/lib/native";
import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import type { Provider } from "@shared/protocol";
import { Button } from "@/components/ui";

type Started = { id: number; title: string; command: string };

function decode(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Sign in: the provider's own login runs in a terminal sheet, so its credentials
 * go straight to the CLI and nothing here keeps them.
 */
export function SignInSheet({ provider, onClose }: { provider: Provider; onClose: () => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState<Started | null>(null);
  const [exitCode, setExitCode] = useState<number | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const idRef = useRef<number | null>(null);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const styles = getComputedStyle(document.documentElement);
    const term = new Terminal({
      fontFamily: "Menlo, 'SF Mono', Consolas, 'DejaVu Sans Mono', monospace",
      fontSize: 12,
      lineHeight: 1.35,
      cursorBlink: true,
      theme: {
        background: styles.getPropertyValue("--terminal").trim(),
        foreground: styles.getPropertyValue("--terminal-ink").trim(),
        cursor: styles.getPropertyValue("--terminal-ink").trim(),
      },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host);
    fit.fit();
    term.focus();

    let disposed = false;
    const stops: (() => void)[] = [];

    stops.push(
      listen<{ id: number; data: string }>("pty:data", (event) => {
        if (event.id === idRef.current) term.write(decode(event.data));
      }),
      listen<{ id: number; code: number | null }>("pty:exit", (event) => {
        if (event.id === idRef.current) {
          idRef.current = null;
          setExitCode(event.code);
        }
      }),
    );

    const input = term.onData((data) => {
      if (idRef.current !== null) void invoke("pty_write", { id: idRef.current, data });
    });

    const resize = new ResizeObserver(() => {
      fit.fit();
      if (idRef.current !== null)
        void invoke("pty_resize", { id: idRef.current, cols: term.cols, rows: term.rows });
    });
    resize.observe(host);

    // Listeners are attached before the process starts, so its first output isn't lost.
    invoke<Started>("signin_start", { provider: provider.id, cols: term.cols, rows: term.rows })
      .then((info) => {
        if (disposed) {
          void invoke("pty_kill", { id: info.id });
          return;
        }
        idRef.current = info.id;
        setStarted(info);
      })
      .catch((failure: Error) => setError(failure.message));

    return () => {
      disposed = true;
      if (idRef.current !== null) void invoke("pty_kill", { id: idRef.current });
      resize.disconnect();
      input.dispose();
      for (const stop of stops) stop();
      term.dispose();
    };
  }, [provider.id]);

  // A finished sign-in closes the sheet; the row is checked again on close.
  useEffect(() => {
    if (exitCode === 0) {
      const timer = setTimeout(onClose, 700);
      return () => clearTimeout(timer);
    }
  }, [exitCode, onClose]);

  const finished = exitCode !== undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim">
      <div className="flex w-[600px] max-w-[calc(100vw-48px)] flex-col overflow-hidden rounded-sheet border border-line bg-lifted shadow-sheet">
        <div className="flex flex-col gap-1.5 px-5 pt-5 pb-4">
          <h2 className="m-0 text-[15px] font-semibold">
            {started?.title ?? `Sign in to ${provider.name}`}
          </h2>
          <p className="m-0 leading-[1.5] text-ink-2">
            This is {provider.name}'s own sign-in, running on this device. Finish it here and the
            row turns to Connected.
          </p>
        </div>
        <div className="mx-5 overflow-hidden rounded-card bg-terminal p-3.5">
          <div className="pb-2 font-mono text-[12px] text-terminal-ink">
            $ {started?.command ?? "…"}
          </div>
          <div ref={mount} className="h-[240px]" />
        </div>
        <div className="mt-5 flex items-center gap-3 border-t border-line bg-sunken px-5 py-3">
          <span className="flex-1 text-[12px] text-ink-3">
            {error ??
              (finished
                ? exitCode === 0
                  ? "Signed in. Checking again…"
                  : `It ended with code ${exitCode ?? "unknown"}.`
                : "FlowADE keeps nothing you type here.")}
          </span>
          <Button onClick={onClose}>{finished ? "Done" : "Cancel"}</Button>
        </div>
      </div>
    </div>
  );
}
