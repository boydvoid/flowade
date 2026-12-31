// Every tag of the project, by type (design/components/TagMenu.html). It is the same to filter the board as to put tags
// on a card. Typing looks through all of them, and offers to make what isn't there.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Search } from "lucide-react";
import { isOwn, NONE, noneOf, type CardTag, type TagType } from "@shared/board";
import { TagLine, type Known } from "./tag";

type Line = { type: TagType; tag: CardTag | undefined };
const idOf = ({ tag }: Line) => tag?.id ?? NONE;

export function TagMenu({
  anchor,
  known,
  begin,
  chosen,
  counts,
  filter,
  onPick,
  onMake,
  onClose,
}: {
  anchor: HTMLElement;
  known: Known;
  /** The id of the type it opens at. */
  begin: string;
  chosen: (typeId: string, tagId: string) => boolean;
  /** How many cards have each, by the type's and the tag's id. */
  counts?: Map<string, number>;
  /** For a filter, tags can't be made, and the cards that have none can be chosen. */
  filter?: boolean;
  onPick: (type: TagType, tagId: string) => void;
  onMake?: (type: TagType, name: string) => void;
  onClose: () => void;
}) {
  const { board, threads } = known;
  const [typeId, setTypeId] = useState(begin);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const typed = query.trim();
  const type = board.types.find((one) => one.id === typeId) ?? board.types[0]!;

  const linesOf = (of: TagType): Line[] => {
    const none = filter || isOwn(of);
    const status = of.kind === "status";
    const tags: Line[] = board.tags.filter((tag) => tag.typeId === of.id).map((tag) => ({ type: of, tag }));
    // The backlog is the first of the columns. Of the other types, having none is last.
    const all = !none ? tags : status ? [{ type: of, tag: undefined }, ...tags] : [...tags, { type: of, tag: undefined }];
    return all.filter(({ tag }) => (tag?.name ?? noneOf(of)).toLowerCase().includes(typed.toLowerCase()));
  };
  const groups = (typed ? board.types : [type]).map((one) => ({ type: one, lines: linesOf(one) })).filter(({ lines }) => lines.length || !typed);
  const lines = groups.flatMap((group) => group.lines);
  const into = isOwn(type) ? board.types.find((one) => one.kind === "many")! : type;
  const makes = Boolean(typed && onMake && !board.tags.some((tag) => tag.name.toLowerCase() === typed.toLowerCase()));
  const make = () => {
    onMake?.(into, typed);
    setQuery("");
  };

  useLayoutEffect(() => {
    const [from, box] = [anchor.getBoundingClientRect(), ref.current!.getBoundingClientRect()];
    setAt({ left: Math.max(8, Math.min(from.left, innerWidth - box.width - 12)), top: Math.max(8, Math.min(from.bottom + 5, innerHeight - box.height - 12)) });
  }, [anchor]);
  useEffect(() => setActive(typed ? 0 : -1), [typed, typeId]);
  useEffect(() => {
    const onDown = ({ target }: PointerEvent) => !ref.current?.contains(target as Node) && !anchor.contains(target as Node) && onClose();
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  });

  const onKeyDown = (event: React.KeyboardEvent) => {
    const all = lines.length + (makes ? 1 : 0);
    const side = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (event.key === "ArrowDown" && all) setActive((active + 1) % all);
    else if (event.key === "ArrowUp" && all) setActive((Math.max(active, 0) - 1 + all) % all);
    else if (side && !query) setTypeId(board.types.at((board.types.indexOf(type) + side) % board.types.length)!.id);
    else if (event.key === "Enter") {
      const line = lines[active];
      if (line) onPick(line.type, idOf(line));
      else if (makes && active === lines.length) make();
    } else if (event.key === "Escape") onClose();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };

  return createPortal(
    <div ref={ref} className="tag-menu" role="dialog" aria-label="Tags" data-typed={typed ? "" : undefined} style={at ?? { visibility: "hidden" }} onKeyDown={onKeyDown}>
      <label className="tag-find">
        <Search size={13} strokeWidth={1.75} />
        <input ref={(field) => field?.focus({ preventScroll: true })} value={query} placeholder="Find a tag" aria-label="Find a tag" onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div className="tag-menu-in">
        {!typed && (
          <nav className="tag-menu-types" aria-label="Types of tags">
            {board.types.map((one) => (
              <button key={one.id} type="button" className="tag-type" aria-current={one === type} data-has={linesOf(one).some((line) => line.tag && chosen(one.id, line.tag.id)) || undefined} onClick={() => setTypeId(one.id)}>
                <span className="truncate">{one.name}</span>
              </button>
            ))}
          </nav>
        )}
        <div className="tag-menu-tags">
          {groups.map((group) => (
            <section key={group.type.id} aria-label={group.type.name}>
              {typed && <h3>{group.type.name}</h3>}
              {group.lines.map((line) => (
                <TagLine
                  key={idOf(line)}
                  tick
                  tag={line.tag}
                  type={line.type}
                  threads={threads}
                  count={counts && (counts.get(`${line.type.id}:${idOf(line)}`) ?? 0)}
                  checked={chosen(line.type.id, idOf(line))}
                  active={lines[active] === line || (active >= 0 && lines.findIndex((one) => one.type === line.type && idOf(one) === idOf(line)) === active)}
                  onPress={() => onPick(line.type, idOf(line))}
                />
              ))}
              {!group.lines.length && <p>{group.type.kind === "thread" ? "No threads yet" : onMake ? "Type a name to make one" : "None yet"}</p>}
            </section>
          ))}
          {makes && (
            <button type="button" className="tag-line" data-active={active === lines.length || undefined} onClick={make}>
              <Plus size={13} strokeWidth={1.75} />
              <span className="tag-name">{`Make “${typed}” a ${into.name.toLowerCase()} tag`}</span>
            </button>
          )}
          {typed && !lines.length && !makes && <p>No tag has this name</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
