// The sidebar, for the window that has one (src/lib/appearance.ts),
// built on shadcn's Sidebar: the workspace, search and a new thread, then the Areas, with every
// project in their lists. Its toggle or ⌘B hides it completely; the toolbar then holds the
// toggle instead (design/screens/sidebar-hidden.elyx).
import { ChevronsUpDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { AreaList } from "@/components/sidebar-list";
import { ThemeMenu } from "@/components/theme-menu";
import {
  Sidebar as Side,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { spring } from "@/lib/motion";
import { sections } from "@/lib/sections";
import { useApp } from "@/lib/store";
import { useArea, usePanels } from "@/lib/panels";
import { useJump } from "@/components/panels/jump";
import { useWaiting } from "@/components/project-pick";

/** The sidebar sits straight on the window chrome, with no border of its own. */
export function Sidebar() {
  const focusedContent = usePanels((s) => s.panels.find((p) => p.key === s.focused)?.content);
  const inSettings = focusedContent?.kind === "settings";
  const area = useArea();
  const openSection = useApp((s) => s.openSection);
  const openSettings = useApp((s) => s.openSettings);
  const newThread = useApp((s) => s.newThread);
  const waiting = useWaiting();

  return (
    <Side collapsible="offcanvas" className="group-data-[side=left]:border-r-0">
      {/* Space for the traffic lights. The whole strip drags the window. */}
      <SidebarHeader data-drag-region className="h-[44px] shrink-0 flex-row items-center justify-end gap-0 px-2 py-0">
        <SidebarTrigger title="Hide the sidebar (⌘B)" className="text-ink-3 hover:text-ink-2" />
      </SidebarHeader>

      <SidebarContent className="gap-0 overflow-hidden">
        {/* The workspace. Personal for now; team Workspaces join this menu later. */}
        <div className="px-2">
          <div className="flex h-[30px] items-center gap-2 rounded-control px-2 text-ink-2">
            <span className="flex size-[18px] items-center justify-center rounded-[5px] bg-ink text-[10px] font-semibold text-surface">
              P
            </span>
            <span className="flex-1 text-[12.5px] font-medium">Personal</span>
            <ChevronsUpDown size={14} strokeWidth={1.75} className="text-ink-3" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2 pt-1.5 pb-3">
          <button
            type="button"
            title="Search (⌘K)"
            onClick={() => useJump.getState().set(true)}
            className="flex h-7 flex-1 items-center gap-2 rounded-control bg-fill pr-1.5 pl-2 text-left text-ink-3 transition-colors hover:bg-fill-strong"
          >
            <Search size={14} strokeWidth={1.75} />
            <span className="flex-1">Search</span>
            <span className="text-[11px]">⌘K</span>
          </button>
          <motion.button
            type="button"
            title="New thread (⌘N)"
            onClick={() => newThread()}
            whileTap={{ scale: 0.92 }}
            className="flex size-7 items-center justify-center rounded-control border border-line bg-lifted text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-sunken"
          >
            <Plus size={15} strokeWidth={1.75} />
          </motion.button>
        </div>

        <SidebarMenu className="gap-px px-2">
          {sections.map(({ id, label, icon: Icon }) => {
            const active = area === id;
            return (
              <SidebarMenuItem key={id}>
                <SidebarMenuButton
                  onClick={() => openSection(id)}
                  className={`relative h-[30px] gap-2 rounded-control px-2 text-[13px] font-medium transition-colors duration-200 ${
                    active ? "text-ink hover:bg-transparent hover:text-ink" : "text-ink-2 hover:bg-fill hover:text-ink-2"
                  }`}
                >
                  {/* One highlight that slides to the focused tab's Area. */}
                  {active && (
                    <motion.span layoutId="sidebar-area" transition={spring} className="absolute inset-0 rounded-control bg-fill-strong" />
                  )}
                  <Icon size={15} strokeWidth={1.75} className={`relative ${active ? "text-ink" : "text-ink-3"}`} />
                  <span className="relative flex-1">{label}</span>
                  {id === "inbox" && waiting > 0 && <span className="relative text-[11.5px] text-ink-3">{waiting}</span>}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>

        <AreaList area={area} />
      </SidebarContent>

      <SidebarFooter className="h-10 flex-row items-center gap-2 px-4 py-0">
        <span className="size-[7px] rounded-full bg-ok" />
        <span className="flex-1 text-[12px] font-medium text-ink-2">This device</span>
        <ThemeMenu />
        <button
          type="button"
          title="Settings"
          onClick={() => openSettings()}
          className={`flex size-6 items-center justify-center rounded-control transition-colors duration-200 hover:bg-fill ${
            inSettings ? "bg-fill-strong text-ink" : "text-ink-3"
          }`}
        >
          <SlidersHorizontal size={14} strokeWidth={1.75} />
        </button>
      </SidebarFooter>
    </Side>
  );
}
