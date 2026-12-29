import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { errorText } from '../git/format'
import { PencilIcon } from '../icons'
import { edit, shownText, startWalk, step, toSave, type Leave, type Walk } from './commandWalk'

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

const LIST_ID = 'command-history'
/** The panel's widest, and its least gap to the window's right edge. */
const MENU_WIDTH = 640
const MENU_MARGIN = 16

/** "Double-click opens a tab and runs <command>", the command edited in place, with the earlier
 *  commands under it while editing. An edit ends once, at the input's blur or at Enter, Esc or a pick. */
export function CommandField({ command, history, active, onSave, onDone }: Props) {
  const [walk, setWalk] = useState<Walk | null>(null) // null: not editing
  const [pending, setPending] = useState<string | null>(null) // a save under way, shown meanwhile
  const [error, setError] = useState<string | null>(null)
  const [menuWidth, setMenuWidth] = useState(MENU_WIDTH)
  const boxRef = useRef<HTMLSpanElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // Read by blur and the tab-hidden effect, which can run before a re-render.
  const walkRef = useRef(walk)
  const leaveRef = useRef<Leave>({ kind: 'save' })

  const shown = walk ? shownText(walk) : pending ?? command ?? ''
  const listed = walk !== null && walk.history.length > 0

  const begin = (next: Walk | null) => {
    walkRef.current = next
    setWalk(next)
  }

  const save = (next: string | null) => {
    if (next === null) return
    setPending(next)
    // Only this save's own `pending` is cleared: a later one may have replaced it.
    const settle = () => setPending((p) => (p === next ? null : p))
    onSave(next).then(settle, (err: unknown) => {
      settle()
      setError(errorText(err))
    })
  }

  /** Ends the edit, once: saves what the field shows, a picked entry, or nothing (Esc). */
  const finish = () => {
    const current = walkRef.current
    if (!current || command === null) return
    const leave = leaveRef.current
    leaveRef.current = { kind: 'save' }
    begin(null)
    save(toSave(current, leave, command))
  }

  const leaveWith = (leave: Leave) => {
    leaveRef.current = leave
    onDone() // moves the keyboard, which blurs the input and ends the edit
    inputRef.current?.blur()
    finish() // ends it here when no blur came (a page without focus gets none)
  }

  // The Projects tab hidden mid-edit: save, whether or not Chromium blurs a hidden input.
  useEffect(() => {
    if (!active) finish()
  }, [active])

  const onFocus = () => {
    if (walkRef.current || command === null) return // back from another app: carry on
    setError(null)
    leaveRef.current = { kind: 'save' }
    // As wide as the window leaves room for, right of the field (Deck's window can be 800 px wide).
    const left = boxRef.current?.getBoundingClientRect().left ?? 0
    setMenuWidth(Math.min(MENU_WIDTH, window.innerWidth - left - MENU_MARGIN))
    begin(startWalk(pending ?? command, history))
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
        const next = step(walk, e.key === 'ArrowDown' ? 1 : -1)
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
        <span className="command" ref={boxRef}>
          <span className="command-field" title={walk ? undefined : shown} onMouseDown={onFieldMouseDown}>
            <span className="command-prompt" aria-hidden="true">›</span>
            <input ref={inputRef} className="command-input" value={shown} placeholder="…" spellCheck={false}
              autoComplete="off" disabled={command === null} aria-label="Command for new Claude tabs"
              role="combobox" aria-expanded={listed} aria-controls={listed ? LIST_ID : undefined}
              aria-activedescendant={walk && walk.at >= 0 ? `${LIST_ID}-${walk.at}` : undefined}
              onFocus={onFocus} onBlur={onBlur} onKeyDown={onKeyDown}
              onChange={(e) => begin(edit(walkRef.current ?? startWalk(command ?? '', history), e.target.value))} />
            <span className="command-pencil" aria-hidden="true"><PencilIcon /></span>
          </span>
          {walk && (
            // mousedown kept from the input's blur, so a click on an entry or the panel doesn't end the edit first
            <div className="command-menu" style={{ maxWidth: menuWidth }} onMouseDown={(e) => e.preventDefault()}>
              <div className="cmd-title">Earlier commands</div>
              {listed ? (
                <div className="cmd-list" role="listbox" id={LIST_ID} aria-label="Earlier commands">
                  {walk.history.map((c, i) => (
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
                {listed && <span><kbd>↑</kbd><kbd>↓</kbd> earlier commands</span>}
              </div>
            </div>
          )}
        </span>
      </div>
      {error && <p className="projects-command-error">Couldn't save the command: {error}</p>}
    </>
  )
}
