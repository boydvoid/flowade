import { Code, FileText, Hash, Inbox, MessageSquare, type LucideIcon } from "lucide-react";

/** A project's Areas, in the sidebar under the project (design/components/project.elyx). */
export type SectionId = "inbox" | "agents" | "notes" | "design" | "code";

export type Section = { id: SectionId; label: string; icon: LucideIcon };

export const sections: Section[] = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "agents", label: "Agents", icon: MessageSquare },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "design", label: "Design", icon: Hash },
  { id: "code", label: "Code", icon: Code },
];
