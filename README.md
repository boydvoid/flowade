<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/resources/assets/logo/logo-dark.svg">
  <img alt="FlowADE" src="design/resources/assets/logo/logo-light.svg" height="48">
</picture>

FlowADE is a local-first Agentic Development Environment (the ADE in its name): agents, projects, a board of tasks, notes, design, code, changes, web pages and terminals in one desktop app.

![Meet FlowADE](docs/flowade.png)

- **Your own agents.** They run through the CLIs you already have installed and signed in to: Claude Code, Codex, Gemini CLI, Antigravity CLI, OpenCode, Cursor Agent, GitHub Copilot CLI, Qwen Code, Goose and pi. FlowADE doesn't sell or host a model.
- **Design is files.** Screens and components are HTML and CSS in your repository, so they can be compared, committed and built from like code.
- **One box for all of it.** The box you write in is the agent. It is on the design, the code, the notes and the web page, and shows what the agent is doing.
- **On your computer.** Data is in a SQLite file on your device. Speech to text runs there too. There is no FlowADE account and no telemetry.

FlowADE is young and changes quickly. It is made on macOS, and that is where it is used. The build scripts have parts for Windows and Linux, but `app:install` is for macOS only.

## Run it

There are no downloads yet, so it is built from here. You need:

- [Bun](https://bun.com) 1.3 or newer
- Git
- At least one of the agent CLIs above, signed in
- [GitHub's CLI](https://cli.github.com), `gh`, if you want pull requests in the app

```sh
git clone https://github.com/boydvoid/flowade.git
cd flowade
bun install
bun run app:dev
```

The first run fetches the speech model (107 MB) and checks it.

On a Mac, `bun run app:install` builds FlowADE, signs it and puts it in `/Applications`. Without a Developer ID certificate it is signed for your Mac only.

## What agents can do

An agent runs on your computer, as you, with the access its CLI has. Choose what it may do in the box you write in, and look at the changes before you commit them. [SECURITY.md](SECURITY.md) says how to report a problem.

What you send to an agent goes to the company behind that CLI, under your agreement with them. FlowADE itself asks the npm registry whether the CLIs have updates.

## Work on it

[CONTRIBUTING.md](CONTRIBUTING.md) has the scripts and how to send a change. [docs/architecture.md](docs/architecture.md) says where everything is, and [design/README.md](design/README.md) has the designs.

Built with Electron, React 19, TypeScript, Vite (rolldown), Tailwind v4, zustand, TanStack Query, Monaco, zod, oxlint and oxfmt, with Bun for everything.

## License

[MIT](LICENSE). What FlowADE is built on has its own licenses: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
