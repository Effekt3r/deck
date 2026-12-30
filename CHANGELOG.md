# Changelog

Each version's section becomes the notes of its GitHub release
(`.github/workflows/release.yml`), so write it for the people installing Deck.
Headings are `## <version> — <date>`, with the version as in `package.json`.

## 0.7.0 — 2026-12-30

Change the command a double-click runs right in the Projects tab, and start Claude on Opus 5.6.

- **Edit the command in place:** click the command under the Projects title to change it. **Enter**
  saves and **Esc** cancels; clicking elsewhere, **Tab** or switching Deck tabs saves too, so what
  it shows is what a double-click runs. Switching to another app leaves the edit open rather than
  saving it.
- **Earlier commands:** while you edit, the commands it replaced (10 at most, newest first) show
  under it. **↑** and **↓** step through them as a shell's history does, and a click on one makes
  it the command. **Settings** has an **Earlier commands** box for tidying the list.
- **Opus 5.6 by default:** Deck's default command is now
  `claude --effort max --model claude-opus-5-6 --remote-control`. If yours was still the old
  default, it moves to the new one once, with the Opus 5.5 command kept in Earlier commands. A
  command you changed stays as it is, and so does the Opus 5.5 command if you pick it back.
- **Claude Code updated for it:** until Deck has seen Opus 5.6 reply, the first project you open
  after Deck starts runs `claude update` before Claude, so Claude Code is up to date for the new
  model. It runs in the tab, where you see what it does, and Claude starts even if the update
  fails. Only Deck's default model does this; a model you choose yourself never starts an update.
- **Safer `projects.json`:** a command can't hold control characters (a pasted tab, say), and a
  `projects.json` Deck can't read is kept as `projects.json.broken` rather than overwritten.
- **Windows:** the new features are untested there.

**Updating from 0.6.0:** quit Deck (your tabs close), open the new `.dmg` and drag Deck to
Applications, replacing the old one. Windows: the installer is still unsigned; choose
**More info → Run anyway**.

## 0.6.0 — 2026-11-30

See which tab's Claude needs you, start your emulators and simulators from Deck, and see your
iPhone.

- **Claude's status on every tab:** a tab where Claude runs shows what it's doing, in the
  background too: a violet ring while it works, an amber dot and edge when it needs you (a
  question, or a permission to give), and a green ✓ and edge when it finished while you looked
  elsewhere. Background tabs' titles keep up as well. With Deck behind other windows, the Dock's
  badge counts the tabs that need you, and the Dock icon bounces once when that count goes up (the
  taskbar button flashes on Windows). Deck reads this from Claude Code's own files on your Mac;
  nothing goes over the network.
- **Reorder tabs** by dragging them, or with **Window → Move Tab Left/Right**
  (Ctrl+Shift+PageUp/PageDown on Windows).
- **Start and stop emulators and simulators:** the device panel's ▾ menu starts an emulator (an AVD
  made in Android Studio's Device Manager) or boots a shut-down simulator, and stops the one shown.
  The panel says "Starting …" until it's up, then shows its screen. An emulator opens in its own
  window and keeps running after Deck quits; a simulator boots without opening Simulator.app. After
  a Stop, the tab keeps a **Start** button; in any other tab, **View → Device Panel** (⌘⇧D) brings
  up the panel to start one from. A start that fails says why, with **Try again**.
- **iPhones** (macOS, view only): in an iOS app's tabs, an iPhone on a cable shows live in the
  device panel, with the camera button for Claude's prompt. It needs to be unlocked and to trust
  this Mac; the first time, macOS asks to let Deck use the camera, which is how Deck shows an
  iPhone's screen. This is new and hasn't been tried on a real iPhone yet.
- **Windows:** the new features are untested there. Simulators and iPhones are macOS only.

**Updating from 0.5.0:** quit Deck (your tabs close), open the new `.dmg` and drag Deck to
Applications, replacing the old one. Windows: the installer is still unsigned; choose
**More info → Run anyway**.

## 0.5.0 — 2026-11-11

See Claude's images, and your iOS app on a simulator.

- **Images in the Claude panel:** an image you paste into a prompt shows as a
  thumbnail under it, and an image a tool returned (a file Claude read, a browser
  screenshot) under that tool's call. Click one to see it large: ← and → step through
  the session's images, Esc closes, and **Open** shows a copy in your image app
  (removed when Deck quits). The picture button in the panel's header hides them in
  every tab, for example before you share your screen. Deck reads them from Claude's
  session log on your Mac; nothing goes over the network.
- **iOS simulators** (macOS): in an iOS app's tabs, the device panel shows a booted
  simulator, as it shows Android phones. Click to tap, drag to swipe or scroll, and
  type or paste with the screen selected (Option and ⌘ editing keys work as on a
  Mac; a paste is typed as on a US keyboard, up to 1,000 characters). Home sits in
  the panel's header. Simulators need idb-companion
  (`brew install facebook/fb/idb-companion`); the panel offers that command to copy
  when a simulator is booted without it.
- **Each project on its own devices:** a project remembers every device you pick in
  it. Once it has one, only those open its panel: with its phone unplugged, a tab
  shows no panel rather than another project's phone or a "Which device?". The ▾
  menu still picks another device per tab, and **View → Device Panel** offers every
  device. Android apps whose Gradle build sits two folders down (a monorepo's
  `apps/<app>/`) are now found.
- **Windows:** the new features are untested there. Simulators are macOS only.

**Updating from 0.4.0:** quit Deck (your tabs close), open the new `.dmg` and drag
Deck to Applications, replacing the old one. Windows: the installer is still
unsigned; choose **More info → Run anyway**.

## 0.4.0 — 2026-11-04

See and use the phone your app runs on, right next to Claude.

- **Device panel:** in an Android app's tabs, the phone or emulator it runs on shows
  live at the top of the right pane, above the Claude panel. Click to tap, drag to
  swipe, scroll with the wheel, and type or paste (⌘V) with the screen selected.
  Back, Home, Recent apps and Power sit in the panel's header, and with Claude
  running, a camera button adds a screenshot to Claude's prompt as `[Image #1]`.
- **Which device:** with several connected, the panel asks which one the project
  shows and remembers it; the ▾ next to the device's name picks another, per tab. A
  device that goes away shows as disconnected for 10 seconds before the panel goes.
  **View → Device Panel** (⌘⇧D, Ctrl+Shift+D on Windows) hides the panel, or shows
  it in any folder.
- **What you need:** Android Studio or Android's platform tools (Deck uses their
  `adb`), and USB debugging on the phone. While its screen is shown, Deck runs
  scrcpy's server on the device: it keeps the screen on while plugged in, puts that
  setting back when it stops, and deletes itself. A screen streams only while its
  tab is in front and Deck's window can be seen.
- **Editing keys** do on the phone what they do on your computer: Option+Backspace
  deletes a word, and ⌘← and ⌘→ go to the line's start and end (Ctrl+Backspace and
  Ctrl+arrows on Windows).
- **Windows:** a pasted image should now reach Claude as `[Image #1]`; Claude Code
  dropped the backslashes in its path before. The device panel is untested there.

**Updating from 0.3.2:** quit Deck (your tabs close), open the new `.dmg` and drag
Deck to Applications, replacing the old one. Windows: the installer is still
unsigned; choose **More info → Run anyway**.

## 0.3.2 — 2026-11-02

See your Claude plan usage without typing `/usage`.

- **Usage card:** your weekly and 5-hour limits as a donut at the bottom of the
  Claude panel, above the clipboard card, with when each resets. It updates a
  second after any Claude reply, turns amber from 75% and red from 90%, and
  folds to one line.
- **Connect** on the card makes Deck Claude Code's status line, which is how
  Claude Code hands out these numbers. It adds a `statusLine` to
  `~/.claude/settings.json`, and Claude Code then hides its footer hints ("esc
  to interrupt"). **Disconnect** puts back what was there. Deck never reads your
  Claude login.

**Updating from 0.3.1:** quit Deck (your tabs close), open the new `.dmg` and drag
Deck to Applications, replacing the old one. Windows: the installer is still
unsigned; choose **More info → Run anyway**.

## 0.3.1 — 2026-11-02

- **Image previews in the clipboard card:** image files you copy in Finder now show
  a preview above their names, as a screenshot already did. Two or three images
  share a row. Any format Finder can preview works, HEIC included. On Windows the
  card still shows names only, for now.
- The first time you copy an image from Downloads, Desktop or an external drive,
  macOS may ask whether Deck can open files there: the preview needs it.

**Updating from 0.3.0:** quit Deck (your tabs close), open the new `.dmg` and drag
Deck to Applications, replacing the old one. Windows: the installer is still
unsigned; choose **More info → Run anyway**.

## 0.3.0 — 2026-11-01

Copy something, then add it to Claude in one click.

- **Clipboard card:** something you copy in another app (a screenshot, files, text)
  shows under the Claude panel with **Add to Claude**, which puts it into the
  prompt without sending it. A screenshot taken straight to the clipboard while
  Deck is in front (⌃⇧⌘4) shows too. **×** dismisses it.
- **Smart paste:** Cmd/Ctrl+V pastes copied files as their full paths and, with
  Claude running, an image as `[Image #1]`. Dropping files on the terminal pastes
  their paths.
- **Privacy:** Deck looks at the clipboard only while its window is in front,
  never shows a password manager's copy, and keeps no history.
- **Safer pasting:** pasted text can no longer break out of a paste and run
  commands in zsh, and keys you type during a paste wait for it.

**Updating from 0.2.0:** quit Deck (your tabs close), open the new `.dmg` and drag
Deck to Applications, replacing the old one. Automatic updates come later.
Windows: the installer is still unsigned; choose **More info → Run anyway**.

## 0.2.0 — 2026-10-31

The first build with all three parts of Deck: terminal tabs, the git panel and
the Claude panel.

- **Projects tab:** pinned folders, then the repos under your scan roots, newest
  first, with branch and changes. Double-click opens a tab that runs your
  command (Claude by default); right-click for a plain shell, pin, reveal or
  copy the path. The first run imports the WezTerm prototype's project list.
- **Terminal tabs:** zsh and PowerShell, with tab titles that follow the repo and
  branch, or Claude's status while it runs. No dotfile changes needed.
- **Git panel** (left; Cmd/Ctrl+Shift+G): branch, what it merges into and how far
  ahead and behind it is, upstream, changes, and a live graph of all branches.
  It redraws within about half a second of a commit, checkout or merge. Click a
  commit for its message and files.
- **Claude panel** (right; Cmd/Ctrl+Shift+A): what Claude is doing in the tab:
  working, running a tool, waiting on you or idle, with model, context size,
  to-dos, sub-agents and a live feed of prompts, replies and tool calls. It
  follows the newest session in the folder, or one you pin. Deck only reads
  Claude's files.

**Installing**

- **macOS** (Apple silicon; Intel Macs aren't supported): open
  `Deck-0.2.0-mac-arm64.dmg` and drag Deck to Applications. Signed by Effekt
  Studios Pty Ltd and notarised by Apple.
- **Windows** (x64): run the `.exe`. It isn't signed yet, so SmartScreen warns on
  first run: choose **More info → Run anyway**.

Not in this build yet: settings beyond the Projects tab's, notifications and
auto-update.
