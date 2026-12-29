// The same lines changed here and on main (design/changes/pages/Update.html). The agent can put the two together,
// or the person does. Until it is finished, the branch can go back to how it was.
import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { AgentIcon } from "@/components/agent-icon";
import { askConfirm } from "@/components/overlays";
import { Button } from "@/components/ui";
import type { ChangesAt, Clash } from "@shared/protocol";
import { useAsk } from "./ask";
import type { Act, Problem, Run } from "./changes-panel";
import { Banner, FIELD, NextStep } from "./parts";

type Together = { text: string; ok: boolean };

export function Clashes({ at, clashes, base, act, busy, run, setProblem }: { at: ChangesAt; clashes: Clash[]; base: string; act: Act; busy: string | null; run: Run; setProblem: (problem: Problem) => void }) {
  const { agent, say } = useAsk(at);
  const [made, setMade] = useState<Record<string, Together>>({});
  const [kept, setKept] = useState<Record<string, boolean>>({});
  const id = (path: string, i: number, place: Clash["places"][number]) => `${path}\0${i}\0${place.yours}\0${place.main}`;
  const all = clashes.flatMap((clash) => clash.places.map((place, i) => made[id(clash.path, i, place)]?.ok ?? false));
  const left = all.filter((ok) => !ok).length + clashes.filter((clash) => clash.gone && kept[clash.path] === undefined).length;
  const places = all.length + clashes.filter((clash) => clash.gone).length;

  const finish = async () => {
    const files = clashes.map((clash) => ({
      path: clash.path,
      texts: clash.places.map((place, i) => made[id(clash.path, i, place)]!.text),
      places: clash.places.map((place) => place.yours + place.main),
      keep: clash.gone ? kept[clash.path]! : null,
    }));
    const done = await run("finish", "Updating wasn't finished", () => act("git.finishUpdate", { files }));
    if (done?.unsent) setProblem({ title: "Your commits weren't pushed", detail: `${done.unsent}\nThey are safe on this computer.`, again: () => void run("push", "Your commits weren't pushed", () => act("git.push", {})) });
  };

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto bg-lifted">
        <div className="p-3.5">
          <Banner tone="info" icon={places ? TriangleAlert : Check} title={places ? `${places === 1 ? "1 place" : `${places} places`} changed on ${base} too` : "Everything is put together"} detail={places ? "Take one side, write what it should say, or ask for it. Then finish." : "Look it through if you like, then finish."}>
            {places > 0 && at.threadId && (
              <Button icon={AgentIcon} onClick={() => void say(`Put my branch and ${base} together.`, { key: "clashes", label: `${places === 1 ? "1 place" : `${places} places`} on ${base}`, from: "changes", text: `The person is bringing ${base} into this branch, and Git stopped at conflicts in: ${clashes.map((clash) => clash.path).join(", ")}. Resolve each by editing the file: keep what both sides meant, and take Git's markers out. Look at the commits on both sides when it isn't clear why something changed. Don't commit, and don't abort the merge: the person looks at it and finishes it in FlowADE. Say in a few words what you kept from each side.` })}>
                Let {agent} do it
              </Button>
            )}
          </Banner>
        </div>
        {clashes.map((clash) => (
          <section key={clash.path} className="border-t border-line">
            <h3 className="sticky top-0 z-1 m-0 flex h-9 items-center gap-2 border-b border-line bg-surface px-3.5 font-mono text-[12px] font-semibold">
              <span className="min-w-0 truncate">{clash.path}</span>
              {clash.places.length > 0 && <small className="font-sans text-[12px] font-normal text-ink-2">{clash.places.length === 1 ? "1 place" : `${clash.places.length} places`}</small>}
            </h3>
            {clash.gone ? (
              <div className="flex flex-wrap items-center gap-2 px-3.5 py-3">
                <span className="min-w-[200px] flex-1 text-ink-2">{clash.gone === "main" ? `${base} deleted it, and you changed it.` : `You deleted it, and ${base} changed it.`}</span>
                {([["Keep it", true], ["Delete it", false]] as const).map(([name, keep]) => (
                  <Button key={name} icon={kept[clash.path] === keep ? Check : undefined} aria-pressed={kept[clash.path] === keep} onClick={() => setKept({ ...kept, [clash.path]: keep })}>{name}</Button>
                ))}
              </div>
            ) : clash.places.length ? (
              clash.places.map((place, i) => {
                const key = id(clash.path, i, place);
                return <Place key={key} place={place} base={base} together={made[key]} onChange={(together) => setMade((now) => ({ ...now, [key]: together }))} />;
              })
            ) : (
              <p className="m-0 px-3.5 py-3 text-ink-2">It is put together. It says what the file says now.</p>
            )}
          </section>
        ))}
      </div>
      <NextStep about={<span>{left ? `${left === 1 ? "1 place" : `${left} places`} to check` : "Everything is checked"}</span>}>
        <Button variant="ghost" disabled={Boolean(busy)} onClick={() => askConfirm({ title: "Stop updating?", detail: `The branch goes back to how it was before ${base} came in. What was put together so far goes too.`, confirmLabel: "Stop and go back", run: async () => void (await run("stop", "The branch couldn't go back", () => act("git.stopUpdate", {}))) })}>Stop and go back</Button>
        <Button variant="primary" disabled={Boolean(busy) || left > 0} onClick={() => void finish()}>{busy === "finish" ? "Finishing…" : "Finish updating"}</Button>
      </NextStep>
    </>
  );
}

const CODE = "m-0 min-h-[34px] px-3 pb-2.5 font-mono text-[12px] leading-[21px] whitespace-pre-wrap [overflow-wrap:anywhere] select-text";

function Place({ place, base, together, onChange }: { place: Clash["places"][number]; base: string; together: Together | undefined; onChange: (together: Together) => void }) {
  const take = (text: string) => onChange({ text, ok: true });
  const text = together?.text ?? place.yours + place.main;
  return (
    <div className="px-3.5 py-2.5">
      {place.before && <pre className={`${CODE} text-ink-3`}>{place.before.replace(/\n$/, "")}</pre>}
      <div className={`overflow-hidden rounded-card border ${together?.ok ? "border-line-strong" : "border-warn"}`}>
        <div className="grid grid-cols-2 bg-sunken @max-[560px]:grid-cols-1">
          {([[base, place.main], ["Yours", place.yours]] as const).map(([name, says], i) => (
            <div key={name} className={i ? "border-l border-line @max-[560px]:border-t @max-[560px]:border-l-0" : ""}>
              <h4 className="m-0 flex h-[34px] items-center justify-between pr-1.5 pl-3 font-semibold">{name}<Button variant="ghost" onClick={() => take(says)}>Use this</Button></h4>
              <pre className={CODE}>{says.replace(/\n$/, "") || <span className="font-sans text-ink-3">Nothing. It was taken out.</span>}</pre>
            </div>
          ))}
        </div>
        <div className="border-t border-line-strong p-2">
          <h4 className="m-0 flex h-[30px] items-center justify-between pb-1 pl-1 font-semibold">
            <span>Together{!together && <span className="ml-2 font-normal text-ink-2">both, one after the other</span>}</span>
            {together?.ok ? <span className="flex items-center gap-1.5 pr-1.5 font-normal text-ok"><Check size={13} strokeWidth={2} />Checked</span> : <Button icon={Check} onClick={() => take(text)}>Looks right</Button>}
          </h4>
          <textarea aria-label="What it will say" spellCheck={false} value={text.replace(/\n$/, "")} onChange={(event) => onChange({ text: event.target.value, ok: false })} className={`${FIELD} field-sizing-content resize-none font-mono text-[12px] leading-[21px]`} />
        </div>
      </div>
      {place.after && <pre className={`${CODE} pt-2 text-ink-3`}>{place.after.replace(/\n$/, "")}</pre>}
    </div>
  );
}
