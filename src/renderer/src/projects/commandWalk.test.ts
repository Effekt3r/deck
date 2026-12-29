import { describe, expect, it } from 'vitest'
import { edit, shownText, startWalk, step, toSave } from './commandWalk'

const history = ['claude --model a', 'claude --model b']
const typed = edit(startWalk('claude --model c', history), 'claude --mod')

describe('the command field', () => {
  it('starts on the command, with the list as it is', () => {
    expect(startWalk('claude --model c', history)).toEqual({ from: 'claude --model c', history, typed: 'claude --model c', at: -1 })
  })
  it('↓ walks from what was typed through the earlier commands, and stops at the oldest', () => {
    const one = step(typed, 1)
    expect(shownText(one)).toBe('claude --model a')
    const two = step(one, 1)
    expect(shownText(two)).toBe('claude --model b')
    expect(step(two, 1)).toBe(two)
  })
  it('↑ from the newest brings back what was typed, and stops there', () => {
    const back = step(step(typed, 1), -1)
    expect(shownText(back)).toBe('claude --mod')
    expect(step(back, -1)).toBe(back)
  })
  it('does nothing without earlier commands', () => {
    const empty = startWalk('claude', [])
    expect(step(empty, 1)).toBe(empty)
  })
  it('typing after a step starts from the command shown', () => {
    const walked = step(typed, 1)
    expect(edit(walked, `${shownText(walked)} -c`)).toMatchObject({ typed: 'claude --model a -c', at: -1, from: 'claude --model c' })
  })
})

describe('what leaving the field saves', () => {
  const save = { kind: 'save' } as const
  it("saves the field's text, trimmed", () => {
    expect(toSave(edit(startWalk('a', []), '  b '), save, 'a')).toBe('b')
    expect(toSave(step(startWalk('a', ['b']), 1), save, 'a')).toBe('b')
  })
  it('saves nothing for Esc, a blank field, or the command itself', () => {
    expect(toSave(edit(startWalk('a', []), 'b'), { kind: 'cancel' }, 'a')).toBeNull()
    expect(toSave(edit(startWalk('a', []), '   '), save, 'a')).toBeNull()
    expect(toSave(edit(startWalk('a', []), 'b'), save, 'b')).toBeNull()
  })
  it("saves nothing when the field is as the edit found it, even if the command changed meanwhile", () => {
    expect(toSave(startWalk('a', []), save, 'z')).toBeNull()
    expect(toSave(edit(startWalk('a', []), ' a '), save, 'z')).toBeNull()
  })
  it('saves a picked entry unless it is already the command', () => {
    expect(toSave(startWalk('a', ['b']), { kind: 'pick', command: 'b' }, 'a')).toBe('b')
    expect(toSave(startWalk('a', ['b']), { kind: 'pick', command: 'b' }, 'b')).toBeNull()
  })
})
