import { BrowserWindow, Menu, clipboard, ipcMain, shell } from 'electron'
import { IPC } from '@shared/channels'
import type { ProjectAction } from '@shared/types'
import { claudeCommand, readUpdatedFor, recordUpdatedFor } from './claude-update'
import { DEFAULT_MODEL, isCommand, isPinned, loadConfig, normalizeConfig, saveConfig, togglePinned, withHistory } from './config'
import { scanProjects } from './scan'
import { projectStatus } from './status'

function folderArg(p: unknown): string {
  if (typeof p !== 'string' || !p) throw new TypeError('expected a folder path')
  return p
}

/** The message reaches the user as "Couldn't save …: <message>". */
function commandArg(c: unknown): string {
  if (typeof c !== 'string' || !c.trim()) throw new TypeError('expected a command')
  if (!isCommand(c)) throw new Error("a command can't hold control characters, such as a tab")
  return c
}

export function registerProjectsIpc(deps: { configFile: string; updateFile: string; home: string; importFrom: string }): void {
  const { configFile, updateFile, home, importFrom } = deps

  // One config read or write at a time, so two quick pin toggles can't save over each other.
  let queue: Promise<unknown> = Promise.resolve()
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const result = queue.then(fn)
    queue = result.catch(() => undefined)
    return result
  }
  const load = () => loadConfig(configFile, { importFrom })
  const togglePin = (path: string) => serial(async () => saveConfig(configFile, togglePinned(await load(), path, home)))

  ipcMain.handle(IPC.projectsList, async () => scanProjects(await serial(load), home))
  ipcMain.handle(IPC.projectsStatus, (_e, paths: unknown) =>
    projectStatus(Array.isArray(paths) ? paths.filter((p): p is string => typeof p === 'string') : []),
  )
  ipcMain.handle(IPC.projectsGetConfig, () => serial(load))
  // Both keep the command they replace at the top of the earlier commands.
  ipcMain.handle(IPC.projectsSetConfig, (_e, config: unknown) => {
    // A blank command means Deck's default (normalizeConfig); one with a control character is refused.
    const command = typeof config === 'object' && config !== null ? (config as Record<string, unknown>).command : undefined
    if (typeof command === 'string' && command.trim()) commandArg(command)
    return serial(async () => saveConfig(configFile, withHistory(await load(), normalizeConfig(config))))
  })
  // Only the command, so a stale copy of the rest in the renderer can't undo a pin made meanwhile.
  ipcMain.handle(IPC.projectsSetCommand, (_e, command: unknown) => {
    const next = commandArg(command)
    return serial(async () => {
      const prev = await load()
      return saveConfig(configFile, withHistory(prev, { ...prev, command: next }))
    })
  })
  // What a Claude tab types: `claude update; ` first, once per default model (claude-update.ts). A record
  // that can't be written only means the next tab updates again.
  ipcMain.handle(IPC.projectsClaudeCommand, () =>
    serial(async () => {
      const { text, update } = claudeCommand((await load()).command, await readUpdatedFor(updateFile))
      if (update) await recordUpdatedFor(updateFile, DEFAULT_MODEL).catch((err) => console.warn('projects: claude-update.json', err))
      return text
    }),
  )
  ipcMain.handle(IPC.projectsTogglePin, (_e, path: unknown) => togglePin(folderArg(path)))

  ipcMain.handle(IPC.projectsContextMenu, async (event, arg: unknown): Promise<ProjectAction | null> => {
    const path = folderArg(arg)
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return null
    const pinned = isPinned(await serial(load), path, home)
    return new Promise((resolve) => {
      let saving: Promise<unknown> = Promise.resolve()
      const menu = Menu.buildFromTemplate([
        { label: 'Open with Claude', click: () => resolve('claude') },
        { label: 'Open shell only', click: () => resolve('shell') },
        { type: 'separator' },
        {
          label: pinned ? 'Unpin' : 'Pin',
          click: () => {
            saving = togglePin(path).catch((err) => console.error('projects: pin failed', err))
          },
        },
        {
          label: process.platform === 'win32' ? 'Show in Explorer' : 'Reveal in Finder',
          click: () => shell.showItemInFolder(path),
        },
        { label: 'Copy path', click: () => clipboard.writeText(path) },
      ])
      // Electron runs the chosen item's click before this callback. Resolve only once a pin is
      // saved, so the refresh the renderer does next already sees it.
      menu.popup({ window: win, callback: () => void saving.then(() => resolve(null)) })
    })
  })
}
