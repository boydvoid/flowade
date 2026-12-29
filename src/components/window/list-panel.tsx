// What the Area holds, in a panel at the left (design/components: InboxList, ThreadList, NotesList, DesignList and FileList).
// The same lists as the sidebar's. ⌘B shows and hides it.
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useRenaming } from "@/components/menus";
import { AreaList } from "@/components/sidebar-list";
import { spring } from "@/lib/motion";
import { usePanels } from "@/lib/panels";
import { useWindow } from "@/lib/window";

const WIDTH = 252;

export function ListPanel() {
  const open = useWindow((s) => s.list);
  const area = usePanels((s) => s.area);
  // Naming something (a new folder, a thread from its tab) happens in the list, or on the threads when those are open.
  const naming = useRenaming((s) => s.key !== null);
  useEffect(() => {
    const { list, threads, setList } = useWindow.getState();
    if (naming && !list && !threads) setList(true);
  }, [naming]);
  return (
    <>
      {/* ⌥⌘↑ and ⌥⌘↓ step through the list whether it shows or not. */}
      {!open && (
        <div hidden>
          <AreaList area={area} panel />
        </div>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.aside
            key="list"
            data-panel
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: WIDTH, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={spring}
            className="flex shrink-0 overflow-hidden rounded-panel border border-line bg-surface shadow-panel"
          >
            {/* As wide as it will be while it slides, so nothing in it reflows. */}
            <div className="flex min-h-0 shrink-0 flex-col" style={{ width: WIDTH - 2 }}>
              <AreaList area={area} panel />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
