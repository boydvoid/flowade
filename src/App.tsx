import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { closeSettings } from "@/components/modes/list";
import { ModesWindow } from "@/components/modes/modes-window";
import { Overlays, toast } from "@/components/overlays";
import { Jump, useJump } from "@/components/panels/jump";
import { askProject, useLastProject } from "@/components/project-pick";
import { stepList } from "@/components/sidebar-list";
import { useBrowserEvents } from "@/lib/browser";
import { saveFocused, useFileWatch } from "@/lib/files";
import { focusBox, goMode, modesNow, stepMode, useOwners } from "@/lib/modes";
import { begin, usePanels } from "@/lib/panels";
import { settingsTell, useSettingsFile } from "@/lib/settings";
import { useApp } from "@/lib/store";
import { terminalKey } from "@/lib/terminal-sessions";
import { useThreadEvents } from "@/lib/threads";
import { useWindow } from "@/lib/window";

settingsTell.problem = (text) => toast(text);
begin();

/** The app window, with one mode of a project on the screen at a time. */
export function App() {
  useSettingsFile();
  useThreadEvents();
  useLastProject();
  useKeys();
  useBrowserEvents();
  useFileWatch(useQueryClient());

  return (
    // Motion follows the system's Reduce motion setting.
    <MotionConfig reducedMotion="user">
      <div className="app-window relative h-full">
        <Owners />
        <ModesWindow />
        <Jump />
        <Overlays />
      </div>
    </MotionConfig>
  );
}

/** By itself, as what it follows changes often. */
function Owners() {
  useOwners();
  return null;
}

/**
 * Keys that work anywhere. ⌘1 to ⌘8 go to a mode, ⌥⌘← and ⌥⌘→ to the one beside, and ⌘J puts the keyboard in the
 * box. ⌘N starts a thread, ⌥⌘↑ and ⌥⌘↓ go to the one before or after, and ⌘O chooses the project of a new one. ⌘K
 * jumps, ⌘P finds a file, ⌘S saves the open one, ⌘B is the sidebar, and ⌘, opens and closes Settings. ⌘T opens a web
 * page, ⇧⌘[ and ⇧⌘] or ⌃Tab go through them, and ⌘W closes one or leaves the mode.
 * The terminal takes its keys first: ⌃` anywhere, and the ones in terminalKey while a shell has the keyboard.
 */
function useKeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (terminalKey(event)) {
        event.preventDefault();
        return;
      }
      const panels = usePanels.getState();
      if (event.ctrlKey && event.key === "Tab") {
        event.preventDefault();
        panels.tabStep(event.shiftKey ? -1 : 1);
        return;
      }
      if (!event.metaKey || event.ctrlKey) return;
      const app = useApp.getState();
      const key = event.key.toLowerCase();
      const mode = /^[1-9]$/.test(key) ? modesNow()[Number(key) - 1] : undefined;
      const arrow = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      const vertical = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
      let handled = true;
      if (event.altKey && !event.shiftKey && arrow) stepMode(arrow);
      else if (event.altKey && !event.shiftKey && vertical) stepList(vertical);
      else if (event.shiftKey && (event.code === "BracketLeft" || event.code === "BracketRight")) panels.tabStep(event.code === "BracketLeft" ? -1 : 1);
      else if (event.altKey || event.shiftKey) handled = false;
      else if (mode) goMode(mode);
      else if (key === "j") focusBox();
      else if (key === "n") app.newThread();
      else if (key === "k") useJump.getState().set(!useJump.getState().open);
      else if (key === "p") useJump.getState().set(true, "file");
      else if (key === "s") handled = saveFocused();
      else if (key === "o") askProject();
      else if (key === "t") panels.newTab();
      else if (key === "w") panels.close();
      else if (key === "b") useWindow.getState().setList(!useWindow.getState().list);
      else if (key === ",") {
        if (!closeSettings()) app.openSettings("appearance");
      } else handled = false;
      if (handled) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
