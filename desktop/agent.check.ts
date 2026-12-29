// Run by scripts/check-desktop.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { address, keyOf, siteOf } from "./agent";

test("agents only open web addresses", () => {
  assert.equal(address("example.com/a").href, "https://example.com/a");
  assert.equal(address("localhost:3000").href, "http://localhost:3000/");
  for (const bad of ["file:///etc/passwd", "javascript:alert(1)", "data:text/html,x", "chrome://settings", "about:blank", ""])
    assert.throws(() => assert.equal(address(bad).protocol, "never:"), Error, bad);
});

test("a site is an exact origin", () => {
  assert.equal(siteOf("https://example.com/a?b"), "https://example.com");
  assert.notEqual(siteOf("http://example.com"), siteOf("https://example.com"));
  assert.notEqual(siteOf("https://example.com.evil.test"), "https://example.com");
  for (const none of ["file:///a", "about:blank", "", "data:text/html,x"]) assert.equal(siteOf(none), null);
});

test("agents press keys, but no shortcut that reaches the clipboard or FlowADE", () => {
  assert.deepEqual(keyOf("Enter")!.text, "\r");
  assert.equal(keyOf("Shift+Tab")!.modifiers, 8);
  assert.equal(keyOf("Shift+a")!.text, "A");
  assert.equal(keyOf("+")!.text, "+");
  assert.deepEqual(keyOf("Meta+a")!.commands, ["selectAll"]);
  for (const bad of ["Meta+c", "Meta+v", "Control+v", "Meta+w", "Meta+q", "Hyper+a", "constructor", ""]) assert.equal(keyOf(bad), null, bad);
});
