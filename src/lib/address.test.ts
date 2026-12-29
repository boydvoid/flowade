import { expect, test } from "bun:test";
import { destination, shortAddress, siteOf, webAddress } from "./address";

test("an address is told from a search", () => {
  expect(webAddress("example.com")).toBe("https://example.com/");
  expect(webAddress(" docs.a.co/x?y#z ")).toBe("https://docs.a.co/x?y#z");
  expect(webAddress("localhost:3000/a")).toBe("http://localhost:3000/a");
  expect(webAddress("127.0.0.1:1460")).toBe("http://127.0.0.1:1460/");
  expect(webAddress("http://a.co")).toBe("http://a.co/");
  expect(webAddress("file:///tmp/a.html")).toBe("file:///tmp/a.html");
  for (const search of ["", "react", "what is example.com", "me@example.com", "1.5", "javascript:alert(1)", "localhosting"])
    expect(webAddress(search)).toBeNull();
  expect(destination("a b&c")).toBe("https://www.google.com/search?q=a%20b%26c");
});

test("addresses are shown short", () => {
  expect(siteOf("https://www.example.com/a")).toBe("example.com");
  expect(siteOf("")).toBe("");
  expect(shortAddress("https://www.example.com/")).toBe("example.com");
  expect(shortAddress("https://a.co/b/")).toBe("a.co/b/");
});
