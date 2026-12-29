// The theme button, at the bottom of the sidebar or on the top bar.
import { Palette } from "lucide-react";
import { Menu } from "@/components/menu";
import { APPEARANCES } from "@/components/settings/appearance-page";
import { THEMES, useAppearance } from "@/lib/appearance";

/** FlowADE's theme, and light or dark. Stays open, so they can be tried one after another. */
export function ThemeMenu({ bar = false }: { bar?: boolean }) {
  const { theme, appearance, set } = useAppearance();
  return (
    <Menu
      placement={bar ? "below" : "above"}
      align="right"
      width={200}
      entries={[
        { kind: "header", label: "Theme" },
        ...THEMES.map((t) => ({ key: t.id, label: t.name, checked: t.id === theme, keepOpen: true, onSelect: () => set({ theme: t.id }) })),
        { kind: "divider" },
        ...APPEARANCES.map((a) => ({ key: a.id, label: a.label, icon: a.icon, checked: a.id === appearance, keepOpen: true, onSelect: () => set({ appearance: a.id }) })),
      ]}
      trigger={({ open, toggle }) => (
        <button
          type="button"
          title="Theme"
          aria-expanded={open}
          onClick={toggle}
          className={bar ? "bar-button square" : `flex size-6 items-center justify-center rounded-control transition-colors duration-200 hover:bg-fill ${open ? "bg-fill-strong text-ink" : "text-ink-3"}`}
        >
          <Palette size={14} strokeWidth={1.75} />
        </button>
      )}
    />
  );
}
