// Speaking into a message box (design/components/Alive.html): what is said comes in where the
// caret was, ⇧⌘D starts and ends it, and Esc takes it back.
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { type Feel } from "./box/feel";
import { dictate, type Dictation, type Heard } from "./speech";

/** The boxes on screen, the last one used first, since the shortcut is for one of them. */
const boxes: HTMLTextAreaElement[] = [];
/** Ends what another box listens to, as there is one microphone. */
let endLast: (() => unknown) | null = null;

/** The space two texts need between them. */
const gap = (a: string, b: string) => (a && b && !/\s$/.test(a) && !/^\s/.test(b) ? " " : "");
const spaced = (a: string, b: string) => a + gap(a, b) + b;

type Options = {
  box: RefObject<HTMLTextAreaElement | null>;
  text: string;
  setText: (text: string) => void;
  feel: Feel;
  onError: (why: string | null) => void;
};

export function useDictation({ box, text, setText, feel, onError }: Options) {
  const [voice, setVoice] = useState<"listen" | "finish" | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [heard, setHeard] = useState<Heard>({ sure: "", maybe: "" });
  const [seconds, setSeconds] = useState(0);
  /** The text it began with, and the parts of it on both sides of what is said. */
  const [around, setAround] = useState({ all: "", before: "", after: "" });
  const now = useRef<Dictation | null>(null);
  /** Counts up with each start and end, so that what comes late is known to be late. */
  const turn = useRef(0);
  const latest = useRef({ text, setText, onError, around, voice });
  latest.current = { text, setText, onError, around, voice };

  const end = useCallback(() => {
    turn.current++;
    now.current = null;
    feel.loud = 0;
    setVoice(null);
    setHeard({ sure: "", maybe: "" });
  }, [feel]);

  const discard = useCallback(() => {
    if (!latest.current.voice) return;
    now.current?.drop();
    end();
    latest.current.setText(latest.current.around.all);
  }, [end]);

  /** Ends it, and gives the whole text. Undefined when it couldn't. */
  const finish = useCallback(async (): Promise<string | undefined> => {
    const dictation = now.current;
    if (!dictation) {
      // It didn't begin to listen yet.
      discard();
      return latest.current.around.all;
    }
    now.current = null;
    feel.loud = 0;
    setVoice("finish");
    const mine = turn.current;
    try {
      const said = await dictation.finish();
      if (mine !== turn.current) return undefined;
      const { all, before, after } = latest.current.around;
      const start = spaced(before, said);
      const whole = said ? spaced(start, after) : all;
      end();
      latest.current.setText(whole);
      requestAnimationFrame(() => box.current?.setSelectionRange(start.length, start.length));
      return whole;
    } catch (error) {
      // What it had until then is already in the box.
      if (mine === turn.current) {
        end();
        latest.current.onError(error instanceof Error ? error.message : String(error));
      }
      return undefined;
    }
  }, [box, discard, end, feel]);

  const start = useCallback(async () => {
    const area = box.current;
    if (!area || latest.current.voice) return;
    endLast?.();
    endLast = finish;
    const mine = ++turn.current;
    const all = latest.current.text;
    const next = { all, before: all.slice(0, area.selectionStart), after: all.slice(area.selectionEnd) };
    setAround(next);
    setBlocked(false);
    latest.current.onError(null);
    setSeconds(0);
    setVoice("listen");
    const stopped = (why: string) => {
      if (mine !== turn.current) return;
      end();
      latest.current.onError(why);
    };
    try {
      const dictation = await dictate({
        heard: (words) => {
          if (mine !== turn.current) return;
          setHeard(words);
          latest.current.setText(spaced(spaced(next.before, spaced(words.sure, words.maybe)), next.after));
        },
        loud: (level) => (feel.loud = level),
        failed: stopped,
      });
      if (dictation === "blocked") {
        if (mine !== turn.current) return;
        end();
        latest.current.setText(all);
        setBlocked(true);
      } else if (mine !== turn.current) dictation.drop();
      else now.current = dictation;
    } catch (error) {
      stopped(error instanceof Error ? error.message : String(error));
    }
  }, [box, end, feel, finish]);

  useEffect(() => {
    if (voice !== "listen") return;
    const clock = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(clock);
  }, [voice]);

  useEffect(() => {
    const area = box.current!;
    const use = () => {
      const at = boxes.indexOf(area);
      if (at >= 0) boxes.splice(at, 1);
      boxes.unshift(area);
    };
    boxes.push(area);
    area.addEventListener("focus", use);
    return () => {
      area.removeEventListener("focus", use);
      boxes.splice(boxes.indexOf(area), 1);
      turn.current++;
      now.current?.drop();
      if (endLast === finish) endLast = null;
    };
  }, [box, finish]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && latest.current.voice === "listen") {
        event.preventDefault();
        event.stopImmediatePropagation();
        discard();
      } else if (event.metaKey && event.shiftKey && !event.repeat && event.key.toLowerCase() === "d" && boxes.find((one) => one.checkVisibility()) === box.current) {
        event.preventDefault();
        if (latest.current.voice === "listen") void finish();
        else void start();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [box, discard, finish, start]);

  const before = spaced(around.before, heard.sure);
  return {
    voice,
    /** The text while it listens, in parts: `maybe` may still change. */
    listening: voice && { before: before + gap(before, heard.maybe), maybe: heard.maybe, after: gap(before + heard.maybe, around.after) + around.after },
    blocked,
    time: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
    start,
    finish,
    discard,
  };
}
