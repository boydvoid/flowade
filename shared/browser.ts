// What the agent host asks of the desktop app when an agent uses a browser tab. The host
// decides who may use what and asks the person; the desktop app knows where a page really
// is, so it is the one that checks each step against `sites`.

export type AgentCall = {
  /** The thread the agent works in, and that thread's project. */
  thread: string;
  project: string | null;
  /** The agent's name, for the tab. */
  agent: string;
  /** The sites it may use, as origins such as "https://example.com". */
  sites: string[] | "all";
  tool: string;
  args: Record<string, unknown>;
};

export type AgentReply =
  /** Nothing was done: the person has to allow this site first. */
  | { kind: "ask"; site: string }
  | { kind: "done"; text: string; image?: { data: string; mimeType: string }; isError?: boolean };

/** Who is using a tab. Held: the person took it over, and the agent waits. */
export type TabAgent = { thread: string; name: string; held: boolean };
