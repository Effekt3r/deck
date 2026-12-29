# The Projects command: edited in place, with earlier commands: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The command under the Projects title becomes a text field you edit in place, with the commands it replaced listed under it while editing; `claude --effort max --model claude-opus-5-6 --remote-control` becomes the default, and a command still at the old default moves to it once.

**Architecture:** Main owns the rules: `projects.json` gains `commandHistory` (newest first, 10 at most) and `defaultCommand` (the default the file was written with), `withHistory` keeps the replaced command on every save, and `followDefault` moves a command at an earlier default as the file is read. A new IPC call, `projects:set-command`, saves only the command. In the renderer a pure module (`commandWalk.ts`) holds the walk through the earlier commands, and `CommandField.tsx` is the field, its pencil and its panel, with every way out going through the input's blur.

**Tech Stack:** Electron 45 (Chromium 156), React 19, TypeScript, Vitest (node environment; no DOM tests in this repo), plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-29-command-history-design.md`.

**Setup:** worktree `~/.config/superpowers/worktrees/deck/m5-command-history`, branch `m5-command-history` from `main` (0.6.0). Node 22: `export PATH="$HOME/.nvm/versions/node/v22.19.0/bin:$PATH"`. Commits: `git -c user.email=franco@effektstudios.com commit`, no `Co-Authored-By`, ending with the line `Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5`.

## Files

| File | What changes |
|---|---|
| `src/shared/types.ts` | `ProjectsConfig.commandHistory`; `DeckApi.projects.setCommand` |
| `src/shared/channels.ts` | `projectsSetCommand` |
| `src/preload/index.ts` | `projects.setCommand` |
| `src/main/projects/config.ts` | the 5-6 default, `FIRST_DEFAULT_COMMAND`, `HISTORY_SIZE`, history cleaning, `withHistory`, `followDefault`, `defaultCommand` in the file |
| `src/main/projects/config.test.ts` | history and default tests; temp folders removed after the run |
| `src/main/projects/ipc.ts` | `projects:set-command`; `projects:set-config` keeps the history |
| `src/main/projects/ipc.test.ts` (new) | both calls against a temp `projects.json` |
| `src/renderer/src/projects/commandWalk.ts` (new) | the walk: `edit`, `shownText`, `step`, `toSave` |
| `src/renderer/src/projects/commandWalk.test.ts` (new) | its tests |
| `src/renderer/src/projects/CommandField.tsx` (new) | the field, pencil, panel and error line |
| `src/renderer/src/projects/ProjectsView.tsx` | uses `CommandField`; Settings opens on a fresh read |
| `src/renderer/src/projects/Settings.tsx` | the Earlier commands box; Command's hint |
| `src/renderer/src/icons.tsx` | `PencilIcon` |
| `src/renderer/src/styles.css` | the field, pencil, panel and error; the old `code` chip's rules go |
| `projects.json`, `projects.windows.json`, `project_dashboard.py` | the prototype's default becomes 5-6 |
| `README.md`, `docs/DECK.md`, `CLAUDE.md`, `docs/TESTING.md` | the new default, the field, the earlier commands, `defaultCommand`, Windows steps |

---

### Task 1: The rules in `config.ts`

**Files:**
- Modify: `src/shared/types.ts:4-13`
- Modify: `src/main/projects/config.ts`
- Modify: `src/renderer/src/projects/Settings.tsx:33-38` (pass the history through, so typecheck passes until Task 5)
- Test: `src/main/projects/config.test.ts`

- [ ] **Step 1: Add the field to `ProjectsConfig`**

In `src/shared/types.ts`, the interface becomes:

```ts
export interface ProjectsConfig {
  /** Typed into a new tab opened with "Claude", e.g. `claude --effort max …`. */
  command: string
  /** Commands it replaced, newest first: at most 10, each once, never `command` itself. */
  commandHistory: string[]
  /** Folders always listed first, in this order (absolute or `~/…`). */
  pinned: string[]
  /** Folders whose sub-folders and git repos are listed. */
  scan: string[]
  /** How deep to look for git repos under each scan folder (1 = direct children). */
  depth: number
}
```

- [ ] **Step 2: Write the failing tests**

In `src/main/projects/config.test.ts`:

Replace the imports and `tmp` (lines 1–9) with:

```ts
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  DEFAULT_COMMAND, FIRST_DEFAULT_COMMAND, HISTORY_SIZE, defaultConfig, expandHome, isPinned, loadConfig, normalizeConfig,
  saveConfig, togglePinned, withHistory,
} from './config'

const dirs: string[] = []
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'deck-cfg-'))
  dirs.push(dir)
  return dir
}
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))
```

Update three existing expectations:

```ts
  it('keeps valid fields and defaults the rest', () => {
    expect(normalizeConfig({ command: 'claude', pinned: ['/a', 3], scan: 'nope', depth: 99 }))
      .toEqual({ command: 'claude', commandHistory: [], pinned: ['/a'], scan: defaultConfig().scan, depth: 6 })
    expect(normalizeConfig(null)).toEqual(defaultConfig())
    expect(normalizeConfig({ command: '  ' }).command).toBe(DEFAULT_COMMAND)
  })
  it('creates the file with defaults on first load', async () => {
    const f = join(tmp(), 'projects.json')
    expect(await loadConfig(f)).toEqual(defaultConfig())
    expect(JSON.parse(readFileSync(f, 'utf8'))).toEqual({ ...defaultConfig(), defaultCommand: DEFAULT_COMMAND })
  })
  it('imports the WezTerm prototype config on first load', async () => {
    const d = tmp()
    const proto = join(d, 'wezterm-projects.json')
    writeFileSync(proto, JSON.stringify({ command: 'claude', pinned: ['/Volumes/wyobi/X'], scan: ['/Volumes/wyobi'], depth: 2 }))
    const cfg = await loadConfig(join(d, 'projects.json'), { importFrom: proto })
    expect(cfg).toEqual({ command: 'claude', commandHistory: [], pinned: ['/Volumes/wyobi/X'], scan: ['/Volumes/wyobi'], depth: 2 })
  })
```

Append after the existing `describe`:

```ts
describe('earlier commands', () => {
  const at = (command: string, commandHistory: string[]) => ({ ...defaultConfig(), command, commandHistory })

  it('keeps strings once each, newest first, never the command itself, at most 10', () => {
    expect(normalizeConfig({ command: 'a', commandHistory: ['b', 3, '', ' ', 'a', 'c', 'b'] }).commandHistory).toEqual(['b', 'c'])
    const many = Array.from({ length: HISTORY_SIZE + 4 }, (_, i) => `cmd ${i}`)
    expect(normalizeConfig({ command: 'a', commandHistory: many }).commandHistory).toEqual(many.slice(0, HISTORY_SIZE))
    expect(normalizeConfig({ command: 'a', commandHistory: 'b' }).commandHistory).toEqual([])
  })
  it('compares commands as written', () => {
    expect(normalizeConfig({ command: 'a', commandHistory: ['claude  -c', 'claude -c'] }).commandHistory)
      .toEqual(['claude  -c', 'claude -c'])
  })
  it('puts the replaced command at the top', () => {
    expect(withHistory(at('a', ['b', 'c']), at('d', ['b', 'c'])).commandHistory).toEqual(['a', 'b', 'c'])
  })
  it('swaps in an earlier command', () => {
    expect(withHistory(at('a', ['b', 'c']), at('c', ['b', 'c']))).toMatchObject({ command: 'c', commandHistory: ['a', 'b'] })
  })
  it('leaves the history as given when the command is the same', () => {
    expect(withHistory(at('a', ['b']), at('a', ['c', 'b'])).commandHistory).toEqual(['c', 'b'])
  })
  it('keeps 10 when a change pushes one more', () => {
    const full = Array.from({ length: HISTORY_SIZE }, (_, i) => `cmd ${i}`)
    expect(withHistory(at('a', full), at('z', full)).commandHistory).toEqual(['a', ...full.slice(0, HISTORY_SIZE - 1)])
  })
})

describe('a new default', () => {
  const file = (raw: unknown) => {
    const f = join(tmp(), 'projects.json')
    writeFileSync(f, JSON.stringify(raw))
    return f
  }

  it('moves a 0.6.0 file still at the old default, with the old one on top', async () => {
    const f = file({ command: FIRST_DEFAULT_COMMAND, pinned: ['/x'], scan: ['~/Development'], depth: 2 })
    expect(await loadConfig(f)).toEqual({
      command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND], pinned: ['/x'], scan: ['~/Development'], depth: 2,
    })
    expect(JSON.parse(readFileSync(f, 'utf8')).command).toBe(FIRST_DEFAULT_COMMAND) // the file catches up at the next save
  })
  it('keeps the old default once it was picked back', async () => {
    const f = file({ command: FIRST_DEFAULT_COMMAND, commandHistory: [DEFAULT_COMMAND], defaultCommand: DEFAULT_COMMAND })
    expect((await loadConfig(f)).command).toBe(FIRST_DEFAULT_COMMAND)
  })
  it('keeps a changed command', async () => {
    expect((await loadConfig(file({ command: 'claude --model claude-sonnet-5' }))).command).toBe('claude --model claude-sonnet-5')
  })
  it('moves a command at whatever default its file recorded', async () => {
    const f = file({ command: 'claude --old', commandHistory: ['x'], defaultCommand: 'claude --old' })
    expect(await loadConfig(f)).toMatchObject({ command: DEFAULT_COMMAND, commandHistory: ['claude --old', 'x'] })
  })
  it("moves the prototype's old default on import", async () => {
    const d = tmp()
    const proto = join(d, 'wezterm-projects.json')
    writeFileSync(proto, JSON.stringify({ command: FIRST_DEFAULT_COMMAND, pinned: [], scan: ['/Volumes/wyobi'], depth: 2 }))
    const f = join(d, 'projects.json')
    expect(await loadConfig(f, { importFrom: proto })).toMatchObject({ command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND] })
    expect(JSON.parse(readFileSync(f, 'utf8'))).toMatchObject({ command: DEFAULT_COMMAND, defaultCommand: DEFAULT_COMMAND })
  })
  it('never moves what the renderer sends', () => {
    expect(normalizeConfig({ command: FIRST_DEFAULT_COMMAND }).command).toBe(FIRST_DEFAULT_COMMAND)
  })
  it('records the default with every save, after the history', async () => {
    const f = join(tmp(), 'projects.json')
    await saveConfig(f, { ...defaultConfig(), command: 'claude', commandHistory: ['claude -c'] })
    const want = { command: 'claude', commandHistory: ['claude -c'], defaultCommand: DEFAULT_COMMAND, pinned: [], scan: ['~/Development'], depth: 2 }
    expect(readFileSync(f, 'utf8')).toBe(`${JSON.stringify(want, null, 2)}\n`)
  })
})
```

- [ ] **Step 3: Run the tests to see them fail**

Run: `npx vitest run src/main/projects/config.test.ts`
Expected: FAIL. Vitest loads the missing exports as `undefined`, so `withHistory is not a function`, and the new fields don't match.

- [ ] **Step 4: Implement**

In `src/main/projects/config.ts`, replace lines 5–9 (`DEFAULT_COMMAND` and `defaultConfig`) with:

```ts
export const DEFAULT_COMMAND = 'claude --effort max --model claude-opus-5-6 --remote-control'
/** The default before files recorded theirs (Deck 0.6.0 and earlier); the same since M1. */
export const FIRST_DEFAULT_COMMAND = 'claude --effort max --model claude-opus-5-5 --remote-control'
/** How many earlier commands are kept. */
export const HISTORY_SIZE = 10

export function defaultConfig(): ProjectsConfig {
  return { command: DEFAULT_COMMAND, commandHistory: [], pinned: [], scan: ['~/Development'], depth: 2 }
}
```

Replace `normalizeConfig` (lines 41–51) with:

```ts
/** Newest first, each once (compared as written), never `command` itself, at most HISTORY_SIZE. */
function cleanHistory(list: string[], command: string): string[] {
  return [...new Set(list)].filter((c) => c !== command).slice(0, HISTORY_SIZE)
}

/** Field by field: valid values are kept, anything else gets the default. It never moves a default
 *  (that's followDefault): the renderer's input comes through here too. */
export function normalizeConfig(raw: unknown): ProjectsConfig {
  const config = defaultConfig()
  if (typeof raw !== 'object' || raw === null) return config
  const { command, commandHistory, pinned, scan, depth } = raw as Record<string, unknown>
  if (typeof command === 'string' && command.trim()) config.command = command
  if (Array.isArray(commandHistory)) config.commandHistory = cleanHistory(strings(commandHistory), config.command)
  if (Array.isArray(pinned)) config.pinned = strings(pinned)
  if (Array.isArray(scan)) config.scan = strings(scan)
  if (typeof depth === 'number' && Number.isFinite(depth)) config.depth = Math.min(6, Math.max(1, Math.trunc(depth)))
  return config
}

/** `next`, with `prev`'s command at the top of its history when the command changed. */
export function withHistory(prev: ProjectsConfig, next: ProjectsConfig): ProjectsConfig {
  const history = next.command === prev.command ? next.commandHistory : [prev.command, ...next.commandHistory]
  return { ...next, commandHistory: cleanHistory(history, next.command) }
}

/** A command still at the default its file was written with moves to Deck's current default, the old
 *  one at the top of the history. `raw` is the file as read; one without `defaultCommand` was written
 *  by Deck 0.6.0 or earlier. A command picked back later stays: the file then records the new default. */
export function followDefault(raw: unknown, config: ProjectsConfig): ProjectsConfig {
  const recorded = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>).defaultCommand : undefined
  const old = typeof recorded === 'string' ? recorded : FIRST_DEFAULT_COMMAND
  if (config.command !== old || old === DEFAULT_COMMAND) return config
  return withHistory(config, { ...config, command: DEFAULT_COMMAND })
}
```

In `loadConfig`, the first-run import line becomes:

```ts
    return saveConfig(file, followDefault(imported, normalizeConfig(imported)))
```

and its last two lines become:

```ts
  // A file that isn't valid JSON gets defaults but isn't overwritten, so a typo doesn't cost hand edits.
  // A command moved to a new default reaches the file at the next save.
  const raw = parseJson(text)
  return followDefault(raw, normalizeConfig(raw))
```

`saveConfig` becomes:

```ts
export async function saveConfig(file: string, config: ProjectsConfig): Promise<ProjectsConfig> {
  const clean = normalizeConfig(config)
  const { command, commandHistory, ...rest } = clean
  await mkdir(dirname(file), { recursive: true })
  // Written beside the file, then renamed over it: a crash mid-write can't leave half a file.
  // defaultCommand records the default this file was written with (see followDefault).
  const tmp = `${file}.${process.pid}.tmp`
  const data = { command, commandHistory, defaultCommand: DEFAULT_COMMAND, ...rest }
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await rename(tmp, file)
  return clean
}
```

In `src/renderer/src/projects/Settings.tsx`, the `setConfig` call gains `commandHistory: config.commandHistory,` after `command: command.trim(),` (Task 5 replaces it with the box).

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run src/main/projects/config.test.ts && npm run typecheck`
Expected: PASS, and no type errors.

- [ ] **Step 6: Commit**

```bash
git add src/shared/types.ts src/main/projects/config.ts src/main/projects/config.test.ts src/renderer/src/projects/Settings.tsx
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Projects: earlier commands kept in projects.json; Opus 5.6 the default, a command at the old default moves to it once

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 2: `projects:set-command`, and Settings keeping the history

**Files:**
- Modify: `src/shared/channels.ts:13`
- Modify: `src/shared/types.ts` (`DeckApi.projects`)
- Modify: `src/preload/index.ts:37`
- Modify: `src/main/projects/ipc.ts`
- Test: `src/main/projects/ipc.test.ts` (new)

- [ ] **Step 1: Write the failing test**

Create `src/main/projects/ipc.test.ts`:

```ts
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC } from '@shared/channels'
import { DEFAULT_COMMAND, defaultConfig } from './config'
import { registerProjectsIpc } from './ipc'

const ipc = vi.hoisted(() => ({ handlers: new Map<string, (...args: unknown[]) => unknown>() }))
vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, fn: (...args: unknown[]) => unknown) => ipc.handlers.set(channel, fn) },
  BrowserWindow: {},
  Menu: {},
  clipboard: {},
  shell: {},
}))

const invoke = async (channel: string, ...args: unknown[]) => ipc.handlers.get(channel)?.({}, ...args)

let dir = ''
let configFile = ''
const stored = () => JSON.parse(readFileSync(configFile, 'utf8'))

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'deck-projects-ipc-'))
  configFile = join(dir, 'projects.json')
  registerProjectsIpc({ configFile, home: dir, importFrom: join(dir, 'none.json') })
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))
beforeEach(() => writeFileSync(configFile, JSON.stringify({ ...defaultConfig(), command: 'a', commandHistory: ['b'], pinned: ['/p'] })))

describe('projects IPC', () => {
  it('sets the command, keeping the one it replaced and the rest of the config', async () => {
    expect(await invoke(IPC.projectsSetCommand, 'c')).toMatchObject({ command: 'c', commandHistory: ['a', 'b'], pinned: ['/p'] })
    expect(stored()).toMatchObject({ command: 'c', commandHistory: ['a', 'b'], pinned: ['/p'], defaultCommand: DEFAULT_COMMAND })
  })
  it('swaps in an earlier command', async () => {
    expect(await invoke(IPC.projectsSetCommand, 'b')).toMatchObject({ command: 'b', commandHistory: ['a'] })
  })
  it('refuses a blank or missing command', async () => {
    for (const bad of [undefined, 42, '', '   ']) await expect(invoke(IPC.projectsSetCommand, bad)).rejects.toThrow('expected a command')
    expect(stored().command).toBe('a')
  })
  it("keeps Settings' replaced command too", async () => {
    const next = { ...defaultConfig(), command: 'd', commandHistory: ['b'], pinned: ['/p'] }
    expect(await invoke(IPC.projectsSetConfig, next)).toMatchObject({ command: 'd', commandHistory: ['a', 'b'] })
  })
})
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/main/projects/ipc.test.ts`
Expected: FAIL. `IPC.projectsSetCommand` is undefined, so no handler answers and the first expectation gets `undefined`.

- [ ] **Step 3: Implement**

`src/shared/channels.ts`, after `projectsSetConfig`:

```ts
  projectsSetCommand: 'projects:set-command',
```

`src/shared/types.ts`, in `DeckApi.projects` after `setConfig`:

```ts
    /** Sets only the command; the one it replaces goes to the top of the earlier commands. */
    setCommand(command: string): Promise<ProjectsConfig>
```

`src/preload/index.ts`, after `setConfig`:

```ts
    setCommand: (command) => ipcRenderer.invoke(IPC.projectsSetCommand, command),
```

`src/main/projects/ipc.ts`: the import becomes

```ts
import { isPinned, loadConfig, normalizeConfig, saveConfig, togglePinned, withHistory } from './config'
```

add after `folderArg`:

```ts
function commandArg(c: unknown): string {
  if (typeof c !== 'string' || !c.trim()) throw new TypeError('expected a command')
  return c
}
```

and replace the `projectsSetConfig` handler with:

```ts
  // Both keep the command they replace at the top of the earlier commands.
  ipcMain.handle(IPC.projectsSetConfig, (_e, config: unknown) =>
    serial(async () => saveConfig(configFile, withHistory(await load(), normalizeConfig(config)))),
  )
  // Only the command, so a stale copy of the rest in the renderer can't undo a pin made meanwhile.
  ipcMain.handle(IPC.projectsSetCommand, (_e, command: unknown) => {
    const next = commandArg(command)
    return serial(async () => {
      const prev = await load()
      return saveConfig(configFile, withHistory(prev, { ...prev, command: next }))
    })
  })
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run src/main/projects && npm run typecheck`
Expected: PASS, and no type errors.

- [ ] **Step 5: Commit**

```bash
git add src/shared/channels.ts src/shared/types.ts src/preload/index.ts src/main/projects/ipc.ts src/main/projects/ipc.test.ts
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Projects: projects:set-command saves only the command; Settings keeps the replaced one too

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 3: The walk through the earlier commands (`commandWalk.ts`)

**Files:**
- Create: `src/renderer/src/projects/commandWalk.ts`
- Test: `src/renderer/src/projects/commandWalk.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/renderer/src/projects/commandWalk.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { edit, shownText, step, toSave } from './commandWalk'

const history = ['claude --model a', 'claude --model b']
const typed = edit('claude --mod')

describe('the command field', () => {
  it('↓ walks from what was typed through the earlier commands, and stops at the oldest', () => {
    const one = step(typed, history, 1)
    expect(shownText(one, history)).toBe('claude --model a')
    const two = step(one, history, 1)
    expect(shownText(two, history)).toBe('claude --model b')
    expect(step(two, history, 1)).toBe(two)
  })
  it('↑ from the newest brings back what was typed, and stops there', () => {
    const back = step(step(typed, history, 1), history, -1)
    expect(shownText(back, history)).toBe('claude --mod')
    expect(step(back, history, -1)).toBe(back)
  })
  it('does nothing without earlier commands, or with fewer than it walked through', () => {
    expect(step(typed, [], 1)).toBe(typed)
    expect(shownText({ typed: 'x', at: 1 }, ['only'])).toBe('x')
  })
  it('typing after a step starts from the command shown', () => {
    const walked = step(typed, history, 1)
    expect(edit(`${shownText(walked, history)} -c`)).toEqual({ typed: 'claude --model a -c', at: -1 })
  })
  it('saves the trimmed text, unless it is blank or already the command', () => {
    expect(toSave('  claude --model b ', 'claude --model a')).toBe('claude --model b')
    expect(toSave('   ', 'claude --model a')).toBeNull()
    expect(toSave('claude --model a', 'claude --model a')).toBeNull()
  })
})
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/renderer/src/projects/commandWalk.test.ts`
Expected: FAIL: `./commandWalk` doesn't exist. (Not `commandField.ts`: beside `CommandField.tsx` it would differ only in case, and `./CommandField` would resolve to it on macOS' and Windows' case-insensitive disks.)

- [ ] **Step 3: Implement**

Create `src/renderer/src/projects/commandWalk.ts`:

```ts
/** The command field's walk through the earlier commands, as in a shell's history. */
export interface Walk {
  /** What was typed (or the command, before any typing). */
  typed: string
  /** The earlier command shown, newest 0; -1 shows what was typed. */
  at: number
}

/** Typing: the field holds `text`, and the walk starts again from it. */
export const edit = (text: string): Walk => ({ typed: text, at: -1 })

export const shownText = (walk: Walk, history: readonly string[]): string =>
  walk.at >= 0 && walk.at < history.length ? history[walk.at] : walk.typed

/** ↓ (1) towards older commands, ↑ (-1) back; ↑ from the newest brings back what was typed. */
export function step(walk: Walk, history: readonly string[], delta: 1 | -1): Walk {
  const at = Math.min(history.length - 1, Math.max(-1, walk.at + delta))
  return at === walk.at ? walk : { ...walk, at }
}

/** What saving `text` sends: trimmed, or null when it's blank or already the command. */
export function toSave(text: string, command: string): string | null {
  const next = text.trim()
  return next && next !== command ? next : null
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run src/renderer/src/projects/commandWalk.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/renderer/src/projects/commandWalk.ts src/renderer/src/projects/commandWalk.test.ts
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Projects: the command field's walk through the earlier commands

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 4: The field (`CommandField.tsx`), its styles, and the Projects header

**Files:**
- Create: `src/renderer/src/projects/CommandField.tsx`
- Modify: `src/renderer/src/icons.tsx` (after `CloseIcon`)
- Modify: `src/renderer/src/projects/ProjectsView.tsx:1-6, 37-53, 143-168`
- Modify: `src/renderer/src/styles.css:345-366`

No DOM tests in this repo: Task 7 checks the field in the app.

- [ ] **Step 1: Add the pencil**

`src/renderer/src/icons.tsx`, after `CloseIcon`:

```tsx
export const PencilIcon = () => <Svg size={11}><path d="M10.5 3.5l2 2L6 12H4v-2z" /></Svg>
```

- [ ] **Step 2: Create `CommandField.tsx`**

```tsx
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { PencilIcon } from '../icons'
import { edit, shownText, step, toSave, type Walk } from './commandWalk'

interface Props {
  /** The saved command; null until the config arrives. */
  command: string | null
  history: readonly string[]
  /** False while the Projects tab is hidden: an edit under way is saved. */
  active: boolean
  /** Saves the command; rejects with the reason. */
  onSave(command: string): Promise<void>
  /** Enter, Esc or a pick: the keyboard goes back to the project list. */
  onDone(): void
}

/** What leaving the field does: save what it shows, put the command back, or save a picked entry. */
type Leave = { kind: 'save' } | { kind: 'cancel' } | { kind: 'pick'; command: string }

const LIST_ID = 'command-history'

/** "Double-click opens a tab and runs <command>", the command edited in place, with the earlier
 *  commands under it while editing. Every way out of an edit goes through the input's blur. */
export function CommandField({ command, history, active, onSave, onDone }: Props) {
  const [walk, setWalk] = useState<Walk | null>(null) // null: not editing
  const [pending, setPending] = useState<string | null>(null) // a save under way, shown meanwhile
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // Read by blur and the tab-hidden effect, which can run before a re-render.
  const walkRef = useRef(walk)
  const leaveRef = useRef<Leave>({ kind: 'save' })

  const shown = walk ? shownText(walk, history) : pending ?? command ?? ''

  const begin = (next: Walk | null) => {
    walkRef.current = next
    setWalk(next)
  }

  const save = (next: string | null) => {
    if (next === null) return
    setPending(next)
    onSave(next).then(
      () => setPending(null),
      (err: unknown) => {
        setPending(null)
        setError(err instanceof Error ? err.message : String(err))
      },
    )
  }

  /** Ends the edit, once: saves what the field shows, a picked entry, or nothing (Esc). */
  const finish = () => {
    const current = walkRef.current
    if (!current || command === null) return
    const leave = leaveRef.current
    leaveRef.current = { kind: 'save' }
    begin(null)
    if (leave.kind === 'pick') save(toSave(leave.command, command))
    else if (leave.kind === 'save') save(toSave(shownText(current, history), command))
  }

  const leaveWith = (leave: Leave) => {
    leaveRef.current = leave
    onDone() // moves the keyboard, which blurs the input
    inputRef.current?.blur() // in case it didn't
  }

  // The Projects tab hidden mid-edit: save, whether or not Chromium blurs a hidden input.
  useEffect(() => {
    if (!active) finish()
  }, [active])

  const onFocus = () => {
    if (walkRef.current || command === null) return // back from another app: carry on
    setError(null)
    begin(edit(pending ?? command))
  }

  const onBlur = () => {
    // Another app came to the front: keep editing; the input gets the focus back when Deck does.
    if (!document.hasFocus()) return
    finish()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!walk || e.nativeEvent.isComposing) return
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return // selecting, or the caret's own moves
        const next = step(walk, history, e.key === 'ArrowDown' ? 1 : -1)
        if (next === walk) return
        begin(next)
        break
      }
      case 'Enter':
        leaveWith({ kind: 'save' })
        break
      case 'Escape':
        leaveWith({ kind: 'cancel' })
        break
      default:
        return
    }
    e.preventDefault()
  }

  /** A click on the `›`, the pencil or the padding edits too, with the caret at the end. */
  const onFieldMouseDown = (e: MouseEvent) => {
    const input = inputRef.current
    if (!input || e.target === input || command === null) return
    e.preventDefault()
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }

  return (
    <>
      <div className="projects-command">
        <span className="projects-command-label">Double-click opens a tab and runs</span>
        <span className="command">
          <span className="command-field" title={walk ? undefined : shown} onMouseDown={onFieldMouseDown}>
            <span className="command-prompt" aria-hidden="true">›</span>
            <input ref={inputRef} className="command-input" value={shown} placeholder="…" spellCheck={false}
              autoComplete="off" disabled={command === null} aria-label="Command for new Claude tabs"
              role="combobox" aria-expanded={walk !== null && history.length > 0} aria-controls={LIST_ID}
              aria-activedescendant={walk && walk.at >= 0 ? `${LIST_ID}-${walk.at}` : undefined}
              onFocus={onFocus} onBlur={onBlur} onKeyDown={onKeyDown} onChange={(e) => begin(edit(e.target.value))} />
            <span className="command-pencil" aria-hidden="true"><PencilIcon /></span>
          </span>
          {walk && (
            // mousedown kept from the input's blur, so a click on an entry or the panel doesn't end the edit first
            <div className="command-menu" onMouseDown={(e) => e.preventDefault()}>
              <div className="cmd-title">Earlier commands</div>
              {history.length > 0 ? (
                <div className="cmd-list" role="listbox" id={LIST_ID} aria-label="Earlier commands">
                  {history.map((c, i) => (
                    <div key={c} id={`${LIST_ID}-${i}`} role="option" aria-selected={i === walk.at}
                      className={i === walk.at ? 'cmd-item cursor' : 'cmd-item'} title={c}
                      onClick={() => leaveWith({ kind: 'pick', command: c })}>
                      {c}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="cmd-note">None yet. A command you change is kept here.</div>
              )}
              <div className="cmd-keys">
                <span><kbd>↵</kbd> save</span>
                <span><kbd>esc</kbd> cancel</span>
                {history.length > 0 && <span><kbd>↑</kbd><kbd>↓</kbd> earlier commands</span>}
              </div>
            </div>
          )}
        </span>
      </div>
      {error && <p className="projects-command-error">Couldn't save the command: {error}</p>}
    </>
  )
}
```

- [ ] **Step 3: Use it in `ProjectsView.tsx`**

Imports: add `import { CommandField } from './CommandField'` after the `filter` import.

After `refresh` (line 53), add:

```tsx
  const saveCommand = useCallback(async (command: string) => {
    setConfig(await window.deck.projects.setCommand(command))
    void refresh() // and drops a refresh that started before the save, which would show the old command
  }, [refresh])

  /** Settings opens on the config as main has it, after any command save still under way. */
  const openSettings = async () => {
    try {
      setConfig(await window.deck.projects.getConfig())
    } catch {
      // the copy already shown will do
    }
    setEditing(true)
  }
```

Replace the `<p className="projects-command">…</p>` (lines 151–153) with:

```tsx
            <CommandField command={config?.command ?? null} history={config?.commandHistory ?? []} active={active}
              onSave={saveCommand} onDone={() => rootRef.current?.focus({ preventScroll: true })} />
```

and the Settings button's `onClick={() => setEditing(true)}` with `onClick={() => void openSettings()}`.

- [ ] **Step 4: Styles**

In `src/renderer/src/styles.css`, replace the `.projects-command` rule and the two `.projects-command code` rules (lines 345–366) with:

```css
.projects-command {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin: 6px 0 0;
  color: var(--muted);
  font-size: 12px;
}
.projects-command-label { flex: none; white-space: nowrap; }
.projects-command-error { margin: 5px 0 0; color: var(--red); font-size: 11.5px; overflow-wrap: anywhere; }

/* The command: the old chip's look on a wrapper, around a borderless input sized to its text. */
.command { position: relative; display: flex; min-width: 0; }
.command-field {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 2px 6px 2px 8px;
  color: var(--text);
  background: var(--field);
  border: 1px solid var(--line);
  border-radius: 5px;
  font: 11.5px var(--font-mono);
  cursor: text;
}
.command-field:hover { border-color: var(--line-strong); }
.command-field:focus-within { color: var(--ink); border-color: var(--teal); box-shadow: 0 0 0 3px rgb(61 220 193 / 0.14); }
.command-prompt { flex: none; color: var(--amber); font-weight: 700; }
.command-input {
  flex: 0 1 auto;
  min-width: 2ch;
  field-sizing: content;
  height: 16px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-overflow: ellipsis;
  outline: none;
}
.command-input::placeholder { color: var(--faint); }
.command-pencil { flex: none; display: flex; color: var(--faint); }
.command-field:hover .command-pencil { color: var(--muted); }
.command-field:focus-within .command-pencil { display: none; }

/* Earlier commands, under the field while editing: the merge-target menu's look. */
.command-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: max(100%, 340px);
  max-width: min(640px, calc(100vw - 80px));
  padding: 4px;
  background: rgb(28 31 61 / 0.98);
  border: 1px solid var(--line-strong);
  border-radius: 8px;
  box-shadow: 0 14px 40px rgb(3 4 12 / 0.55);
  color: var(--text);
  font-size: 12px;
}
.cmd-title { padding: 5px 8px 6px; color: var(--muted); font-size: 11px; }
.cmd-item {
  height: 26px;
  padding: 0 8px;
  border-radius: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
  font: 11.5px/26px var(--font-mono);
}
.cmd-item:hover, .cmd-item.cursor { background: #2a2f5a; color: var(--ink); }
.cmd-note { padding: 2px 8px 8px; color: var(--faint); font-size: 11.5px; }
.cmd-keys {
  display: flex;
  gap: 14px;
  margin-top: 4px;
  padding: 6px 8px 3px;
  border-top: 1px solid var(--line);
  color: var(--faint);
  font-size: 11px;
}
.cmd-keys kbd { margin-right: 4px; }
```

- [ ] **Step 5: Typecheck, test and build**

Run: `npm run typecheck && npm test && npm run build`
Expected: no type errors; every test passes; the build succeeds.

- [ ] **Step 6: Commit**

```bash
git add src/renderer/src/projects/CommandField.tsx src/renderer/src/projects/ProjectsView.tsx src/renderer/src/icons.tsx src/renderer/src/styles.css
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Projects: the command is edited in place, with the earlier commands under it

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 5: Settings: the Earlier commands box

**Files:**
- Modify: `src/renderer/src/projects/Settings.tsx`

- [ ] **Step 1: Implement**

Doc comment above `Settings` becomes:

```tsx
/** Edits projects.json; main normalises what it gets (empty command → default, depth 1–6) and keeps
 *  a replaced command at the top of the earlier commands. */
```

Add state after `command`:

```tsx
  const [history, setHistory] = useState(config.commandHistory.join('\n'))
```

In `save`, replace `commandHistory: config.commandHistory,` with:

```tsx
        commandHistory: lines(history),
```

Replace the Command `<label>` with these two:

```tsx
        <label className="field">
          <span className="field-label">Command</span>
          <input value={command} onChange={(e) => setCommand(e.target.value)} spellCheck={false} autoFocus />
          <span className="field-hint">Typed into the new tab when you double-click a project. Empty: Deck's default.</span>
        </label>

        <label className="field">
          <span className="field-label">Earlier commands</span>
          <textarea value={history} onChange={(e) => setHistory(e.target.value)} rows={3} spellCheck={false} wrap="off" />
          <span className="field-hint">
            One per line, newest first; offered under the command in Projects. A command you change is added at the
            top; 10 are kept.
          </span>
        </label>
```

- [ ] **Step 2: Typecheck and test**

Run: `npm run typecheck && npx vitest run src/main/projects src/renderer/src/projects`
Expected: no type errors; PASS.

- [ ] **Step 3: Commit**

```bash
git add src/renderer/src/projects/Settings.tsx
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Projects settings: the earlier commands, one per line

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 6: The prototype's default, and the docs

**Files:**
- Modify: `projects.json:2`, `projects.windows.json:2`, `project_dashboard.py:31`
- Modify: `README.md:126-128`, `docs/DECK.md:27-30`, `CLAUDE.md` (lines 25, the Current state's end, the `src/main/projects/` row, the notes list), `docs/TESTING.md` (after 15)

- [ ] **Step 1: The prototype**

In `projects.json`, `projects.windows.json` and `project_dashboard.py`, replace `claude-opus-5-5` with `claude-opus-5-6` in the default command (one line each). Then:

Run: `python3 -m py_compile project_dashboard.py && python3 -c "import json; [json.load(open(f)) for f in ('projects.json', 'projects.windows.json')]"`
Expected: no output.

- [ ] **Step 2: README and DECK.md**

`README.md`, the Projects paragraph becomes:

```markdown
Tab 1 is the **⌂ Projects** dashboard: double-click a folder (or Enter) to open
it in a new tab and run the command in `projects.json`
(default `claude --effort max --model claude-opus-5-6 --remote-control`).
In Deck, click the command under the title to change it; the commands it
replaced are listed under it while you edit, a click away.
```

`docs/DECK.md`, the double-click bullet and the next one become:

```markdown
- Double-click → new tab in that folder running the configured command
  (default `claude --effort max --model claude-opus-5-6 --remote-control`).
  Context menu: open shell only, pin/unpin, reveal in Finder/Explorer, copy path.
- The command is edited in place under the title, with the last 10 commands it
  replaced listed under it while editing; a command still at Deck's default
  follows a new default.
- Filter box; settings for command, earlier commands, scan roots, depth.
```

- [ ] **Step 3: CLAUDE.md**

- Line 25: `claude-opus-5-5` → `claude-opus-5-6`.
- After the Starting and stopping paragraph that ends Current state, add:

```markdown
The Projects command (spec `…/2026-12-29-command-history-design.md`, plan
`docs/superpowers/plans/2026-12-29-command-history.md`, built 2026-12-29): edited in place under the
Projects title, with the commands it replaced (10) under it while editing and in Settings; Opus 5.6 the
default. Windows to test (`docs/TESTING.md` 15a–15b).
```

- The `src/main/projects/` row: `` `projects.json` (userData) `` → `` `projects.json` (userData: the command, earlier commands, the default it was written with) ``.
- In "Things that aren't obvious from the code", after the bullet about the tab's command being typed at bracketed paste, add:

```markdown
- The Projects command: `projects.json` records `defaultCommand`, the default it was written with
  (absent: 0.6.0's `…claude-opus-5-5…`), and a command still equal to it moves to a new default once,
  as the file is read, the old one going to the top of `commandHistory`. A fixed list of old defaults
  would move a command picked back from the history again at every start. Bumping the default is a
  one-line change to `DEFAULT_COMMAND`. The command field saves on blur, except a blur while
  `document.hasFocus()` is false (another app came to the front), so a half-typed command never runs.
```

- [ ] **Step 4: TESTING.md**

After item 15, add:

```markdown
15a. Click the command under the Projects title: a teal field with **Earlier commands** under it.
    Change the model, press Enter, and double-click a repo: the tab runs the new command, and the
    old one is at the top of the list the next time you click. Esc puts the command back; a click
    elsewhere saves.
15b. Click the command, press ↓: the field shows the newest earlier command; ↑ brings back what was
    there; Enter saves it. With Deck in front, start typing, Alt+Tab to another app and back: still
    editing, nothing saved yet.
```

- [ ] **Step 5: Commit**

```bash
git add projects.json projects.windows.json project_dashboard.py README.md docs/DECK.md CLAUDE.md docs/TESTING.md
git -c user.email=franco@effektstudios.com commit -F - <<'EOF'
Docs: the Projects command edited in place, its earlier commands, Opus 5.6 the default; the prototype's default too

Claude-Session: https://claude.ai/code/session_012TidnED3UaPTu4H38HWbd5
EOF
```

---

### Task 7: Check it in the app

Never Franco's real `projects.json`, and no Claude prompt (no tokens).

**Files:** none, unless the check finds something (fix it with its own test where one fits, and commit).

- [ ] **Step 1: A dev build with its own userData, at 0.6.0's default**

```bash
SCRATCH="$(mktemp -d)"   # any scratch folder; never Deck's real userData
mkdir -p "$SCRATCH/ud" && printf '%s\n' '{"command":"claude --effort max --model claude-opus-5-5 --remote-control","pinned":[],"scan":["~/Development"],"depth":2}' > "$SCRATCH/ud/projects.json"
npx electron-vite dev --remoteDebuggingPort 9333 --inspect 9229 -- --user-data-dir="$SCRATCH/ud"
```

(run in the background). Drive the page with CDP (`http://127.0.0.1:9333/json`, `Runtime.evaluate`, `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` for real clicks and keys).

- [ ] **Step 2: Check, reading `"$SCRATCH/ud/projects.json"` after each step**

1. The field shows the 5-6 command (moved), and clicking it lists the 5-5 one under **Earlier commands**.
2. Edit to `echo deck-check-1 > $SCRATCH/check-1.txt`, Enter: the file has the new command, the 5-6 one at the top of `commandHistory`, `defaultCommand` the 5-6 one; the keyboard is back on the project list (`document.activeElement` is `.projects`).
3. Click it, type, Esc: unchanged. Click, type, click on the list: saved.
4. ↓ then Enter: the newest earlier command becomes the command. A click on an entry: the same.
5. Tab out of an edit: saved.
6. Mid-edit, hide the app (main: `process.mainModule.require('electron').app.hide()`, then `.show()` and focus the window): still editing, nothing saved.
7. Double-click a project straight after an edit to `echo deck-check-2 > $SCRATCH/check-2.txt`: the new tab writes `check-2.txt`.
8. Settings shows the earlier commands; delete one, Save: gone from the file.
9. A screenshot of the field at rest and while editing, compared with the spec.

- [ ] **Step 3: Quit the dev build** (`process.mainModule.require('electron').app.quit()` over the inspector) and confirm no Electron process is left.

---

## After the tasks

- `npm test && npm run typecheck && npm run build`, all green.
- Code review (superpowers:requesting-code-review), fixes, then a pull request into `main`.

## After the review

A whole-branch review found no Critical or Important issues; these Minor ones were fixed:

- **The walk** (`commandWalk.ts`) keeps the command and list the edit began with (`startWalk`), and
  `toSave(walk, leave, command)` decides what leaving saves, tested: a field left as the edit found
  it saves nothing, and a refresh mid-edit can't change the list. `CommandField` renders the walk's
  list.
- **Leaving:** `leaveWith` ends the edit itself when no blur comes, and `onFocus` resets the leave.
- **Saves** clear only their own `pending`; **the panel** is no wider than the room right of the
  field (`maxWidth` set at the edit's start); `aria-controls` only while the list shows.
- **Main:** `isCommand` (no control characters, `hasControl` from `quote.ts`) for the command, the
  history and both IPC calls; `saveConfig` keeps a file that doesn't parse as `projects.json.broken`.
- **Tests:** IPC end to end for the one-time move and a pin; control characters; `.broken`.
- **Errors** in Settings and the list go through `errorText`.

---

# Part 2: Claude Code updated for a new default model

**Goal:** the first Claude tab whose command names Deck's default model types `claude update; ` before the command, once per default model on a machine (spec: "Claude Code updated for a new default model").

**Architecture:** `DEFAULT_COMMAND` is built from `DEFAULT_MODEL`. A pure `claude-update.ts` decides the text (`claudeCommand`) and keeps `claude-update.json` in userData (the model Claude Code was last updated for). A new IPC call, `projects:claude-command`, runs through the config queue, records the model when it adds the update, and returns the text. `App.tsx`'s `openProject` types that text.

### Task 8: `DEFAULT_MODEL` and `claude-update.ts`

**Files:**
- Modify: `src/main/projects/config.ts:6` (`DEFAULT_COMMAND`)
- Create: `src/main/projects/claude-update.ts`
- Test: `src/main/projects/claude-update.test.ts`

- [ ] **Step 1: Write the failing test** (`claude-update.test.ts`)

```ts
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { claudeCommand, namesModel, readUpdatedFor, recordUpdatedFor } from './claude-update'
import { DEFAULT_COMMAND, DEFAULT_MODEL } from './config'

const dir = mkdtempSync(join(tmpdir(), 'deck-claude-update-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe('the Claude Code update', () => {
  it("Deck's default command names its default model", () => {
    expect(namesModel(DEFAULT_COMMAND, DEFAULT_MODEL)).toBe(true)
  })
  it('names a model only as a whole word', () => {
    expect(namesModel('claude --model claude-opus-5-6', 'claude-opus-5-6')).toBe(true)
    expect(namesModel('claude --model=claude-opus-5-6 -c', 'claude-opus-5-6')).toBe(true)
    expect(namesModel('claude --model claude-opus-5-6-preview', 'claude-opus-5-6')).toBe(false)
    expect(namesModel('claude --model xclaude-opus-5-6', 'claude-opus-5-6')).toBe(false)
    expect(namesModel('claude --model claude-opus-5-5', 'claude-opus-5-6')).toBe(false)
  })
  it('puts the update first for the default model until it was done', () => {
    expect(claudeCommand(DEFAULT_COMMAND, null)).toEqual({ text: `claude update; ${DEFAULT_COMMAND}`, update: true })
    expect(claudeCommand(DEFAULT_COMMAND, 'claude-opus-5-5')).toEqual({ text: `claude update; ${DEFAULT_COMMAND}`, update: true })
    expect(claudeCommand(DEFAULT_COMMAND, DEFAULT_MODEL)).toEqual({ text: DEFAULT_COMMAND, update: false })
  })
  it('leaves another model, or none, alone', () => {
    expect(claudeCommand('claude --model claude-opus-5-5', null).update).toBe(false)
    expect(claudeCommand('claude', null)).toEqual({ text: 'claude', update: false })
  })
  it('reads a missing or broken record as not updated, and records', async () => {
    const f = join(dir, 'claude-update.json')
    expect(await readUpdatedFor(f)).toBeNull()
    writeFileSync(f, '{ nope')
    expect(await readUpdatedFor(f)).toBeNull()
    await recordUpdatedFor(f, DEFAULT_MODEL)
    expect(await readUpdatedFor(f)).toBe(DEFAULT_MODEL)
    expect(JSON.parse(readFileSync(f, 'utf8'))).toMatchObject({ model: DEFAULT_MODEL })
  })
})
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/main/projects/claude-update.test.ts`
Expected: FAIL: `./claude-update` doesn't exist.

- [ ] **Step 3: Implement**

`config.ts`, replacing the `DEFAULT_COMMAND` line:

```ts
/** The model in Deck's default command. Bumping it is a release's one-line change, and every Deck whose
 *  Claude command names it then runs `claude update` once in its next Claude tab (claude-update.ts). */
export const DEFAULT_MODEL = 'claude-opus-5-6'
export const DEFAULT_COMMAND = `claude --effort max --model ${DEFAULT_MODEL} --remote-control`
```

`claude-update.ts`:

```ts
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { DEFAULT_MODEL } from './config'

/** Typed before a Claude tab's command once per default model: Claude Code installs a newer version if
 *  there is one (a new model may need it) and does nothing when it's current. `;`, not `&&`: Claude
 *  starts even when the update fails (offline, a Homebrew install), and Windows PowerShell 5.1 has no `&&`. */
const UPDATE = 'claude update; '

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** True when `command` names `model` as a whole word: `--model x` or `--model=x`, not a longer id. */
export function namesModel(command: string, model: string): boolean {
  return new RegExp(`(^|[\\s=])${escape(model)}(?=\\s|$)`).test(command)
}

/** What a Claude tab types: the update first when `command` names Deck's default model and Claude Code
 *  hasn't been updated for it on this machine (`updatedFor`). */
export function claudeCommand(command: string, updatedFor: string | null): { text: string; update: boolean } {
  const update = updatedFor !== DEFAULT_MODEL && namesModel(command, DEFAULT_MODEL)
  return { text: update ? UPDATE + command : command, update }
}

/** The default model Claude Code was last updated for here; null when there's none, or the file is
 *  missing or broken. */
export async function readUpdatedFor(file: string): Promise<string | null> {
  try {
    const data: unknown = JSON.parse(await readFile(file, 'utf8'))
    const model = typeof data === 'object' && data !== null ? (data as Record<string, unknown>).model : undefined
    return typeof model === 'string' ? model : null
  } catch {
    return null
  }
}

/** Written beside the file, then renamed over it, like saveConfig. */
export async function recordUpdatedFor(file: string, model: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, `${JSON.stringify({ model, at: new Date().toISOString() }, null, 2)}\n`, 'utf8')
  await rename(tmp, file)
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run src/main/projects && npm run typecheck`
Expected: PASS; no type errors.

- [ ] **Step 5: Commit** (`Projects: DEFAULT_MODEL, and when a Claude tab updates Claude Code first`)

### Task 9: `projects:claude-command`, wired to the tabs

**Files:**
- Modify: `src/shared/channels.ts`, `src/shared/types.ts` (`DeckApi.projects`), `src/preload/index.ts`
- Modify: `src/main/projects/ipc.ts`, `src/main/index.ts:122-127`, `src/renderer/src/App.tsx:123-133`
- Test: `src/main/projects/ipc.test.ts`

- [ ] **Step 1: Write the failing test**

In `ipc.test.ts`: import `DEFAULT_MODEL` from `./config` and `rmSync`'s already there; add `let updateFile = ''`; in `beforeAll` set `updateFile = join(dir, 'claude-update.json')` and pass `updateFile` to `registerProjectsIpc`; in `beforeEach` also `rmSync(updateFile, { force: true })`. Then:

```ts
  it('types the update before the default model once, and nothing before another command', async () => {
    expect(await invoke(IPC.projectsClaudeCommand)).toBe('a')
    expect(existsSync(updateFile)).toBe(false)
    writeFileSync(configFile, JSON.stringify(defaultConfig()))
    expect(await invoke(IPC.projectsClaudeCommand)).toBe(`claude update; ${DEFAULT_COMMAND}`)
    expect(JSON.parse(readFileSync(updateFile, 'utf8'))).toMatchObject({ model: DEFAULT_MODEL })
    expect(await invoke(IPC.projectsClaudeCommand)).toBe(DEFAULT_COMMAND)
  })
```

- [ ] **Step 2: Run it to see it fail** (`npx vitest run src/main/projects/ipc.test.ts`: the new channel is undefined, so the first expectation gets `undefined`).

- [ ] **Step 3: Implement**

- `channels.ts`: `projectsClaudeCommand: 'projects:claude-command',` after `projectsSetCommand`.
- `types.ts`, `DeckApi.projects`: `/** What a Claude tab types: the command, with \`claude update; \` first once after Deck's default model changed. */ claudeCommand(): Promise<string>`.
- `preload/index.ts`: `claudeCommand: () => ipcRenderer.invoke(IPC.projectsClaudeCommand),`.
- `ipc.ts`: deps gain `updateFile: string`; import `claudeCommand, readUpdatedFor, recordUpdatedFor` from `./claude-update` and `DEFAULT_MODEL` from `./config`; add:

```ts
  // What a Claude tab types: `claude update; ` first, once per default model (claude-update.ts). A record
  // that can't be written only means the next tab updates again.
  ipcMain.handle(IPC.projectsClaudeCommand, () =>
    serial(async () => {
      const { text, update } = claudeCommand((await load()).command, await readUpdatedFor(updateFile))
      if (update) await recordUpdatedFor(updateFile, DEFAULT_MODEL).catch((err) => console.warn('projects: claude-update.json', err))
      return text
    }),
  )
```

- `index.ts`: `registerProjectsIpc({ configFile: …, updateFile: join(userData, 'claude-update.json'), home: …, importFrom: … })`.
- `App.tsx`, `openProject`:

```ts
      // Read when it's used, so a change in Projects applies at once; main puts `claude update; ` first
      // once after Deck's default model changed (claude-update.ts).
      const command = action === 'claude' ? await window.deck.projects.claudeCommand().catch(() => undefined) : undefined
```

- [ ] **Step 4: Run** `npx vitest run src/main/projects && npm run typecheck` — PASS.
- [ ] **Step 5: Commit** (`Projects: the first Claude tab after the default model changes runs claude update first`)

### Task 10: Docs

- `CLAUDE.md`: the release steps gain "A new default model: change `DEFAULT_MODEL` …"; the Projects command bullet gains the update; the `src/main/projects/` row names `claude-update.json`.
- `README.md`: the Projects paragraph gains one sentence on the update.
- `docs/TESTING.md`: 15c.
- Spec: the Docs list.

Commit (`Docs: Claude Code updated for a new default model; the release step`).

### Task 11: Check in the app

A dev build with its own userData whose `projects.json` holds the default command and no `claude-update.json`: `await window.deck.projects.claudeCommand()` over CDP returns `claude update; <default>`, then `<default>`; `claude-update.json` holds the model. No tab is opened with the update: it would update Claude Code on Franco's Mac.

### After the review of part 2

Recording the update when its text was handed out lost it for good when the tab never typed it or
the update failed (offline; on Windows a second Claude holding `claude.exe`). Now `createClaudeUpdate`
keeps it until a Claude panel sees the default model reply (`registerClaudeIpc`'s `onModel`), at most
once per start, so the next start tries again. Also: `namesModel` takes quoted, `[1m]` and `;` forms;
`isModel` takes dated snapshots; tests for two calls at once and the 0.6.0 release path; the release
step's timing rule and the dev-build note in CLAUDE.md; TESTING 15c.

