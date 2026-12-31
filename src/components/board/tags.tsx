// Every tag of the project by type, how many cards have it, and one to change beside them (design/components/BoardTags.html).
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { isBuiltIn, isOwn, NONE, TagColor, type TagType } from "@shared/board";
import { MoreButton } from "@/components/item-menu";
import { askConfirm } from "@/components/overlays";
import { Button } from "@/components/ui";
import { useBoardActions } from "@/lib/board";
import { aboutType, colorOf, NameField, Tag, TagLine, type Known } from "./tag";

type Picked = { typeId: string; tagId: string };

export function BoardTags({ known, counts, onShow }: { known: Known; counts: Map<string, number>; /** Shows the cards that have a tag. */ onShow: (typeId: string, tagId: string) => void }) {
  const { board, threads } = known;
  const { addTag, addType, removeType } = useBoardActions(board.projectId);
  const [picked, setPicked] = useState<Picked | null>(null);
  // The id of the type a tag is being made in, or "one" or "many" for a new type.
  const [making, setMaking] = useState<string | null>(null);
  const countOf = (type: TagType, id: string) => counts.get(`${type.id}:${id}`) ?? 0;
  const first = board.types.flatMap((type) => (isOwn(type) ? [] : board.tags.filter((tag) => tag.typeId === type.id)))[0];
  const at = picked && (picked.tagId === NONE || board.tags.some((tag) => tag.id === picked.tagId)) ? picked : first && { typeId: first.typeId, tagId: first.id };
  const dropType = (type: TagType) => {
    const has = board.tags.filter((tag) => tag.typeId === type.id).length;
    askConfirm({ title: `Delete the type ${type.name}?`, detail: has ? `Its ${has === 1 ? "tag goes" : `${has} tags go`} with it, also from the cards that have ${has === 1 ? "it" : "them"}.` : "No tag is of this type.", confirmLabel: "Delete", run: () => removeType.mutateAsync(type.id) });
  };
  return (
    <div className="board-tags">
      <div className="board-tags-list">
        {board.types.map((type) => {
          const tags = board.tags.filter((tag) => tag.typeId === type.id);
          const line = (tag: (typeof tags)[number] | undefined) => {
            const id = tag?.id ?? NONE;
            return <TagLine key={id} tag={tag} type={type} threads={threads} count={countOf(type, id)} checked={at?.typeId === type.id && at.tagId === id} onPress={() => setPicked({ typeId: type.id, tagId: id })} />;
          };
          return (
            <section key={type.id} className="tag-group" aria-label={type.name}>
              <header>
                <strong>{type.name}</strong>
                <small>{aboutType(type)}</small>
                {!isBuiltIn(type) && <MoreButton entries={() => [{ label: "Delete this type", icon: Trash2, danger: true, onSelect: () => dropType(type) }]} />}
                {!isOwn(type) && (
                  <button type="button" className="board-tool" title={`New ${type.name.toLowerCase()}`} aria-label={`New ${type.name.toLowerCase()}`} onClick={() => setMaking(type.id)}>
                    <Plus size={14} strokeWidth={1.75} />
                  </button>
                )}
              </header>
              {type.kind === "status" && line(undefined)}
              {tags.map(line)}
              {making === type.id && (
                <NameField
                  label="Its name"
                  onDone={(name) => {
                    setMaking(null);
                    if (name) addTag.mutate({ typeId: type.id, name }, { onSuccess: (tag) => setPicked({ typeId: type.id, tagId: tag.id }) });
                  }}
                />
              )}
              {!tags.length && making !== type.id && <p>{type.kind === "thread" ? "No threads yet" : "None yet"}</p>}
            </section>
          );
        })}
        {making === "one" || making === "many" ? (
          <NameField label={making === "one" ? "Name of the type, such as Sprint" : "Name of the type, such as Area"} onDone={(name) => (setMaking(null), name && addType.mutate({ name, many: making === "many" }))} />
        ) : (
          <MoreButton
            entries={() => [
              { label: "A card has one at most", icon: Plus, onSelect: () => setMaking("one") },
              { label: "A card can have any number", icon: Plus, onSelect: () => setMaking("many") },
            ]}
            trigger={<button type="button" className="new-type"><Plus size={13} strokeWidth={1.75} />New type</button>}
          />
        )}
      </div>
      {at && <Inspector key={at.tagId} at={at} known={known} count={counts.get(`${at.typeId}:${at.tagId}`) ?? 0} onShow={() => onShow(at.typeId, at.tagId)} />}
    </div>
  );
}

function Inspector({ at, known, count, onShow }: { at: Picked; known: Known; count: number; onShow: () => void }) {
  const { board } = known;
  const { updateTag, removeTag } = useBoardActions(board.projectId);
  const type = board.types.find((one) => one.id === at.typeId)!;
  const tag = board.tags.find((one) => one.id === at.tagId);
  const [name, setName] = useState(tag?.name ?? "");
  useEffect(() => setName(tag?.name ?? ""), [tag?.name]);
  const own = isOwn(type);
  const rename = () => {
    if (!tag || !name.trim() || name.trim() === tag.name) return setName(tag?.name ?? "");
    updateTag.mutate({ id: tag.id, name: name.trim() }, { onError: () => setName(tag.name) });
  };
  const drop = () => {
    if (!tag) return;
    if (!count) return removeTag.mutate(tag.id);
    askConfirm({ title: `Delete the tag ${tag.name}?`, detail: `${count === 1 ? "One card has" : `${count} cards have`} it. ${count === 1 ? "It stays" : "They stay"}, without the tag.`, confirmLabel: "Delete", run: () => removeTag.mutateAsync(tag.id) });
  };
  return (
    <aside className="board-tag" aria-label="The tag">
      <div><Tag id={at.tagId} type={type} known={known} /></div>
      {tag && !own && (
        <label>
          <span>Name</span>
          <input
            className="tag-field"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={rename}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              event.currentTarget.blur();
            }}
          />
        </label>
      )}
      {tag && type.kind !== "thread" && (
        <div>
          <span>Color</span>
          <div className="colors">
            {TagColor.options.map((color) => (
              <button key={color} type="button" title={color[0]!.toUpperCase() + color.slice(1)} aria-label={color} aria-pressed={tag.color === color} style={colorOf(color)} onClick={() => updateTag.mutate({ id: tag.id, color })} />
            ))}
          </div>
        </div>
      )}
      <p>{count ? `On ${count} ${count === 1 ? "card" : "cards"}` : "On no card yet"}</p>
      {!tag ? <p>What a card is without a tag of this type.</p> : type.kind === "thread" ? <p>This tag comes and goes with its thread.</p> : own && <p>FlowADE finds this one by its name, so only its color can change.</p>}
      <div className="flex gap-2">
        <Button className="h-6 px-2.5" disabled={!count} onClick={onShow}>Show its cards</Button>
        {tag && !own && <Button variant="ghost" className="h-6 px-2.5" onClick={drop}>Delete</Button>}
      </div>
    </aside>
  );
}
