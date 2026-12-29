import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { IPC } from '@shared/channels'
import { DEFAULT_COMMAND, defaultConfig } from './config'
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
const stored = () => JSON.parse(readFileSync(configFile, 'utf8'))

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'deck-projects-ipc-'))
  configFile = join(dir, 'projects.json')
  registerProjectsIpc({ configFile, home: dir, importFrom: join(dir, 'none.json') })
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))
beforeEach(() => writeFileSync(configFile, JSON.stringify({ ...defaultConfig(), command: 'a', commandHistory: ['b'], pinned: ['/p'] })))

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
})
