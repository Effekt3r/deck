import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  DEFAULT_COMMAND, FIRST_DEFAULT_COMMAND, HISTORY_SIZE, defaultConfig, expandHome, isPinned, loadConfig, normalizeConfig,
  saveConfig, togglePinned, withHistory,
} from './config'

const dirs: string[] = []
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'deck-cfg-'))
  dirs.push(dir)
  return dir
}
afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

describe('projects config', () => {
  it('expands ~ only at the start', () => {
    expect(expandHome('~', '/Users/f')).toBe('/Users/f')
    expect(expandHome('~/Development', '/Users/f')).toBe(join('/Users/f', 'Development'))
    expect(expandHome('~\\Development', 'C:\\Users\\f')).toBe(join('C:\\Users\\f', 'Development'))
    expect(expandHome('/Volumes/wyobi', '/Users/f')).toBe('/Volumes/wyobi')
    expect(expandHome('a/~/b', '/Users/f')).toBe('a/~/b')
  })
  it('keeps valid fields and defaults the rest', () => {
    expect(normalizeConfig({ command: 'claude', pinned: ['/a', 3], scan: 'nope', depth: 99 }))
      .toEqual({ command: 'claude', commandHistory: [], pinned: ['/a'], scan: defaultConfig().scan, depth: 6 })
    expect(normalizeConfig(null)).toEqual(defaultConfig())
    expect(normalizeConfig({ command: '  ' }).command).toBe(DEFAULT_COMMAND)
  })
  it('creates the file with defaults on first load', async () => {
    const f = join(tmp(), 'projects.json')
    expect(await loadConfig(f)).toEqual(defaultConfig())
    expect(JSON.parse(readFileSync(f, 'utf8'))).toEqual({ ...defaultConfig(), defaultCommand: DEFAULT_COMMAND })
  })
  it('imports the WezTerm prototype config on first load', async () => {
    const d = tmp()
    const proto = join(d, 'wezterm-projects.json')
    writeFileSync(proto, JSON.stringify({ command: 'claude', pinned: ['/Volumes/wyobi/X'], scan: ['/Volumes/wyobi'], depth: 2 }))
    const cfg = await loadConfig(join(d, 'projects.json'), { importFrom: proto })
    expect(cfg).toEqual({ command: 'claude', commandHistory: [], pinned: ['/Volumes/wyobi/X'], scan: ['/Volumes/wyobi'], depth: 2 })
  })
  it('survives a broken file and round-trips saves', async () => {
    const f = join(tmp(), 'projects.json')
    writeFileSync(f, '{ not json')
    expect(await loadConfig(f)).toEqual(defaultConfig())
    expect(readFileSync(f, 'utf8')).toBe('{ not json') // hand edits are left alone
    const saved = await saveConfig(f, { ...defaultConfig(), pinned: ['/x'] })
    expect(await loadConfig(f)).toEqual(saved)
  })
  it('toggles a pin however the pinned path is written', () => {
    const config = { ...defaultConfig(), pinned: ['~/a', '/b'] }
    expect(isPinned(config, join('/h', 'a') + sep, '/h')).toBe(true)
    expect(togglePinned(config, join('/h', 'a'), '/h').pinned).toEqual(['/b'])
    expect(togglePinned(config, '/c', '/h').pinned).toEqual(['~/a', '/b', '/c'])
  })
})

describe('earlier commands', () => {
  const at = (command: string, commandHistory: string[]) => ({ ...defaultConfig(), command, commandHistory })

  it('keeps strings once each, newest first, never the command itself, at most 10', () => {
    expect(normalizeConfig({ command: 'a', commandHistory: ['b', 3, '', ' ', 'a', 'c', 'b'] }).commandHistory).toEqual(['b', 'c'])
    const many = Array.from({ length: HISTORY_SIZE + 4 }, (_, i) => `cmd ${i}`)
    expect(normalizeConfig({ command: 'a', commandHistory: many }).commandHistory).toEqual(many.slice(0, HISTORY_SIZE))
    expect(normalizeConfig({ command: 'a', commandHistory: 'b' }).commandHistory).toEqual([])
  })
  it('compares commands as written', () => {
    expect(normalizeConfig({ command: 'a', commandHistory: ['claude  -c', 'claude -c'] }).commandHistory)
      .toEqual(['claude  -c', 'claude -c'])
  })
  it('puts the replaced command at the top', () => {
    expect(withHistory(at('a', ['b', 'c']), at('d', ['b', 'c'])).commandHistory).toEqual(['a', 'b', 'c'])
  })
  it('swaps in an earlier command', () => {
    expect(withHistory(at('a', ['b', 'c']), at('c', ['b', 'c']))).toMatchObject({ command: 'c', commandHistory: ['a', 'b'] })
  })
  it('leaves the history as given when the command is the same', () => {
    expect(withHistory(at('a', ['b']), at('a', ['c', 'b'])).commandHistory).toEqual(['c', 'b'])
  })
  it('keeps 10 when a change pushes one more', () => {
    const full = Array.from({ length: HISTORY_SIZE }, (_, i) => `cmd ${i}`)
    expect(withHistory(at('a', full), at('z', full)).commandHistory).toEqual(['a', ...full.slice(0, HISTORY_SIZE - 1)])
  })
})

describe('a new default', () => {
  const file = (raw: unknown) => {
    const f = join(tmp(), 'projects.json')
    writeFileSync(f, JSON.stringify(raw))
    return f
  }

  it('moves a 0.6.0 file still at the old default, with the old one on top', async () => {
    const f = file({ command: FIRST_DEFAULT_COMMAND, pinned: ['/x'], scan: ['~/Development'], depth: 2 })
    expect(await loadConfig(f)).toEqual({
      command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND], pinned: ['/x'], scan: ['~/Development'], depth: 2,
    })
    expect(JSON.parse(readFileSync(f, 'utf8')).command).toBe(FIRST_DEFAULT_COMMAND) // the file catches up at the next save
  })
  it('keeps the old default once it was picked back', async () => {
    const f = file({ command: FIRST_DEFAULT_COMMAND, commandHistory: [DEFAULT_COMMAND], defaultCommand: DEFAULT_COMMAND })
    expect((await loadConfig(f)).command).toBe(FIRST_DEFAULT_COMMAND)
  })
  it('keeps a changed command', async () => {
    expect((await loadConfig(file({ command: 'claude --model claude-sonnet-5' }))).command).toBe('claude --model claude-sonnet-5')
  })
  it('moves a command at whatever default its file recorded', async () => {
    const f = file({ command: 'claude --old', commandHistory: ['x'], defaultCommand: 'claude --old' })
    expect(await loadConfig(f)).toMatchObject({ command: DEFAULT_COMMAND, commandHistory: ['claude --old', 'x'] })
  })
  it("moves the prototype's old default on import", async () => {
    const d = tmp()
    const proto = join(d, 'wezterm-projects.json')
    writeFileSync(proto, JSON.stringify({ command: FIRST_DEFAULT_COMMAND, pinned: [], scan: ['/Volumes/wyobi'], depth: 2 }))
    const f = join(d, 'projects.json')
    expect(await loadConfig(f, { importFrom: proto })).toMatchObject({ command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND] })
    expect(JSON.parse(readFileSync(f, 'utf8'))).toMatchObject({ command: DEFAULT_COMMAND, defaultCommand: DEFAULT_COMMAND })
  })
  it('never moves what the renderer sends', () => {
    expect(normalizeConfig({ command: FIRST_DEFAULT_COMMAND }).command).toBe(FIRST_DEFAULT_COMMAND)
  })
  it('records the default with every save, after the history', async () => {
    const f = join(tmp(), 'projects.json')
    await saveConfig(f, { ...defaultConfig(), command: 'claude', commandHistory: ['claude -c'] })
    const want = { command: 'claude', commandHistory: ['claude -c'], defaultCommand: DEFAULT_COMMAND, pinned: [], scan: ['~/Development'], depth: 2 }
    expect(readFileSync(f, 'utf8')).toBe(`${JSON.stringify(want, null, 2)}\n`)
  })
})

describe('what Deck types into a shell', () => {
  it('drops a command or an earlier command with a control character', () => {
    expect(normalizeConfig({ command: 'claude\t--model x' }).command).toBe(DEFAULT_COMMAND)
    expect(normalizeConfig({ command: 'a', commandHistory: ['b\nrm x', 'c\u001b[201~', 'd'] }).commandHistory).toEqual(['d'])
  })
})

describe('a file that does not parse', () => {
  it('is kept as projects.json.broken when a save replaces it', async () => {
    const f = join(tmp(), 'projects.json')
    writeFileSync(f, '{ "command": "claude", oops }')
    await saveConfig(f, defaultConfig())
    expect(readFileSync(`${f}.broken`, 'utf8')).toBe('{ "command": "claude", oops }')
    expect(JSON.parse(readFileSync(f, 'utf8')).command).toBe(DEFAULT_COMMAND)
  })
  it('counts JSON that is not an object as not parsing', async () => {
    const f = join(tmp(), 'projects.json')
    writeFileSync(f, '["~/a"]')
    await saveConfig(f, defaultConfig())
    expect(readFileSync(`${f}.broken`, 'utf8')).toBe('["~/a"]')
  })
  it('leaves no copy of a good file', async () => {
    const f = join(tmp(), 'projects.json')
    await saveConfig(f, defaultConfig())
    await saveConfig(f, { ...defaultConfig(), command: 'claude' })
    expect(existsSync(`${f}.broken`)).toBe(false)
  })
})
