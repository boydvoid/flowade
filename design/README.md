# FlowADE design

FlowADE's own designs, as plain HTML and CSS. Open this repo as a project in FlowADE, and they are under Design.

- `styles.css` has the tokens and the themes everything uses.
- `components/` has the parts, one file each. A page or another component uses one by its name, such as `<Button>`.
- Every other folder with a `canvas.json` is a design, with its screens in `pages/`.
- `fonts/` and `three/` are what they load.
- `resources/assets/logo/` has the logo and the app icons. `bun run icons` makes the files the app uses from them.

## Design system

`system/` shows it, in four pages, made of the components themselves. It has three layers, and each is made only of the ones under it:

1. **Foundations** are the tokens in `styles.css`: color, type, space, size, corners, elevation and motion.
2. **Primitives** are the smallest components, such as `Button`, `Input`, `Checkbox`, `Badge` and `Tooltip`. They use only foundations and other primitives.
3. **Patterns** are components for something people do, such as `Form`, `TagRule`, `Sidebar` and `Sheet`, and then each part of FlowADE's own.

The folders in `components/canvas.json` say which layer a component is in. The fourth page is how it is kept, with the WCAG 2.2 AA checklist. A component has:

- a comment at its top, with what it is for and what it can be given
- an example of each state it can be in, also focused, off and wrong
- a folder under Primitives or Patterns
- type, space and corners from `styles.css`. What draws a phone or someone's app has its own, and is listed in the test.

`system.test.ts` checks these, that an icon button says what it does, and that text and the focus ring can be seen in every theme, light and dark. It runs with `bun run test`. Where a part only works by moving, the design moves. The app then fades it, or lets it stand still, for who asks their system for less motion.

The edge of what you type in or press is `--line-control`, and every other line is `--line` or `--line-strong`. Text in the accent on `--accent-soft` is `--accent-ink`.

In the app the tokens are in `src/styles/app.css` and `themes.css`, and `src/lib/themes.test.ts` checks that each color is the one here. `Button` is in `src/components/ui/index.tsx`.

What lies from edge to edge in something that cuts off, such as a `MenuItem`, has its focus ring inside (`outline-offset: -2px`).

## New FlowADE

FlowADE has one window, the one under [Modes](#modes). The other windows here came before it and are kept as designs only. Their parts, such as the thread, the canvas and the changes, are still in the app.

`new-flowade/` is the window with Areas. The Areas are across the top, and a sidebar at the left lists what the open one holds: threads, notes, designs, files, or what reached the Inbox. ⌘B hides it. A thread has no tab: choosing one in the sidebar shows it in place of the last. The thread is in the chat, which is always right of what is open (`components/ChatPanel.html`). ⌘J collapses it to a strip at the right edge, and ⇧⌘J lets it float over the window, where it collapses to its header. Both are remembered, the same in every Area. Notes, designs, files, pages and changes have tabs. A button in the top bar says how the threads stand, and opens them over the window, each as a lane over time.

Its ten themes are in `styles.css`, each light and dark. Pure is the default. Switch between them with the theme menu on a canvas, and change them in Styles. A theme only gives colors: corners, spacing, sizes and fonts are the same in every one, and no component goes by the theme. Every theme has the same layers, darkest at the bottom in light and in dark: `--chrome` for the window, `--surface` for a panel, `--lifted` for what lies on a panel. The other fonts in `fonts/` are for the launch video, each with its license.

Its screens are built from `components/`, which has the parts of the app: controls, menus and sheets, what a thread shows, and each Area's own parts. Change a part there and each screen that uses it follows.

## Workbench

`one-conversation/` is a window without Areas or tabs. The chat has a fixed place at the right, with its thread's name over it, and beside it is a bench with the design, code, note and terminal you put there. ⌘J hides the chat and brings it back. Picking a thread brings it back too. Nothing moves unless you move it, and the arrangement is the same in every thread. Another thread's question comes to the chat you are in. The window is `components/Workbench.html`, with `Piece`, `BenchTool` and `FromThread`. The design also selects the same part in the chat, the design and the code at once. In the app, an open design file goes to the line of what is selected on the canvas, and no more than that yet.

## New sidebar

`new-sidebar/` is the next sidebar of the workbench. It shows one list at a time, chosen at its top, in place of all four under each other. Design comes first: `components/DesignTree.html` puts components in folders, and the pages in a design too, as designs already could be. Things are dragged there, or picked and grouped with ⌘G, or an agent sorts them. Each part can be grouped by when things changed instead, and components by the designs that use them. Folders only change the list and never move a file: they are in the `canvas.json` of the design, or of the components, as `folders` and a `folderId` on each frame. `Sidebar` is around it, with `SideTabs`, `TreeHead` and `TreeRow`.

## Changes and pull requests

`changes/` shows how work gets from your files to main, on the bench. `components/Trail.html` is that way as a line: not committed, commits, pull request, main. What it stops at is under it, and `NextStep` at the bottom always holds what to do next. `Review` is the diff editor: changed files in one scroll, in one column or side by side, with a tick on each change for what goes in the commit. The new side can be typed in, and lines you pick go to the chat with `LineAsk`. In the app it is `src/components/changes/`, with what goes in a commit in `src/lib/changes.ts`, and the host does the Git in `host/src/changes.ts` and the GitHub, through its command `gh`, in `host/src/pulls.ts`. Two things are a design only: an agent that keeps at a pull request by itself, and one that puts what it found on the lines of someone else's. In the app it says that in the chat.

## Design changes apart from code

`design-changes/` keeps what changed in the design folder out of the code's changes. Changes has two parts, Code and Design (`components/ChangeKinds.html`), on the same branch and in the same pull request. Each has its own list and its own commit, and "Commit both" makes one of them. The lines on the tab are only the code's. A design is listed by its name, and shown as it was and as it is (`BeforeAfter`), with its lines a click away. A changed component is one change that says how many pages it is on. The panel is `BothChanges`, with `DesignRow` and `DesignChange`. In the app the two parts are `src/components/changes/kinds.tsx`, what a design is called is in `src/lib/design-changes.ts`, and `parted` in `host/src/changes.ts` tells designs from code. The pictures are `src/components/changes/pictures.tsx`, and `host/src/design/shots.ts` reads the designs of a commit out of Git for them. A changed component also lists the pages it is on, by itself or in another component, and pressing one shows what changes there.

## Every pull request, on any host

`pull-requests/` shows the open pull requests of every project in Changes, beside this thread's own (`components/PullPlaces.html`). What waits for you is first, and each `PullRow` says the one thing to know now. One opens in the screen `changes/` has, where you comment, approve, ask for changes and merge, with the rest in a menu in its `PullHead`. It is the same for GitHub, GitLab, Bitbucket, Azure DevOps, Forgejo and Gitea: only the number, the words and what the host allows differ. Hosts come from the projects' Git remotes, and are connected in Settings. The app has all of it for GitHub, through `gh`, in `src/components/changes/`: the list is `open-pulls.tsx`, one pull request is `one-pull.tsx`, and what can be done with it is `controls.tsx`. The other hosts, connecting them in Settings, and the switch that lets agents write on a host are a design only.

## Speech to text

`speech/` shows speaking a message instead of typing it. The microphone is beside the send button in `components/Write.html`, and ⇧⌘D presses it. The words go in the message as you say them, lighter while they may still change. The check keeps them to edit, the arrow sends them, and Escape puts the message back as it was. The agent's character comes up from behind the box with headphones on, moves with how loud you are, and takes its pencil for the last words. It doesn't come while it works, since it is in the chat then. In the app the words come from a model on the computer, and it is `Composer` in `src/components/agents/composer.tsx`.

## The box is the agent

`alive/` is another way to do it: the box you write in is the agent's body, instead of the agent coming up from behind it. `components/Alive.html` takes the place of `Write`, `Blob` and `Doing` in a chat, and `three/box.js` draws its body behind the text. Each key is a ripple, its head goes along with the text, your voice runs along its edge, and what you send leaves it as a drop. It has the color of the theme's cards, with its eyes and send button in the accent, and `kind="bold"` is all in the accent. In the app it is `Composer` in `src/components/agents/composer.tsx`, with its body in `src/lib/box/`. Under Appearance the person can have a plain box instead.

While the agent works, the box itself rises into what it does, never an object standing on it, the same states as `components/Blob.html`: thoughts, a book, a magnifying glass, a pencil, blocks, a drop, a terminal, a world, three heads, and "!" and a check when it needs you or is done. They are the `SHAPES` in `three/box.js`, `data-is` on `Alive` picks one, and `data-doing` is the few words beside it. Typing always brings its own head back. `agent/pages/InTheBox.html` has all of them. In the app they are `src/lib/box/shapes.ts`, picked by what `src/lib/at-work.ts` says the thread does. There the last line of the chat already says it in words, so the box doesn't.

## Artifacts in a chat

An agent can show an artifact in its thread whenever a chart, a diagram, a mockup or something to try says it better than text. It is `components/Artifact.html`, the same as in a note, and lies between the messages where the agent made it. It is as tall as what is in it, opens over the whole window, and a change is asked for by writing. In the app it is `src/components/agents/shown-artifact.tsx`, and the agent's tools for it are `artifact_guide` and `show_artifact` in `host/src/external.ts`.

The designs an agent drew are at the end of its answer, with small pictures of their pages (`components/ShownDesigns.html`). Pressing one opens Design at it. A design the agent links to is there too, and comes first. In the app it is `src/components/agents/shown-designs.tsx`, and which ones they are is in `src/lib/shown-designs.ts`.

## Artifacts to keep

What an agent writes to be read or kept, such as a plan, a report or a page, is an artifact too, in Markdown or HTML. Artifacts is a mode, after Notes, with all of the project's and the one that is open. One can also be beside the thread, or whatever mode is on the screen (`components/Documents.html`): a new one opens there by itself in the thread it was written in, and the line it leaves in that thread (`components/ShownDocument.html`) opens it again. From there it can go to its mode. A change is asked for by writing, and earlier versions can be read and brought back. What the person writes is a note. In the code, and in the agents' tools such as `create_document`, these are documents, to tell them from the artifacts in a chat or a note, which are small apps. In the app it is `src/components/documents.tsx` and `src/components/agents/shown-document.tsx`.

## The character on every panel

`character/` puts the agent on the panels themselves. Each panel's header has it in the middle: asleep when nothing is going on there, and awake with a few words while an agent works, needs you or is done. Click it and the same body grows into a chat over the panel, with its thread, a new one, or a list to pick from. You write in `Alive` there, and the face goes from the top of the chat to that box. With the plain box chosen under Appearance it is `Write`. The chat can move to the side too. It is `components/Perch.html`, drawn by `three/box.js`, with `Face` for the threads in the sidebar and `AgentBench` for the window around them. The panels are on `components/Reel.html`, one strip at full height that goes on past the sides of the window, as in Hyprland's scrolling layout. Another panel makes the strip longer and never the others smaller. Nothing moves unless you move it, so the tools at the top are its map: lit for what is in sight, with the face of an agent that is somewhere else. With `data-look="plain"` on anything around them the same things are a pill, a card and status marks, and do the same. Start with the TryIt page, which can be used. In the app the strip is `src/components/bench/pieces.tsx`, the agent on a panel `src/components/bench/perch.tsx`, and what each one shows comes from `src/lib/standing.ts`.

## Command K is the agent

`command-k/` makes what ⌘K opens the agent too: the box is its body, and its head is on the top edge, as in `Alive`. The head comes up as it opens, goes along with what you type, looks down at the row you reach with the arrows, and tilts when nothing matches. Typing makes the box wider, for the results and a look at the chosen one. It is `components/Jump.html`, drawn by `three/box.js`. With the plain box chosen under Appearance it has no head. In the app it is `src/components/panels/jump.tsx`, with its body in `src/lib/box/`.

## Every project at once

`on-a-selection/` is what you can do with something selected in a design: send it to the open chat, start a new chat, or comment. On a component it can also go to that component's own page. They are in `components/Starter.html`, and `SelectBench` is the window to try them in. In the app the menu is `StartMenu` in `src/components/design/comments.tsx`, and `src/lib/sent.ts` keeps what waits in a chat.

`all-projects/` takes away the project you are in. Every project you added is in the sidebar, one under the other in each list, and what is on the bench can come from any of them, with its project's tile in the header. `components/ProjectPick.html` on the box you write in says which project a new thread is for, with the branch beside it. Once a thread has started it stays in its project. The menu adds projects too, as does Add a project over the list, and ⌘O opens it. `ProjectsSidebar` takes the place of `Sidebar`, `ProjectGroup` is one project in it, and `ProjectsBench` is the window. A thread can have sub threads, one level deep. `ThreadFamily` has them under their parent in the sidebar, `ChildThreads` lists them at the top of the parent's chat, and `ParentThread` is the way back from one. A sub thread stays in its parent's project, folder and branch, and tells it when it is done. It starts with only a `Brief` from the parent, which can be changed first. An agent can start them too. One with a branch of its own (`ChildBranch`), which `MergeChild` takes back to the parent, is a design only. In the app the box's project is in `src/components/project-pick.tsx`, adding one in `src/components/add-project.tsx`, the threads in `src/components/sidebar-list.tsx`, and sub threads in `src/components/agents/family.tsx` and `host/src/family.ts`.

## Modes

`modes/` is the window FlowADE has, without panels. A project has modes, such as Thread, Design, Code and Notes, and one has the whole screen. The box to write in is in every mode, small until you use it. The box is the agent, as in `alive/`, and the threads in the list have their small faces. The branch at the top right makes a new one when it is pressed (`components/NewBranch.html`), and the arrow beside it fetches, with a button to pull when there is something new (`components/Fetch.html`). In the app both are `src/components/branch-menu.tsx`.

Projects are separate: each has its own threads, designs, files, notes and modes, and comes back as you left it. What you are in is joined to the screen. The projects are in the sidebar with their threads under them, as in `all-projects/`. The one you are in is lit up to the screen, and the thread and the mode run into the screen itself. Picking a thread of another project goes to that project.

The colors are the theme's own. The default is Pure, light or dark as the system has it. A project can have its own theme, its own light or dark, and its own window, screen, text and accent colors, and the whole window changes with the project. What a project doesn't choose is the same as in every project.

Every setting is in one file, `settings.json`, in FlowADE's data folder. `appearance` is for every project, and `projects` has only what a project does differently. FlowADE reads the file again when it changes, so it can be edited in any editor. When something in it is wrong, FlowADE says what and keeps the last settings that worked. Sign-ins and keys are never in it, and neither is what is only remembered, such as which tabs are open. Settings are `components/ModesSettings.html`, on pages 12 to 14.

Outside the thread the box can be put away: pressing the agent's head slides it under the edge of the screen, and only the head stays. Pressing the head again brings it back, and so does ⌘J. It is on page 15.

The thread's name at the top of the small chat opens the project's threads (`components/ThreadMenu.html`, page 18). Picking one, or beginning a new one, changes the chat and leaves the mode as it is. In the app it is `src/components/modes/thread-menu.tsx`.

Design has a sidebar with the designs, their pages and the components, and a search over them, as Code has its files (`components/DesignFinder.html`, pages 16 and 17). Words that are in a name or on a page are found right away. When what is typed is more than a name, a small model of the person's own agent then looks for what is meant, and what it finds is under "By meaning". In the app it is `src/components/design/finder.tsx`, and the host's part is `host/src/design/meaning.ts`.

The window is `components/ModesWindow.html`, with `ProjectGroup` and `ModeTab`. In the app it is `src/components/modes/`, with the modes in `src/lib/modes.ts`, where things go in `src/lib/places.ts`, what each project had open in `src/lib/panels.ts`, and the settings in `src/lib/settings.ts`.

## Each agent's character

`characters/` gives each agent a face of its own, so you see whose thread it is without reading. A character is one of twelve bodies with one of twelve things on top, which makes 144. Claude is a sun, Codex a block with an antenna, and Antigravity a ball that floats. Forty agents have theirs already, and one that FlowADE doesn't know gets one that is free. They differ in shape and never in color, since the color says where a thread stands.

The kit is in the styles of `components/Face.html`, and a new agent is its name on two lines there: one for its body and one for what is on top. `agent` on `Face` picks an agent's, and `body` and `top` another. `Icon` has `agent-claude`, `agent-codex` and `agent-antigravity` for a tag, and plain `agent` is for agents in general.

The box you write in has the head of its thread's agent (`agent` on `Alive`), and melts from one to the next when you pick another. `three/box.js` measures the `Face` in the box for it, so nothing is drawn twice. What the box turns into while an agent works is the same for all of them.

In Settings, Agents (`components/AgentShapes.html`) gives any agent another character. It is `characters` in settings.json, and shows everywhere at once.

In the app the names are in `shared/characters.ts` and the shapes in `src/lib/characters.ts`, which the faces and the box are both made from. A new agent is a line in the first.

## Board

`board/` is a board for each project, where its agents put what they have to do, and you too. It is a mode, `components/Board.html`, beside Thread and Design. In the app it is `src/components/board/`.

A card has a number, a name, a text and tags, and nothing else. Its status, who has it, its thread, its priority and its labels are all tags (`Tag`), as in Flowiki, so tags are the only way to filter. Each tag is of a type. A card has at most one Status, Assignee, Thread, Priority and Type, and any number of Labels. A card without a status is in the Backlog. The types Status, Assignee and Thread are FlowADE's own, and a Thread tag comes and goes with its thread. `TagMenu` is the same for filtering and for a card, and `BoardTags` has every tag of the project.

A filter reads as a sentence (`TagRule`): Priority is Urgent or High. Tags of one type are either-or, different types all have to hold, and "is" turns into "is not" when it is pressed. A new card gets the tags the board is filtered by.

Cards and List are the same cards laid out in two ways, by `data-view` on the board. The columns can be any type a card has one of. Grouped by thread they show what each agent has to do, and dragging a card to a thread gives it to that agent. `BoardPanel` is one card beside the board. Start this card, there or with the play button on a card, sends it to the thread it has, or to a new one, and moves it to In progress. The board stays, so several can be started one after the other.

In a thread, the plan an agent makes is its cards (`ThreadCards`), which fill in as it goes. Agents have tools to read the board by tags, read a card, make cards, change one, and list and make tags (`host/src/board-tools.ts`).

## Remote

`remote/` is FlowADE on an iPad, an iPhone Duo and an iPhone, for the computers it is paired with, and on one computer for another. A computer can be a Mac, a Windows PC or Linux. The computer a project is on does the work, and everything it has is there: every project with its threads, designs, code, changes, notes and terminal. It is drawn for the iPad first, and each smaller screen takes away what it has no room for.

- iPad: the window with modes, with a list and what is open in it beside each other. Upright, the threads come in from the left.
- iPhone Duo, open: a page on each side of the fold, and nothing on it. The thread is on one, and on the other is what the agent works on, or all threads.
- iPhone Duo, closed: one thing at a time, with the modes at the edge, since that screen is short and wide.
- iPhone: one thing at a time, with the modes at the bottom.

What needs you comes first and is answered there. Turning an iPad or opening a Duo keeps what you were at. All of it is one component, `components/RemoteApp.html`, which looks at the room it has and not at which device it is on. `Device` is the screen around it. The computer shows a code to scan, and both then show the same six characters (`PairComputer` and `PhonePair`). On the computer you choose what a device may do. None of it is in the app yet.

Buttons are iOS's own, in Liquid Glass (`Glass`, and `GlassGroup` for neighbors that share one piece). The designs only imitate it. In the app they are the system's: `.buttonStyle(.glass)`, and `.glassProminent` in the accent color for the one thing you most likely want, such as Allow once or Commit. Search with Settings, and Share with Edit, are a `ToolbarItemGroup`. Code or Design is a segmented `Picker`, and the answers on the lock screen are notification actions. The system then also does the press, Reduce Transparency, Increase Contrast and Reduce Motion. Lists scroll under the glass and fade at the edge. What you read stays plain: cards, rows, files and notes have no glass. FlowADE's own are the message box, which is the agent, and the modes, which are joined to the screen as on the Mac.

### Several computers

One computer is open at a time, on every device, and its projects take the place of the last one's. Its name is over the projects: on a computer it opens `ComputerMenu`, and on a phone the sheet Your computers. While there is only one computer, its name isn't shown in the desktop window. What needs you on another computer is never hidden: it is a number beside the name, and on a phone a line that goes there. In the window of another computer its name is also beside the branch, so you see where a command will run with the sidebar put away.

A computer adds another one without a camera (`AddComputer`). It finds those with FlowADE open on the same network, or takes an invitation that is pasted. An invitation is the same code as the one to scan, works for 5 minutes, and once. Both sides then show the same six characters, both have to say yes, and the one that is opened chooses what the other may do. It goes one way: letting a laptop open a desktop doesn't let the desktop open the laptop. A computer without a screen would make an invitation with `flowade pair`, which doesn't exist yet. It is all in Settings, under Devices (`DevicesSettings`).

## Type

Type is Geist for the interface and Menlo for code.

`agent/` shows an agent at work: a soft character that changes shape with what the agent does, on the canvas beside the part it is changing and in the chat. It is `components/Blob.html`, used by `AtWork` and `Doing`. On the canvas each thing it does also shows over the page, in `AtWork`, and `agent/pages/OnTheCanvas.html` has all of them. `three/blob.js` draws it with Three.js, which is beside it with its license, cut down to what the character needs. In the app the character is `src/components/blob.tsx` and `src/lib/blob/`, `src/lib/at-work.ts` follows what each agent does, and `src/components/design/agents-here.tsx` puts it on the canvas.

## Skills and hooks

Pages 19 to 22 of `modes/` show the skills and hooks of every agent. A message that begins with `/` opens `components/SkillMenu.html` over the box: `/compact`, then the skills that are on, by where they are from. Typing on makes the list shorter, and the chosen one says what can follow it. In the app it is `src/components/agents/skill-menu.tsx`.

A hook only shows in a thread when it has something to say. `HookLine` is one line under the step it was about: blocked in the bad color, failed in the warn color, and a message in the accent. Codex leaves out a hook until you trust it, so `TrustHooks` asks before the message goes, and you can send it without them. A hook that changed since you trusted it shows both commands, Was and Now, with what differs marked. In a project Codex doesn't trust yet, trusting a hook trusts the project too, and the card says so. In the app both are `src/components/agents/hooks.tsx`.

`SkillsSettings` is the page Skills and hooks in `ModesSettings`, for all agents at once: a switch for each agent that has a skill, and the hooks in the order they run. Each agent only lists its own. A skill can be switched in Claude and Codex, a hook in Codex, and Claude's hooks only all together. Antigravity can switch neither, so its own are only listed. The switches are for every project or for one, hold in FlowADE only, and count from the next message on. In the app it is `src/components/settings/skills-page.tsx`.
