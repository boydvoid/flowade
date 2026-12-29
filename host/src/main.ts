// The host binary has two jobs. Started by the app, it is the agent host (host.ts).
// Started as `flowade-host mcp --stdio`, it is the MCP relay agents use to reach
// FlowADE's notes and projects (mcp-stdio.ts).
if (process.argv.includes("mcp")) {
  const { runStdio } = await import("./mcp-stdio");
  await runStdio();
  process.exit(0);
} else {
  await import("./host");
}
export {};
