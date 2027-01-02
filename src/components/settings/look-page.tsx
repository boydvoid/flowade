// How FlowADE looks in one project (design/components/ModesSettings.html). You are in it while you choose, so you see it.
import { useEffect, useState } from "react";
import { projectName, ProjectTile } from "@/components/project-pick";
import { Button } from "@/components/ui";
import { COLORS, lookOf, useAppearance, type ColorName, type Side } from "@/lib/appearance";
import { usePanels } from "@/lib/panels";
import { changeLook, useSettings } from "@/lib/settings";
import { useProjects } from "@/lib/threads";
import { LightOrDark, ThemeCards, Way } from "./appearance-page";

const NAMES: Record<ColorName, string> = { window: "Window", screen: "Screen", text: "Text", accent: "Accent" };

/** Which side shows now. */
function useSide(): Side {
  const [query] = useState(() => matchMedia("(prefers-color-scheme: dark)"));
  const [dark, setDark] = useState(query.matches);
  useEffect(() => {
    const look = () => setDark(query.matches);
    query.addEventListener("change", look);
    return () => query.removeEventListener("change", look);
  }, [query]);
  return dark ? "dark" : "light";
}

/** The colors the window has on, as #rrggbb. */
function useShown(side: Side): Record<ColorName, string> {
  const worn = useAppearance((s) => s.worn);
  const read = () => {
    const styles = getComputedStyle(document.documentElement);
    return Object.fromEntries((Object.keys(COLORS) as ColorName[]).map((name) => [name, styles.getPropertyValue(COLORS[name]).trim().slice(0, 7)])) as Record<ColorName, string>;
  };
  const [shown, setShown] = useState(read);
  useEffect(() => setShown(read()), [worn, side]);
  return shown;
}

export function LookPage({ projectId }: { projectId: string }) {
  const projects = useProjects();
  const project = projects.data?.find((p) => p.id === projectId);
  const settings = useSettings((s) => s.settings);
  useEffect(() => {
    if (project) usePanels.getState().setProject(project.id, { page: true });
  }, [project]);
  const side = useSide();
  const shown = useShown(side);
  if (!project) return projects.isSuccess ? <p className="m-0 py-10 text-center text-ink-3">This project was deleted.</p> : null;
  const name = project.name;
  const own = settings.projects[name] ?? {};
  const worn = lookOf(settings, name);
  const change = (patch: Parameters<typeof changeLook>[1]) => void changeLook(name, patch);
  return (
    <>
      <div className="flex flex-col gap-1 pb-2">
        <h1 className="m-0 flex items-center gap-2 text-[15px] font-semibold">
          <ProjectTile project={project} />
          {projectName(project)}
        </h1>
        <p className="m-0 leading-[1.5] text-ink-2">How FlowADE looks while you are in {projectName(project)}. What you don't choose here is the same as in every project.</p>
      </div>
      <Line title="Light or dark">
        <LightOrDark value={own.mode ?? null} onChange={(mode) => change({ mode })} also={<Way on={own.mode === undefined} onClick={() => change({ mode: undefined })}>Same</Way>} />
      </Line>
      <Line title="Theme">{own.theme && <Button onClick={() => change({ theme: undefined })}>Same as every project</Button>}</Line>
      <ThemeCards value={worn.theme} onChange={(theme) => change({ theme })} />
      <Line title="Its own colors">{own.colors && <Button onClick={() => change({ colors: undefined })}>Use the theme's</Button>}</Line>
      <p className="m-0 text-ink-2">
        Change a color of the theme, only in {projectName(project)}. These are for {side}. The other side keeps its own.
      </p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(136px,1fr))] gap-2.5">
        {(Object.keys(COLORS) as ColorName[]).map((color) => (
          <Well key={`${side}:${color}`} name={NAMES[color]} value={shown[color]} onChange={(value) => change({ colors: { ...own.colors, [side]: { ...own.colors?.[side], [color]: value } } })} />
        ))}
      </div>
    </>
  );
}

const Line = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="flex min-h-8 flex-wrap items-center justify-between gap-2.5 pt-2">
    <h2 className="m-0 font-semibold">{title}</h2>
    {children}
  </div>
);

/** A color to pick. While it is dragged, the file is written only now and then. */
function Well({ name, value, onChange }: { name: string; value: string; onChange: (value: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    if (picked === null) return;
    const timer = setTimeout(() => {
      onChange(picked);
      setPicked(null);
    }, 90);
    return () => clearTimeout(timer);
  }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const shows = picked ?? value;
  return (
    <label className="flex items-center gap-2.5 rounded-card border border-line bg-lifted px-2.5 py-2">
      <input
        type="color"
        value={shows}
        onChange={(event) => setPicked(event.target.value)}
        className="size-7 shrink-0 overflow-hidden rounded-control border border-line-control bg-transparent p-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
      />
      <span className="flex min-w-0 flex-col">
        {name}
        <span className="font-mono text-[11.5px] text-ink-2">{shows}</span>
      </span>
    </label>
  );
}
