// The character of each agent (design/components/AgentShapes.html). What the person picks is in the settings, and shows
// everywhere that agent does.
import { useState, type ReactNode } from "react";
import { BODIES, CHARACTERS, ownCharacter, characterOf, sameCharacter, TOPS, type Character } from "@shared/characters";
import type { Provider } from "@shared/protocol";
import { shortName } from "@/components/agents/composer";
import { Face } from "@/components/agents/parts";
import { Button, Spinner } from "@/components/ui";
import { useAppearance } from "@/lib/appearance";
import { BODY_SHAPES, TOP_SHAPES } from "@/lib/characters";
import { useProviders } from "@/lib/providers";
import { changeSettings, useSettings } from "@/lib/settings";
import { useApp } from "@/lib/store";

const STANDS = ["running", "needsYou", "done", "failed", "idle"] as const;

export function AgentsPage() {
  const providers = useProviders();
  const list = providers.data?.providers ?? [];
  const picked = useSettings((s) => s.settings.characters);
  const wrong = useSettings((s) => Boolean(s.file?.error));
  const plain = useAppearance((s) => s.box) === "plain";
  const openSettings = useApp((s) => s.openSettings);
  const [at, setAt] = useState<string | null>(null);
  const here = list.filter((p) => p.state !== "notInstalled");
  const others = list.filter((p) => p.state === "notInstalled");
  const agent = list.find((p) => p.id === at) ?? here[0] ?? others[0];

  return (
    <div className="@container flex flex-col">
      <div className="flex flex-col gap-1 pb-6">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.015em]">Agents</h1>
        <p className="m-0 text-ink-2">Each agent has its own character, so you see whose thread it is. Give any of them another.</p>
        {plain && (
          <p className="m-0 text-ink-2">
            They don’t show now, since agents are set to Plain.{" "}
            <button type="button" onClick={() => openSettings("appearance")} className="font-medium text-ink underline underline-offset-2">
              Change that in Appearance
            </button>
          </p>
        )}
      </div>
      {!agent ? (
        <p className="m-0 flex items-center gap-2 text-ink-2">{providers.isLoading ? <Spinner /> : null}{providers.isLoading ? "Looking for agents…" : (providers.error?.message ?? "No agents were found.")}</p>
      ) : (
        <div className="grid items-start gap-8 @min-[620px]:grid-cols-[212px_minmax(0,1fr)]">
          <div role="group" aria-label="Agents" className="flex flex-col">
            {[{ title: "On this Mac", its: here }, { title: "Not installed", its: others }].map(
              ({ title, its }) =>
                its.length > 0 && (
                  <div key={title} className="flex flex-col pb-4">
                    <h2 className="m-0 px-2.5 pb-1.5 text-[12px] font-medium text-ink-2">{title}</h2>
                    {its.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-current={p === agent || undefined}
                        onClick={() => setAt(p.id)}
                        className="flex h-[34px] items-center gap-2.5 rounded-control px-2.5 text-left text-ink outline-none hover:bg-fill focus-visible:ring-2 focus-visible:ring-accent/40 aria-[current]:bg-fill-strong aria-[current]:font-semibold"
                      >
                        <span className="flex [&_.face]:!text-ink">
                          <Face is="done" character={characterOf(p.id, picked)} />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{shortName(p, p.id)}</span>
                        {picked[p.id] && <small className="text-[11.5px] font-normal text-ink-3">Yours</small>}
                      </button>
                    ))}
                  </div>
                ),
            )}
          </div>
          <Picks key={agent.id} agent={agent} list={list} picked={picked} disabled={wrong} />
        </div>
      )}
    </div>
  );
}

function Picks({ agent, list, picked, disabled }: { agent: Provider; list: Provider[]; picked: Record<string, Character>; disabled: boolean }) {
  const now = characterOf(agent.id, picked);
  const rest = list.filter((p) => p.id !== agent.id);
  const twin = rest.find((p) => sameCharacter(characterOf(p.id, picked), now));
  // Its own isn't written down, so the file only has what the person chose.
  const pick = (one: Character) => void changeSettings({ characters: { [agent.id]: sameCharacter(one, ownCharacter(agent.id)) ? null : one } });
  const surprise = () => {
    const free = CHARACTERS.filter((one) => !sameCharacter(one, now) && !rest.some((p) => sameCharacter(characterOf(p.id, picked), one)));
    pick(free[Math.floor(Math.random() * free.length)]!);
  };
  return (
    <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
      {disabled && <p className="m-0 pb-4 text-bad">There is a mistake in settings.json, so this can’t be changed now.</p>}
      <div className="mb-6 flex flex-wrap items-center gap-x-[26px] gap-y-4 rounded-panel border border-line bg-lifted px-[26px] py-[22px]">
        <Face is="running" character={now} size={104} />
        <div className="min-w-0 flex-1">
          <strong className="block text-[17px] font-semibold">{shortName(agent, agent.id)}</strong>
          <div className="mt-2 mb-3.5 flex gap-3">
            {STANDS.map((is) => (
              <Face key={is} is={is} character={now} size={20} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={surprise}>Surprise me</Button>
            {picked[agent.id] && <Button onClick={() => pick(ownCharacter(agent.id))}>Use its own</Button>}
          </div>
        </div>
      </div>
      <p role="status" className="m-0 pb-[18px] text-warn empty:hidden">
        {twin && `${shortName(twin, twin.id)} looks like this too, so you can’t tell them apart.`}
      </p>
      <Choices label="Body">
        {BODIES.map((body) => (
          <Choice key={body} name={BODY_SHAPES[body].name} on={now.body === body} character={{ ...now, body }} onPick={pick} />
        ))}
      </Choices>
      <Choices label="On top">
        {TOPS.map((top) => (
          <Choice key={top} name={TOP_SHAPES[top].name} on={now.top === top} character={{ ...now, top }} onPick={pick} />
        ))}
      </Choices>
    </fieldset>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <h2 className="m-0 pb-1.5 text-[12px] font-medium text-ink-2">{label}</h2>
      <div role="group" aria-label={label} className="mb-[22px] grid grid-cols-6 gap-1.5">
        {children}
      </div>
    </>
  );
}

/** Each is shown on the character as it is now. */
function Choice({ name, on, character, onPick }: { name: string; on: boolean; character: Character; onPick: (one: Character) => void }) {
  return (
    <button
      type="button"
      title={name}
      aria-label={name}
      aria-pressed={on}
      onClick={() => onPick(character)}
      className={`grid h-[58px] place-items-center rounded-card outline-none focus-visible:ring-2 focus-visible:ring-accent/40 [&_.face-eyes]:!animate-none [&_.face]:!text-ink ${on ? "bg-lifted shadow-[0_0_0_2px_var(--accent)]" : "bg-fill hover:bg-fill-strong"}`}
    >
      <Face is="running" character={character} size={34} />
    </button>
  );
}
