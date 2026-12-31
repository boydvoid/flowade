// The board of a project (design/components/Board.html): what its agents have to do, and the person. Everything a card
// says about itself is a tag, so tags are the only way to filter.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ListFilter, Plus, Rows3, SquareKanban, Tag as TagIcon, X } from "lucide-react";
import { isOwn, matches, NONE, noneOf, tagsOf, typeOfTag, type Card, type CardTag, type Rule, type TagType } from "@shared/board";
import { MoreButton } from "@/components/item-menu";
import { Button } from "@/components/ui";
import { tagsFrom, toggled } from "@/lib/board-edits";
import { useBoard, useBoardActions } from "@/lib/board";
import { useBoardView, useBoardViews, type BoardView } from "@/lib/board-view";
import { BoardCard } from "./card";
import { CardPanel } from "./card-panel";
import { Draft } from "./draft";
import { useStarter, type Starter } from "./start";
import { TagMark, type Known } from "./tag";
import { TagMenu } from "./tag-menu";
import { BoardTags } from "./tags";

/** A column has this many cards at first. What is done only grows. */
const MANY = 60;

/** A card being written: the tag of the column it is in, and the others it gets. */
type Writing = { at: string; tagIds: string[] };
/** What the open menu of tags is for. */
type Picking = { for: "filter" | "card" | "draft"; anchor: HTMLElement; typeId: string };

export function BoardPanel({ projectId }: { projectId: string }) {
  const { board, threads, error, refetch } = useBoard(projectId);
  const known = useMemo(() => board && { board, threads }, [board, threads]);
  if (known) return <Loaded known={known} />;
  if (!error) return null;
  return (
    <div className="board-blank">
      <strong>The board couldn't be loaded</strong>
      <p>{error.message}</p>
      <Button onClick={refetch}>Try again</Button>
    </div>
  );
}

const either = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`);

function Loaded({ known }: { known: Known }) {
  const { board, threads } = known;
  const { projectId, types } = board;
  const view = useBoardView(projectId);
  const set = useCallback((patch: Partial<BoardView>) => useBoardViews.getState().set(projectId, patch), [projectId]);
  const { add, update, addTag } = useBoardActions(projectId);
  const starter = useStarter(known);
  const [picking, setPicking] = useState<Picking | null>(null);
  const [writing, setWriting] = useState<Writing | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const filterBy = useRef<HTMLButtonElement>(null);

  // A tag, or a type, can have been deleted since it was filtered by.
  const rules = useMemo(
    () =>
      view.rules.flatMap((rule): Rule[] => {
        const tagIds = rule.tagIds.filter((id) => id === NONE || board.tags.some((tag) => tag.id === id));
        return tagIds.length && types.some((type) => type.id === rule.typeId) ? [{ ...rule, tagIds }] : [];
      }),
    [view.rules, board.tags, types],
  );
  const by = types.find((type) => type.name === view.by && type.kind !== "many") ?? types[0]!;
  const shown = useMemo(() => board.cards.filter((card) => matches(board, card, rules)), [board, rules]);
  const counts = useMemo(() => {
    const out = new Map<string, number>();
    for (const card of board.cards) for (const type of types) for (const id of tagsOf(board, card, type.id)) out.set(`${type.id}:${id}`, (out.get(`${type.id}:${id}`) ?? 0) + 1);
    return out;
  }, [board, types]);
  const open = view.tags ? undefined : board.cards.find((card) => card.key === view.open);

  const columns = useMemo(() => {
    const tags: (CardTag | undefined)[] = board.tags.filter((tag) => tag.typeId === by.id);
    const all = by.kind === "status" ? [undefined, ...tags] : [...tags, undefined];
    return all.map((tag) => ({ id: tag?.id ?? NONE, tag, cards: shown.filter((card) => tagsOf(board, card, by.id)[0] === (tag?.id ?? NONE)) }));
  }, [board, by, shown]);

  const begin = useCallback(
    (at?: string) => {
      const todo = board.tags.find((tag) => tag.value === "todo")?.id;
      const column = at ?? (by.kind === "status" ? (todo ?? NONE) : NONE);
      const from = tagsFrom(rules).filter((id) => typeOfTag(board, id)?.id !== by.id);
      // A new card is to be done, unless it is put somewhere else or filtered to be.
      const status = by.kind !== "status" && todo && !rules.some((rule) => types.find((type) => type.id === rule.typeId)?.kind === "status") ? [todo] : [];
      set({ tags: false });
      setWriting({ at: column, tagIds: [...(column === NONE ? [] : [column]), ...status, ...from] });
    },
    [board, by, rules, set, types],
  );
  const show = useCallback((key: string) => set({ open: useBoardViews.getState().byProject[projectId]?.open === key ? null : key }), [set, projectId]);
  const filter = useCallback((typeId?: string) => filterBy.current && setPicking({ for: "filter", anchor: filterBy.current, typeId: typeId ?? types.find((type) => !isOwn(type))?.id ?? types[0]!.id }), [types]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if ((document.activeElement as Element | null)?.closest("input, textarea, [contenteditable]") || document.querySelector("[role=dialog], [role=alertdialog], [role=menu]")) return;
      if (event.key === "Escape" && open) set({ open: null });
      else if (event.key === "f" && !view.tags) filter();
      else if (event.key === "c") begin();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, view.tags, filter, begin, set]);

  const chosen = (typeId: string, tagId: string) => {
    if (picking?.for === "filter") return Boolean(rules.find((rule) => rule.typeId === typeId)?.tagIds.includes(tagId));
    const has = picking?.for === "draft" ? writing?.tagIds : open?.tagIds;
    return Boolean(has && tagsOf(board, { tagIds: has }, typeId).includes(tagId));
  };
  const pick = (type: TagType, tagId: string) => {
    if (picking?.for === "filter") return set({ rules: toggled(rules, type.id, tagId) });
    const has = picking?.for === "draft" ? (writing?.tagIds ?? []) : (open?.tagIds ?? []);
    const ofType = has.filter((id) => typeOfTag(board, id)?.id === type.id);
    // Pressing one it has takes it off, but a status only makes place for another.
    const off = tagId === NONE ? ofType : has.includes(tagId) && type.kind !== "status" ? [tagId] : [];
    const on = off.length || tagId === NONE ? [] : [tagId];
    if (picking?.for === "draft" && writing) setWriting({ ...writing, tagIds: [...has.filter((id) => !off.includes(id) && !(on.length && type.kind !== "many" && ofType.includes(id))), ...on] });
    else if (open && (on.length || off.length)) update.mutate({ id: open.id, give: on, take: off });
    // One is enough where a card has only one.
    if (type.kind !== "many") setPicking(null);
  };
  const make = (type: TagType, name: string) => addTag.mutate({ typeId: type.id, name }, { onSuccess: (tag) => pick(type, tag.id) });

  const drop = (event: React.DragEvent, column: string) => {
    const card = board.cards.find((one) => one.id === dragged);
    setDragged(null);
    setOver(null);
    if (!card) return;
    event.preventDefault();
    const had = tagsOf(board, card, by.id)[0]!;
    const under = [...event.currentTarget.querySelectorAll<HTMLElement>(".board-card")].filter((el) => el.dataset.card !== card.id);
    const before = under.find((el) => el.getBoundingClientRect().top + el.offsetHeight / 2 > event.clientY)?.dataset.card ?? null;
    update.mutate({ id: card.id, before, ...(had === column ? {} : column === NONE ? { take: [had] } : { give: [column] }) });
  };

  const empty = !board.cards.length && !writing && !view.tags;
  return (
    <div className="board" data-layout={view.layout} data-by={by.kind}>
      <header className="board-head">
        {view.tags ? (
          <strong className="flex-1">Tags</strong>
        ) : (
          <>
            <button ref={filterBy} type="button" className="filter-by" title="Filter by tag (F)" aria-haspopup="dialog" aria-expanded={picking?.for === "filter"} onClick={() => (picking ? setPicking(null) : filter(rules.at(-1)?.typeId))}>
              <ListFilter size={14} strokeWidth={1.75} />
              Filter by tag
            </button>
            <div className="rules">
              {rules.map((rule) => (
                <RuleChip key={rule.typeId} rule={rule} known={known} onChange={(next) => set({ rules: rules.flatMap((one) => (one !== rule ? [one] : next ? [next] : [])) })} onTags={(anchor) => setPicking({ for: "filter", anchor, typeId: rule.typeId })} />
              ))}
              {rules.length > 0 && <button type="button" className="clear" onClick={() => set({ rules: [] })}>Clear</button>}
            </div>
            {board.cards.length > 0 && <span className="counted">{rules.length ? `${shown.length} of ${board.cards.length}` : `${board.cards.length} ${board.cards.length === 1 ? "card" : "cards"}`}</span>}
            <MoreButton
              entries={() => types.filter((type) => type.kind !== "many").map((type) => ({ key: type.id, label: type.name, icon: Rows3, checked: type === by, onSelect: () => (setWriting(null), set({ by: type.name })) }))}
              trigger={
                <button type="button" className="group-by" title={`What the ${view.layout === "cards" ? "columns" : "parts"} are`}>
                  Group by <b>{by.name}</b>
                  <ChevronDown size={12} strokeWidth={1.75} />
                </button>
              }
            />
          </>
        )}
        <div className="segments" role="group" aria-label="View">
          <button type="button" aria-pressed={!view.tags && view.layout === "cards"} onClick={() => set({ layout: "cards", tags: false })}><SquareKanban size={13} strokeWidth={1.75} />Cards</button>
          <button type="button" aria-pressed={!view.tags && view.layout === "list"} onClick={() => set({ layout: "list", tags: false })}><Rows3 size={13} strokeWidth={1.75} />List</button>
        </div>
        <button type="button" className="board-tool" title="The tags of this project" aria-label="The tags of this project" aria-pressed={view.tags} onClick={() => (setWriting(null), set({ tags: !view.tags }))}><TagIcon size={14} strokeWidth={1.75} /></button>
        <Button variant="primary" icon={Plus} title="New card (C)" className="ml-1" onClick={() => begin()}>New card</Button>
      </header>
      {view.tags ? (
        <BoardTags known={known} counts={counts} onShow={(typeId, tagId) => set({ tags: false, rules: [{ typeId, not: false, tagIds: [tagId] }] })} />
      ) : empty ? (
        <div className="board-blank">
          <SquareKanban size={22} strokeWidth={1.5} className="text-ink-3" />
          <strong>No cards yet</strong>
          <p>Agents put what they are going to do here, and move it along as they go. Ask for a card in any thread, or write the first one.</p>
          <Button variant="primary" onClick={() => begin()}>New card</Button>
        </div>
      ) : (
        <div className="board-main">
          <div className="board-columns">
            {!shown.length && !writing ? (
              <div className="none-found">
                No card has these tags
                <button type="button" onClick={() => set({ rules: [] })}>Clear the filters</button>
              </div>
            ) : (
              columns.map(({ id, tag, cards }) => {
                const here = writing?.at === id;
                // An empty status is still somewhere to drag to.
                if (!cards.length && !here && (view.layout === "list" || by.kind !== "status")) return null;
                const name = tag?.name ?? noneOf(by);
                return (
                  <section
                    key={id}
                    className="board-column"
                    aria-label={name}
                    data-over={(dragged && over === id) || undefined}
                    onDragOver={(event) => {
                      if (!dragged) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      if (over !== id) setOver(id);
                    }}
                    onDrop={(event) => drop(event, id)}
                  >
                    <header>
                      <TagMark tag={tag} type={by} threads={threads} />
                      <strong>{name}</strong>
                      <small>{cards.length || ""}</small>
                      <button type="button" className="board-tool" title="New card here" aria-label={`New card in ${name}`} onClick={() => begin(id)}><Plus size={14} strokeWidth={1.75} /></button>
                    </header>
                    <Cards starter={starter} cards={cards} known={known} open={open?.key} dragged={dragged} onOpen={show} onDrag={setDragged}>
                      {here && (
                        <Draft
                          known={known}
                          tagIds={writing.tagIds.filter((one) => one !== id || by.kind !== "status")}
                          onAdd={(title) => add.mutateAsync({ title, tagIds: writing.tagIds })}
                          onTag={(anchor) => setPicking({ for: "draft", anchor, typeId: types.find((type) => type.kind === "many")!.id })}
                          onTake={(one) => setWriting({ ...writing, tagIds: writing.tagIds.filter((other) => other !== one) })}
                          onStop={() => setWriting(null)}
                        />
                      )}
                    </Cards>
                  </section>
                );
              })
            )}
          </div>
          {open && <CardPanel key={open.id} card={open} known={known} starter={starter} onTag={(anchor, typeId) => setPicking({ for: "card", anchor, typeId })} onClose={() => set({ open: null })} />}
        </div>
      )}
      {picking && (
        <TagMenu
          key={`${picking.for}:${picking.typeId}`}
          anchor={picking.anchor}
          known={known}
          begin={picking.typeId}
          chosen={chosen}
          counts={picking.for === "filter" ? counts : undefined}
          filter={picking.for === "filter"}
          onPick={pick}
          onMake={picking.for === "filter" ? undefined : make}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  );
}

function Cards({ cards, known, starter, open, dragged, onOpen, onDrag, children }: { cards: Card[]; known: Known; starter: Starter; open: string | undefined; dragged: string | null; onOpen: (key: string) => void; onDrag: (id: string | null) => void; children: React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? cards : cards.slice(0, MANY);
  return (
    <div className="board-cards">
      {children}
      {shown.map((card) => (
        <BoardCard key={card.id} card={card} known={known} open={card.key === open} dragged={card.id === dragged} starting={starter.starting.has(card.id)} onOpen={onOpen} onDrag={onDrag} onStart={starter.start} />
      ))}
      {shown.length < cards.length && <button type="button" className="more-cards" onClick={() => setAll(true)}>{cards.length - shown.length} more</button>}
    </div>
  );
}

/** One filter, read as a sentence (design/components/TagRule.html). */
function RuleChip({ rule, known: { board }, onChange, onTags }: { rule: Rule; known: Known; onChange: (rule: Rule | null) => void; onTags: (at: HTMLElement) => void }) {
  const type = board.types.find((one) => one.id === rule.typeId)!;
  const names = rule.tagIds.map((id) => board.tags.find((tag) => tag.id === id)?.name ?? noneOf(type));
  return (
    <span className="tag-rule">
      <button type="button" className="rule-type" title="Change this filter" onClick={(event) => onTags(event.currentTarget)}>{type.name}</button>
      <button type="button" className="rule-how" title="Turn it around" onClick={() => onChange({ ...rule, not: !rule.not })}>{rule.not ? "is not" : "is"}</button>
      <button type="button" className="rule-tags" title="Change this filter" onClick={(event) => onTags(event.currentTarget)}><span>{either(names)}</span></button>
      <button type="button" className="rule-off" title="Remove this filter" aria-label={`Remove the filter on ${type.name}`} onClick={() => onChange(null)}><X size={11} strokeWidth={2} /></button>
    </span>
  );
}
