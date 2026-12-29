// What is sent to a chat from a design. Run with `bun test src/lib/sent.test.ts`.
import { beforeEach, expect, test } from "bun:test";
const store = new Map<string, string>();
(globalThis as any).window = globalThis; (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { openChatIn, partsOf, sendTo, takeOut, takeSent, useSent } = await import("./sent");
const { DESIGN_FORMAT } = await import("./designs");

const canvas = { id: "c", kind: "pages", name: "Pairing", folder: "/r/design/pairing", root: "/r", frames: [{ id: "f", name: "Compare", file: "pages/Compare.html" }] } as any;
const hit = (path: string, tag: string, component: any = null) => ({ path, tag, classes: [], text: "", at: { file: "pairing/pages/Compare.html", line: 4 }, component, box: {} }) as any;
const one = (path: string, tag: string) => ({ frameId: "f", hit: hit(path, tag) });
const waits = (chat: string) => (useSent.getState().byChat[chat] ?? []).map((part) => part.label);

beforeEach(() => useSent.setState({ byChat: {}, asked: null }));

test("the open chat is the one over a panel, then the one at the side, then a thread in a split", () => {
  const at = (id: string | null) => ({ key: "k", content: { kind: "thread", id }, pane: "p", openedBy: null }) as any;
  const state = { bench: true, chat: { open: true, threadId: "side" }, panes: [{ id: "p", active: "k", size: 1 }], panels: [at("split")], focused: null } as any;
  expect(openChatIn(state, { threadId: "over" })).toBe("over");
  expect(openChatIn(state, { threadId: null })).toBe("new");
  expect(openChatIn(state, null)).toBe("side");
  const closed = { ...state, chat: { open: false, threadId: "side" } };
  expect(openChatIn(closed, null)).toBeNull();
  expect(openChatIn({ ...closed, bench: false }, null)).toBe("split");
});

test("things add up in a chat's box, once each, and can be taken out", () => {
  sendTo("t", canvas, { ...one("0", "h1"), more: [one("1", "p")] });
  sendTo("t", canvas, one("0", "h1"));
  expect(waits("t")).toEqual(["p", "h1"]);
  expect(useSent.getState().asked).toEqual({ chat: "t", n: 2 });
  takeOut("t", partsOf(canvas, one("1", "p"))[0]!.key);
  expect(waits("t")).toEqual(["h1"]);
  expect(waits("other")).toEqual([]);
});

test("a whole page can be sent", () => {
  expect(partsOf(canvas, { frameId: "f", hit: null })).toMatchObject([{ label: "Compare", text: "the page “Compare” of the design “Pairing”, /r/design/pairing/pages/Compare.html." }]);
});

test("the next message takes them along, and gets them back when it couldn't go", () => {
  sendTo("t", canvas, one("0", "h1"));
  const sent = takeSent("t", "<flowade-context>\nHello\n</flowade-context>");
  expect(sent.about).toEqual(["h1"]);
  expect(sent.context).toStartWith("<flowade-context>\nHello\n");
  expect(sent.context).toContain("written at line 4 of design/pairing/pages/Compare.html");
  expect(sent.context!.match(/<\/flowade-context>/g)).toHaveLength(1);
  expect(sent.context).toContain(DESIGN_FORMAT[0]!);
  expect(waits("t")).toEqual([]);
  sent.back();
  expect(waits("t")).toEqual(["h1"]);
  // Two of the same kind are told apart by their words.
  const said = { ...one("2", "h2"), hit: { ...hit("2", "h2"), text: " Same on\n your Mac? " } };
  expect(partsOf(canvas, said)[0]!.label).toBe("h2 Same on your Mac?");
  // How designs work is said once.
  expect(takeSent("t", `<flowade-context>\n${DESIGN_FORMAT[0]}\n</flowade-context>`).context!.split(DESIGN_FORMAT[0]!)).toHaveLength(2);
  expect(takeSent("t", "same")).toMatchObject({ context: "same" });
});
