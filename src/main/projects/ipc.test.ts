import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC } from '@shared/channels'
import { DEFAULT_COMMAND, DEFAULT_MODEL, FIRST_DEFAULT_COMMAND, defaultConfig } from './config'
import { registerProjectsIpc } from './ipc'

const ipc = vi.hoisted(() => ({ handlers: new Map<string, (...args: unknown[]) => unknown>() }))
vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, fn: (...args: unknown[]) => unknown) => ipc.handlers.set(channel, fn) },
  BrowserWindow: {},
  Menu: {},
  clipboard: {},
  shell: {},
}))

const invoke = async (channel: string, ...args: unknown[]) => ipc.handlers.get(channel)?.({}, ...args)

let dir = ''
let configFile = ''
let updateFile = ''
const stored = () => JSON.parse(readFileSync(configFile, 'utf8'))

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'deck-projects-ipc-'))
  configFile = join(dir, 'projects.json')
  updateFile = join(dir, 'claude-update.json')
  registerProjectsIpc({ configFile, updateFile, home: dir, importFrom: join(dir, 'none.json') })
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))
beforeEach(() => {
  writeFileSync(configFile, JSON.stringify({ ...defaultConfig(), command: 'a', commandHistory: ['b'], pinned: ['/p'] }))
  rmSync(updateFile, { force: true })
})

describe('projects IPC', () => {
  it('sets the command, keeping the one it replaced and the rest of the config', async () => {
    expect(await invoke(IPC.projectsSetCommand, 'c')).toMatchObject({ command: 'c', commandHistory: ['a', 'b'], pinned: ['/p'] })
    expect(stored()).toMatchObject({ command: 'c', commandHistory: ['a', 'b'], pinned: ['/p'], defaultCommand: DEFAULT_COMMAND })
  })
  it('swaps in an earlier command', async () => {
    expect(await invoke(IPC.projectsSetCommand, 'b')).toMatchObject({ command: 'b', commandHistory: ['a'] })
  })
  it('refuses a blank or missing command', async () => {
    for (const bad of [undefined, 42, '', '   ']) await expect(invoke(IPC.projectsSetCommand, bad)).rejects.toThrow('expected a command')
    expect(stored().command).toBe('a')
  })
  it("keeps Settings' replaced command too", async () => {
    const next = { ...defaultConfig(), command: 'd', commandHistory: ['b'], pinned: ['/p'] }
    expect(await invoke(IPC.projectsSetConfig, next)).toMatchObject({ command: 'd', commandHistory: ['a', 'b'] })
  })
  it('refuses a command with a control character, from the field or from Settings', async () => {
    const tabbed = 'claude\t--model x'
    await expect(invoke(IPC.projectsSetCommand, tabbed)).rejects.toThrow("a command can't hold control characters")
    await expect(invoke(IPC.projectsSetConfig, { ...defaultConfig(), command: tabbed })).rejects.toThrow("a command can't hold control characters")
    expect(stored().command).toBe('a')
  })
  it('moves a 0.6.0 command at the old default once: picked back, it stays', async () => {
    writeFileSync(configFile, JSON.stringify({ command: FIRST_DEFAULT_COMMAND, pinned: [], scan: [], depth: 2 }))
    expect(await invoke(IPC.projectsGetConfig)).toMatchObject({ command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND] })
    await invoke(IPC.projectsSetCommand, FIRST_DEFAULT_COMMAND)
    expect(stored()).toMatchObject({ command: FIRST_DEFAULT_COMMAND, commandHistory: [DEFAULT_COMMAND], defaultCommand: DEFAULT_COMMAND })
    expect(await invoke(IPC.projectsGetConfig)).toMatchObject({ command: FIRST_DEFAULT_COMMAND })
  })
  it('writes the moved command with the next save of any kind, such as a pin', async () => {
    writeFileSync(configFile, JSON.stringify({ command: FIRST_DEFAULT_COMMAND, pinned: [], scan: [], depth: 2 }))
    await invoke(IPC.projectsTogglePin, join(dir, 'x'))
    expect(stored()).toMatchObject({
      command: DEFAULT_COMMAND, commandHistory: [FIRST_DEFAULT_COMMAND], defaultCommand: DEFAULT_COMMAND, pinned: [join(dir, 'x')],
    })
  })
  it('types the update before the default model once, and nothing before another command', async () => {
    expect(await invoke(IPC.projectsClaudeCommand)).toBe('a')
    expect(existsSync(updateFile)).toBe(false)
    writeFileSync(configFile, JSON.stringify(defaultConfig()))
    expect(await invoke(IPC.projectsClaudeCommand)).toBe(`claude update; ${DEFAULT_COMMAND}`)
    expect(JSON.parse(readFileSync(updateFile, 'utf8'))).toMatchObject({ model: DEFAULT_MODEL })
    expect(await invoke(IPC.projectsClaudeCommand)).toBe(DEFAULT_COMMAND)
  })
})
