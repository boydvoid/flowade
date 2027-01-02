// settings.json itself, to read and change here. It is saved as soon as nothing in it is wrong.
import { useEffect, useRef, useState } from "react";
import { FolderOpen } from "lucide-react";
import { toast } from "@/components/overlays";
import { Button } from "@/components/ui";
import { invoke } from "@/lib/native";
import { repairSettings, useSettings, writeSettings } from "@/lib/settings";
import { readSettings } from "@shared/settings";

const KEPT = "FlowADE keeps the last settings that worked.";

export function FilePage() {
  const file = useSettings((s) => s.file);
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const shows = text ?? file?.text ?? "";
  // Only what was typed here is checked here. For the file, its error is what the host says.
  const wrong = text !== null ? (readSettings(text).error ?? failed) : (file?.error ?? null);

  useEffect(() => {
    if (text === null || readSettings(text).error) return;
    const timer = setTimeout(() => {
      writeSettings(text).then(
        () => {
          setFailed(null);
          // The box has the file again, unless more was typed.
          setText((now) => (now === text ? null : now));
        },
        (failure) => setFailed(failure instanceof Error ? failure.message : String(failure)),
      );
    }, 350);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <>
      <div className="flex items-start gap-4 pb-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="m-0 text-[15px] font-semibold">settings.json</h1>
          <p className="m-0 leading-[1.5] text-ink-2">Every setting is in this file. Change it here or in any editor, and FlowADE follows as soon as it is saved. Sign-ins are never in it.</p>
        </div>
        {file && !file.isNew && (
          <Button icon={FolderOpen} onClick={() => void invoke("reveal", { path: file.path }).catch((failure: Error) => toast(failure.message))}>
            Show in Finder
          </Button>
        )}
      </div>
      <textarea
        ref={box}
        value={shows}
        spellCheck={false}
        aria-label="settings.json"
        aria-invalid={wrong !== null}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Tab" || event.shiftKey) return;
          event.preventDefault();
          document.execCommand("insertText", false, "  ");
        }}
        className="field-sizing-content min-h-[420px] w-full resize-none rounded-card border border-line-control bg-sunken px-4 py-3.5 font-mono text-[12.5px] leading-[1.6] whitespace-pre text-ink outline-none select-text [scrollbar-width:none] focus:border-accent focus:ring-1 focus:ring-accent aria-invalid:border-bad"
      />
      <div className="flex min-h-8 items-center gap-3">
        <p role="status" className={`m-0 min-w-0 flex-1 leading-[1.5] ${wrong ? "text-bad" : "text-ink-2"}`}>
          {wrong ? `${wrong} ${KEPT}` : text !== null ? "Saving…" : "Saved. FlowADE uses it now."}
        </p>
        {wrong && (
          <Button
            onClick={() => {
              setText(null);
              setFailed(null);
              if (file?.error) void repairSettings().catch((failure: Error) => toast(failure.message));
            }}
          >
            Put back what worked
          </Button>
        )}
      </div>
    </>
  );
}
