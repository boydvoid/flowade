import { describe, expect, test } from "bun:test";
import { asksMeaning, chipFor, marked, markWords, parseWhen, takeChips, toFilters, withChip } from "./search";

const providers = [
  { id: "claude", name: "Claude Code" },
  { id: "codex", name: "Codex" },
];

describe("typed filters", () => {
  test("a finished filter word becomes a chip; one still being typed stays", () => {
    const { text, chips } = takeChips("qr is:working expiry by:ag", providers);
    expect(text).toBe("qr expiry by:ag");
    expect(chips.map((c) => [c.key, c.label])).toEqual([["status", "Working"]]);
  });

  test("words that only look like filters stay words", () => {
    expect(takeChips("is:nothing http://x ", providers).chips).toEqual([]);
  });

  test("providers match by id or by the start of their name", () => {
    expect(chipFor("in:codex", providers)).toMatchObject({ key: "provider", value: "codex", label: "Codex" });
    expect(chipFor("in:claude", providers)).toMatchObject({ value: "claude", label: "Claude Code" });
  });

  test("dates read as the start of a day", () => {
    const now = new Date(2026, 11, 22, 15, 30); // Tuesday
    expect(parseWhen("today", now)?.iso).toBe(new Date(2026, 11, 22).toISOString());
    expect(parseWhen("week", now)).toEqual({ iso: new Date(2026, 11, 15).toISOString(), label: "Last 7 days" });
    expect(parseWhen("monday", now)).toEqual({ iso: new Date(2026, 11, 21).toISOString(), label: "Since Monday" });
    // The same weekday means a week ago, not today.
    expect(parseWhen("tuesday", now)?.iso).toBe(new Date(2026, 11, 15).toISOString());
    expect(parseWhen("3d", now)?.label).toBe("Last 3 days");
    expect(parseWhen("soon", now)).toBeNull();
  });

  test("status chips add up; other kinds replace each other", () => {
    let chips = withChip([], chipFor("is:working")!);
    chips = withChip(chips, chipFor("is:waiting")!);
    chips = withChip(chips, chipFor("by:me")!);
    chips = withChip(chips, chipFor("by:agent")!);
    expect(toFilters(chips)).toEqual({ status: ["running", "needsYou"], by: "agent" });
  });
});

describe("marked text", () => {
  test("splits the host's markers into parts", () => {
    expect(marked("a \u0002QR\u0003 code")).toEqual([
      { text: "a ", hit: false },
      { text: "QR", hit: true },
      { text: " code", hit: false },
    ]);
  });

  test("marks words in text the host didn't mark, ignoring case", () => {
    expect(markWords("The QR and the qr.", ["qr"])).toBe("The \u0002QR\u0003 and the \u0002qr\u0003.");
    expect(markWords("a+b", ["a+"])).toBe("\u0002a+\u0003b");
  });
});

test("a model is only asked about more than a name", () => {
  expect(asksMeaning("the screen where you pair a phone", 0)).toBe(true);
  expect(asksMeaning("pair phone", 3)).toBe(true);
  // One word that is found, or says too little.
  for (const [text, found] of [["button", 4], ["the", 0], ["but", 0], ["", 0]] as const) expect(asksMeaning(text, found)).toBe(false);
  expect(asksMeaning("invoice", 0)).toBe(true);
});
