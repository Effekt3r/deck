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
