import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { createClaudeUpdate, isModel, namesModel } from './claude-update'
import { DEFAULT_COMMAND, DEFAULT_MODEL } from './config'

const dirs: string[] = []
const file = () => {
  const dir = mkdtempSync(join(tmpdir(), 'deck-claude-update-'))
  dirs.push(dir)
  return join(dir, 'claude-update.json')
}
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

const UPDATED = `claude update; ${DEFAULT_COMMAND}`

describe('which commands and replies are the default model', () => {
  it("Deck's default command names its default model", () => {
    expect(namesModel(DEFAULT_COMMAND, DEFAULT_MODEL)).toBe(true)
  })
  it('names a model as a word, however the shell gets it', () => {
    for (const command of ['claude --model claude-opus-5-6', 'claude --model=claude-opus-5-6 -c', 'claude --model "claude-opus-5-6"',
      "claude --model='claude-opus-5-6'", 'claude --model claude-opus-5-6[1m]', 'claude --model claude-opus-5-6; echo x',
      'claude --model claude-opus-5-6-20261221']) {
      expect(namesModel(command, 'claude-opus-5-6')).toBe(true)
    }
    for (const command of ['claude --model claude-opus-5-6-preview', 'claude --model xclaude-opus-5-6', 'claude --model claude-opus-5-5']) {
      expect(namesModel(command, 'claude-opus-5-6')).toBe(false)
    }
  })
  it("takes a dated snapshot for the model, and nothing else", () => {
    expect(isModel('claude-opus-5-6', 'claude-opus-5-6')).toBe(true)
    expect(isModel('claude-opus-5-6-20261221', 'claude-opus-5-6')).toBe(true)
    for (const other of ['', '<synthetic>', 'claude-opus-5-5', 'claude-opus-5-6-preview']) expect(isModel(other, 'claude-opus-5-6')).toBe(false)
  })
})

describe('the Claude Code update', () => {
  it('goes first once per start, and only for the default model', async () => {
    const update = createClaudeUpdate(file())
    expect(await update.command('claude --model claude-opus-5-5')).toBe('claude --model claude-opus-5-5')
    expect(await update.command('claude')).toBe('claude')
    expect(await update.command(DEFAULT_COMMAND)).toBe(UPDATED)
    expect(await update.command(DEFAULT_COMMAND)).toBe(DEFAULT_COMMAND) // not twice in one run
  })
  it('stops once the default model has replied, for good', async () => {
    const f = file()
    const update = createClaudeUpdate(f)
    expect(await update.command(DEFAULT_COMMAND)).toBe(UPDATED)
    await update.replied(`${DEFAULT_MODEL}-20261221`)
    expect(JSON.parse(readFileSync(f, 'utf8'))).toMatchObject({ confirmed: DEFAULT_MODEL })
    expect(await createClaudeUpdate(f).command(DEFAULT_COMMAND)).toBe(DEFAULT_COMMAND) // the next start
  })
  it('another model, or a synthetic reply, confirms nothing', async () => {
    const update = createClaudeUpdate(file())
    await update.replied('claude-opus-5-5')
    await update.replied('<synthetic>')
    expect(await update.command(DEFAULT_COMMAND)).toBe(UPDATED)
  })
  it('a reply from the default model counts in the same run', async () => {
    const update = createClaudeUpdate(file())
    await update.replied(DEFAULT_MODEL)
    expect(await update.command(DEFAULT_COMMAND)).toBe(DEFAULT_COMMAND)
  })
  it('updates again at the next start when the model never replied', async () => {
    const f = file()
    expect(await createClaudeUpdate(f).command(DEFAULT_COMMAND)).toBe(UPDATED)
    expect(await createClaudeUpdate(f).command(DEFAULT_COMMAND)).toBe(UPDATED)
  })
  it('counts a broken or older record as unconfirmed', async () => {
    const f = file()
    writeFileSync(f, '{ nope')
    expect(await createClaudeUpdate(f).command(DEFAULT_COMMAND)).toBe(UPDATED)
    writeFileSync(f, JSON.stringify({ confirmed: 'claude-opus-5-5' }))
    expect(await createClaudeUpdate(f).command(DEFAULT_COMMAND)).toBe(UPDATED)
  })
})
