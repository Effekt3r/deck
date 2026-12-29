import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { hasControl } from '@shared/quote'
import type { ProjectsConfig } from '@shared/types'

/** The model in Deck's default command. Bumping it is a release's one-line change, and every Deck whose
 *  Claude command names it then runs `claude update` once in its next Claude tab (claude-update.ts). */
export const DEFAULT_MODEL = 'claude-opus-5-6'
export const DEFAULT_COMMAND = `claude --effort max --model ${DEFAULT_MODEL} --remote-control`
/** The default before files recorded theirs (Deck 0.6.0 and earlier); the same since M1. */
export const FIRST_DEFAULT_COMMAND = 'claude --effort max --model claude-opus-5-5 --remote-control'
/** How many earlier commands are kept. */
export const HISTORY_SIZE = 10

export function defaultConfig(): ProjectsConfig {
  return { command: DEFAULT_COMMAND, commandHistory: [], pinned: [], scan: ['~/Development'], depth: 2 }
}

/** `~`, `~/x` and `~\x` point into `home`; anything else is returned as it is. */
export function expandHome(p: string, home: string): string {
  if (p === '~') return home
  return /^~[\\/]/.test(p) ? join(home, p.slice(2)) : p
}

/** A pinned or scan folder as an absolute, normalised path (a relative one counts from home). */
export function resolvePath(p: string, home: string): string {
  return resolve(home, expandHome(p, home))
}

/** Paths compare the way the file system does: case-insensitively on Windows. */
export function pathKey(p: string): string {
  return process.platform === 'win32' ? p.toLowerCase() : p
}

const samePath = (a: string, b: string, home: string) => pathKey(resolvePath(a, home)) === pathKey(resolvePath(b, home))

export function isPinned(config: ProjectsConfig, path: string, home: string): boolean {
  return config.pinned.some((p) => samePath(p, path, home))
}

/** Unpins `path` however it is written in the config (`~/…`, other case on Windows), else pins it last. */
export function togglePinned(config: ProjectsConfig, path: string, home: string): ProjectsConfig {
  const kept = config.pinned.filter((p) => !samePath(p, path, home))
  return { ...config, pinned: kept.length < config.pinned.length ? kept : [...kept, path] }
}

const strings = (list: unknown[]) => list.filter((x): x is string => typeof x === 'string' && x.trim() !== '')

/** A command Deck can type into a new tab's shell: not blank, and no control characters. */
export function isCommand(c: unknown): c is string {
  return typeof c === 'string' && c.trim() !== '' && !hasControl(c)
}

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
  if (isCommand(command)) config.command = command
  if (Array.isArray(commandHistory)) config.commandHistory = cleanHistory(commandHistory.filter(isCommand), config.command)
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

/** Parsed JSON, or undefined when the text isn't JSON. Windows editors may prepend a byte-order mark. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^﻿/, ''))
  } catch {
    return undefined
  }
}

export async function loadConfig(file: string, opts: { importFrom?: string } = {}): Promise<ProjectsConfig> {
  let text: string
  try {
    text = await readFile(file, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') return defaultConfig()
    // First run: carry over the WezTerm prototype's settings when they exist.
    const imported = opts.importFrom ? parseJson(await readFile(opts.importFrom, 'utf8').catch(() => '')) : undefined
    return saveConfig(file, followDefault(imported, normalizeConfig(imported)))
  }
  // A file that doesn't parse gets defaults and is left as it is; the next save keeps a copy (keepBroken).
  // A command moved to a new default reaches the file at the next save.
  const raw = parseJson(text)
  return followDefault(raw, normalizeConfig(raw))
}

const isObject = (v: unknown): boolean => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A file that doesn't parse as settings (a hand edit's typo) is copied to `<file>.broken` before a
 *  save replaces it, so the edits it held can be found again. */
async function keepBroken(file: string): Promise<void> {
  const text = await readFile(file, 'utf8').catch(() => null)
  if (text !== null && !isObject(parseJson(text))) await copyFile(file, `${file}.broken`)
}

export async function saveConfig(file: string, config: ProjectsConfig): Promise<ProjectsConfig> {
  const clean = normalizeConfig(config)
  const { command, commandHistory, ...rest } = clean
  await mkdir(dirname(file), { recursive: true })
  await keepBroken(file)
  // Written beside the file, then renamed over it: a crash mid-write can't leave half a file.
  // defaultCommand records the default this file was written with (see followDefault).
  const tmp = `${file}.${process.pid}.tmp`
  const data = { command, commandHistory, defaultCommand: DEFAULT_COMMAND, ...rest }
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await rename(tmp, file)
  return clean
}
