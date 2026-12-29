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
