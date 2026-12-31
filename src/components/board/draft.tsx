// A card the person is writing, at the top of its column (design/components/BoardDraft.html). Return adds it and begins
// the next one, and Esc stops.
import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { typeOfTag } from "@shared/board";
import { Button } from "@/components/ui";
import { Tag, type Known } from "./tag";

export function Draft({ known, tagIds, onAdd, onTag, onTake, onStop }: { known: Known; tagIds: string[]; onAdd: (title: string) => Promise<unknown>; onTag: (at: HTMLElement) => void; onTake: (id: string) => void; onStop: () => void }) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const add = () => {
    const title = text.trim();
    if (!title) return;
    setText("");
    field.current?.focus({ preventScroll: true });
    // What couldn't be added is still there to try again.
    onAdd(title).catch(() => setText((now) => now || title));
  };
  return (
    <form
      className="board-draft"
      onSubmit={(event) => (event.preventDefault(), add())}
      onKeyDown={(event) => {
        if (event.key === "Escape") onStop();
        else if (event.key === "Enter" && !event.shiftKey && event.target === field.current && !event.nativeEvent.isComposing) add();
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <textarea ref={field} autoFocus rows={1} value={text} placeholder="What should be done" aria-label="What should be done" onChange={(event) => setText(event.target.value)} />
      <div className="board-draft-tags">
        {tagIds.map((id) => {
          const type = typeOfTag(known.board, id);
          return type && <Tag key={id} id={id} type={type} known={known} onRemove={() => onTake(id)} />;
        })}
        <button type="button" className="tag-add" title="Add a tag" aria-label="Add a tag" onClick={(event) => onTag(event.currentTarget)}>
          <Plus size={13} strokeWidth={1.75} />
        </button>
      </div>
      <footer>
        <span>Return adds it</span>
        <Button variant="primary" type="submit" className="h-6 px-2.5" disabled={!text.trim()}>Add</Button>
      </footer>
    </form>
  );
}
