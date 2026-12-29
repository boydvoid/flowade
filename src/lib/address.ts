// What a person types in the address bar, as an address.

const SEARCH = "https://www.google.com/search?q=";
const LOCAL = /^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\]|[\w-]+\.(local|localhost|test)|10(\.\d+){3}|192\.168(\.\d+){2})(:\d+)?([/?#]|$)/i;

/** The address in some text, when it is one: "example.com/a", "localhost:3000", "https://…". */
export function webAddress(text: string): string | null {
  const typed = text.trim();
  if (!typed || /\s/.test(typed)) return null;
  if (/^(https?:\/\/|file:\/\/\/)/i.test(typed) || typed === "about:blank") return parse(typed);
  // Development servers rarely have a certificate.
  if (LOCAL.test(typed)) return parse(`http://${typed}`);
  if (typed.includes("@") || !/^([\w-]+\.)+[a-z][a-z\d-]*(:\d+)?([/?#]|$)/i.test(typed)) return null;
  return parse(`https://${typed}`);
}

/** Where the address bar goes: the address, or a search for anything else. */
export const destination = (text: string) => webAddress(text) ?? SEARCH + encodeURIComponent(text.trim());

function parse(url: string): string | null {
  try {
    return new URL(url).href;
  } catch {
    return null;
  }
}

/** The site of an address, for a tab with no title: "example.com". */
export function siteOf(url: string): string {
  try {
    const { host, protocol, pathname } = new URL(url);
    return protocol === "file:" ? (decodeURIComponent(pathname).split("/").pop() ?? "") : host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** An address as the bar shows it when it isn't being edited. */
export const shortAddress = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, "").replace(/^([^/?#]+)\/$/, "$1");
