/** One edit of the command field: where it began, and its walk through the earlier commands, as in a
 *  shell's history. It keeps the list it began with, so a refresh mid-edit can't change it underfoot. */
export interface Walk {
  /** The command when the edit began: leaving with it unchanged saves nothing. */
  from: string
  /** The earlier commands, newest first, as they were when the edit began. */
  history: readonly string[]
  /** What was typed (the command, before any typing). */
  typed: string
  /** The earlier command shown, newest 0; -1 shows what was typed. */
  at: number
}

/** What leaving the field does: save what it shows, put the command back, or save a picked entry. */
export type Leave = { kind: 'save' } | { kind: 'cancel' } | { kind: 'pick'; command: string }

export const startWalk = (command: string, history: readonly string[]): Walk =>
  ({ from: command, history, typed: command, at: -1 })

/** Typing: the field holds `text`, and the walk starts again from it. */
export const edit = (walk: Walk, text: string): Walk => ({ ...walk, typed: text, at: -1 })

export const shownText = (walk: Walk): string => (walk.at >= 0 ? walk.history[walk.at] ?? walk.typed : walk.typed)

/** ↓ (1) towards older commands, ↑ (-1) back; ↑ from the newest brings back what was typed. */
export function step(walk: Walk, delta: 1 | -1): Walk {
  const at = Math.min(walk.history.length - 1, Math.max(-1, walk.at + delta))
  return at === walk.at ? walk : { ...walk, at }
}

/** What ending the edit saves, trimmed: a picked entry, or the field's text when it changed since the
 *  edit began; null for Esc, or when it's blank or already the command. */
export function toSave(walk: Walk, leave: Leave, command: string): string | null {
  if (leave.kind === 'cancel') return null
  const next = (leave.kind === 'pick' ? leave.command : shownText(walk)).trim()
  if (leave.kind === 'save' && next === walk.from.trim()) return null
  return next && next !== command ? next : null
}
