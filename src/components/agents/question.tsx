// Multiple-choice questions an agent stopped on, as design/screens/thread-question.elyx
// draws them: a card in the thread, and the same choices under an Inbox row.
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Check, ChevronRight, CornerDownLeft, MessageSquare } from "lucide-react";
import type { Answers, ItemOf, Question } from "@shared/protocol";
import { Badge, Button } from "@/components/ui";
import { answerLine, given, NO_PICK, splitLabel, toAnswers, toggle, type Pick } from "@/lib/questions";

type Props = {
  questions: Question[];
  /** Null skips. Rejecting leaves the card as it was, to try again. */
  onAnswer: (answers: Answers | null) => Promise<unknown>;
  /** Under an Inbox row, which already shows the question and has no card of its own. */
  bare?: boolean;
};

export function QuestionCard({ questions, onAnswer, bare = false }: Props) {
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const question = questions[step]!;
  const pick = picks[question.id] ?? NO_PICK;
  const last = step === questions.length - 1;
  // A single choice answers on click. Anything else needs a button to say it's finished.
  const immediate = questions.length === 1 && !question.multiple;
  const ready = given(pick).length > 0;
  const typing = pick.other !== null;

  const finish = async (answers: Answers | null) => {
    if (busy) return;
    setBusy(true);
    try {
      await onAnswer(answers);
    } catch {
      setBusy(false);
    }
  };
  const next = (all = picks) => (last ? void finish(toAnswers(questions, all)) : setStep(step + 1));
  const choose = (label: string) => {
    if (busy) return;
    const all = { ...picks, [question.id]: toggle(question, pick, label) };
    setPicks(all);
    if (question.multiple) return;
    // The last of several waits for Send, so a slip can still be taken back.
    if (immediate || !last) next(all);
  };
  const type = (other: string | null) =>
    setPicks({ ...picks, [question.id]: { labels: question.multiple ? pick.labels : [], other } });

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (busy || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.defaultPrevented) return;
    if (!listensTo(root.current, event.target)) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= question.options.length + 1) {
      event.preventDefault();
      event.stopPropagation();
      const option = question.options[n - 1];
      if (option) choose(option.label);
      else type(pick.other ?? "");
    } else if (event.key === "Enter" && ready && !immediate) {
      event.preventDefault();
      event.stopPropagation();
      next();
    }
  });
  useEffect(() => {
    // Ahead of the reply box, which would otherwise type the number.
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener, true);
    return () => window.removeEventListener("keydown", listener, true);
  }, []);

  const showButton = !immediate || typing;
  return (
    <div
      ref={root}
      data-question
      className={
        bare
          ? "flex flex-col gap-2"
          : "flex flex-col gap-2.5 rounded-card border border-line-strong bg-lifted p-3.5 shadow-panel"
      }
    >
      {(!bare || questions.length > 1) && (
        <div className="flex items-start gap-2">
          {!bare && (
            <span className="mt-[3px] flex size-[15px] shrink-0 items-center justify-center rounded-full bg-warn text-[10px] font-bold text-surface">
              !
            </span>
          )}
          <span className="min-w-0 flex-1 leading-[1.5] font-medium text-ink select-text">{question.question}</span>
          {questions.length > 1 && (
            <span className="shrink-0 pt-[2px] text-[11.5px] text-ink-3">
              {step + 1} of {questions.length}
            </span>
          )}
        </div>
      )}
      <div key={question.id} role="group" aria-label={question.question} className="-mx-1 flex flex-col gap-0.5">
        {question.options.map((option, i) => {
          const picked = pick.labels.includes(option.label);
          const { name, recommended } = splitLabel(option.label);
          return (
            <button
              key={option.label}
              type="button"
              disabled={busy}
              aria-pressed={picked}
              onClick={() => choose(option.label)}
              className={`flex min-w-0 items-start gap-2.5 rounded-control px-2 py-1.5 text-left hover:bg-fill disabled:opacity-60 ${picked ? "bg-fill" : ""}`}
            >
              <Key picked={picked}>{i + 1}</Key>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2 text-ink">
                  <span className="min-w-0">{name}</span>
                  {recommended && <Badge>Recommended</Badge>}
                </span>
                {option.description && <span className="text-[12.5px] leading-[1.45] text-ink-2">{option.description}</span>}
                {option.preview && (
                  <pre className="m-0 mt-1.5 max-h-[200px] overflow-auto rounded-control bg-sunken px-3 py-2 font-mono text-[11.5px] leading-[1.5] text-ink">
                    {option.preview}
                  </pre>
                )}
              </span>
            </button>
          );
        })}
        {typing ? (
          <div className="flex items-center gap-2.5 px-2 py-1">
            <Key picked={Boolean(pick.other?.trim())}>{question.options.length + 1}</Key>
            <input
              autoFocus
              type={question.secret ? "password" : "text"}
              value={pick.other ?? ""}
              disabled={busy}
              placeholder="Type your answer"
              onChange={(event) => type(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && ready && !event.nativeEvent.isComposing) next();
                if (event.key === "Escape") {
                  event.stopPropagation();
                  type(null);
                }
              }}
              className="h-7 min-w-0 flex-1 rounded-control border border-line-strong bg-surface px-2.5 text-ink outline-none select-text focus:border-ink-3"
            />
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => type("")}
            className="flex items-start gap-2.5 rounded-control px-2 py-1.5 text-left text-ink-2 hover:bg-fill disabled:opacity-60"
          >
            <Key picked={false}>{question.options.length + 1}</Key>
            {question.options.length ? "Something else…" : "Type an answer…"}
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[12px] text-ink-3">
          {question.multiple ? "Pick any that apply" : bare ? "" : "Press a number, or write a reply below"}
        </span>
        {step > 0 && (
          <Button variant="ghost" disabled={busy} onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        <Button variant="ghost" disabled={busy} title="Let the agent decide" onClick={() => void finish(null)}>
          Skip
        </Button>
        {showButton && (
          <Button variant="primary" disabled={busy || !ready} onClick={() => next()}>
            <CornerDownLeft size={12} strokeWidth={2} />
            {!last ? "Next" : questions.length > 1 ? "Send answers" : "Send"}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Whether a key pressed at `target` is meant for this card: in the card, in an empty reply
 * box beside it, or nowhere in particular while it is the only card on screen.
 */
function listensTo(card: HTMLElement | null, target: EventTarget | null): boolean {
  if (!card || !(target instanceof HTMLElement)) return false;
  // In a chat that is hidden, nobody sees what they would answer.
  if (!card.checkVisibility()) return false;
  if (target === document.body) return document.querySelectorAll("[data-question]").length === 1;
  if (target instanceof HTMLInputElement) return false;
  if (card.contains(target)) return !(target instanceof HTMLButtonElement && target.matches(":focus-visible"));
  return (
    target instanceof HTMLTextAreaElement &&
    !target.value &&
    Boolean(target.closest("[data-composer]")) &&
    Boolean(card.closest("[data-thread]")?.contains(target))
  );
}

function Key({ picked, children }: { picked: boolean; children: ReactNode }) {
  return (
    <span
      className={`mt-px flex size-5 shrink-0 items-center justify-center rounded-xs border text-[11.5px] ${
        picked ? "border-accent bg-accent text-on-accent" : "border-line-strong text-ink-3"
      }`}
    >
      {picked ? <Check size={12} strokeWidth={2.5} /> : children}
    </span>
  );
}

/** A question in the transcript: the card while it waits, then one line that opens. */
export function QuestionItem({
  item,
  onAnswer,
}: {
  item: ItemOf<"question">;
  onAnswer: (itemId: string, answers: Answers | null) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  if (item.state === "waiting") {
    return <QuestionCard questions={item.questions} onAnswer={(answers) => onAnswer(item.id, answers)} />;
  }
  const line = answerLine(item);
  return (
    <div className="flex min-w-0 flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="group flex h-6 max-w-full min-w-0 items-center gap-2 self-start text-left text-[12.5px]"
      >
        <MessageSquare size={13} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <span className="max-w-[60%] shrink-0 truncate text-ink-2 group-hover:text-ink">{line.about}</span>
        <span className={`min-w-0 truncate ${item.state === "answered" ? "font-medium text-ink" : "text-ink-3"}`}>
          {line.given}
        </span>
        <ChevronRight
          size={12}
          strokeWidth={2}
          className={`shrink-0 text-ink-3 transition-transform duration-150 ${open ? "rotate-90" : ""}`}
        />
      </button>
      {open && (
        <div className="mt-1 ml-[6px] flex flex-col gap-3 border-l border-line-strong py-1 pl-3.5 text-[12.5px]">
          {item.questions.map((q) => {
            const said = item.answers?.[q.id] ?? [];
            const typed = said.filter((label) => !q.options.some((o) => o.label === label));
            return (
              <div key={q.id} className="flex flex-col gap-0.5">
                <span className="text-ink-2 select-text">{q.question}</span>
                {q.options.map((o) => (
                  <Said key={o.label} picked={said.includes(o.label)}>
                    {splitLabel(o.label).name}
                  </Said>
                ))}
                {typed.map((words) => (
                  <Said key={words} picked>
                    {words}
                  </Said>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Said({ picked, children }: { picked: boolean; children: ReactNode }) {
  return (
    <span className={`flex items-start gap-1.5 select-text ${picked ? "font-medium text-ink" : "text-ink-3"}`}>
      <span className="flex size-[18px] shrink-0 items-center justify-center">
        {picked && <Check size={12} strokeWidth={2.5} className="text-accent" />}
      </span>
      {children}
    </span>
  );
}
