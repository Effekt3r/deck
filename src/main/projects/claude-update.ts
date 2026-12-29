import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { DEFAULT_MODEL } from './config'

/** Typed before a Claude tab's command: Claude Code installs a newer version if there is one (a new
 *  model may need it) and does nothing when it's current. `;`, not `&&`: Claude starts even when the
 *  update fails (offline, a Homebrew install), and Windows PowerShell 5.1 has no `&&`. */
const UPDATE = 'claude update; '

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** True when `command` names `model` as a word: after a space, `=` or a quote, and before the end, a
 *  space, a quote, `[` (`[1m]`), `;`, `&`, `|` or `)`. A longer id that only starts with it doesn't. */
export function namesModel(command: string, model: string): boolean {
  return new RegExp(`(^|[\\s='"])${escape(model)}(?=$|[\\s'"\\[;&|)])`).test(command)
}

/** True when a reply's model is `model`, or a dated snapshot of it (`claude-opus-5-6-20261221`). */
export function isModel(replied: string, model: string): boolean {
  return new RegExp(`^${escape(model)}(-\\d{8})?$`).test(replied)
}

export interface ClaudeUpdate {
  /** What a Claude tab types for `command`: the update first while Deck's default model hasn't replied
   *  on this machine, at most once per start (two updates at once could break each other). */
  command(command: string): Promise<string>
  /** A Claude panel's session replied with `model`; the default model's first reply is recorded. */
  replied(model: string): void
}

/** `file` (`claude-update.json` in userData) records the default model once a reply from it showed
 *  that it works with the Claude Code here. Until then, an update that never ran (the tab closed
 *  first) or failed (offline; on Windows another Claude holding claude.exe) is tried again at the next
 *  start. */
export function createClaudeUpdate(file: string): ClaudeUpdate {
  let confirmed: string | null = null
  let handedOut = false
  const loaded = readConfirmed(file).then((model) => {
    confirmed = model
  })
  return {
    async command(command) {
      await loaded
      if (handedOut || confirmed === DEFAULT_MODEL || !namesModel(command, DEFAULT_MODEL)) return command
      handedOut = true
      return UPDATE + command
    },
    replied(model) {
      if (!isModel(model, DEFAULT_MODEL)) return
      void loaded.then(async () => {
        if (confirmed === DEFAULT_MODEL) return
        confirmed = DEFAULT_MODEL
        await recordConfirmed(file, DEFAULT_MODEL).catch((err) => console.warn('projects: claude-update.json', err))
      })
    },
  }
}

/** The default model that replied here; null when none did, or the file is missing or broken. */
async function readConfirmed(file: string): Promise<string | null> {
  try {
    const data: unknown = JSON.parse(await readFile(file, 'utf8'))
    const model = typeof data === 'object' && data !== null ? (data as Record<string, unknown>).confirmed : undefined
    return typeof model === 'string' ? model : null
  } catch {
    return null
  }
}

/** Written beside the file, then renamed over it, like saveConfig. */
async function recordConfirmed(file: string, model: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  await writeFile(tmp, `${JSON.stringify({ confirmed: model, at: new Date().toISOString() }, null, 2)}\n`, 'utf8')
  await rename(tmp, file)
}
