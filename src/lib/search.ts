// ⌘K search in the UI: what was typed becomes words and filter chips, the host answers
// with hits and counts, and opening a message asks its transcript to scroll to it.
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import type { SearchFilters, SearchHit, SearchKind } from "@shared/protocol";
import { isSmall, markPlaces } from "@shared/words";
import { hostCall } from "./host";

/** One filter as its chip shows it. `token` is what typing it looks like. */
export type Chip = { key: keyof SearchFilters; value: string; label: string; token: string };

export const STATUS_WORDS: Record<string, NonNullable<SearchFilters["status"]>[number]> = {
  waiting: "needsYou",
  working: "running",
  done: "done",
  idle: "idle",
};
const STATUS_LABELS: Record<string, string> = { waiting: "Needs you", working: "Working", done: "Done", idle: "Not started" };
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** When `after:` means, as an ISO time, and how its chip reads. Null when it isn't a date. */
export function parseWhen(word: string, now = new Date()): { iso: string; label: string } | null {
  const w = word.toLowerCase();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const daysAgo = (n: number) => new Date(start.getTime() - n * 86_400_000).toISOString();
  if (w === "today") return { iso: start.toISOString(), label: "Today" };
  if (w === "yesterday") return { iso: daysAgo(1), label: "Since yesterday" };
  if (w === "week" || w === "7d") return { iso: daysAgo(7), label: "Last 7 days" };
  if (w === "month" || w === "30d") return { iso: daysAgo(30), label: "Last 30 days" };
  const span = /^(\d+)([dw])$/.exec(w);
  if (span) {
    const days = Number(span[1]) * (span[2] === "w" ? 7 : 1);
    return { iso: daysAgo(days), label: `Last ${days} days` };
  }
  const day = DAYS.indexOf(w);
  if (day >= 0) {
    const back = (start.getDay() - day + 7) % 7 || 7;
    return { iso: daysAgo(back), label: `Since ${w[0]!.toUpperCase()}${w.slice(1)}` };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(w)) {
    const date = new Date(`${w}T00:00:00`);
    if (!Number.isNaN(date.getTime()))
      return { iso: date.toISOString(), label: `Since ${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}` };
  }
  return null;
}

/** The chip a typed `key:value` makes, or null when it isn't a filter. */
export function chipFor(token: string, providers: { id: string; name: string }[] = []): Chip | null {
  const match = /^(is|by|in|branch|after):(.+)$/i.exec(token);
  if (!match) return null;
  const key = match[1]!.toLowerCase();
  const value = match[2]!;
  const lower = value.toLowerCase();
  if (key === "is" && STATUS_WORDS[lower]) return { key: "status", value: lower, label: STATUS_LABELS[lower]!, token };
  if (key === "by" && (lower === "me" || lower === "agent"))
    return { key: "by", value: lower, label: lower === "me" ? "By you" : "By the agent", token };
  if (key === "in") {
    const provider = providers.find((p) => p.id.toLowerCase() === lower || p.name.toLowerCase().startsWith(lower));
    return { key: "provider", value: provider?.id ?? lower, label: provider?.name ?? value, token };
  }
  if (key === "branch") return { key: "branch", value, label: value, token };
  if (key === "after") {
    const when = parseWhen(value);
    return when ? { key: "after", value: when.iso, label: when.label, token } : null;
  }
  return null;
}

/**
 * Turns finished filter words (ones followed by a space) into chips, leaving the rest
 * as the words to search. A filter word still being typed stays in the text.
 */
export function takeChips(text: string, providers: { id: string; name: string }[] = []): { text: string; chips: Chip[] } {
  const chips: Chip[] = [];
  const kept: string[] = [];
  const parts = text.split(/(\s+)/);
  parts.forEach((part, index) => {
    const finished = index < parts.length - 1;
    const chip = finished ? chipFor(part, providers) : null;
    if (chip) chips.push(chip);
    else kept.push(part);
  });
  return { text: kept.join("").replace(/^\s+/, "").replace(/\s{2,}/g, " "), chips };
}

/** Chips as the host's filters. Status chips add up; the rest, the latest one wins. */
export function toFilters(chips: Chip[]): SearchFilters {
  const filters: SearchFilters = {};
  for (const chip of chips) {
    if (chip.key === "status") filters.status = [...(filters.status ?? []), STATUS_WORDS[chip.value]!];
    else if (chip.key === "by") filters.by = chip.value as "me" | "agent";
    else if (chip.key === "provider") filters.provider = chip.value;
    else if (chip.key === "branch") filters.branch = chip.value;
    else if (chip.key === "after") filters.after = chip.value;
  }
  return filters;
}

/** Adds a chip, replacing one of the same key unless several can apply (status). */
export function withChip(chips: Chip[], chip: Chip): Chip[] {
  if (chips.some((c) => c.key === chip.key && c.value === chip.value)) return chips;
  return [...chips.filter((c) => chip.key === "status" || c.key !== chip.key), chip];
}

export function useSearch(text: string, projectId: string | null, kind: SearchKind | null, filters: SearchFilters) {
  const trimmed = text.trim();
  return useQuery({
    queryKey: ["search", trimmed, projectId, kind, filters],
    queryFn: () => hostCall("search.query", { text: trimmed, projectId, kind: kind ?? undefined, filters }),
    enabled: trimmed.length > 0,
    // Keep showing the last answer while the next one comes, so results don't blink.
    placeholderData: keepPreviousData,
    staleTime: 5_000,
  });
}

/**
 * Whether a model should look for what these words mean: when they are more than a name, or
 * when one long enough to say something is on no design.
 */
export function asksMeaning(text: string, found: number): boolean {
  const telling = text.toLowerCase().split(/\s+/).filter((word) => word && !isSmall(word));
  return telling.length > 1 || (found === 0 && telling.some((word) => word.length > 3));
}

export type DesignHit = Extract<SearchHit, { kind: "design" }>;
export const designHitKey = (hit: DesignHit) => `design:${hit.canvasId}:${hit.frameId ?? ""}`;

/** How many found by their words come before what a model found, so that is never far down. */
export const BEFORE_MEANING = 8;

/** Those found by their words that come after that, without the ones a model found too. */
export function afterMeaning(plain: DesignHit[], meant: DesignHit[]): DesignHit[] {
  const known = new Set(meant.map(designHitKey));
  return plain.slice(BEFORE_MEANING).filter((hit) => !known.has(designHitKey(hit)));
}

/** How long nothing is typed before a model is asked. */
const SETTLED = 700;

/**
 * Designs that fit what was typed by meaning, which come after those found by their words
 * (`plain`, undefined until they are there). Without a model, or when it fails, there are none.
 */
export function useMeaning(text: string, projectId: string | null, plain: DesignHit[] | undefined, from: "list" | "jump") {
  const trimmed = text.trim().slice(0, 300);
  const wanted = plain !== undefined && asksMeaning(trimmed, plain.length) ? trimmed : "";
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(setSettled, wanted ? SETTLED : 0, wanted);
    return () => clearTimeout(timer);
  }, [wanted]);
  const asked = useQuery({
    queryKey: ["design-meaning", settled, projectId],
    queryFn: () => hostCall("design.find", { text: settled, projectId, from }),
    enabled: settled !== "" && settled === wanted,
    // An answer is kept a while. When there was none, it is asked again the next time.
    staleTime: (query) => (query.state.data?.asked ? 300_000 : 0),
    refetchOnWindowFocus: false,
    retry: false,
  });
  if (!wanted || settled !== wanted) return { hits: [], looking: wanted !== "" };
  const known = new Set(plain!.slice(0, BEFORE_MEANING).map(designHitKey));
  const hits = (asked.data?.hits ?? []).filter((hit): hit is DesignHit => hit.kind === "design" && !known.has(designHitKey(hit)));
  return { hits, looking: asked.isFetching && !hits.length };
}

/** Splits text with match markers into plain and matched parts. */
export function marked(text: string): { text: string; hit: boolean }[] {
  const parts: { text: string; hit: boolean }[] = [];
  // The markers are control characters on purpose: they can't appear in real text.
  // oxlint-disable-next-line no-control-regex
  for (const piece of text.split(/(\u0002[^\u0003]*\u0003)/)) {
    if (!piece) continue;
    if (piece.startsWith("\u0002")) parts.push({ text: piece.slice(1, -1), hit: true });
    else parts.push({ text: piece, hit: false });
  }
  return parts;
}

/** Wraps each place a word appears in match markers, for text the host didn't mark. */
export function markWords(text: string, words: string[]): string {
  return markPlaces(text, words.filter(Boolean).map((w) => w.toLowerCase()));
}

/** A message the transcript should scroll to and flash once it shows. */
export const useReveal = create<{ itemId: string | null; set: (itemId: string | null) => void }>((set) => ({
  itemId: null,
  set: (itemId) => set({ itemId }),
}));
