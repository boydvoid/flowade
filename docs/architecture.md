# How FlowADE is put together

- `src/` is the React UI. `desktop/` is the Electron app: it owns the window, runs the agent host and the terminals, and answers the UI through `src/lib/native.ts`.
- `src/styles/themes.css` holds the app's themes, and `src/lib/appearance.ts` the chosen one. A theme only gives colors, which `src/lib/themes.test.ts` checks: corners, spacing and fonts are in `app.css`, the same for all. The values are those in `design/styles.css`.
- The window has modes (`src/components/modes/`): one project at a time, and in it the thread, designs, code, changes, notes, web pages or terminals on the whole screen, with the box to write in on each. `src/lib/modes.ts` has which there are, `src/lib/places.ts` which one something opens in, and `rooms` in `src/lib/panels.ts` how each project was left.
- Settings are in `settings.json`, in FlowADE's data folder. `shared/settings.ts` says what can be in it, `host/src/settings.ts` reads, writes and follows it, and `src/lib/settings.ts` is the window's side. A project's own look is in it too, under the project's name.
- `desktop/browser.ts` runs the pages in browser tabs, in a profile of their own. Each is a Chromium view laid over the window where `src/components/browser/page-frame.tsx` says; while something in the UI overlaps it, a picture stands in.
- `desktop/agent.ts` lets agents use those tabs, for the `browser_` tools in `host/src/browser-tools.ts`. The host asks the person about each new site and keeps what they allowed; the app checks every step against where the page really is. The host reaches the app with a `desktop.call` notification, answered by the `desktop.reply` method.
- A video sent with a message goes to the agent as stills, since agents only take images. `src/lib/video.ts` plays FlowADE's copy, which `desktop/attached.ts` gives the page, and picks the frames where the picture changes. `forAgent` in `host/src/attachments.ts` puts them in the message, with their times and where the video is.
- `src/components/code/` is the Code section. `buffers.ts` holds the text of open files, outside the tabs that show them, and `host/src/files.ts` reads and saves them, only inside a project's folders and never over a change it hasn't seen.
- `host/` is the agent host, a Bun program compiled into one executable by `bun run host:build` (`app:dev` and `app:build` run it first). It finds the agent CLIs and, later, runs threads through them. The desktop app talks to it with JSON-RPC over stdio.
- `shared/protocol.ts` defines every host method with zod. The host and the UI both import it, so each side checks the other.
- In development, the UI's warnings and errors are printed in the `app:dev` terminal as `[ui]` lines, and the host's own log as `[host]` lines.

The designs these come from are in `design/`, and [its README](../design/README.md) says which screen is which.
