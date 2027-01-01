import { expect, test } from "bun:test";
import type { Canvas } from "@shared/protocol";
import { componentToShow, type Hit, type Selection } from "./designs";

const frame = (file: string) => ({ id: file, file });
const canvases = [
  { id: "shop", root: "/shop", slug: "shop", kind: "design", frames: [frame("pages/Cart.html")] },
  { id: "parts", root: "/shop", slug: "components", kind: "components", frames: [frame("Card.html"), frame("Icon.html")] },
] as unknown as Canvas[];
const hit = (name: string | null) => ({ component: name && { name, usedAt: null } }) as Hit;
const on = (name: string | null, more: Selection["more"] = []): Selection => ({ frameId: "pages/Cart.html", hit: hit(name), more });

test("what is selected leads to its component", () => {
  expect(componentToShow(canvases, "/shop", on("Card"))).toEqual({ name: "Card", content: { kind: "canvas", id: "parts", component: "Card.html" } });
  // One in the component that is open.
  expect(componentToShow(canvases, "/shop", on("Icon"), "Card.html")?.name).toBe("Icon");
});

test("there is nothing to go to without another component", () => {
  expect(componentToShow(canvases, "/shop", null)).toBeNull();
  expect(componentToShow(canvases, "/shop", { frameId: "pages/Cart.html", hit: null })).toBeNull();
  expect(componentToShow(canvases, "/shop", on(null))).toBeNull();
  // The one that is open, one that isn't there, one of another project, and several at once.
  expect(componentToShow(canvases, "/shop", on("Card"), "Card.html")).toBeNull();
  expect(componentToShow(canvases, "/shop", on("Gone"))).toBeNull();
  expect(componentToShow(canvases, "/other", on("Card"))).toBeNull();
  expect(componentToShow(canvases, "/shop", on("Card", [{ frameId: "pages/Cart.html", hit: hit("Icon") }]))).toBeNull();
});
