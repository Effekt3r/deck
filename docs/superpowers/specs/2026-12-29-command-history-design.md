# The Projects command: edited in place, with earlier commands: design

2026-12-29. Franco asked, pointing at the command under the Projects title: "should be editable,
keep history - I want to change opus-5-5 to opus-5-6 this can be the new default". The design was
decided without a round of questions, as for the usage card: review it here.

## Goal

- Change the command that double-clicking a project runs right where it's shown, without going
  through Settings.
- Keep the commands it replaced, so going back to one takes a click.
- Make `claude --effort max --model claude-opus-5-6 --remote-control` the default. A command still
  at the old default moves to it, so Franco's Deck switches with no extra step.

Claude Opus 5.6 came out on 2026-12-21 with the id `claude-opus-5-6`
([Anthropic's docs](https://platform.claude.com/docs/en/models/opus-5-6/overview.md)).

## What the user sees

### The command, at rest

The header reads as today: "Double-click opens a tab and runs `› claude --effort max --model
claude-opus-5-6 --remote-control`". The chip is now a text field that looks like the old chip:
the same `›`, font and colours, sized to its text, with `…` when the header is too narrow. Its
tooltip is still the whole command.

A faint pencil at its right end, brighter on hover, shows it can be changed. On hover its border
brightens and the pointer becomes a text cursor. A click anywhere on it, the pencil included,
starts editing.

### Editing

- **The field:** a teal border and soft ring, like the filter box; the pencil hides. A click on
  the text puts the caret there, a click on the pencil at the end. The field widens with its text
  up to the space beside the filter box, then scrolls.
- **The panel under it**, shown while editing and styled like the merge-target menu:
  - **Title:** "Earlier commands".
  - **Entries:** newest first, one per row in the terminal font. A long one is cut with `…`, with
    the whole command in its tooltip.
  - **No entries yet:** "None yet. A command you change is kept here."
  - **Key hints** at the bottom: `↵` save, `esc` cancel, and `↑` `↓` earlier commands when there
    are some.
- **Keys:**
  - `↓` and `↑` step through the entries, putting each one in the field. `↑` from the first entry
    brings back what you had typed, as in a shell's history.
  - **Enter** saves what the field holds. **Esc** puts the saved command back. Either way the
    keyboard returns to the project list, so `↑`, `↓` and Enter work on projects again.
  - **A click on an entry** makes it the command at once.
- **Leaving the field:**
  - **Saves:** a click elsewhere, Tab, or switching to another Deck tab, so what the field shows
    is what runs. A project double-clicked straight after an edit runs the new command.
  - **Doesn't save:** switching to another app. Come back and carry on typing; the half-typed
    command never runs or ends up in the list.
- **What a save does:** the old command goes to the top of the earlier commands, and the new one
  leaves them if it was there. Saving the command it already was, or a blank field, changes
  nothing. In Settings a blank Command still
  means Deck's default.
- **A failed save** (a disk error, or a control character such as a pasted tab) puts the saved
  command back and shows "Couldn't save the command: …" in red under the header line, until the
  next edit.
- **The list holds still:** the edit keeps the command and the earlier commands as they were when
  it began, so the minute's refresh can't change them underfoot, and leaving an edit untouched
  saves nothing even if the command changed meanwhile (a hand edit of `projects.json`).
- **Settings opens with the config read again**, after any save still under way, so it never
  shows the command from before an edit.

### Settings

- **Command:** the hint becomes "Typed into the new tab when you double-click a project. Empty:
  Deck's default."
- **Earlier commands** (new, after Command): a text box with one command per line, newest first.
  Hint: "One per line, newest first; offered under the command in Projects. A command you change
  is added at the top; 10 are kept." This is where to tidy the list: delete a mistyped one, or add
  ones to keep at hand.

### The new default

- New installs start with `claude --effort max --model claude-opus-5-6 --remote-control`.
- **A command still at the default it was saved with moves to the new default.** The old default
  goes to the top of the earlier commands, a click away. Franco's command (0.6.0's default, never
  changed) becomes Opus 5.6 that way. A command that was changed stays as it is.
- The move happens once. A command picked back from the earlier commands (the 5-5 one, say) stays.
- The WezTerm prototype's `projects.json`, `projects.windows.json` and `project_dashboard.py`
  default get the new command too.

### Claude Code updated for a new default model

Added the same day, after Franco's "this should be a requirement for new releases, if we need a new
model then automatically run it". Claude Code on his Mac is 2.1.283, older than Opus 5.6, with its
own updates off (`"autoUpdates": false` in `~/.claude.json`, an npm global install).

- **When:** a Claude tab whose command names Deck's default model runs `claude update` first. That
  covers a double-click, Enter, or Open with Claude, and `--model claude-opus-5-6`, quoted, or with
  `=`. It runs at most once per Deck start, and only until Deck has seen that model reply here.
- **Until it works:** Deck's Claude panel reads each reply's model from Claude's session log. The
  first reply from the default model shows the model works here, and Deck records that in
  `claude-update.json` (userData). After that, no tab updates for that model. An update that never
  ran or failed is tried again in the first such tab of the next Deck start, as long as no reply
  from the model came meanwhile:
  - never ran: the tab was closed first, or Deck quit;
  - failed: offline, or on Windows another Claude was holding `claude.exe`.

  Any Claude Code's reply counts, an old one's too. Claude Code 2.1.283 passes `--model` to the API
  without checking it, so if the old version still reaches the model, the model works here and the
  updates end. Run `claude update` by hand then, for the newer version anyway.
- **Once per start:** a second Claude tab in the same run doesn't update as well, because two
  updates at once could break each other (npm installing twice, or a locked `claude.exe` on
  Windows).
- **What you see:** the tab types `claude update; claude --effort max --model claude-opus-5-6
  --remote-control`. Claude Code checks for a newer version and installs it, then Claude starts.
  `claude update` does nothing when Claude Code is already current.
- **Why in the tab:** it runs in the tab's own shell, so it finds the same `claude` the command runs.
  nvm, Homebrew or a PowerShell profile set that PATH, and a Deck started from Finder doesn't have
  it. Its output and any error show in the tab, where you're already looking.
- **`;`, not `&&`:** Claude starts even when the update fails, say offline, or on a Homebrew install
  that updates with `brew`. Windows PowerShell 5.1 has no `&&`.
- **Only the default model:** a command naming another model, or none, never updates Claude Code;
  the model is the user's choice there. A new install updates in its first Claude tab too, since its
  Claude Code can also be older than the default model.
- **Releases:** `DEFAULT_COMMAND` is built from `DEFAULT_MODEL`. Bumping the model is a one-line code
  change; the docs that quote the default command change too. It makes every Deck that uses the
  model update Claude Code (once per start) until the model replies. Bump it only once npm's `latest` Claude Code
  knows the model, or the updates install a version that doesn't. Each start's update is then
  wasted until a later Claude Code knows the model. CLAUDE.md's release steps say so.
- **Claude Code's own setting is left alone:** Deck doesn't turn its auto-updates on. It updates only
  when its default model changes.

### Considered

- **For the update:**
  - **Main running `claude update` itself:** a Deck started from Finder hasn't the shell's PATH, and
    errors would be invisible.
  - **Turning Claude Code's own auto-updates on:** it changes a setting Franco turned off, and updates
    at times he didn't choose.
  - **Recording the update when it's handed out or typed:** a lost or failed update would never be
    tried again (the first review's finding).
  - **Recording on the update's exit status:** it needs a marker in the typed line or in the shell
    hooks, and Windows PowerShell 5.1 under its default policy runs without them.
  - **A table of the oldest Claude Code per model:** there's no official source for those versions.
- **A ▾ menu of earlier commands beside the chip, edited only in Settings:** it splits one thing
  over two places, and a flag can't be changed where you read it.
- **Settings only, with suggestions in its Command field:** keeps the feature behind a dialog.

## How

### projects.json

```json
{
  "command": "claude --effort max --model claude-opus-5-6 --remote-control",
  "commandHistory": [
    "claude --effort max --model claude-opus-5-5 --remote-control"
  ],
  "defaultCommand": "claude --effort max --model claude-opus-5-6 --remote-control",
  "pinned": [],
  "scan": ["~/Development"],
  "depth": 2
}
```

- **`commandHistory`:** newest first, at most 10, no repeats, never the current command. Entries
  are compared as written: two commands that differ only in spacing are two entries.
- **`defaultCommand`:** Deck's default when the file was written. Main uses it to move a command
  once:
  - a `command` equal to it moves to Deck's current default when the two differ, and the old one
    goes to the top of `commandHistory`;
  - a file without `defaultCommand` (Deck 0.6.0 and earlier) counts as written with
    `claude --effort max --model claude-opus-5-5 --remote-control`, the only default so far (the
    same since M1, `978c242`);
  - every save writes the current default.

  A fixed list of old defaults wouldn't do: a command picked back from the earlier commands would
  move again at the next start. Recording the default with the file moves each command once, and
  makes the next model bump a one-line change.
- **When the move happens:** as main reads the file, and on the first run's import of the
  prototype's file. The file itself catches up at the next save (a command change, a pin, or
  Settings). Until then each read moves the command the same way.
- `defaultCommand` stays out of `ProjectsConfig`: the renderer never needs it. It lives only in
  the file and in `config.ts`.
- **No control characters** in a command or an earlier command: Deck types the command into the
  shell as it is, where a tab completes and a line break runs what follows (as `quotePath` refuses
  them in paths). Main refuses one from the field or Settings with "a command can't hold control
  characters, such as a tab", and drops such entries from a hand-edited file.
- **A file that doesn't parse** is kept as `projects.json.broken` before a save replaces it, so a
  hand edit with a typo isn't lost to the next click on the command (or a pin, or Settings).

### Main (`src/main/projects/`)

- **`config.ts`** (pure, apart from reading and writing the file):
  - `DEFAULT_COMMAND` becomes the 5-6 command; `FIRST_DEFAULT_COMMAND` is the 5-5 one.
  - `normalizeConfig` also cleans `commandHistory` (strings only, blank ones dropped, first
    occurrence kept, the current command dropped, 10 kept). It never moves a default: the
    renderer's input goes through it too, and an earlier command picked back must stay.
  - `withHistory(prev, next)`: when the command changed, `prev.command` goes to the top of
    `next.commandHistory`, then the cleaning above.
  - `followDefault(raw, config)`: the move above, applied by `loadConfig` only.
  - `saveConfig` writes `defaultCommand` after `commandHistory`.
- **`ipc.ts`:**
  - **New `projects:set-command`:** reads the config, sets the command, applies `withHistory`,
    saves, and returns the config, through the same queue as the other reads and writes. It
    rejects anything but a non-blank string. The field sends only the command, so a stale copy of
    the rest (the view refreshes once a minute) can't undo a pin made meanwhile.
  - **`projects:set-config`** (Settings) applies `withHistory` against the stored config too.
  - **New `projects:claude-command`:** the text a Claude tab types, from the config's command,
    through the same queue.
- **`config.ts`, the update:** `DEFAULT_MODEL` is `claude-opus-5-6`, and `DEFAULT_COMMAND` is built
  from it.
- **`claude-update.ts`** (new):
  - `namesModel(command, model)`: the id stands as a word, after a space, `=` or a quote, and before
    the end, a space, a quote, `[`, `;`, `&`, `|` or `)`. A longer id that only starts with it
    doesn't count.
  - `isModel(replied, model)`: a reply's model is the model itself or a dated snapshot of it
    (`-20261221`).
  - `createClaudeUpdate(file)`:
    - `command(text)`: the text to type. The update goes first while the default model hasn't
      replied here (read from the file once) and none was handed out this run.
    - `replied(model)`: records the default model's first reply. The file is written beside, then
      renamed over; a failed write is logged and tried again at the next start.
- **`src/main/claude/ipc.ts`:** an `onModel` option, called with each snapshot's model (the first one
  and each push).
- **`src/main/index.ts`:** makes the update with `claude-update.json`'s path, gives it to
  `registerProjectsIpc`, and passes its `replied` as the Claude IPC's `onModel`.

### Shared and preload

- `ProjectsConfig.commandHistory: string[]`.
- `DeckApi.projects.setCommand(command): Promise<ProjectsConfig>`.
- `IPC.projectsSetCommand`.
- `DeckApi.projects.claudeCommand(): Promise<string>` and `IPC.projectsClaudeCommand`.
- **`App.tsx`:** `openProject` types `claudeCommand()`'s text instead of the config's command.

### Renderer (`src/renderer/src/projects/`)

- **`commandWalk.ts`** (pure, tested): an edit's walk (the command and list it began with, what
  was typed, the entry shown), the next step for `↑`/`↓`, and what leaving saves (`toSave`:
  trimmed; nothing for Esc, a blank field, the command itself, or a field left as the edit found
  it).
- **`CommandField.tsx`:** the field, its pencil and its panel.
  - **ARIA:** the input is a `combobox` (`aria-expanded`, `aria-activedescendant`, and
    `aria-controls` while the list shows) labelled "Command for new Claude tabs"; the entries are
    a `listbox`.
  - **Leaving:** an edit ends once, at the input's blur, or at Enter, Esc or a pick, which set
    what leaving does, hand the keyboard to the project list, and end the edit themselves if no
    blur came.
  - **The panel's width:** at most 640 px, and no wider than the room right of the field when the
    edit began (Deck's window can be 800 px wide).
  - **Switching apps:** a blur while `document.hasFocus()` is false (another app came to the
    front) keeps editing; the field gets the focus back when Deck returns.
  - **Switching tabs:** when the Projects tab is hidden mid-edit, the field saves whether or not
    Chromium blurs a hidden input.
  - **Clicking an entry:** `mousedown` is prevented so the input keeps the focus, and the click
    saves that entry.
  - **IME:** Enter while composing (`isComposing`) is the input method's, not a save.
  - **While a save is under way** the field shows the new command, not a flash of the old one.
- **`ProjectsView.tsx`:** the header uses `CommandField`; the config a save returns replaces the
  view's; the Settings button reads the config before opening the dialog.
- **`Settings.tsx`:** the Earlier commands box; sends `commandHistory`.
- **`styles.css`:** the field (the old chip's look on a wrapper around a borderless input with
  `field-sizing: content`), the pencil, and the panel (the merge-target menu's look). Removes the
  rules for the `code` chip.
- **`icons.tsx`:** `PencilIcon`.

### Docs

- README's Projects paragraph and `docs/DECK.md`: the new default; click the command to change it;
  the earlier commands.
- `CLAUDE.md`: the default in "What Deck is"; this feature under Current state; a line on
  `defaultCommand` under the things that aren't obvious.
- `docs/TESTING.md`: 15a–15c, for Windows.
- `CLAUDE.md`'s release steps: a new default model is a change to `DEFAULT_MODEL`, which makes Deck
  update Claude Code once.
- `CHANGELOG.md` gets its line with the next release, as usual.

## Known limits

- **One list for all projects:** there's still one command, and no per-project command.
- **This machine only:** the list lives in `projects.json` in Deck's userData, like the rest of the
  Projects settings.
- **A command kept at the old default on purpose moves anyway:** it's at the top of the earlier
  commands, and stays once picked back.
- **The Claude Code update:**
  - Deck learns of replies only from the sessions its Claude panels follow. With the panel hidden, it
    keeps updating once per start until it sees one.
  - A second Claude tab opened while the update runs starts the Claude Code there was. On Windows
    that can make the update fail, and it's tried again at the next start.
  - A newer model typed by hand doesn't update Claude Code: only Deck's default model does.
  - An install `claude update` can't update (Homebrew, another package manager) prints how to do it
    instead, and Claude still starts. If the model then doesn't work, Deck prints that again at each
    start.
  - `claude update; claude …` lands in the shell's history. ↑ Enter runs the update again, which is
    harmless.
  - It runs regardless of Claude Code's `autoUpdates: false` and `DISABLE_AUTOUPDATER`. Only an
    administrator's `DISABLE_UPDATES` stops it. It also does what Claude Code's updater does: on an npm
    install it writes `installMethod` to `~/.claude.json`, and it may remove a native installer's link.
    That's Franco's choice; a public build may want an opt-out.
  - An update that failed while the old Claude Code still reached the model isn't tried again: the
    model's reply ends the updates. Run `claude update` by hand.
  - A snapshot carries only the latest reply's model. If a session switched model before a panel
    followed it (`/model`, or Claude Code's fallback), the reply is missed, and the next start
    updates once more.
  - Any followed session counts, an old or pinned one too, and nothing clears the record. A later
    downgrade or reinstall of Claude Code goes unnoticed. With nvm, for example, another Node version
    has its own `claude`.
  - A dev build started with a fresh `--user-data-dir` has no record, so its first Claude tab with
    the default command updates the real Claude Code.
- **Going back to 0.6.0:** its next save (a pin, Settings) writes only the four old fields, so the
  earlier commands and `defaultCommand` are lost. Back on this version, a 5-5 command picked back
  meanwhile moves to 5-6 again, with 5-5 at the top of the earlier commands.
- **Not checked:** Opus 5.6 under Claude Code 2.1.283, the version on Franco's Mac, which predates
  the model (its binary knows ids up to `claude-opus-5-5`; 2.1.358 is the latest on npm). Checking
  would take a prompt, so it's left to the first real tab. If that tab says the model isn't
  available, update Claude Code, or pick the 5-5 command from the earlier commands.

## Testing

- **Unit, `config.test.ts`:**
  - **The history:**
    - junk, repeats, the current command and more than 10 entries;
    - a changed command puts the old one on top;
    - picking an earlier command swaps the two;
    - an unchanged command leaves the list alone.
  - **The move:**
    - a 0.6.0 file at the old default moves, with the old default on top;
    - a file written with the new default whose command is the 5-5 one stays;
    - a changed command stays;
    - the prototype's file imported at the old default moves;
    - the renderer's input with the old default doesn't move.
  - **Saving:** writes `defaultCommand`; a file that doesn't parse (or isn't an object) is kept as
    `.broken`, a good one isn't. The existing tests are updated for the new fields.
  - **Control characters:** a command or an earlier command with one is dropped.
- **Unit, `ipc.test.ts`** (the real handlers on a temp file): set-command keeps the replaced
  command and the rest of the config, swaps in an earlier one, refuses a blank command or one with
  a control character (Settings too); the one-time move end to end (moved at first, picked back,
  stays); a pin writes a moved command.
- **Unit, `claude-update.test.ts`:**
  - `namesModel`: quoted, `=`, `[1m]` and `;` forms count, and a longer id doesn't;
  - `isModel`: a dated snapshot counts;
  - the update goes first, then not again in the same run;
  - another model, or none, gets no update and doesn't use up the run's update;
  - another model or a synthetic reply confirms nothing, and the default model's reply counts in the
    same run;
  - the default model replying is recorded, and the next start types the plain command;
  - with no reply, the next start updates again;
  - a missing or broken file counts as unconfirmed;
  - `DEFAULT_COMMAND` names `DEFAULT_MODEL`.
- **IPC:**
  - two calls at once give exactly one update;
  - a 0.6.0 file at the old default gives `claude update; <the new default>` in one call;
  - the Claude IPC reports the model of the first snapshot and of a push.
- **Unit, `commandWalk.test.ts`:** `↑`/`↓` and their ends, `↑` from the first entry back to the
  typed text, typing after a step, and what leaving saves (Enter, Esc, a pick, a blank field, the
  command itself, a field left as the edit found it).
- **In the app**, a dev build with its own `--user-data-dir` and a `projects.json` at 0.6.0's
  default, never Franco's real one:
  - the move to 5-6 with 5-5 on top;
  - an edit with Enter: `projects.json` has the new command and the old one on top;
  - Esc, a click elsewhere, Tab, `↓` then Enter, and a click on an entry;
  - switching apps mid-edit saves nothing;
  - switching Deck tabs mid-edit saves;
  - Settings shows and saves the earlier commands;
  - a project double-clicked right after an edit runs the new command;
  - a failed save shows its error and puts the command back.

  The command used there is harmless (`echo deck-check > <scratch file>`), so no Claude starts and
  no tokens are spent.
- **The update, in the app:** a dev build answers `window.deck.projects.claudeCommand()` over CDP
  with the update first, then plainly; after a restart, with the update again (no reply yet). No
  check opens a real tab with the update, since that would update Claude Code on Franco's Mac. His
  first Claude tab after installing the build does that.
- **Windows:** `docs/TESTING.md` 15a–15c (15c: the first Claude tab runs `claude update`, in
  PowerShell too).
