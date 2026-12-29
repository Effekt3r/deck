import { describe, expect, it } from 'vitest'
import { edit, shownText, step, toSave } from './commandField'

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
