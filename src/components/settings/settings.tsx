import type { ReactNode } from "react";
import { Cloud, FileText, Laptop, Link, Palette, Plug, Sparkles, SunMoon, type LucideIcon } from "lucide-react";
import { PERSONAL_PROJECT } from "@shared/protocol";
import { version } from "../../../package.json";
import { ProjectTile, useInOrder } from "@/components/project-pick";
import { THEMES } from "@/lib/appearance";
import { chromiumVersion } from "@/lib/native";
import { useSettings } from "@/lib/settings";
import { useApp, type SettingsTab } from "@/lib/store";
import { AgentIcon } from "@/components/agent-icon";
import { AgentsPage } from "./agents-page";
import { AppearancePage } from "./appearance-page";
import { ArtifactsPage } from "./artifacts-page";
import { ExternalPage } from "./external-page";
import { FilePage } from "./file-page";
import { LookPage } from "./look-page";
import { ProvidersPage } from "./providers-page";
import { SkillsPage } from "./skills-page";

const tabs: { id: SettingsTab; label: string; icon: LucideIcon }[] = [
  { id: "appearance", label: "Appearance", icon: SunMoon },
  { id: "agents", label: "Agents", icon: AgentIcon },
  { id: "providers", label: "Providers", icon: Plug },
  { id: "skills", label: "Skills and hooks", icon: Sparkles },
  { id: "artifacts", label: "Artifacts", icon: Palette },
  { id: "external", label: "External access", icon: Link },
  { id: "device", label: "This device", icon: Laptop },
  { id: "sync", label: "Sync", icon: Cloud },
];

/** Settings (design/components/ModesSettings.html): their pages at the left, or on top in a narrow panel. */
export function Settings({ tab }: { tab: SettingsTab }) {
  const openSettings = useApp((s) => s.openSettings);
  const projects = useInOrder().filter((p) => p.id !== PERSONAL_PROJECT);
  const looks = useSettings((s) => s.settings.projects);
  const wrong = useSettings((s) => Boolean(s.file?.error));
  const its = (name: string) => {
    const look = looks[name];
    return look?.theme ? THEMES.find((t) => t.id === look.theme)?.name : look?.mode || look?.colors ? "Its own" : null;
  };
  const page = (id: SettingsTab, icon: ReactNode, label: string, says?: ReactNode) => (
    <button
      key={id}
      type="button"
      aria-current={id === tab || undefined}
      onClick={() => openSettings(id)}
      className="flex h-8 min-w-0 shrink-0 items-center gap-2.5 rounded-control px-2.5 text-left text-ink outline-none hover:bg-fill focus-visible:ring-2 focus-visible:ring-accent/40 aria-[current]:bg-fill-strong aria-[current]:font-semibold"
    >
      <span className="flex w-[18px] shrink-0 justify-center text-ink-2">{icon}</span>
      <span className="min-w-0 truncate">{label}</span>
      {says && <span className="ml-auto pl-1 text-[11.5px] font-normal whitespace-nowrap text-ink-2 @max-[640px]/settings:hidden">{says}</span>}
    </button>
  );
  const title = (text: string) => <h2 className="m-0 mx-2.5 mt-4 mb-1 text-[12px] font-medium text-ink-2 first:mt-0 @max-[640px]/settings:hidden">{text}</h2>;

  return (
    <div className="@container/settings flex h-full min-w-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 @max-[640px]/settings:flex-col">
        <nav
          aria-label="Settings"
          className="flex w-[208px] shrink-0 flex-col gap-0.5 overflow-y-auto py-5 pr-2 pl-3.5 [scrollbar-width:none] @max-[640px]/settings:w-auto @max-[640px]/settings:flex-row @max-[640px]/settings:flex-wrap @max-[640px]/settings:pr-12 @max-[640px]/settings:pb-0"
        >
          {title("Every project")}
          {tabs.map(({ id, label, icon: Icon }) => page(id, <Icon size={15} strokeWidth={1.75} />, label))}
          {projects.length > 0 && title("One project")}
          {projects.map((project) => page(`project:${project.id}`, <ProjectTile project={project} />, project.name, its(project.name)))}
          {title("The file")}
          {page("file", <FileText size={15} strokeWidth={1.75} />, "settings.json", wrong && <span title="There is a mistake in it" className="block size-1.5 rounded-full bg-bad" />)}
          <span className="mt-auto px-2.5 pt-5 text-[11.5px] leading-[1.5] text-ink-3 select-text @max-[640px]/settings:hidden">
            FlowADE {version}
            <br />
            Chromium {chromiumVersion()}
          </span>
        </nav>
        <div key={tab} className="flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-y-auto px-7 py-8">
          <div className={`flex w-full flex-col gap-3 ${tab === "artifacts" ? "max-w-[1080px]" : tab === "skills" ? "max-w-[840px]" : "max-w-[720px]"}`}>
            {tab === "providers" ? (
              <ProvidersPage />
            ) : tab === "appearance" ? (
              <AppearancePage />
            ) : tab === "agents" ? (
              <AgentsPage />
            ) : tab === "skills" ? (
              <SkillsPage />
            ) : tab === "artifacts" ? (
              <ArtifactsPage />
            ) : tab === "external" ? (
              <ExternalPage />
            ) : tab === "file" ? (
              <FilePage />
            ) : tab.startsWith("project:") ? (
              <LookPage projectId={tab.slice("project:".length)} />
            ) : (
              <p className="m-0 py-10 text-center text-ink-3">{tabs.find((t) => t.id === tab)?.label} is not built yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
