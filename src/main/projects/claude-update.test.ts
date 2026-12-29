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
