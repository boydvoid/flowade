import { Code, FileText, Hash, Inbox, type LucideIcon } from "lucide-react";

/** The places ⌘K goes to. */
export type SectionId = "inbox" | "notes" | "design" | "code";

export type Section = { id: SectionId; label: string; icon: LucideIcon };

export const sections: Section[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "design", label: "Design", icon: Hash },
  { id: "code", label: "Code", icon: Code },
];
