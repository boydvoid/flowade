# Working on FlowADE

Bugs, ideas and changes are welcome. For something large, open an issue first, so we can agree on it before you spend time on it.

## Set up

You need [Bun](https://bun.com) 1.3 or newer.

```sh
bun install
bun run app:dev
```

The development app keeps its data in `app.flowade.dev`, next to the installed app's `app.flowade`, so the two run side by side. Its Dock icon is graphite; the installed one is purple. Changes to the UI show by themselves. Run `app:dev` again after changing `host/` or `desktop/`.

When stopping a development app, stop only that one, since the installed app runs a `flowade-host` too.

## Scripts

| Script | What it does |
| --- | --- |
| `bun run app:dev` | Runs the development app |
| `bun run typecheck` | Checks the types of the UI, the host, the kit and the desktop app |
| `bun run lint` | oxlint |
| `bun run test` | The tests of the host and the UI with Bun, then `desktop/*.check.ts` in Electron's own Node, since Bun can't load `node-pty` |
| `bun run app:build` | Builds the app into `release/` |
| `bun run app:install` | Builds, signs and puts it in `/Applications` (macOS). It can run from a thread inside FlowADE: the open app keeps running, and the new build starts the next time you open it |
| `bun run icons` | Makes the icon files from the SVGs in `design/resources/assets/logo/` |

The first `app:dev`, `app:build` or `test` fetches the speech model (107 MB) into `dist-desktop/speech`.

## Send a change

1. Read [docs/architecture.md](docs/architecture.md) to find where it goes.
2. A change to how FlowADE looks starts in `design/`, and then goes in `src/`.
3. Add a test when you fix a bug or change what the host does.
4. Run `bun run typecheck`, `bun run lint` and `bun run test`.
5. Open a pull request that says what changes for the person using it, with a picture if it can be seen.

Keep a pull request to one thing. The code isn't all formatted by a tool, so please don't format files you didn't change.

What you send is under the [MIT License](LICENSE), like the rest.
