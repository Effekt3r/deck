# Deck — project brief for Claude Code

Owner: Franco Landman (Effekt Studios). Repo: `github.com/Effekt3r/deck`, public since
2026-11-02:
- **Who can do what:** anyone can read and clone it. Only Franco can push or merge, and a
  fork's pull request runs CI only once he approves it.
- **What never goes in:** keys, certificates, session logs or client code. The Mac signing
  secrets live in GitHub's Actions secrets.

Read this first, then `docs/DECK.md` for the product spec and build plan.

## What Deck is

A terminal app for working with Claude Code, shipped as a **signed Mac and Windows
app by Effekt Studios**. Franco keeps using Claude Code in a terminal, but wants:

1. **Tabs** — one app, many tabs, one project/Claude session per tab.
2. **Git graph on the left** whenever the tab is in a git repo — a Sourcetree-style
   view of all branches, the branch he's on, and **where it will merge next**
   (feature → dev, dev → main via PR), redrawing live as Claude commits/merges/tags.
3. **Claude activity on the right** — what Claude is doing: thinking, replies,
   tool calls, sub-agents and their current step, to-do list, status, context size.
4. **Projects dashboard** — quick access to folders; **double-click a folder** to
   open a new tab there and run:
   `claude --effort max --model claude-opus-5-6 --remote-control`
   (the command is configurable).

Name is **Deck** (not "Claude …" — Anthropic trademark; don't put "Claude" in the
product name, bundle id or icon). Description/copy is ours to write.

## Current state

**Deck app: M3 done** (2026-10-31): Electron app with:
- the Projects tab, terminal tabs and shell integration (M1, merged in PR #1);
- the git panel (M2, PR #2);
- the Claude panel (M3, PR #3, into `main` with PR #4).

Mac builds are signed and notarised in CI (M4, 2026-10-31); a Windows signing
route and polish (M5) are next. Plans that built M1–M3:
`docs/superpowers/plans/2026-10-30-m1-electron-shell.md`, `…/2026-10-31-m2-git-panel.md`,
`…/2026-10-31-m3-claude-panel.md`.

**M5, in progress:** the clipboard card and smart paste (spec:
`docs/superpowers/specs/2026-10-31-clipboard-design.md`; built 2026-10-31/11-01), and previews
of copied image files (`…/2026-11-02-clipboard-image-previews-design.md`). Also the usage card
(`…/2026-11-02-usage-card-design.md`, built 2026-11-02): Claude's plan limits above the clipboard
card. Windows to test.

The device panel, step 1 (Android: spec `…/2026-11-03-device-panel-design.md`, plan
`docs/superpowers/plans/2026-11-03-device-panel-android.md`, built 2026-11-03/04): the phone or
emulator a tab's project runs on, live at the top of the right pane. Checked with two phones on macOS
(2026-11-04); the hands-on checks and Windows are still to do. Step 2 (simulators: plan
`docs/superpowers/plans/2026-11-10-device-panel-simulators.md`, the spec updated; built 2026-11-10):
a booted iOS simulator in an iOS project's tabs, on macOS with idb-companion from Homebrew, with taps,
drags, typing, pastes and Home. Checked on a throwaway simulator (2026-11-10); the camera with Claude
running and a landscape app are still to do. Step 3 (iPhones: plan
`docs/superpowers/plans/2026-11-11-device-panel-iphones.md`, the spec updated; built 2026-11-11/12):
an iPhone on a cable in an iOS project's tabs, view only, through a Swift helper
(`native/iphone-screen/`) that captures macOS's iPhone screen device and encodes H.264. Checked by
unit tests, the helper's selftest and an unsigned package so far; the hands-on check with Franco's
iPhone is still to do (Device panel › iPhones).

Images in the Claude panel (spec `…/2026-11-10-claude-panel-images-design.md`, plan
`docs/superpowers/plans/2026-11-11-claude-panel-images.md`, built 2026-11-11): pasted images and the
images tool results held, as thumbnails in the feed, with a viewer, Open and a switch that hides them.
Checked on macOS with a crafted log (2026-11-11); Franco's own sessions and Windows are still to do.

Tabs (spec `…/2026-11-24-tab-status-design.md`, plan `docs/superpowers/plans/2026-11-25-tab-status.md`,
built 2026-11-25): each terminal tab shows its Claude's status (working, needs you, finished and not
yet seen) from Claude Code's presence files, the Dock's badge counts the tabs that need you, and
terminal tabs can be dragged into another order. Windows to test.

Starting and stopping emulators and simulators (spec `…/2026-11-24-device-start-stop-design.md`, plan
`docs/superpowers/plans/2026-11-25-device-start-stop.md`), built 2026-11-25/26: the ▾ menu's Start
section and Stop, Start buttons in an empty panel, and the panel kept open, in whichever tab showed,
picked or stopped it, for an emulator or simulator that isn't running. Checked in a dev build with a
throwaway simulator in a private set and a throwaway AVD (2026-11-26, both deleted after); Windows not
at all (Device panel › Starting and stopping).

The Projects command (spec `…/2026-12-29-command-history-design.md`, plan
`docs/superpowers/plans/2026-12-29-command-history.md`, built 2026-12-29): edited in place under the
Projects title, with the commands it replaced (10) under it while editing and in Settings; Opus 5.6 the
default. Checked in a dev build with its own userData (2026-12-29); Windows to test (`docs/TESTING.md`
15a–15b).

| Path | Role |
|---|---|
| `src/shared/` | `DeckApi` IPC contract (`types.ts`), channel names, `quote.ts` (shell quoting, and `quoteImagePath` for Claude Code's image paths; used by main and the renderer), `claude-images.ts` (why the Claude panel can't show an image: the reasons main answers) and `hid.ts` (a simulator's named keys as USB HID usages); the only thing main and renderer share |
| `src/preload/index.ts` | exposes `window.deck`; sandboxed, requires only `electron` |
| `src/main/index.ts` | lifecycle, single instance + `--open <folder>`, IPC wiring, the iPhone helper's path; `window.ts`, `menu.ts` (platform shortcuts → `MenuCommand`), `permissions.ts` (the page never gets the camera, the microphone or the screen) |
| `src/main/shell/` | `shellLaunch()` (which shell/args/env, pure), zsh `ZDOTDIR` wrappers + `deck.zsh`, PowerShell `deck.ps1`, installed to userData |
| `src/main/pty/` | node-pty sessions, output batching, startup command typed when the line editor is ready |
| `src/main/projects/` | `projects.json` (userData: the command, earlier commands, the default it was written with), `claude-update.json` (the default model seen replying here), scan, `.git/HEAD` branch, dirty counts, native context menu |
| `src/main/git/` | the git runner (the only way Deck runs git), header summary, merge target, graph log, commit details, watcher + poll probe, merge-target overrides, `git:*` subscriptions |
| `src/main/claude/` | session-log locator, incremental tail (with each line's place), the parser (TS port of `claude_activity_pane.py`), status rules, sub-agent steps, `claude:*` subscriptions, images (`images.ts`: formats, sizes, ids, lookups; `pixels.ts`: thumbnails and full images read again from the log), the tabs' Claude status (`presence.ts`: presence files matched to tabs through `ps`; `presence-ipc.ts`) |
| `src/main/clipboard/` | reads the clipboard (files, text, images; concealed copies skipped), decides what the card offers, saves pasted images for Claude |
| `src/main/usage/` | Claude's plan usage: the status line command and script, Claude Code's settings (connect/disconnect), reading and merging reports, `usage.json` |
| `src/main/devices/` | the device panel's main side: `android/` (finding and running adb, `track-devices` and identities, scrcpy's protocol, input checks and sessions; `emulators.ts`: the SDK's emulator, its AVDs, starting one and `emu kill`), `ios/` (finding idb-companion and following the simulators, booting and shutting one down (`boot.ts`); a simulator's session: its companion, gRPC on `node:http2`, `sim-video`'s fMP4, HID input; and Deck's iPhone helper: its lists and a session (`iphone.ts`); `tracker.ts`, the restarting `LineTracker` both run on), `session.ts` (one session shape for every kind), `streams.ts` (viewers, grace, retries, a blocked camera), `registry.ts` (one list from the three sources), `project.ts` (a folder's project, Android or iOS app or neither), `picks.ts` (`devices.json`), `starts.ts` (the starts under way, 3 minutes at most), `ipc.ts` (wiring, the three sources, starting and stopping, lock and sleep) |
| `src/renderer/src/` | React: `tabs/` (model, titles, tab bar, drag geometry, each tab's Claude status), `terminal/` (xterm view, OSC parsing, keys, search, `paste.ts`'s pasteSafe), `projects/`, `git/` (lane layout, canvas graph view, panel, details, splitter), `claude/` (panel, feed, markdown, session picker, images: thumbnails, viewer), `clipboard/` (card, hook), `usage/` (card, donut, view), `device/` (below) |
| `src/renderer/src/device/` | the device panel: which device a tab shows and the panel's rules (`pick.ts`), the screen (WebCodecs, canvas, input: `codec.ts`, `fit.ts`, `keys.ts`: Android key codes and simulators' HID usages), the menu (`menu.ts`: its devices, Start and Stop), `useDevices.ts` |
| `resources/` | `scrcpy-server.json` (the server's version, URL, size, SHA-256) and `THIRD-PARTY-NOTICES.txt`; the server itself is downloaded at install (`scripts/fetch-scrcpy-server.mjs`), never committed |
| `native/iphone-screen/` | Deck's iPhone helper (Swift): lists the iPhone screens macOS offers and streams one as scrcpy's video stream; built at install by `scripts/build-iphone-helper.mjs` into its ignored `out/` |

Things that aren't obvious from the code:
- The app scrubs a parent Claude Code session's variables (`CLAUDECODE`, session
  ids, messaging socket, `GIT_EDITOR=true`) from shells, so starting Deck from a
  Claude shell doesn't make its `claude` a nested child.
- The tab's command is typed when zsh's line editor turns on bracketed paste
  (`ESC[?2004h`) after the prompt mark. Typing at the mark echoed it twice, and
  zsh gets no blind timeout because it would type into oh-my-zsh's update question.
- The Projects command: `projects.json` records `defaultCommand`, the default it was written with
  (absent: 0.6.0's `…claude-opus-5-5…`), and a command still equal to it moves to a new default once,
  as the file is read, the old one going to the top of `commandHistory`. A fixed list of old defaults
  would move a command picked back from the history again at every start. Bumping the default is a
  one-line change to `DEFAULT_COMMAND`. The command field saves on blur, except a blur while
  `document.hasFocus()` is false (another app came to the front; checked 2026-12-29 with
  `app.hide()`), so a half-typed command never runs. A command (or earlier command) can't hold
  control characters: it's typed into the shell as it is, where a pasted tab would complete. A
  `projects.json` that doesn't parse is kept as `projects.json.broken` before a save replaces it.
  A Claude tab whose command names `DEFAULT_MODEL` types `claude update; ` first, at most once per Deck
  start, until a Claude panel sees that model reply (the Claude IPC's `onModel`; recorded in
  `claude-update.json`). An update lost or failed before any such reply is tried again at the next start.
  An old Claude Code's reply counts too, since 2.1.283 passes `--model` to the API unchecked: if it still
  reaches the model, the updates end. Claude Code's own updates were off on Franco's Mac
  (`"autoUpdates": false` in `~/.claude.json`).
- node-pty 1.1.0 publishes its macOS `spawn-helper` without the execute bit;
  `scripts/postinstall.mjs` fixes it, or every spawn fails with `posix_spawnp failed`.
- PowerShell loads the hook as `try { . 'deck.ps1' } catch {}`, not with
  `-ExecutionPolicy Bypass` (security tools flag it), so Windows PowerShell 5.1
  under its default Restricted policy runs without integration; pwsh 7 is fine.
- The second instance's `argv` can be reordered, so `--open` travels in
  `requestSingleInstanceLock` additionalData.
- At a prompt the tab title is the folder: the shell's own idle title (oh-my-zsh's
  `user@host:dir`) is dropped when `GIT_REPO` arrives.
- Off macOS, Electron menu accelerators only fire for keys the page leaves alone,
  so `terminal/keys.ts` returns `'menu'` for Deck's own Ctrl+Shift shortcuts and
  Ctrl+Tab. Never bind Ctrl+Alt (AltGr on German/French layouts); match keys by
  `e.code`. `menu.test.ts` enforces both for Windows.
- Flow control: the renderer acks output from xterm's write callback and main
  pauses a pty above 100k unacknowledged chars (resumes below 10k). Anything
  that writes to xterm must ack, or that tab freezes.
- `ipcMain.on` listeners check their arguments and pty calls are guarded (node-pty
  throws on a pty whose shell just exited). A throw in a listener leaves its work
  half done, and no later listener on that channel runs. It reaches main's own
  `uncaughtException` handler, which only logs it: Electron shows its modal error
  dialog only when no other handler is registered (checked with Electron 45.2.0,
  2026-11-10).
- Git panel: Deck never writes to a repo or fetches. The merge-target override
  lives in userData (`git-targets.json`), never in `.git/config`. Every git call
  goes through `src/main/git/runner.ts`, which sets `GIT_NO_LAZY_FETCH` so a
  partial clone's commit details don't download blobs (they did, in review). `--exclude=refs/stash` must come **before**
  `--all`, or the stash is listed (likewise notes, prefetch and original refs, which aren't branches). The log asks for full ref names
  (`--decorate=full`), because a local branch can be called `origin/foo`. Git dirs
  go through realpath (`/Volumes/wyobi` vs `Wyobi`). A 3 s poll runs one probe
  (`git status` plus key git-dir file times) and rebuilds only when it changes:
  rebuilding the whole snapshot each poll cost ~12% of a core on
  AccessControl_Guard.
- Claude panel:
  - **Parser:** `claude_activity_pane.py` stays the reference;
    `src/main/claude/session.ts` ports it, and replaying all local logs through
    both must give the same final state.
  - **Which session:** the tab's folder is `tab.cwd` (where Claude was started;
    zsh also reports it on `cd`, so `cd x && claude` watches `x`; PowerShell
    reports only at the prompt). Each tab remembers the session its panel showed
    and whether it was pinned (`TerminalTab.claudeSession`), and sends it back with
    `claude.subscribe` on every tab switch: a pin stays pinned; an unpinned session
    stays until it has been quiet for 15 s while a newer one exists, so two
    sessions in one folder don't flip-flop. New tabs, and Claude starting in a tab,
    follow the newest. Known limit: with two Claudes in one folder, a newly started
    one takes over a tab only once the shown session has been quiet for 15 s.
  - **Ordering:** the renderer ignores updates that arrive before its subscribe
    answer, so a push still on its way for another tab can't win.
  - **Tools with no result:** they end as `interrupted` (interrupt, API error,
    exit) or `done` (normal turn end).
  - **Memory:** kept text is copied (`own()` in `describe.ts`). V8's string slices
    keep the whole original alive: 98 MB for 200 cut 500 KB texts.
  - **Updates:** a 1 s tick re-evaluates status from cached state without reading
    files, which is how "waiting on you?" appears without new log lines.
  - **Snapshot size:** capped at 300 feed items with long texts cut.
  - **Markdown:** becomes React elements, never HTML.
  - **Config dir:** `CLAUDE_CONFIG_DIR` is read from the main process's
    environment, so one set only in shell profiles isn't seen when Deck starts
    from Finder.
  - **Images** (`images.ts`, `pixels.ts`; the renderer's `claude/images.ts`, `useThumbnail.ts`,
    `ImageTiles.tsx`, `ImageViewer.tsx`; why one can't be shown: `src/shared/claude-images.ts`):
    - **Which item:** a prompt's image blocks go on the prompt item its entry added (an entry with no
      text is "[image]"), numbered by `imagePasteIds`; a `tool_result`'s images on its tool's item,
      error or not; an image beside a `tool_result` in one entry (an AskUserQuestion answer) on that
      tool's item, with no "[image]" prompt; a queued prompt's on its prompt. Never `toolUseResult`
      (Read repeats the image there), sidechain lines or other origins. At most 10 per item, the rest
      counted (`moreImages`). The bytes decide the format: base64 PNG, JPEG, GIF and WebP up to 16 MiB
      of text.
    - **Main keeps no pixels:** an image is listed by id (the first 16 hex digits of the SHA-1 of its
      base64), format, size, bytes and paste number. Its size is its header's, read as the decoders
      read it: a JPEG's first SOF by a libjpeg-style marker walk (within its first 96 KiB), a GIF's
      screen grown to cover its first frame; a JPEG turned by EXIF orientation 5–8 is listed upright.
      Its line's place (byte offset and length, from `JsonlTail`) and its byte count sit in a `WeakMap`
      beside its item and never reach a snapshot.
    - **Reading one again:** `claude:image` reads the line again (at most 64 MiB) and finds the image
      by its decoded length, then its hash, so a rewritten log can't hand back another. It answers a
      `data:` URL: the image itself, or a 480×360 thumbnail made with `nativeImage` (PNG as PNG, JPEG
      as JPEG at 85). `nativeImage` reads neither GIF nor WebP and ignores EXIF orientation, which
      Chromium honours, so those and a JPEG whose orientation isn't 1 are their own thumbnail up to
      1 MiB, else "No preview" (they still open, upright). Over 16,384 px a side or 40 MP by the
      header: "Too large to show". Only images the folder's followed session lists, for whichever
      renderer asks.
    - **One at a time:** full images and Open ahead of thumbnails, `setImmediate` between two. A job
      still running 15 s after it started (a read hung on a network volume) answers "Couldn't read the
      session log" and the next one starts. Both handlers first wait for an update a subscribe of the
      folder is waiting on (`hub.settled()`): a tab coming back to the front asks for its thumbnails
      before its subscribe is answered, and they'd be "No longer in the session log" in a log not read
      yet.
    - **Renderer:** a thumbnail is asked for within one feed-height of view (`NearView`, one
      IntersectionObserver per feed). A hidden tab asks for nothing, and so does a window behind other
      windows: Chromium draws it no frames, and IntersectionObserver runs with them (seen 2026-11-11:
      they arrived as soon as frames did). Cached by id up to 24 MiB of URLs, failures not kept; a
      failed tile asks again when its panel is shown again (`showings`: the subscribe's answers). Boxes
      are sized from the snapshot, so the feed doesn't jump. Row keys live in ClaudePanel; the viewer
      names an image `<row key>:<index>`.
    - **Viewer:** rendered into `<body>`, over the window below the tab bar; ClaudePanel holds its
      state and closes it when the tab leaves the front or the panel shows another session. Only a
      single click that started and ended on the backdrop closes it, by pointerdown's and pointerup's
      targets: the click itself goes to their nearest common ancestor, the backdrop whenever either end
      is on it. So a double-click on a thumbnail (the viewer opens under its first click) and drags
      between the backdrop and the image or caption leave it open. When the keyboard goes elsewhere in
      Deck (Cmd+F's search), it closes and leaves the keyboard there: up without it, the next Esc would
      reach the terminal (Claude's interrupt). A button that turns disabled with the keyboard (› onto
      the last image, Open while it works) drops it to the page, and the viewer takes it back.
    - **Open** saves `image-<hash>.<ext>` (the sniffed format) beside the clipboard's pasted images and
      opens it with `shell.openPath`; cleared at quit and start.
    - **The switch** (`deck.claudeImages`) is App's, so it hides images in every tab at once. Like
      thinking's, it's in the feed's "after every change" layout effect: showing images grows most
      rows, and scroll anchoring's scroll event can come before the ResizeObserver that follows the
      end and pause the feed (it did, the first time after a start).
    - **Cost** (2026-11-11, dev build, crafted log of synthetic PNGs): 3.3 ms of main's CPU per
      thumbnail made (120 asked one at a time); scrolling a feed from end to start, 691 ms for 111 over
      14 s (4.9% of a core) and 693 ms for 119 over 25 s (2.8%); the renderer at 158–169 MB with
      128–247 thumbnails loaded.
    - **Known limits:** the size guard lets a 20–40 MP PNG be decoded for its thumbnail on main's
      thread, an estimated 100–300 ms stall (the largest in the logs was 3.4 MP); if the volume stays
      hung, every queued request takes its own 15 s (N thumbnails, N × 15 s), each holding a file handle
      until the volume answers; 24 MiB is the cache's limit, not the renderer's: mounted tiles (inactive
      tabs stay mounted) keep the thumbnails they show after the cache has dropped them.
    - **Checked in the app** (2026-11-11, macOS, the crafted log, trusted input over CDP and
      `shell.openPath` swapped in main): the boxes and no jump; the viewer's keys, backdrop,
      double-click and drags, and where the keyboard goes back; Find closing it with no key reaching
      the shell; new images joining its count; Open's copy (0600 in a 0700 folder) gone at quit; hiding
      in every tab, remembered across a restart; a moved line's "No longer in the session log" clearing
      when its tab came back; tiles keeping their shape at the pane's 260 px minimum. It found the
      backdrop drag and the switch pausing the feed, both fixed. **Not yet:** Franco's own sessions,
      real mouse clicks, Preview, a portrait phone photo's EXIF orientation, Windows
      (`docs/TESTING.md` 18z–18ab).
- Tabs (`src/renderer/src/tabs/`, `src/main/claude/presence.ts`, `src/main/attention.ts`):
  - **Claude's status:** each running Claude Code keeps `<claude home>/sessions/<pid>.json`, in its own
    words its "session presence PID file": `status` busy, waiting, idle or shell (idle with a
    background shell), `waitingFor` while waiting (a dialog's words, `input needed`, `dialog open`, …),
    and `procStart`, its start as `ps -o lstart` with `LC_ALL=C TZ=UTC` (read from Claude Code's
    binary). Deck shows busy as working and shell as idle, skips background sessions (`kind`) and
    `claude -p` runs (`entrypoint` sdk-cli; Deck strips `CLAUDE_CODE_ENTRYPOINT` from its shells, so a
    tab's own Claude writes `cli`), reads only regular files named `<digits>.json` (`lstat`, then
    `O_NOFOLLOW`: never the `<pid>.<hash>.key` files beside them, which hold peer-messaging keys, not
    even through a link) and shows no status if a version drops the files. Undocumented; checked
    against 2.1.283.
  - **Which tab:** main runs `/bin/ps -A -o pid=,ppid=,lstart=` (`TZ=UTC LC_ALL=C`, 20 ms) only when a
    presence file with a pid or start time it hasn't looked up appears, or a new tab's shell has a pid
    the last table gave another process, and walks up from Claude's pid to a tab's shell
    (`PtyManager.shells()`, Claude itself included: `exec claude`). A file whose process is gone or
    started at another time (a reused pid) doesn't count; a pty gets the Claude nearest its shell, and
    none when two are as near (one suspended with Ctrl+Z). A failing `ps` keeps the last table. Windows
    has no `ps`: a tab matches by folder, when it's the only Claude tab and the only file there. A tab
    shows a status only while it runs Claude (`runsClaude`).
  - **Reading the files:** Claude Code rewrites its file in place, so a look can catch it half-written
    (measured: about 1 in 300 transitions). Such a file (empty, or not JSON yet) keeps its Claude's last
    state until the next look; a whole file that fails the checks drops it; one file that can't be read
    holds up none of the others; a folder that can't be listed publishes nothing (the last list stays).
    Watched from the first look that finds the folder, and polled every 2 s. A file is read again only
    when its size or mtime changed: on Windows, whose file times follow a clock that ticks every
    1–16 ms, two same-size rewrites within one tick (busy and idle are both four letters) show the first
    until the next write. Tests that rewrite a file at the same size set its mtime (the reused-pid test
    failed on Windows CI that way, 2026-12-29).
  - **Why Deck draws it:** Claude Code animates its title's ◐/◑ only while its terminal has focus, and
    xterm's focus reporting tells background tabs they have none, so their glyph froze (found
    2026-11-24). Wherever Deck knows a tab's Claude, its name drops Claude's glyph.
  - **Marks:** working (violet ring), needs you (amber dot and top edge), finished and unseen (green ✓
    and top edge). Unseen lasts until the tab is the front tab while Deck's window has focus
    (`nextAttention`). The Dock's badge counts the tabs that need you; it bounces once (macOS) or the
    taskbar flashes (Windows) when that count rises while Deck is in the background.
  - **Dragging:** pointer events in `TabBar.tsx`; `drag.ts` has the geometry (where it lands, how the
    others slide, edge scrolling, and `shownShift`, which keeps the drawn tab within the strip: drawn
    further, it widened the strip and edge scrolling never stopped). Esc is taken in the capture phase,
    before xterm (in a Claude tab it would interrupt Claude), and so are its repeats until its keyup. A
    tab opening or closing mid-drag, a lost pointer or a window blur puts the tab back. Window → Move
    Tab Left/Right: Ctrl+Shift+PageUp/PageDown off macOS, no shortcut on macOS (Cmd+Shift+←/→ select
    text on a device's screen).
  - **Workspaces keep the order tabs were opened in** (App.tsx's `openedAt`), not the bar's: moving a
    workspace's node to follow a reorder resets its panels' scroll (the Claude feed jumped to the top,
    a scrolled git graph went blank; measured in Electron 45). They're absolutely positioned, so their
    order in the page doesn't show.
  - **Not yet checked:** the Dock bounce and the taskbar flash for real (only mocked), a real
    permission prompt (it needs a prompt to Claude), and Windows (`docs/TESTING.md` 18ac–18ag).
- Clipboard (`src/main/clipboard/`):
  - **Electron 45's clipboard is async and web-like:** `read()` returns one item whose
    `types` are MIME types plus raw platform formats (`electron application/osclipboard;format="…"`).
    Copied files are in its `text/uri-list` (every file); the raw `NSFilenamesPboardType` holds only the first.
  - **When Deck looks:** on focus, about once a second while its window is in front, and
    once more as it leaves (one last look at a copy made just before) — never while it's
    actually in the background. Only on focus does a text change count as new; while in
    front, or leaving, a text change is Deck's own copy and gets no card (images and files
    always count).
  - **Password managers:** their copies carry `org.nspasteboard.ConcealedType`,
    `org.nspasteboard.TransientType`, `com.agilebits.onepassword` or
    `de.petermaurer.TransientPasteboardType` (macOS), or
    `ExcludeClipboardContentFromMonitorProcessing`, `Clipboard Viewer Ignore` or
    `CanIncludeInClipboardHistory`=0 (Windows), and get no card. A second `read()` right
    after the content read catches a marker the first missed (a copy landing in between,
    or a list Windows took while busy); `clipboard.has()` isn't used, since it's `read()`
    plus a search, for the same cost again.
  - **A busy clipboard** (Windows: another app has it open — RDP, Office, Clipboard
    History) makes Electron's `read()` resolve empty rather than reject; `readClipboard()`
    turns a listed type that comes back empty into a throw, so the watch retries at the
    next look instead of treating it as an empty clipboard.
  - **Raw formats:** only the legacy macOS alias `Apple PNG pasteboard type` is ever read raw.
    Electron hides from `types` any raw format Chromium treats as standard, which by Chromium 156
    includes `public.png` and Windows' `PNG`, so neither appears; Windows has no raw path at all,
    and image/png there always goes through Electron's own `ReadMime` decode (electron_api_clipboard_item.cc,
    not Chromium's) — unmeasured so far, worth checking on Windows. The raw PNG bytes are checked
    against the PNG signature, falling back to `image/png` when they don't match or come back
    empty. Text is read through `text/plain`, not raw: Apple documents that reading a standard
    text type joins every pasteboard item's text with newlines, but whether the legacy alias
    (`NSStringPboardType`) gets the same treatment isn't documented either way, so text/plain is
    read directly rather than risk an app that writes one item per row losing rows. Measured
    2026-11-01 with Deck in front: a 5K screenshot's PNG read costs 62 ms decoded against 0.5 ms
    raw, and 2.0% CPU with a 20 ms stall after switching to the raw read, close to idle's 1.8%/16 ms.
  - **Images:** saved to `<temp>/Deck clipboard/<instance>/` — `<instance>` is the first 8 hex
    characters of this run's userData path hashed with sha1, so a dev build started with its own
    `--user-data-dir` gets its own folder instead of clearing or colliding with the installed
    app's saved images — and pasted as a quoted path, which Claude Code turns into `[Image #N]`;
    cleared at start and quit. A dev app killed with a signal skips `will-quit` and leaves its
    image; the next start removes it.
  - **Copied image files get thumbnails** from the OS (`fileThumbnail()`,
    `nativeImage.createThumbnailFromPath`), on macOS only for now.
    - **macOS:** Quick Look, off the main thread: 14–170 ms the first time, about 3 ms after.
      Decoding and fitting its result then takes 0.5–7 ms on the main thread per image.
    - **Shape:** Electron 45's result claims the whole requested box, and its 2× copy
      (`toPNG({ scaleFactor: 2 })`, `resize()`) is stretched to that box. Only its 1× PNG keeps
      the image's shape, so that PNG is decoded and fitted again.
    - **Files it can't preview:** a file Quick Look can't preview (corrupt, unreadable, an
      unknown format) still resolves, with its type's 1024×1024 icon. Anything larger than the
      requested box is taken for that icon and dropped.
    - **Windows (off):** the thumbnail cache runs synchronously on the main thread, where a slow
      file would stall every terminal and could lose a Ctrl+V (the renderer gives up after 1 s).
      Also, Electron builds the bitmap as an icon masked by itself, which may make white
      transparent. `DECK_FILE_THUMBNAILS=1` turns it on to try (`docs/TESTING.md` 18l).
    - **When:** the watch publishes a files item at once, then again (same id) with
      `thumbnails`, outside the look/add/paste chain, so a paste never waits for one. The item is
      updated in place, because `add()` tells items apart by identity
      (`watch.test.ts` "add() still inserts when the thumbnails land").
    - **Privacy prompt:** Deck now opens copied files itself. A file in Downloads, Desktop,
      Documents or on a removable volume may trigger a macOS privacy prompt for Deck; denied
      means no preview. Unverified.
  - **Testing on macOS:** a clipboard written by a process that has quit keeps only its first
    item, so test writers must stay running (Finder does).
  - **Known limits:**
    - **Text copied while Deck is in front shows no card**, even when it came from
      elsewhere: Universal Clipboard text, OCR overlays and other panels that don't take
      focus, Keyboard Maestro or Shortcuts. That's the price of not offering Deck's own
      copies; children of Deck that write the clipboard while it's in front (`pbcopy`,
      Claude's `/copy`) rightly show no card. Images and files always show.
    - **The same content twice gets no card:** A → B → A while away, or copying something
      you already used or dismissed. Electron offers no clipboard change counter.
    - **Polls back off when a look is slow, whether its read succeeds or fails (then its
      fingerprint, on success),** to about 5% of the time, capped at 15 s. A locked screen or a
      sleeping Mac stops them.
    - **A huge text is still costly:** with 100 MB on the clipboard each look stalls the main
      thread about 0.3 s, and Deck uses about 7% CPU while in front — measured back on
      `text/plain` after removing the raw UTF-8 read (see "Raw formats" above). Decoding and
      fingerprinting run on every poll; the backoff now times the fingerprint too, not just the
      read, but a huge text's decode still dominates a look regardless. Follow-up: fingerprint
      the raw bytes and decode only when the text is new or pasted.
    - **A slow source could freeze terminals:** macOS clipboard reads run synchronously on the
      main thread and wait for the source app, so a slow one (Universal Clipboard from an iPhone,
      a hung app) could stall every terminal during a poll. Not yet hit; worth a manual check.
  - **Paste safety:**
    - Every paste goes through `pasteSafe()`, which first drops ^C, ^Z and ^\ (zsh keeps
      the tty's signal keys on, so a pasted ^C would end the bracketed paste and run what
      follows as typed keys), then strips the `ESC[200~`/`ESC[201~` markers xterm wraps a
      paste in, in one linear pass — repeating `replace()` until none remain would be
      quadratic on nested markers.
    - `quotePath()` refuses paths with control characters, because no quoting makes them safe.
  - **Paste ordering:** `terminal/pasteQueue.ts`'s `PasteQueue` keeps typed input (and Shift+Enter,
    sent through `term.input()` precisely so it counts as input) behind a smart paste still
    waiting on its clipboard round trip, and keeps overlapping pastes in the order they were asked
    for rather than the order their reads happen to resolve in — a plain in-flight counter got this
    wrong as soon as two Cmd+V's overlapped. A paste gives up after 1 s, not longer: xterm's own
    DA/CPR replies queue behind a pending paste too.
  - **Claude Code attaches an image only when a paste is one image path,** optionally
    quoted and with a trailing space. Several files pasted at once reach Claude as paths
    it can read. Before checking that the path is absolute, Claude Code (2.1.283) strips the
    outer quotes and drops each backslash that escapes a character, even inside single quotes
    (Windows paths under WSL aside). So on Windows an image's path is pasted with its backslashes
    doubled (`quoteImagePath` in `src/shared/quote.ts`, used by the card's image paste, a single
    copied image file pasted in a Claude tab, and the device panel's screenshot). Found by reading
    Claude Code's paste code; unverified on Windows (`docs/TESTING.md` 18b, 18s).
- Usage card (`src/main/usage/`):
  - **Source:** Claude Code's status line input: `rate_limits.five_hour` / `seven_day`, each
    `used_percentage` (0–100) and `resets_at` (Unix seconds). It comes only on Pro/Max/Ultra and
    only after a session's first API response, and either window can be missing (2026-11-02,
    2.1.283: only `seven_day` came).
  - **Never Claude's login:** Deck never reads Claude Code's OAuth token or calls `/api/oauth/usage`,
    which is what `/usage` does. Anthropic's terms forbid other apps collecting or using Claude.ai
    credentials.
  - **Connect** writes `statusLine` into Claude Code's user settings
    (`$CLAUDE_CONFIG_DIR` or `~/.claude`, then `settings.json`):
    - key order, indentation and the file's mode are kept, and a symlink is followed;
    - the old value goes to `userData/usage/connection.json` for Disconnect, and the text Deck read
      to `settings.backup.json` (0600);
    - Deck never writes a settings file it can't parse, a read-only one or a link to a missing
      file, and reads the file again just before writing: if it changed meanwhile, Connect or
      Disconnect fails with "try again" rather than lose that change;
    - while connected, Claude Code hides its footer hints ("esc to interrupt").
  - **Disconnect** also forgets the numbers, and removes the last `statusline.json`, which the next
    focus would otherwise read back in.
  - **Connected** means the settings' command equals this Deck's. That command holds the userData
    path, so a dev build started with `--user-data-dir` is another Deck.
  - **The command:**
    - **macOS:** `/bin/sh '<userData>/usage/statusline.sh'`, which writes a temp file and `mv`s it
      over `statusline.json`.
    - **Windows:** inline `powershell -NoProfile -NonInteractive -Command "…"`. The Restricted
      policy won't run a `.ps1`, and Deck doesn't pass `-ExecutionPolicy Bypass`. Claude Code runs
      the command through Git Bash, or PowerShell when that's missing, so it has no `$`, backtick,
      `"` or backslash. Git Bash's MSYS2 path conversion skips any argument holding `[`, `]` or
      `'`, so its `C:/…` paths arrive unchanged. .NET calls only, no cmdlets: a Windows PowerShell
      started under pwsh 7 (a Deck tab's shell when it's installed) inherits pwsh 7's
      `PSModulePath`, and `Move-Item` then fails to load. Stdin is read as UTF-8, not in the
      console code page. CI's Windows job runs it through both shells (from pwsh 7, GitHub's
      default shell); untested from a real Claude Code session on Windows.
  - **Merging:** within a window (reset times under an hour apart) a higher or equal percentage
    wins. A lower one is kept out for 10 minutes after the kept one was seen (`seenAt`, its
    report's file time, kept in `usage.json`): an idle session's status line re-runs (on a mode
    change or a reset) with its own older numbers. After that the lower one wins, since usage can
    drop within a window (a plan upgrade, a reset by Anthropic), and the next real reply corrects
    a stale one. The same file read again (at focus) isn't an update.
  - **Testing without touching real settings:** start the dev build with `CLAUDE_CONFIG_DIR` set
    to a temp folder whose `projects` links to `~/.claude/projects`. Feed it reports with a
    throwaway `claude --settings <file with Deck's statusLine>` run. Checked that way on
    2026-11-02: a real reply moved the card to "week 90%" within a second, and Disconnect left
    the settings as they were.
- Device panel (`src/main/devices/`, `src/renderer/src/device/`):
  - **scrcpy's server** (v5.0.1, Apache 2.0) is downloaded at install by `scripts/fetch-scrcpy-server.mjs`
    and kept only if its SHA-256 matches `resources/scrcpy-server.json`. The download gives up after
    120 s and prints `err.cause`, where Node's fetch puts the real network error. CI stops without the
    server, and so does a build: electron-builder only warns about a missing `extraResources` file, so
    `scripts/before-pack.cjs` (`beforePack`) checks the hash. Dev builds read the repo's `resources/`,
    packaged ones `process.resourcesPath`. The server refuses any version but its own, so a bump
    changes the JSON, `android/protocol.ts` if the protocol moved, and the notices. The iPhone helper
    writes scrcpy's video stream itself, so a bump also means checking its framing
    (`native/iphone-screen/Encoder.swift`), which `ios/iphone-helper.test.ts` reads with scrcpy's
    reader on macOS.
  - **adb:** `ANDROID_HOME`/`ANDROID_SDK_ROOT` from Deck's own environment, the SDK's usual place, then
    PATH and Homebrew. The SDK's adb first: Android Studio runs it, and two adb versions restart each
    other's server. Only absolute PATH entries (a relative one means "the current folder"); Windows
    entries may be quoted. On Windows `env` must be the live `process.env`: names are case-insensitive
    there, and a copy holds `Path`, not `PATH`. `runAdb`'s error is adb's own `adb:`/`error:` line
    (stderr before stdout, `* daemon …` chatter skipped), at most 500 characters; its signal ends a
    call at once, so a stop ends a push under way. With none found, adb is looked for again whenever
    Deck comes to the front, so the platform tools installed while Deck runs are picked up.
  - **Devices** (`android/tracker.ts`, `android/devices.ts`): one `adb track-devices -l` while any tab
    needs devices (`devices:watch` counts).
    - **Its output:** each list is four hex digits of length, then the lines. Windows writes it in
      text mode, so each "\n" may arrive as "\r\n", which the lengths don't count: `readTrackFrames`
      drops every "\r" first (from adb's source; not yet seen on Windows). A line is read up to the
      first adb state word, since mDNS renames a clashing Wi-Fi name with spaces
      (`adb-<serial>-<x> (2)._adb-tls-connect._tcp`). Windows' own USB driver gives adb no device
      path, so cables list no `usb:` field there: a connection counts as a cable unless its name is an
      emulator's or a network one (`ip:port`, mDNS). Unverified on Windows.
    - **Identities:** each connection is asked once what it is (one `adb shell`; the first value of
      each key wins, so a name can't spoof the serial) and listed only once it answered or three asks
      (1.5 s apart) failed. So an emulator's id (its AVD name; its adb name changes with the port)
      never changes under the panel, and an emulator still starting isn't listed at all. A phone still
      booting (`sys.boot_completed` not 1) is asked again every 3 s, up to 40 times, so one rebooted
      while plugged in gets its own name back. A device already listed (e.g. unauthorized) stays
      listed as "connecting" while it's asked: no "disconnected" flash after tapping Allow. A device
      waiting out its retry gap isn't asked again by the next list, and re-ask timers belong to their
      connection's record. The asks take no signal: one can run up to 10 s after a stop (quick in
      practice).
    - **One device per phone:** `android:<ro.serialno>`, so a phone over USB and Wi-Fi
      (`adb-<serial>-<x>._adb-tls-connect._tcp`) is one device, reached over USB first.
    - **The first list** after tracking (re)starts waits for every ready device to answer or run out
      of tries, 3 s at most counted from adb's first list (starting adb's server takes time of its
      own); else a project with two devices would show whichever answered first. Until then
      `devices:list` answers null (as it does again once nothing watches; no push at stop), and the
      panel says "Looking for devices…". An emulator still offline in that list isn't waited for, and
      a hung adb leaves "Looking for devices…" up.
    - **Restarts:** adb's server going away ends track-devices. It starts again after 1 s, doubling to
      30 s, and the wait resets only after a run of 30 s, so two adb versions killing each other's
      server don't restart every second. What adb prints while starting its server is never the
      error, and a publish that throws doesn't stop tracking.
    - **Known limit:** an adb of another version (run by Claude or the user) kills Deck's server; if
      Deck's had run 30 s or more, it restarts within 1 s and kills theirs, cutting off e.g. a long
      `adb logcat`. Hence the SDK's adb first, as Android Studio does.
  - **Streams** (`android/scrcpy.ts`, `android/protocol.ts`):
    - **Connecting:** a forward tunnel to `localabstract:scrcpy_<scid>` (the server reads `scid` as
      hex, eight digits). adb accepts a connection before the server listens and drops it, so Deck
      waits for the server's dummy byte (100 tries, 100 ms apart). The forward is removed once both
      sockets are connected, as scrcpy does: a crash after that leaves none. A socket destroyed while
      still connecting only emits `close`, so `connected()` rejects on close too.
    - **Input:** fingers are pointer id -2 (a mouse id would make mouse events). A touch must carry
      the current video size or the server ignores it, in whole pixels 0…size−1. Text goes in pieces
      of at most 300 bytes and a paste at most 256 KiB: scrcpy's own client's limits, not the
      server's. Scroll: a positive dx scrolls right (the wheel's deltaX sign), a positive dy up
      (against deltaY). Reset video (type 17) restarts the capture (a new size, config and key
      frame): sent when a viewer joins a running stream, or a decoder falls behind or fails.
    - **Stopping:** a stop also stops a start under way (an `AbortSignal` into `startScrcpy`) and
      closes what it had opened: quitting mid-start once left the server running on the S25 FE
      (2026-11-03). Killing the local `adb shell` ends the server on the device: adbd SIGHUPs `sh -c`,
      and mksh hangs up its foreground job (traced in AOSP's source).
    - **Errors:** after the start, a socket close waits up to 1 s for the shell's own close, so the
      server's last words, which reach Deck a moment later, explain the drop. `serverError` takes a
      Java exception's message, a `Caused by:` root, or "<ERROR line> (<Exception>)" for a bare
      exception.
    - **The video reader** caps packets at 16 MiB and turns a broken stream (an empty or oversized
      packet, a frame before the screen's size, a 0 or >65535 screen) into an error. Each packet is
      filled as its bytes arrive (shifting a long chunk list was quadratic), so memory stays about
      one packet.
    - **Lifecycle** (`streams.ts`): one stream per device, shared by its viewers. It lingers 10 s
      after its last viewer and sends no packets meanwhile; a viewer coming back gets a key frame. A
      break is retried after 1, 2 and 5 s, then it's an error until Try again. A blocked one
      (`end(why, 'camera')`: macOS hasn't let Deck use the camera) skips the retries and is an error
      at once, with `blocked: 'camera'`, to every viewer; Try again clears it, and a later ordinary
      failure carries no block. A stream counts as recovered only after 5 s live, so one that dies
      right after its first frame still reaches the error. Each start has its own 20 s deadline, an
      ended session is never heard from again, and `view()` always answers with a state. It takes any
      `DeviceSession` (`session.ts`: `input`, `keyframe` and `stop`, none of which throws; guarded
      anyway, since a throw would leave `halt()` half done); `android/session.ts` wraps scrcpy's, a
      simulator's is `ios/simulator.ts`'s, an iPhone's `ios/iphone.ts`'s.
  - **On the device:** `stay_awake` keeps the screen on while it's shown and plugged in:
    `stay_on_while_plugged_in` is 7 while shown and goes back when the stream stops (2 on the C66,
    2026-11-04). scrcpy's cleanup is a separate process: it deletes the jar at start and puts the
    setting back when the server dies, a pulled cable or a killed Deck included.
    `clipboard_autosync=false`, or the device's copies would come back to the Mac. A paste goes
    through the device's clipboard and stays there, as with scrcpy, a password manager's copy
    included.
    - **Checking a device after a quit:** `adb -s <serial> shell pgrep -f com.genymobile.scrcpy.Server`
      prints nothing, and `settings get global stay_on_while_plugged_in` is back. The jar's path is in
      the server's environment, not its command line, so `pgrep -f deck-scrcpy` only matches the
      Mac's `adb shell`.
    - **Known limit:** a Deck crash in the ~1 s a start takes leaves the adb client and the server
      waiting, with the screen kept on, as scrcpy itself would.
  - **Simulators** (`ios/`, macOS only; measured 2026-11-10 with idb-companion 1.6.1 from Homebrew and
    iOS 27.0 simulators):
    - **Homebrew's layout:** `/opt/homebrew/bin/idb_companion` links to
      `…/Cellar/idb-companion/1.6.1/libexec/idb_companion`, and `sim-video` sits beside that real
      file. Deck takes `sim-video` through Homebrew's stable `opt/idb-companion/libexec/` link first: a
      `brew upgrade` deletes the versioned path a running Deck may have resolved. `idb_companion
      --version` prints only a build date, so "too old" means no `sim-video` ("Update it:" with
      `brew upgrade idb-companion`).
    - **The notifier** (`ios/simulators.ts`): one `idb_companion --notify stdout --only simulator
      --log-level info` (idb's default, debug, would drown a real failure's last line in chatter —
      the same reason a simulator's own companion isn't left at debug either) beside adb's tracker
      while any tab needs devices. About 2.5 s after it starts it prints one line,
      a JSON array of every simulator (`{"udid","name","model","os_version":"iOS 27.0","state",
      "type":"Simulator"}`); each later line holds only the simulators whose state changed
      (`Booting`, `Booted`, `Shutting Down`, `Shutdown`), and creating or deleting a shut-down
      simulator prints nothing. Only booted ones are listed. It gets 20 s for its first list, else
      it's killed as hung and the next run gets twice as long, up to 2 minutes (a list resets it);
      one that stops is started again after 1 s, doubling to 30 s, as adb's tracker is. Those rules
      are `LineTracker`'s (`ios/tracker.ts`), which runs the iPhone helper's `list` too; it re-checks
      its run on every line, so a publish that stops or restarts the tracker ends the old run's
      chunk.
      idb_companion handles SIGTERM itself on a dispatch queue, so a hung one may never act on it:
      every idb process gets SIGKILL 2 s after a SIGTERM it ignores (`ios/process.ts`). A run that had
      listed keeps its list while it's away; one that never listed makes a panel asked for say "Deck
      couldn't list the simulators", with its last words.
    - **One list** (`registry.ts`, a pure merge of three sources; `ipc.ts` starts and stops them):
      Android phones, then iPhones, then emulators, then simulators, each source's problem
      (`problem`, `iosProblem`; iPhones have none) and the platforms still finding their first
      devices (`pending`; iOS while the simulators or the iPhones are).
    - **No idb-companion:** `pgrep -x launchd_sim` (each booted simulator runs one) decides whether an
      iOS project's panel opens to say "Deck shows simulators with idb-companion:" with Copy (or, for
      one without `sim-video`, to update it), at each start of watching and each focus. Not the
      selected Xcode's `simctl`: it's a bash wrapper that can run `xcodebuild -runFirstLaunch` after
      an Xcode update, which a background hint must never start. Installed meanwhile, the next focus
      starts the notifier, and the hint stays up until its first list rather than flash "Looking for
      devices…".
    - **A session** (`ios/simulator.ts`): its own `idb_companion --udid <udid> --grpc-domain-sock
      <socket> --terminate-offline true --log-level info` (`debug` otherwise), which takes about half
      a second to open its socket, and about 29 MB. It exits when its simulator shuts down, saying
      "Target is no longer booted, companion going offline". Two companions for one simulator work side
      by side (idb's own client keeps one in `/tmp/idb/`). Then `describe` for the screen's pixels and
      points, and `sim-video stream --set <set> --udid <udid> --scale <s> --key-frame-rate 2
      --transport fmp4 -`, the long side within 1600 px. The `hid` call opens at the first input and
      stays open: idb applies each event as it arrives (a Home press changed the screen before the
      call ended).
    - **The socket's path** must stay under 104 bytes (macOS's `sun_path`): a longer one fails with
      "GRPCCore.RuntimeError error 1", and the companion keeps running without a socket.
      `socketDirFor` gives `<temp>/deck-<instance>/` (`<instance>` as for the clipboard's images), or
      `/tmp/deck-<uid>-<instance>/` when that leaves no room for `<udid8>-<8 hex>.sock`. A folder that
      isn't this user's own and closed to others, or a link, is refused; the folder goes at quit.
      Names are random per start, so a companion slow to exit removes only its own socket.
    - **gRPC on `node:http2`**, the few protobuf messages written by hand (`ios/proto.ts`, idb's field
      numbers; its MIT notice is in `resources/THIRD-PARTY-NOTICES.txt`): `@grpc/grpc-js` and its
      loader are 33 packages and 12 MB for two calls. Main runs on Electron 45's own Node (24.22)
      while CI runs Node 22, and `node:http2` differs: `request()` on a closed session throws on 22 but
      fails the stream a tick later on 24, and a stream the server ends while ours is open never
      closes until we end our side. So the `ios/` tests run on both (Handy commands).
    - **Input** (`ios/input.ts`): touches in points, the frame's pixels scaled by the screen's points.
      A tap is a touch down, then an up; idb has no move, so a drag is a touch down at each point
      along the way, then an up (it scrolled Settings). Keys are USB HID usages with their modifiers
      pressed around them: Shift (225) held around 4 typed "A", and "Ab1!" was typed exactly. Typing
      and pastes go as a US keyboard types them, at most 1,000 characters, cut before any work on
      them. Not through the pasteboard: `xcrun simctl pbcopy` then ⌘V makes iOS ask "would like to
      paste from CoreSimulatorBridge" every time.
    - **fMP4, not Annex B:** with `--transport annex-b` a still screen gave SPS, PPS and one IDR, then
      nothing: with no delimiters a picture ends only where the next begins, so the last one never
      would. The fMP4 is `ftyp`, `moov` (`avc1` and `avcC`: High profile, 4-byte NAL lengths, one SPS,
      one PPS), then a `moof` and an `mdat` per picture, each `mdat` one NAL, an IDR first, then P
      slices; the first boxes came 0.95 s after the start. `ios/fmp4.ts` turns them into the Annex B
      packets the view already decodes.
    - **Key frames:** frames come only when the screen changes, and while it changes a key frame every
      2 s; `sim-video` can't be asked for one. So a key frame for a viewer joining or a decoder behind
      replays the current group of pictures when it's at most 8, else starts `sim-video` again (a new
      one begins with a key frame): a longer replay would trip the view's 10-picture backlog rule. One
      asked for before a `sim-video`'s first key frame has come does nothing.
    - **Endings:** closing `sim-video`'s stdin ends it (exit 0); a bad UDID prints
      `Error: No simulator <udid> in <set>` and exits 64. Its stderr also carries info lines
      ("Overlay setup: screenInfo=…"), so only a line that reads as a failure is a reason. When it
      ends without an `Error:` line, or the connection closes, the session waits up to 1 s for the
      companion's words, since it's usually the simulator shutting down. Reasons are cut at 500
      characters.
    - **Node 22's kill:** a `kill()` in the same tick as a spawn that fails (ENOENT, EACCES) signals
      pid 0, on Node 22 the caller's whole process group: `stopper()` never kills a child without a
      pid.
    - **`.gitignore`:** `src/main/devices/ios/` is un-ignored: Franco's global gitignore excludes every
      `ios` folder, as it does `build/`.
    - **Checks:** `DECK_SIMULATOR_SET` points the notifier, the companion and `sim-video` at another
      device set, and `DECK_IDB_COMPANION` replaces where `idb_companion` is looked for (`/nowhere`
      hides it). Never boot, shut down or type into Franco's own simulators in a check: create a
      throwaway one in a private set (`xcrun simctl --set <dir> create …`).
    - **Unit tests:** the notifier's lines, restarts, first-list deadline and SIGKILL; finding idb
      (the `opt` link, the real file, `DECK_IDB_COMPANION`) and the `pgrep` hint; fMP4 split anywhere,
      a High-profile `avcC` and broken boxes; idb's messages byte for byte against protobufjs's; gRPC
      against a local HTTP/2 server on a Unix socket; a session against fake processes (replays and
      restarts, its reasons, stops that leave nothing running, a companion that ignores SIGTERM); the
      socket folder; input and `simulatorKey`; the iOS project rule; `pick.ts`'s platforms,
      `stillLooking` and `panelRules`; `ipc.watch.test.ts`'s races between the two sources; and, on
      macOS, simulators listed beside a fake adb (never a real one).
    - **Known limits:** a paste of more than 1,000 characters is cut without a word, and characters a
      US keyboard can't type are skipped; only Xcode's own device set is listed (another only with
      `DECK_SIMULATOR_SET`); a rotated simulator in a landscape app is unchecked (idb's orientation
      event changed no box size, as iPhone Settings stays portrait); idb-companion uninstalled while
      its notifier runs shows the restarted notifier's ENOENT, not the install hint; a notifier that
      never lists is started again and again, its 20 s wait doubling; a companion or notifier that
      ignores SIGTERM can outlive Deck when it quits (Deck exits before the 2 s SIGKILL); simulators
      of other platforms (watchOS, tvOS, visionOS) aren't listed.
  - **iPhones** (`native/iphone-screen/`, `ios/iphone.ts`, macOS only; the screen measured 2026-11-11
    with Franco's iPhone 17 Pro on iOS 27 through a throwaway probe app; Deck's helper built
    2026-11-11/12 and not yet run against a phone):
    - **The screen is a capture device** once a process sets CoreMediaIO's
      `kCMIOHardwarePropertyAllowScreenCaptureDevices` (QuickTime's switch, per process): model "iOS
      Device", muxed, `.external`, the phone's name, one `muxx` format of 0×0 until frames come; 0.5 s
      after the switch with the phone plugged in, 2.5 s after a replug. Listing asks for nothing;
      capturing asks for the camera. The phone's Continuity Camera ("… iPhone Camera", `iPhone18,1`,
      video only) is listed too and never opened. Its `uniqueID` (a UUID) isn't the UDID but stayed
      the same across runs and replugs: the device id is `iphone:<uniqueID>`. The probe's capture gave
      60 frames/s at 1206×2622, none dropped, the first 2.7 s after `startRunning()`.
    - **The helper** (Swift 5 mode, `-target arm64-apple-macos13.0`: Electron 45's minimum) is built by
      `scripts/build-iphone-helper.mjs` from postinstall into `native/iphone-screen/out/` (ignored),
      and skipped while newer than its sources, their folder (so a deleted source rebuilds) and the
      script; `npm run build:iphone` after changing it. Without a developer folder (`xcode-select -p`
      fails, answers nothing, or names a folder that's gone) it's skipped with a note, and on CI it
      throws, so CI can't skip the encoder check. `/usr/bin/swiftc` is a shim that would offer the
      command line tools in a dialog; `xcode-select -p` only answers. A failed compile stops `npm ci`.
      `before-pack.cjs` runs the same build first, so a package never ships a stale helper (a failed
      build stops it), then stops a Mac build that still has none. Main looks for it once, at start
      (`index.ts`: `Resources/iphone-screen` packaged, `native/iphone-screen/out/` in a dev build):
      without one there are no iPhones and nothing waits for them. A global in `main.swift` is set up
      as its top-level code reaches it, so the rest lives in other files; it's built under its final
      name in a temporary folder and moved, since the linker's ad hoc signature takes the output's
      name. It exits with `_exit`, safe from any thread (two threads' `exit()`s at once are
      undefined).
    - **`list`** prints `{"devices":[{"id","name"}]}` lines: the first 3 s after it starts (so the
      screens offered in the first moments are in it, and iOS isn't told "none" too soon), then
      200 ms after the last connect or disconnect, and a look every 5 s; an unchanged list isn't sent
      again. Main follows it with `LineTracker` (Simulators above), its stdin a pipe: the helper ends
      when that closes, as it does when Deck crashes. Ids are checked where they're read
      (`readScreenList`, and `screenIdOf` for a device id): letters, digits and dashes, not starting
      with a dash, since an id goes into the helper's argv. A list that drops entries logs "skipped N
      entries Deck couldn't read" once per run; a repeated id keeps its first entry; a nameless screen
      is "iPhone".
      A failing helper is quiet (main's log): no iPhones, though a run that had listed keeps its list
      while it's started again. iOS stays `pending` until the simulators and the iPhones have both
      listed, the iPhones for 6 s at most (`IPHONE_FIRST_LIST_MS` in `ipc.ts`; a later list still
      counts): a helper that never lists would otherwise hold iOS tabs at "Looking for devices…" for
      the tracker's 20 s, even with a simulator listed and picked. So an iOS tab says "Looking for
      devices…" for about 3 s.
    - **`stream <id> --max-size 1600 --max-fps 60`** asks for the camera, waits up to 10 s for the
      screen (`not-found`), turns the input's audio ports off (so the capture shouldn't take the
      phone's sound; unchecked), captures 420v, scales with `VTPixelTransferSession` (even sizes,
      never larger: 1206×2622 → 736×1600) and encodes H.264 High in real time, no reordering,
      8 Mbit/s, a key frame at least every 10 s. `startRunning()` runs on a queue of its own, so a
      hung start can't block the check that fails with `no-picture` when nothing has been encoded
      15 s after the capture starts. stdout is scrcpy's video stream from the codec id on (read with
      `VideoReader({ from: 'codec' })`): a session header per size (a rotation makes a new encoder),
      and a config packet before *every* key frame, since a viewer that joins or a decoder behind
      asks for one (`key` on stdin) and can't decode it without. iPhone capture is probably
      variable-rate, so a still screen may send nothing: the newest frame is kept, and if nothing has
      been encoded 100 ms after a `key`, it's encoded again as the forced key frame.
    - **Failures** are one JSON line on stderr, then exit 1 (`usage` 64; stdin's end exits 0):
      `camera-denied` (also AVError −11852), `not-found`, `no-picture`, `disconnected` (the device's
      own notice, or AVError −11808), `capture` (with a message; also a session interrupted, when
      another app takes the screen), `encoder` (also an encoded frame it can't read: the stream ends
      rather than lose a key frame), `usage`. `startIphone` parses only stderr lines that start with
      `{` (`helperFailure`) and says them in Deck's words: `usage` as "Deck started its iPhone helper
      wrongly (usage).", `capture` and `encoder` with the helper's message, cut at 500 characters.
      Another line counts only when it reads as a failure, else the reason is how the helper ended.
      Nothing is parsed after the stream ends.
    - **The session** (`startIphone`) resolves once the helper runs, so the streams' 20 s start
      deadline doesn't cut the camera prompt short, and drops input (view only). `camera-denied` ends
      it blocked: "Camera not allowed" at once, with Open System Settings and Try again.
      `devices:camera-settings` opens only
      `x-apple.systempreferences:com.apple.preference.security?Privacy_Camera`, whatever the page
      sends with it. A view of a screen the last list didn't offer fails with "The iPhone isn't
      connected."
    - **The camera:** asked once, for the responsible app (Deck), with `NSCameraUsageDescription`
      ("Deck shows a connected iPhone's screen, which macOS treats as a camera.").
      `com.apple.security.device.camera` is in the one entitlements file electron-builder signs the
      app and every binary in it with, so all of Deck's processes carry it. The page is refused it:
      `permissions.ts` denies `media` (the camera and microphone) and `display-capture` (the screen)
      to requests and checks (Electron grants every request it isn't told about, and the camera would
      be open to the page once allowed); every other permission keeps Electron's own answer, and the
      check keeps `deprecated-sync-clipboard-read` denied, as Electron does without a handler. A dev
      build started from a terminal is that terminal's child, so macOS most likely asks (or refuses)
      for the terminal: start it through LaunchServices for a check
      (`open -n node_modules/electron/dist/Electron.app --args …`), as the step 3 plan's Task 12 does.
    - **In the panel:** an iPhone fits an iOS app, as simulators do, and its header has only the
      camera (while Claude runs). Only Android phones, emulators and simulators take input
      (`takesInput` in `DeviceScreen.tsx`, an allow-list: a kind added later is view only until it
      says otherwise); an iPhone's canvas has no `tabIndex`, and a click on it does nothing.
    - **Checks:** `iphone-screen selftest` and its usage errors open no device and no camera. `list`
      and `stream` reach Franco's iPhone, and `stream` can raise the camera prompt, which is his to
      answer: run them only in a check he's part of (the step 3 plan's Task 12).
    - **Unit tests:** the helper's `selftest` (made-up frames: 6 at 1206×2622, a key frame asked for
      at the fourth, 6 at 2622×1206) read with scrcpy's reader gives `|ckppckpp|ckppppp` (`|` a new
      size, `c` config, `k` key frame, `p` other), the same on VideoToolbox's software encoder
      (checked while planning), so a CI VM without the media engine passes too
      (`iphone-helper.test.ts`: it fails on macOS CI without the helper, and skips locally without
      one). Then the lists and ids, `IphoneTracker`, `LineTracker`'s own tests, a session against
      fake processes, `helperFailure`, the blocked stream, the three sources' list and races
      (`ipc.watch.test.ts`, with a fake helper), and `denyMedia`.
    - **Known limits:** view only; an iPad lists as `iPhone · cable · view only`; while macOS's camera
      prompt is up the panel says "Connecting to …"; a camera restricted by a profile reads as "Camera
      not allowed" too; whether the screen's id survives a restart of the Mac isn't known (if not, a
      project that picked the phone asks again); "Plug in an unlocked iPhone" also shows on a Mac
      whose helper wasn't built. Only a signed, notarised build settles three things: that
      notarisation accepts the helper, whether macOS checks the camera entitlement on the app or on
      the helper (both have it), and that the prompt names Deck. Once Deck is allowed the camera,
      programs run in its tabs most likely are too, without a prompt: macOS answers for the app
      responsible for them, as it does for Terminal's (unverified).
  - **Starting and stopping** (`android/emulators.ts`, `ios/boot.ts`, `starts.ts`, `ipc.ts`; renderer
    `menu.ts`, `pick.ts`; spec `…/2026-11-24-device-start-stop-design.md` with its "Decided while
    planning" and "Decided while building", plan `docs/superpowers/plans/2026-11-25-device-start-stop.md`):
    - **What can be started** (`DeviceList.startable`, emulators then simulators, each by name): the
      AVDs the SDK's `emulator -list-avds` prints (`sdkRoots`, the SDK adb's folders; an adb on PATH or
      from Homebrew has no emulator), kept to avdmanager's name characters and never starting with a
      dash (the emulator's INFO lines go), and the simulators the notifier says are `Shutdown` (macOS,
      with a current idb-companion); running ones are left out. AVDs are read at each start of
      watching, at each focus and after an emulator's start or stop; a failed read keeps the last
      list, a stale one says nothing. `noAvds`: the SDK's emulator lists none ("No emulators: make one
      in Android Studio's Device Manager", where emulators fit).
    - **An emulator** starts as `emulator -avd <name>`, detached, `unref()`: it keeps running when Deck
      quits, in its own window. Its stdout and stderr go to a new file for each start, `<temp>/Deck
      emulators/<instance>/<AVD name>-<ms since 1970>.log` (`<instance>` is the same per-userData hash
      the clipboard's folder uses), and each start first removes that AVD's earlier logs (`<AVD
      name>-<digits>.log` only, never another AVD's; on Windows one an emulator still has open stays
      until a later start). A file per start: an older emulator of the same AVD can still be writing to
      its own (Stop then Start while it saves its snapshot, Try again after the deadline while it still
      boots), and a shared file would give the new start its reason. A failed start's reason is the
      log's own first PANIC or FATAL line, else its first ERROR line (its own "LEVEL | " prefix
      stripped, cut to 500 characters), else the exit code or signal's wording ("The emulator stopped
      (exit code 1)."); without a log (the folder or file couldn't be made) the start still works, with
      nothing read back. No `windowsHide`: `detached: true` already starts it with no console window
      (Microsoft documents `CREATE_NO_WINDOW` as ignored for a detached process), and `windowsHide`'s
      `SW_HIDE` could instead hide the emulator's own window — unverified on Windows; note it if a
      console opens beside the emulator, or its window doesn't show. Once it answers, its id is
      `emulator:<AVD name>` (`ro.boot.qemu.avd_name`), the pick made at the start. Stop is `adb -s
      emulator-<port> emu kill` (only such an adb name reaches the console).
    - **A simulator** boots with `idb_companion --boot <udid> [--device-set-path <set>] --log-level
      info` and shuts down with `--shutdown`, 120 s at most, ended when Deck quits. Measured
      2026-11-25 (idb-companion 1.6.1, iOS 27.0, a private set): Simulator.app isn't opened; a first
      boot took 21 s, later ones 3 s, a shutdown 3.5–6 s; booting a booted one and shutting down a
      shut-down one exit 0; an unknown UDID exits 1 with "<timestamp> <udid> could not be resolved to
      any target in [FBSimulatorControl.SimulatorSet]" (the reason shown drops the timestamp); a
      SIGTERM mid-boot exits 0 within 0.1 s and the simulator boots anyway, so an abort is known by its
      signal. The notifier said `Booted` 0.07 s after `Booting`, 19 s before idb's first boot had
      finished: a simulator Deck boots is listed as `booting` until the command ends.
    - **`booting`** (`DeviceInfo.state`): also an Android device that answered before Android had
      started (`sys.boot_completed` not 1: an emulator's cold boot, a phone rebooting), until it has;
      one still saying so after the tracker's 40 asks (about 2 minutes) is taken as started. A
      simulator Deck boots keeps this flag, even once the notifier already says `Booted`, until idb's
      own boot command ends — each boot carries its own token, so Start → Stop → Start can't let an
      older boot's end clear a newer one's flag or let its video stream early. A boot whose command
      fails keeps the flag 10 s longer (`failedBootGraceMs`), since the command can end before the
      notifier says `Shutdown`: turned ready in between, the simulator would end its start without its
      error and could be streamed as it goes down. So its error shows once it's gone; one that stays up
      anyway (booted some other way meanwhile) turns ready after the 10 s, its start ended with no
      error. A boot that works, or one ended by Deck quitting, clears the flag at once. The panel says
      "Starting <name>…" with the spinner and doesn't stream it; the menu says `starting`.
    - **Starts** (`starts.ts`): from the click until the device is listed and not booting, 3 minutes at
      most. A failed command or the deadline keeps its reason (the tool's last line, or "It didn't start
      within 3 minutes.") until it's started again; a second click changes nothing; a device already
      running answers null; an id the list doesn't offer is refused ("Deck no longer sees it."). A
      failure during a boot — an emulator that dies in its cold boot, a simulator boot that fails after
      the notifier already said `Booted` — reaches `startable` as an error only once the device is gone:
      while it's still merely listed as `booting`, the device counts as running and the failure stays
      unseen rather than flash for a moment. Stop forgets the start outright, deadline included, so a
      Stop during a boot is never a failed start, and nor is an emulator that exits cleanly (code 0, no
      signal) while its start is under way: that's the user closing its window mid-boot. Its log doesn't
      decide that: a normal shutdown, mid-boot too, exits 0 but still writes ERROR lines ("Failed to
      restore previous context: 12297", and "Could not take screenshot" mid-boot), while its failures
      exit 1 (an unknown AVD, a second emulator of a running AVD). A clean exit forgets only its own
      start (`begin()`'s handle), so an older emulator of the same AVD closing late, after Stop then
      Start, leaves the newer start alone. Forgotten too when nothing watches: a start under way carries
      on by itself.
    - **The panel:** the tab's pick (else the project's latest) that's starting or failed to is the
      tab's view: "Starting <name>…", or "Couldn't start <name>" with the reason and Try again — only
      for the tab's own device in force, never a failure elsewhere in the project's picks. The device in
      force (`tab ?? project[0]`), stopped, keeps the panel on its Start view against a phone the
      project never picked, shown by hand too; only a connected device among the project's picks shows
      instead. So a stopped device that's the project's latest pick holds every tab without a pick of
      its own, and one only the tab picked (by Stop) holds just that tab. A start picks for the tab and
      the project, as choosing a connected device does; **Stop picks only for the tab**, leaving the
      project's own remembered device as it was, so the panel stays on its Start button even for a
      device that was only ever shown without a pick. Picking a device in a tab, or stopping one there,
      counts as having shown it in that tab too (`shownHere`), same as actually streaming it live: **the
      panel opens by itself for a stopped device only in a tab that has shown, picked or stopped it this
      session** — a fresh tab whose project's latest pick is already stopped stays closed; View → Device
      Panel opens it there on that device's Start button. `shownHere` decides only whether the panel
      shows itself, never which device it shows. The empty panel's title is "<name> isn't running"
      ("Start it below, or choose another device in the ▾ menu.") once other devices are connected, else
      "No devices connected" — including when nothing at all is connected. The ▾ menu has a Start
      section (those that fit first; `starting…`, `didn't start`) and, for an emulator or simulator on
      screen, Stop, with no confirmation; the keyboard moves over all of it. An empty panel offers up to
      3 Start buttons, then "More in the ▾ menu". With iOS wanted too (an iOS app, or the panel shown by
      hand on macOS) and a simulator to start, an adb problem (none found, or its error) doesn't hide
      the simulators' Start buttons: it's said under them, with what to do, and no emulator is offered,
      since Deck couldn't see one it started (`emptyOffer`); the title still names a stopped emulator in
      force. With no simulator to start, the adb problem is the whole message, as before. A
      simulator-listing problem still takes the whole panel (Known limits). A refused start or a failed
      stop says so under the header.
    - **Unit tests:** `sdkRoots`; AVD names, finding and running the emulator and `emu kill` (shell
      stand-ins); the log file and its failure line, `startAvd` without one; `--boot`/`--shutdown`
      arguments, the failure's line, abort and timeout; the shut-down simulators; `booting` in
      `mergeDevices` and the tracker; `Starts` (fake timers); `devices:start` and `devices:stop` through
      `registerDeviceIpc` with stand-ins for the SDK's adb and emulator and for idb_companion
      (`ipc.start.test.ts`, skipped on Windows), including a boot's own token surviving a Stop and a
      restart, and a boot that fails after the notifier said Booted showing its error only once the
      device is gone, whichever ends first, its command or the notifier's `Booted` (and one that stays
      up turning ready after the grace); each emulator start's own log, and the cleanup of that AVD's
      older ones; a code-0 exit counting as clean whatever its log says; a PANIC or FATAL line as the
      reason over an earlier ERROR; an older start's clean exit leaving a newer one alone; dispose
      mid-boot and unwatch mid-start (`ipc.watch.test.ts`); `pick.ts`'s starting view, `startButtons`,
      `emptyOffer` and `startPick`; the menu's entries.
    - **Checked in the app** (2026-11-26, macOS, a dev build through the DevTools protocol, with its own
      data folder; a throwaway simulator in a private set, iOS 27.0, and a throwaway AVD, Android 16
      `google_apis` arm64, in a scratch `ANDROID_AVD_HOME`; both deleted after; no phone plugged in): a
      fresh tab whose project's pick was stopped stayed closed; View → Device Panel opened it on "No
      devices connected" with the pick's Start button first. The simulator: "Starting Deck check…" at
      once, one `idb_companion --boot <udid> --device-set-path <set> --log-level info`, live 30 s after
      the click on its first boot and 4 s on a warm one (Start from the ▾ menu), one `sim-video`,
      Simulator.app never opened. Stop from the menu: "disconnected" at once (the notifier drops it as
      it shuts down), `Shutdown` 5 s later, the Start view after 11 s, the project's pick unchanged in
      `devices.json`. The emulator: "Starting Deck Check…", live 34 s after the click on a cold boot and
      6 s on a Quick Boot; on macOS `emulator` execs `qemu-system-aarch64` (one process, Deck's own
      child), so `ended` hears the emulator itself. Its healthy cold boot's log had WARNING lines only.
      Stop: still listed as ready for 4.5 s while it closed (no "Stopping …"), then "disconnected", then
      the Start view after 15 s, no error. Each start's log replaced the AVD's earlier one. Quitting
      Deck left the emulator running, with no scrcpy server, forward or `adb shell` left, and no
      companion or `sim-video` of the private set. Ended from outside mid-boot (`emu kill` while adb
      still said offline), the start was forgotten, no error shown. Microphone: no microphone request
      reached macOS's privacy service (TCC) during either emulator's boot, its stream or Stop.
    - **Not yet checked:** whether macOS prompts for the emulator's microphone once an app in it
      records, and in whose name. Electron's default Info.plist already has
      `NSMicrophoneUsageDescription` ("This app needs access to the microphone"), which the installed
      Deck carries unchanged (`extendInfo` overrides only the camera's string); Deck's entitlements have
      no `com.apple.security.device.audio-input`. The emulator binaries (`emulator`,
      `qemu-system-aarch64`) themselves carry the microphone entitlement, and an emulator Deck starts
      counts as Deck's for macOS privacy, so the likely outcome, if it asks, is a prompt in Deck's name
      with Electron's generic text, or a silent denial under the hardened runtime (no entitlement to
      grant). Franco chose to leave it as is. Closing the emulator's window mid-boot (taken to behave as
      `emu kill` does). Windows, all of it (`docs/TESTING.md` 18ah–18ai).
    - **Known limits:** an emulator started from Deck runs on after Deck quits; an AVD made meanwhile
      shows once Deck comes to the front; simulators created or deleted while shut down show only once
      the notifier restarts; Deck doesn't make AVDs or simulators; a failed start stays in the menu
      until started again or nothing watches; an old system image that sets neither AVD property is
      listed as `emulator:emulator-<port>`, so its start runs out of time; no "Stopping …" feedback (an
      emulator may stay listed as ready while it saves its snapshot, or show as offline, which the panel
      answers with "Unplug it and plug it back in"); a start can't be cancelled before its device is
      listed; in a project that's both an Android and an iOS app, a simulator-listing error hides the
      emulators' Start buttons too (the empty panel gives up before it gets to them); quitting Deck
      mid-boot leaves the simulator booted (idb's command ends, the boot completes, in CoreSimulator,
      not in the command Deck ran), as an emulator started from Deck keeps running after Deck quits;
      Stop then Start right away while Quick Boot saves its snapshot may fail (the AVD still locked); a
      simulator that takes over 10 s to go down after a failed boot turns ready when the grace ends, its
      error dropped, and a view then could start a stream that fails; a device that never sets
      `sys.boot_completed` shows "Starting …" for about 2 minutes on each connection (the tracker's 40
      asks), and an emulator whose cold boot runs longer than that after adbd answers may end in
      "Couldn't show …" with Try again instead; Windows: emulators only, and unverified whether
      `emulator.exe` stays up for the emulator's whole life (if it re-execs or hands off to a child,
      `ended` would wrongly report a stop during a healthy boot; the emulator's source suggests its
      launcher waits for qemu) or whether a console window appears beside it: detached, the launcher has
      no console, but the qemu (and netsimd, crashpad) it starts may each get one if they're console
      programs, and closing that window would end qemu. If 18ah shows one: on win32, drop `detached` and
      pass `windowsHide: true` (libuv's kill-on-close job lets children break away, so qemu should still
      outlive Deck), and check that again.
  - **Which projects** (`project.ts`): a tab's project is its repository's main work tree (worktrees
    share it), else its folder. Inside git the whole repository is scanned; outside git only a Gradle
    build (`settings.gradle[.kts]` at the root or in `android/`); the home folder never: scanning `~`
    stats inside Desktop, Documents and Downloads, which can raise macOS privacy prompts for Deck,
    and a "Don't Allow" also blocks the terminals there. An Android app has `AndroidManifest.xml` in
    `src/main/` or `src/androidMain/` of a first-level folder, or of a second-level one inside
    `android/` (any case) or a first-level Gradle build of its own, or of a third-level one inside a
    second-level Gradle build (`apps/<build>/<module>/`: a monorepo's; the other first-level folders
    are listed only when nothing was found higher up); at most 200 folders per level, and 200 in all
    at the second and third. An iOS app has an Xcode project or workspace (a `.xcodeproj` or
    `.xcworkspace` folder) at the root or in a first-level folder (`ios/Runner.xcworkspace`: Flutter,
    React Native); outside git only in the folder itself; a Mac-only one counts too. Off macOS there's
    no Xcode scan at all (`wantIos`). Main caches {root, android, ios} per folder for 30 s and reads
    the picks fresh. `gitDirs` resolves git's relative common dir against the path it's given, so
    pass it a real path (`project.ts` realpaths first): through a symlink or junction it lands beside
    the repository.
    - **Known limits:** a folder outside git holding several Gradle builds isn't found (show the panel
      by hand); a temporary git failure is cached as "outside git" for 30 s; each worktree of a bare
      repository is its own project; a single-module app at the repository's root isn't found, nor
      one deeper than a Gradle build two levels down (`apps/<app>/android/app/`); a repository with
      only an Android library counts as an app; a symlinked `.xcodeproj`, or a symlinked folder
      anywhere in the scan, isn't seen (`readdir`'s entries are the links themselves).
  - **Which device a tab shows** (`pick.ts`): the tab's pick, else the latest connected of the
    project's picks (`devices.json`: each project's devices, latest first, at most 8; Deck 0.4 wrote
    one id per project, read as a list of one). A project that has picked devices shows no panel
    while none of them is connected: another project's phone never opens it (Guard with its C66
    unplugged asked between the S25 FE and another repository's face terminal, 2026-11-10). Nothing
    picked yet: the only device that fits, by platform (phones and emulators an Android app,
    simulators and iPhones an iOS one; Flutter and React Native take both); with several the panel
    asks. Shown by hand, every device fits. The menu lists those that fit first (`menuOrder`).
    Outside an Android or iOS app the project's picks don't open the panel by themselves; they're
    used once the panel is shown by hand. A pick started from the panel and not listed yet shows as
    starting, and one that can be started keeps the panel open (Starting and stopping, above).
    - **Waiting:** a tab says "Looking for devices…" until the list is in and no kind it may show is
      still `pending`: its project's apps' kinds, those of the devices picked in the project or by
      the tab, and every kind when shown by hand (`stillLooking`). So a project with a phone and a
      simulator asks rather than showing whichever came first, and an Android app's tab doesn't wait
      out the notifier's 2.5 s or the iPhone helper's 3 s.
    - **The rules** are pure, in `pick.ts`: `devicesNeeded` (whether main should watch; App.tsx asks
      before `useDeviceList`, so it can't read the list it gates) and `panelRules` (the rest, once the
      list answers: the choice, what the panel speaks of, whether it's looking, and `iosHint`, which
      opens an iOS project's panel for the idb-companion hint). `showDevice` and `movedOn` are still
      in App.tsx.
    - **Holds:** a shown device that goes away stays, as "disconnected", for 10 s, and one still
      connected stays when a second arrives (no drop to "Which device?"; the menu switches). Either
      hold ends at once when the tab picks another device or moves to another project. The hold keeps
      the stored pick's id, not the resolved device, or a tab's own pick unplugging (the project's
      taking its place) would end it.
    - **Projects:** a tab's pick and its View → Device Panel choice hold only in the project they were
      made in, and count for nothing from the first render in another (`movedOn` in App.tsx), so a
      `cd` can't start a stream. A tab coming to the front reads its project again before it
      streams: another tab may have changed the pick.
  - **The screen** (`DeviceScreen.tsx`):
    - **Decoding:** WebCodecs in Annex B mode (no `description`): the config packet's SPS and PPS go in
      front of the next key frame. The codec string comes from the SPS, with the constraint byte's two
      reserved bits masked (Chromium refuses the string otherwise). A rotation needs no reconfigure:
      the same codec string decodes both sizes (measured 2026-11-04). Only the latest
      `VideoFrame` is kept (closed when replaced): frames left open stall the decoder.
    - **Failures:** a failed decoder is replaced in software; after 3 failures in a row with no
      picture between, "Couldn't show …" with Try again, rather than restart the device's encoder over
      and over. Each view tries the GPU first again. More than 10 frames queued: skip to the next key
      frame. Key frames asked for that way are one a second at most (each restarts the device's
      encoder), and one held back is asked for once the gap has passed, on a timer: a still
      simulator sends no next frame to check on. A key frame arriving, or the decoder closing, clears
      that timer.
    - **Canvas:** the fitted screen's size at `devicePixelRatio`, which it follows (another display,
      zoom). Its edge is a box-shadow ring: a border squeezed the picture inside the canvas's size and
      shifted touches. A picture of the old orientation isn't stretched into a turned canvas.
    - **Touch:** one pointer at a time. A touch in progress when the frame changes size (a rotation)
      is lifted at its last point for both sizes: scrcpy drops a touch made for another size, and may
      switch before or after it says so. A finger down when the screen goes (a tab switch, a fold) is
      lifted too. A pinch (a wheel with Ctrl) isn't a scroll; a wheel notch is taken as 100 px. A
      simulator gets no wheel: it scrolls by dragging. An iPhone takes no input and never the
      keyboard (iPhones above).
    - **Keys** (`keys.ts`): macOS's Option+Backspace/Delete/←/→ are word-wise, so they go to Android
      with Ctrl: Android's Alt+Backspace deletes the whole line. Shift is dropped on the deletes
      (Android deletes nothing for Ctrl+Shift+Backspace) and kept on the arrows. Option+↑/↓ are plain
      arrows (Android's Alt+↑/↓ jump to the text's ends). Cmd+←/→ go to the line's start/end
      (`MOVE_HOME`/`MOVE_END`), Cmd+↑/↓ to the text's (the same with Ctrl); every other Cmd key stays
      Deck's. Off macOS, Ctrl+Backspace/Delete/←/→ go to Android with Ctrl too (word-wise, the same
      Shift rule) and Ctrl+Home/End to the text's ends; every other Ctrl key stays Deck's. Alt that
      isn't AltGr never goes to the device there: Alt+F is a menu key, Alt+0233 an Alt code, Alt+Space
      the window menu, and Android's Alt+Backspace would delete the whole line. AltGr types:
      `getModifierState('AltGraph')`, or Ctrl+Alt, since Chromium may report AltGraph only for the
      right-hand key. `menu.test.ts` checks that no menu shortcut is ever sent to the device. Tab and
      Esc go to the device by design: the way out is a click elsewhere, or Deck's shortcuts. A
      simulator's keys (`simulatorKey`) go as they are, since iOS edits text the way a Mac does:
      named keys as USB HID usages with Shift and Option, ⌘ only with the arrows (the line's or the
      text's ends), typed characters as text; every other ⌘ key and every Ctrl one stay Deck's.
    - **Pastes:** Chromium fires the Edit menu's paste (and its own Ctrl+V) at the element holding the
      page's text selection when there is one, else at the focused element. So the screen listens on
      the document and takes a paste while it has the keyboard, and pressing on it clears the page's
      selection. Off macOS, Ctrl+V and Ctrl+Shift+V both paste. On a simulator the paste is typed
      (Simulators above). Known limit: Cmd+A on the screen selects Deck's own text (the Edit menu's
      Select All), not the device's.
  - **The panel** (`DevicePanel.tsx`, App.tsx): 60 % of the right pane at first, 15–85 % by its
    splitter (shared by every tab). Its slot shrinks first (`flex: 0 1 auto`): the device panel keeps
    152 px (its header and 120 px of screen) and the Claude panel under it 160 px
    (`.claude-pane.with-device`). Folded with no Claude panel, the pane keeps its width and shows the
    header (View → Device Panel hides it). A thrown render says "The device panel couldn't show
    this" with Try again.
    - **Known limit:** below about 620 px of window height the right pane can't fit those 152 and
      160 px and both cards, so the cards overflow and the clipboard card's Add button can end up
      below the window, which breaks clipboard.css's "the card is never cut". Folding the device panel
      removes its floor.
    - **Keyboard:** clicks in the header and the chooser leave it where it was, and so, for every
      kind, do clicks beside the screen (the area around it, or an overlay's text) and on a failed
      screen's Try again and Open System Settings: those buttons go once the stream starts again, and
      Open System Settings leaves Deck. The ▾ menu gives it back where it was when the menu opened
      (the terminal, for a click) once it's gone: Esc, a pick, the button again, or a click elsewhere
      that didn't take it. A screen that went with its device falls back to the button, and Tab hands
      it to the button and moves on. Folding the panel, or another device taking the screen's place,
      gives it to the terminal; a screen that pauses (a wiggling cable, a minimised window) keeps it
      (`tabIndex` -1, not none) until it's back.
  - **Screenshot:** the camera (while Claude runs) draws the last live frame into a PNG; main takes
    only a PNG of at most 32 MiB, saves it with the clipboard's `saveImage` (same folder, cleared at
    start and quit) and returns `quoteImagePath`'s text (see the clipboard's image paths above).
  - **IPC:** a pick needs an absolute root and a project an absolute folder; a view of a device that
    isn't listed, or one that's still booting, is ignored (it could only cycle through retries, or
    there's nothing to stream yet); input goes to the device's session, which checks it
    (`android/input.ts`, `ios/input.ts`) and drops what it can't use (an iPhone's drops everything).
    `devices:start` only starts an id in main's own `startable`: null for a listed emulator or
    simulator (already running), `{ error }` for anything else it doesn't offer (a phone, an iPhone,
    an unknown id). `devices:stop` only stops a listed emulator or simulator, `{ error }` otherwise.
    AVD names and UDIDs are checked again where they reach a command's argv (`isAvdName`, the UUID
    shape in `boot.ts`). `devices:camera-settings` ignores what comes with it and does nothing off
    macOS. For M4, see Security below.
  - **Cost:** only the active tab's unfolded panel streams, with the window visible (page
    visibility); a stream lingers 10 s after its last viewer; lock and sleep stop it. Measured
    2026-11-04 (dev build, the C66 and S25 FE on their lock screens, so almost no frames): main, GPU
    and renderer about 0.5 % of a core each. A moving screen's cost isn't measured yet, nor the
    iPhone helper's (its stream's, and its `list`'s while idle).
  - **Checked on the devices** (2026-11-04, macOS, C66 and S25 FE over USB; the emulator streamed
    earlier): Guard with no pick asked between the two, and the pick went to `devices.json` and
    survived a restart. One `adb … shell CLASSPATH=…deck-scrcpy-server.jar` per stream; the jar gone
    from the device once started; no forward left once connected. Switching devices, folding the
    panel and hiding the window stop the old stream after its 10 s grace; showing the window again
    brought it back in 0.7 s. Quitting within a second of a pick left nothing on the Mac (no
    `adb shell`, no forward) or the devices (no server, no jar, settings back). At a 900 px window
    the device panel had its 60 % (518 px) and the Claude panel 168 px. With real mouse clicks, a
    pick from the ▾ menu gave the keyboard back to the terminal, a click on the screen took it, and
    a fold while the screen had it gave it to the terminal.
  - **Checked on a simulator** (2026-11-10, macOS: a dev build with its own userData,
    `DECK_SIMULATOR_SET` at a throwaway device set with a throwaway "Deck probe" iPhone 17 on iOS 27.0,
    and a throwaway git repository with an `App.xcodeproj`; through the DevTools protocol with trusted
    mouse and key events, and `simctl io screenshot`; Franco's own simulators untouched):
    - the iOS project's tab opened its panel by itself, "Deck probe · Simulator · iOS 27.0", with only
      Home in the header; one `idb_companion --udid … --grpc-domain-sock <temp>/deck-<instance>/…` and
      one `sim-video` from Homebrew's `opt/idb-companion/libexec`. The canvas's picture matched the
      simulator's screenshot (Settings, Dynamic Island included);
    - a tap on Settings' General opened it, a drag scrolled the list, the header's Home went to the
      home screen, and typing "Ab1!" then pasting " xyz" made the search field read "Ab1! xyz". A tap
      during an app's launch lands on its blank launch screen, as on a device;
    - tab switches within the 10 s grace: with the screen moving (a blinking caret) each one started
      `sim-video` again (a new pid, exactly one running); with the screen still since a fresh key
      frame, two switches kept the same `sim-video` (the group replayed);
    - a 1,000-character paste arrived whole, and Settings' search, searching again at every key,
      settled about 89 s later. Home pressed 1 s in took effect 2.2 s after the paste began: the home
      screen responds while Settings is busy;
    - ten minutes idle (22:33–22:43), then a tap still worked: the same companion and `sim-video`
      served the whole session;
    - quitting left no dev build, companion, notifier or `sim-video`, and removed Deck's socket folder;
    - with `DECK_IDB_COMPANION=/nowhere` and simulators booted (4 `launchd_sim`), the iOS project's
      panel opened with "Deck shows simulators with idb-companion:",
      `brew install facebook/fb/idb-companion` and Copy ("Copy the command"). Copy wasn't clicked: it
      would overwrite Franco's clipboard.
  - **Not yet checked:**
    - by hand: taps, swipes, typing and pasting; rotating while a touch is held; the Option and Cmd
      editing keys; a paste after selecting text in Claude's reply, and after Cmd+A; the wheel's
      speed on macOS (Chromium may give 40 px a notch, not 100); the camera's `[Image #N]`; pulling
      cables;
    - Shift+arrows selecting in a classic (View-based) EditText. Android's TextView takes selection
      from a separate Shift key event (MetaKeyKeyListener's state), not from the arrow's Shift flag,
      and scrcpy sends Shift as its own key. If it doesn't select, `android/input.ts` should wrap a
      Shift-flagged key in Shift down/up;
    - dead keys: macOS should compose them (Option+E, E types "é"); unverified on Windows. Input
      methods (Chinese, Japanese, Korean) don't reach the device;
    - on a simulator: the camera's `[Image #N]` with Claude running, a landscape app, the "old-idb"
      hint (an idb-companion without `sim-video`), the notifier failing for real, two Decks at once;
    - an iPhone, all of it: the step 3 plan's Task 12 with a dev build, and `docs/TESTING.md` 20–32
      with the installed app. In particular:
      - a still screen, then a tab switch away and back within 10 s: does the picture come back (the
        `key` that encodes the newest frame again)?
      - pulling the cable: does the helper say `disconnected` or `capture`? And are connect and
        disconnect notices posted for the screen, or does a plug or unplug show only at the 5 s look?
      - locking the phone mid-stream: does the picture just hold, or does the stream break and run
        through its retries into an error?
      - QuickTime recording the same phone at once;
      - whether the phone keeps its sound while shown (the capture's audio ports are off);
      - whether `list` disturbs Xcode or `devicectl`;
      - a stream stopped and started again at once (the Mac locked and unlocked, Try again): does a
        new helper get the screen while the old one lets go of it?
      - frames at full size through the real capture and the scaler (the selftest's are made up), and
        `list`'s CPU while idle;
      - the System Settings link on macOS 27; Try again after allowing the camera, without relaunching
        Deck; System Settings covering Deck's window meanwhile (the page hidden, so the failed stream
        is dropped and starts again by itself when Deck shows);
      - rotation: does the frame turn, or does the phone letterbox inside a portrait frame?
      - the camera prompt's attribution: a dev build started through `open` (asked as Electron), and
        the packaged app (asked as Deck, with its usage string);
    - Windows, all of it: `docs/TESTING.md` 18p–18y (simulators and iPhones don't apply there).
  - **Known limits, devices:** two devices sharing an id look like one (cheap boards' `0123456789ABCDEF`
    serial; two copies of one AVD with `-read-only`); Linux's `no permissions` shows as offline, or
    not at all when adb gives no reason; recovery and sideload devices are told to unplug; devices
    with the same name look alike in the menu.

**WezTerm prototype (v0):** does 1–4 with text (TUI) panes. It's the behaviour
reference for M2/M3; keep it working until Deck replaces it.

| File | Role |
|---|---|
| `wezterm.lua` | Tabs, keys, opens/closes side panes per tab, dashboard tab on startup, tab titles |
| `git_graph_pane.py` | Left pane: header (branch, merge target, ahead/behind, upstream, work-tree status) + `git log --graph --all`; commits that will merge are highlighted |
| `claude_activity_pane.py` | Right pane: tails the newest Claude Code session log for the folder |
| `project_dashboard.py` | Dashboard TUI; launches tabs via `wezterm cli spawn` + `send-text` |
| `wezterm-git.zsh` / `wezterm-git.ps1` | Prompt hooks: emit `GIT_REPO`, `GIT_BRANCH` user vars (OSC 1337 SetUserVar) + OSC 7 cwd |
| `projects.json` / `projects.windows.json` | Dashboard config: `command`, `pinned`, `scan`, `depth` |
| `install.sh` / `install.ps1` | Install WezTerm, copy files to `~/.config/wezterm`, hook the shell profile |

### Branding and packaging (ready for the Electron app)
| Path | Role |
|---|---|
| `branding/generate.py` | Regenerates every icon/installer image from SVG; see `branding/README.md` |
| `build/icon.icns` / `icon.ico` / `icon.png` / `icons/` | App icons (Mac full iconutil slot set, Windows 16–256, Linux PNGs) |
| `build/background*.png` | DMG window (app at x180, Applications at x480, y215) |
| `build/installer*.bmp`, `uninstallerSidebar.bmp`, `installer.nsh`, `license.txt` | NSIS installer art, "Open in Deck" folder context menu, EULA (have Franco review) |
| `build/trayTemplate*.png`, `tray.*` | Menu-bar / tray icons |
| `build/entitlements.mac.plist` | Hardened-runtime entitlements (JIT, node-pty, network, the camera for the iPhone helper); one file for the app and, as `entitlementsInherit`, every binary in it, so all of Deck's processes carry the camera entitlement (`src/main/permissions.ts` keeps the page off it) |
| `electron-builder.yml` | Mac dmg+zip (Apple silicon only, notarised), Windows NSIS (x64; arm64 later), GitHub publish; each keeps only its own node-pty prebuild; ships `resources/` (scrcpy's server, its JSON, the notices) as `extraResources` and, on macOS, the iPhone helper (`mac.extraResources`, `Resources/iphone-screen`) and `NSCameraUsageDescription`; `beforePack` (`scripts/before-pack.cjs`) stops a build without the right server and, on macOS, builds a stale helper again and stops a build without one |
| `.github/workflows/release.yml` | Tag `v*` or manual run → one draft release (notes from `CHANGELOG.md`); signs when secrets exist |

The NSIS include passes `--open "<folder>"`: the app must handle that argument
(open a tab in that folder). Bundle id `com.effektstudios.deck` is confirmed.
`build/` is un-ignored in `.gitignore` because Franco's global gitignore
excludes every `build` folder.

### How the prototype fits together
- Shell prompt → hook sets `GIT_REPO`/`GIT_BRANCH` user vars → `user-var-changed`
  in `wezterm.lua` → `sync()` opens activity (right, 30%) then graph (left, 34% of
  the rest) for the tab's **active** pane. A repo change sends the old panes `q`
  and opens the new ones only once they've exited (`wezterm.time.call_after`
  polling); splitting earlier leaves the layout mis-sized.
- Tool panes mark themselves with user var `GIT_GRAPH_PANE=1` so they're never
  treated as shells. Side panes also set `SIDE_PANE=graph|activity` and
  `SIDE_REPO=<repo>`: a config reload (every `./install.sh` while WezTerm runs)
  resets the Lua tables, and `state()` re-adopts the open panes from these vars
  instead of opening duplicates. The dashboard's panes for non-git folders are
  found the same way. Closing one with `q` keeps it hidden for that repo/tab.
- Panes close by being sent `q` (`pane:send_text('q')`).
- `wezterm cli` must be the `wezterm` binary in `$WEZTERM_EXECUTABLE_DIR`:
  `$WEZTERM_EXECUTABLE` is `wezterm-gui`, which has no `cli` subcommand.
- Tab title: repo + Claude's own terminal title while Claude runs, else the
  branch. Claude is detected from the foreground process path (`…/claude-code/bin/claude.exe`
  for npm, `~/.local/share/claude/versions/<v>` native), not the title: Claude's
  title is `✳ <session title>` when idle but spinner glyphs (`◐ ◑ …`) while working.
  With a side pane focused, the title still describes the tab's shell.
- All git calls use `GIT_OPTIONAL_LOCKS=0` so the graph never takes `index.lock`
  while Claude commits. Keep this in Deck.
- Merge target: `git config branch.<b>.mergeTarget` override, else main/master →
  none; dev/develop → main/master; anything else → whichever of dev, develop,
  development, main, master the branch is fewest commits ahead of (ties go to
  dev). Each name resolves to the local branch, unless that's missing or just a
  stale copy of `origin/<name>` (an ancestor of it), then to `origin/<name>`:
  PRs merge on the remote, and a local main 75 commits behind made
  AccessControl_Guard show "76 to merge" instead of 1.

### Claude Code session logs (verified 2026-10-30: Claude Code 2.1.283, 145 sessions on Franco's Mac)
- Location: `$CLAUDE_CONFIG_DIR` or `~/.claude`, then `projects/<encoded>/<session-id>.jsonl`;
  `<encoded>` = cwd with every non-alphanumeric char replaced by `-`. The cwd is
  `process.cwd()`, i.e. **on-disk case**: `/Volumes/wyobi/AccessControl_Guard`
  logs to `-Volumes-Wyobi-AccessControl-Guard` (the volume is `Wyobi`, case-sensitive
  APFS), so match folder names case-insensitively. Worktrees
  (`<repo>/.claude/worktrees/<name>`) encode to `<encoded>--claude-worktrees-<name>`;
  match that exact prefix (a bare `<encoded>-` prefix also catches sibling repos).
- Next to the log: `<session-id>/subagents/agent-<agentId>.jsonl` plus
  `agent-<agentId>.meta.json` `{agentType, description, toolUseId, model}`;
  `<session-id>/tool-results/`; `memory/`. With `--remote-control` the log is
  created at startup, so the newest session may have no prompts yet.
- One JSON object per line. Types seen: `user`, `assistant`, `system`,
  `attachment`, `ai-title {aiTitle}`, `custom-title {customTitle}` (wins),
  `permission-mode {permissionMode}`, `pr-link {prNumber, prUrl}`, `queue-operation`,
  `last-prompt`, `mode`, `cost-state` (written as Claude exits), `bridge-session`,
  `agent-name`, `file-history-*`, `relocated`, `atis-latch`. **No `summary` entries.**
- Assistant: one content block per line (`message.id` repeats), `thinking`
  (text empty in 85% — signature only), `text`, `tool_use {id,name,input}`;
  `stop_reason: end_turn` on a turn's last block. `message.model`, `message.usage`
  (context = input + cache_read + cache_creation). `isApiErrorMessage` marks a
  synthetic reply (model `<synthetic>`, e.g. `error: rate_limit`).
- User: content string or blocks (`text`, `tool_result {tool_use_id,is_error}`, `image`),
  structured `toolUseResult`, `isMeta`, `isCompactSummary`. `origin.kind` says who
  wrote it: `human` (absent in older logs), `task-notification`, `peer` (another
  session/agent), `auto-continuation`, `coordinator`. Only `human` is a prompt;
  human prompts can start with `<pasted_content …>`.
- Images: `image` blocks with `source {type: "base64", media_type, data}`, base64 in the line. A
  pasted image is a block in its prompt's content, numbered by the entry's `imagePasteIds` (one per
  image block, in order; a queued prompt has them in its attachment). Read's result holds the image and
  its `toolUseResult.file.base64` holds it again, so the line is about twice the image; MCP tools repeat
  theirs in `toolUseResult` too. An image pasted into an AskUserQuestion answer is a block after the
  `tool_result` in the same entry. Measured 2026-11-10: 1,087 images, all PNG or JPEG, at most 512 KB
  and 3.4 MP; lines up to 2.2 MB.
- Turn end: `end_turn`, then `system` `stop_hook_summary` + `turn_duration`.
  Other `system` subtypes: `compact_boundary`, `informational` (usage limits),
  `local_command`, `bridge_status`, `away_summary`, `scheduled_task_fire`,
  `model_refusal_fallback`.
- Sub-agents: tool `Agent` (`Task` before). 94% return at once with
  `toolUseResult {status: "async_launched", agentId}`, even without
  `run_in_background`; the end is a `<task-notification>` (`<task-id>`=agentId,
  `<tool-use-id>`, `<status>` completed|failed, `<summary>`). It arrives as a user
  entry, or, while Claude is busy, as `attachment` `queued_command` with
  `commandMode: "task-notification"`. Background Bash works the same way
  (`toolUseResult.backgroundTaskId`). `SendMessage {to: agentId}` resumes an
  agent; `TaskStop {task_id}` stops one; tasks still running at exit get no
  notification.
- Prompts typed while Claude works: `attachment` `queued_command`
  (`commandMode: "prompt"`) when taken in mid-turn, else a later user entry.
- To-dos: `TodoWrite` `todos[]` / `TaskCreate`+`TaskUpdate` — **not seen in any of
  these logs**, so that handling is still unverified.
- Status: working = turn open; tool running = pending tool_use; waiting on you =
  pending `AskUserQuestion`/`ExitPlanMode` (certain) or any pending tool after 8 s
  of silence outside bypass mode (heuristic: permission prompts aren't logged);
  idle = turn ended; exited = `cost-state`.

### Tested vs not
- Tested on Franco's Mac (macOS, WezTerm 20240203, Claude Code 2.1.283), against
  `/Volumes/wyobi/AccessControl_Guard`: dashboard on startup, real double-click →
  Claude tab with both side panes, panes closing on `cd` out and reopening on
  `cd` back or into another repo, `q`, Cmd+Shift+G/A, config reload without
  duplicates, tab titles (idle, working, after exit, side pane focused), and the
  activity pane live through prompt → thinking → Bash → reply → idle → exited.
  The parser was replayed over all 145 local session logs: no exceptions, and no
  turn, agent or background task left open in finished sessions.
  The image rules were replayed the same way through both parsers (2026-11-11: 681 logs, every one
  matching; 50 images on prompts, 951 on tool calls, 1 "[image]" prompt; the review's item-by-item
  replay of 683 logs matched too).
- **Not yet tested:** anything on Windows; `TodoWrite`/`TaskCreate` logs; the
  "waiting on you?" guess outside bypass mode.

## Next steps (in order)

1. ~~Smoke-test the prototype on the Mac; fix what breaks. Check a real session log
   under `~/.claude/projects/` against the parser above.~~ Done (M0, 2026-10-30).
2. ~~Confirm open decisions with Franco.~~ Done 2026-10-30, recorded in
   `docs/DECK.md` → Decisions: Electron + xterm.js + node-pty, Apple Developer ID
   (no Windows signing yet), GitHub Actions, `com.effektstudios.deck`, the
   branch + chevron icon in `branding/`.
3. ~~Scaffold Deck and build M1 (tabs, terminal, shell integration, Projects tab;
   the dashboard scan is ported).~~ Done 2026-10-30. ~~M2 git panel. M3 Claude
   panel.~~ Done 2026-10-31. Tests build session logs with
   `src/main/claude/test-log.ts`; never copy real session logs into the repo (they
   hold client code and prompts). On screen (macOS, 2026-10-31): both panels,
   splitter drags, View menu and ⌘⇧G / ⌘⇧A checked. **Next:** Windows 11 with
   `docs/TESTING.md` on v0.2.0, a Windows signing route (M4), then M5 (settings
   UI, notifications, auto-update).
4. CI for macOS (Apple silicon only, since 2026-10-31) and Windows x64: `release.yml` signs and notarises
   the Mac build (secrets set 2026-10-31; a run fails
   without them and checks both apps' signature and ticket). Windows stays
   unsigned until there's a signing route. `ci.yml` runs typecheck + tests on
   macOS and Windows for pull requests. **Releasing:** bump `version` in
   `package.json`, add its `CHANGELOG.md` section, merge, then
   `gh workflow run release.yml --ref main` (or push the tag `v<version>`), check
   the draft and publish it. The build jobs only upload artifacts; the release
   job makes the one draft (two builders publishing at once each made their own),
   creating the new draft before it deletes earlier ones. Don't merge changes to
   `.github/workflows/` while a release builds: the Actions token can't create a
   release on a commit whose workflows differ from main's (HTTP 403 "Resource not
   accessible by integration"; seen 2026-10-31), so the run fails at the end.
   A Keychain-exported `.p12` uses old ciphers: OpenSSL 3 reads it only with
   `openssl pkcs12 -legacy`.
   **A new default model:** change `DEFAULT_MODEL` in `src/main/projects/config.ts` (and the docs
   that quote the default command), and only once npm's `latest` Claude Code knows the model. Every
   Deck whose Claude command names it then types `claude update; ` before a Claude tab's command,
   once per start, until it sees the model reply (`claude-update.ts`).
5. Device panel: step 1 (Android) built 2026-11-03/04 and checked with two phones on macOS; step 2
   (simulators, idb-companion) built 2026-11-10; step 3 (iPhones, a Swift helper on CoreMediaIO)
   built 2026-11-11/12. Next: the check with Franco's iPhone (the step 3 plan's Task 12, then
   `docs/TESTING.md` 20–32 on the signed app), Franco's hands-on checks (Device panel → "Not yet
   checked" above) and Windows (`docs/TESTING.md` 18p–18y). Starting and stopping emulators and
   simulators: built from `docs/superpowers/plans/2026-11-25-device-start-stop.md` and checked in a
   dev build with a throwaway simulator and AVD (2026-11-26); next, `docs/TESTING.md` 33–36 on the
   signed app, and 18ah–18ai on Windows. Each step gets its own plan and pull request.

Deferred from the M1 review (`3f9feb6` fixed the important ones):
- **Windows, untested:**
  - PowerShell may decode the hook's git output in the console code page, which
    would garble non-ASCII repo paths; switch to UTF-8 around the calls.
  - Launch pwsh by absolute path (`where pwsh`): a `pwsh.exe` in the current folder wins.
  - The hook's `'` escaping misses `‘ ’`.
  - Dropping a folder on the Dock icon needs folder document types in `mac.extendInfo`.
- **Startup command:** zsh has no fallback when the hook never loads (`/etc/zshenv`
  setting ZDOTDIR, `exec tmux` in `.zshrc`); show a hint after ~10 s. Consider
  cancelling it when the user types first; xterm's own replies (DA, cursor
  reports) go through the same path, so filter those out.
- **Main:**
  - If shell-integration install fails, start without it rather than with no window.
  - Async `stat` in IPC.
  - Reload the window after a renderer crash.
- **Projects:**
  - The scan has no concurrency limit and refreshes can overlap.
  - Reftable repos show `.invalid` as the branch.
- **Renderer:** route pty events from one listener; memoize `ProjectsView`. Decide
  whether Shift+Enter → `ESC CR` should apply only in tabs running Claude, and add
  close confirmations (M5).
- **Tests:** a `deck.ps1` test with Homebrew `pwsh`; the zsh test covers `-i -c`, not `-l`.
- **Accepted risk (M2 review):** `git status` runs clean/filter drivers that a
  repo's own `.git/config` defines. It's used for the header counts, the 3 s poll
  probe and the Projects scan. That's the same exposure as a git-aware shell prompt
  (oh-my-zsh runs status at every prompt), and only a repo whose `.git` came from
  someone else (e.g. an archive) carries such drivers. Also, any program's output
  can set `GIT_REPO` with OSC 1337 and point the panel at another folder. For M4:
  a filter-free probe (`diff-files` + `ls-files -o`), and a per-session nonce on
  the shell-integration sequences, as VS Code does.
- **M2 follow-ups:**
  - **Rebuilds:** rebuild only what changed (a work-tree-only change needs just
    `git status`, not the log); resolve merge-target candidates with one `for-each-ref`.
  - **Tab switches and background:** keep a repo's watcher alive a few seconds after
    a tab switch; pause polls while the window is hidden.
  - **Paging:** an update re-reads at most 9 extra pages, so very deep scrolling
    resets. Move the paging logic into a tested module and the page constants into `@shared`.
  - **Graph data:** hundreds of long-lived lanes cost memory (pass-through lines per
    row). A `\x1e`/`\x1f` in commit text drops that commit (use NUL-separated records).
  - **Overrides:** keyed by work-tree root, so worktrees don't share pins; key by the common dir.
  - **Splitter drag:** resizes the pty on every column; check with Claude running and
    consider resizing at drag end.
  - **Code tidy:** two `countStatus` with different rules (projects vs git panel);
    `symbolic-ref` runs twice per snapshot.
  - **Windows:** a repo path with non-ASCII characters may hit the PowerShell
    code-page issue above as "Not a git repository".
- **Device panel follow-ups** (from the step 1 review):
  - A `devices.json` that can't be parsed is replaced at the next pick (`projects.json` keeps such a file as
    `projects.json.broken`).
  - CI downloads scrcpy's server on every run; cache it keyed on `resources/scrcpy-server.json`.
    Node's `fetch` ignores `HTTPS_PROXY`, so behind a proxy the install-time download fails.
  - A dev build without the server retries for about 8 s before it says so; a missing server could
    go straight to the error.
  - A paste of more than 256 KiB is dropped without a word, and one of more than 1,000 characters on
    a simulator is cut without one.
  - `DevicePanel`'s `State`, `Boundary` and `Chevron` copy `ClaudePanel`'s; the PNG signature check
    is in both `devices/ipc.ts` and `clipboard/read.ts`.
  - Tests: no test drives a real stream through `registerDeviceIpc` (a fake adb and a TCP server
    standing in for scrcpy's would pin "nothing left on the phone" after a reload or quit; likewise
    a fake `idb_companion` and `sim-video` for a simulator). An iPhone's goes through it with a fake
    helper (`ipc.watch.test.ts`). `App.tsx`'s panel rules moved into `pick.ts`'s `devicesNeeded` and
    `panelRules`, with tests, in step 2; `showDevice` and `movedOn` are still in App.tsx and could
    follow.
- **Accepted risk (device panel):** on Windows `devices:project` accepts a UNC path from the tab's
  folder, which other programs' output can set (OSC 7), so Deck may run git and stat files on a
  network share: the same exposure as the git panel's.
- **Security (M4):**
  - Check the IPC sender frame (`clipboard:paste` hands password-manager text to the renderer;
    `devices:input` taps and types on a phone or simulator; `devices:start` and `devices:stop` run
    `emulator -avd`, `idb_companion --boot`/`--shutdown` and `adb emu kill`; `claude:image` and
    `claude:open-image` read images from Claude's session logs).
  - Load the renderer from a custom protocol, not `file://`.
  - Deny permission requests (the camera, the microphone and the screen are, since step 3:
    `src/main/permissions.ts`).
  - Set Electron fuses, after moving node-pty into a `utilityProcess` (its Windows
    kill runs Electron as Node).

## Conventions

- **Never add `Co-Authored-By` lines** to commits or PRs.
- Commit author: Franco Landman <franco@effektstudios.com> (from 2026-10-30;
  the first three commits used franco.landman@wyobi.com). His global git email
  is the outlook.com one, so set it per commit: `git -c user.email=franco@effektstudios.com commit …`.
- Everything must work on **macOS (Apple silicon) and Windows 11** — no Mac-only
  shortcuts in shared code; keep paths, shells and keys platform-aware.
- Franco's repos: Wyobi under `/Volumes/wyobi`, others under `~/Development`.
- Prefer fixing over only analysing; keep README and this file current when
  behaviour changes.

## Handy commands

```bash
# Deck app (Node 22: export PATH="$HOME/.nvm/versions/node/v22.19.0/bin:$PATH" or `nvm use`)
npm test && npm run typecheck && npm run build
# the simulator and iPhone code's tests on main's own Node too (Electron 45's 24.22; CI runs Node 22)
ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron ./node_modules/vitest/vitest.mjs run src/main/devices/ios
npm run build:iphone   # the iPhone helper, after changing native/iphone-screen/
npm run dev                                   # the app, with renderer hot reload
npx electron-vite dev --remoteDebuggingPort 9333   # + DevTools protocol for scripted checks
# unsigned packaged app (never let it sign with whatever identity is in the keychain)
CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --mac --dir --arm64 -c.mac.notarize=false -c.mac.identity=null
```

Checking the running app from a shell: with `--remoteDebuggingPort`, fetch
`http://127.0.0.1:9333/json`, open the page's `webSocketDebuggerUrl` (Node 22 has
`WebSocket`) and send `Runtime.evaluate` to read tab titles or row counts. The
terminal itself is a WebGL canvas, so to read a shell's state, type a command
that writes to a file. The dev app runs as process "Electron", the packaged one as
"Deck". Both use the same userData and so the same single-instance lock: with the
installed Deck running, a dev launch hands its arguments (`--open` too) to it and quits.
Give the dev build its own folder instead of quitting Franco's Deck:
`npx electron-vite dev --remoteDebuggingPort 9333 --inspect 9229 -- --user-data-dir=<dir>`,
and pass the same `--user-data-dir` to a second launch with `--open`. A fresh `--user-data-dir` has no
`claude-update.json`, so its first Claude tab with the default command runs a real `claude update`. `--inspect` exposes
the main process (evaluate through `process.mainModule.require`, since `require` isn't a
global there). Hide, show or quit the dev build from there:
`process.mainModule.require('electron').BrowserWindow.getAllWindows()[0].hide()`, `.showInactive()`,
or `process.mainModule.require('electron').app.quit()`. Run from Claude Code,
`osascript -e 'tell application "System Events" to …'` (e.g. `set visible of process "Electron"`)
hangs waiting for macOS's Automation permission (2026-11-04).

Three more for scripted checks (2026-11-11). A dev window behind other windows draws no frames (the
page is hidden), so IntersectionObserver, ResizeObserver and requestAnimationFrame wait (the Claude
panel's thumbnails don't arrive): `BrowserWindow.getAllWindows()[0].webContents.setBackgroundThrottling(false)`
from `--inspect` keeps frames coming without raising the window over Franco's. CDP's
`Input.dispatchKeyEvent` never reaches the macOS menu (Cmd+F does nothing), so click the item from
main: find it by label in `Menu.getApplicationMenu().items` and call `.click()`, which is what the
accelerator does. And set `shell.openPath` there to a recorder before pressing anything that opens a
file: the bundle looks it up at every call, so nothing opens in Preview.

Single instance: if the running Deck doesn't acknowledge a second launch within about
20 s (Chromium's ProcessSingleton), the second launch kills it and takes over. It was seen
once, with an Intel build's slow first launch under Rosetta; a main-thread stall that long
would cost the user's tabs.

macOS kills a copy of a system binary (e.g. `/bin/cat` renamed to `claude`) started from
the scratch folder; build a stand-in with `swiftc` instead.

```bash
# render prototype panes once, no TTY needed
python3 git_graph_pane.py /path/to/repo --once --width 80 --height 30
CLAUDE_CONFIG_DIR=~/.claude python3 claude_activity_pane.py /path/to/repo --once --width 60 --height 40
python3 project_dashboard.py --once
python3 -m py_compile *.py
./install.sh   # re-install into ~/.config/wezterm after edits
```

Driving WezTerm from a Claude Code shell (for testing):
- `open -a WezTerm` passes your environment on, including `CLAUDECODE=1` and the
  session ids, so a `claude` started inside would act as a nested child. Launch it
  clean: `env -i HOME="$HOME" USER="$USER" SHELL="$SHELL" TMPDIR="$TMPDIR" PATH=/usr/bin:/bin open -a WezTerm`.
- Outside WezTerm, `wezterm cli` auto-starts a separate mux server if it can't
  reach the GUI. Use `WEZTERM_UNIX_SOCKET=~/.local/share/wezterm/gui-sock-<pid> wezterm cli --no-auto-start …`.
- `cliclick dc:x,y` gives a real double-click; `screencapture -l <window id>` grabs
  the window (Terminal has Accessibility + Screen Recording). Text sent to Claude
  in one burst counts as a paste, so press Return as a real key
  (`osascript -e 'tell app "System Events" to key code 36'`).
