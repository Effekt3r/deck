import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { statSync } from 'node:fs'
import { homedir, release } from 'node:os'
import { join, resolve } from 'node:path'
import { app, type BrowserWindow, clipboard, ipcMain, Menu, session, shell } from 'electron'
import { IPC } from '@shared/channels'
import type { AppInfo, Platform, PtyCreateOptions } from '@shared/types'
import { registerAttention } from './attention'
import { buildMenu } from './menu'
import { registerClaudeIpc } from './claude/ipc'
import { registerPresenceIpc } from './claude/presence-ipc'
import { registerClipboardIpc } from './clipboard/ipc'
import { TempImages } from './clipboard/temp'
import { externalUrl } from './external'
import { registerDeviceIpc } from './devices/ipc'
import { socketDirFor } from './devices/ios/simulator-io'
import { registerGitIpc } from './git/ipc'
import { folderFromArgv } from './open-args'
import { denyMedia } from './permissions'
import { createClaudeUpdate } from './projects/claude-update'
import { registerProjectsIpc } from './projects/ipc'
import { PtyManager } from './pty/manager'
import { installShellIntegration } from './shell/install'
import { shellLaunch } from './shell/launch'
import { registerUsageIpc } from './usage/ipc'
import { claudeSettingsFile } from './usage/settings'
import { createWindow } from './window'

let win: BrowserWindow | null = null
let rendererReady = false
const pendingFolders: string[] = []

function isDir(p: string): boolean {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

function send(channel: string, ...args: unknown[]): void {
  if (win && !win.isDestroyed()) win.webContents.send(channel, ...args)
}

/** Open `folder` in a new shell tab once the renderer is listening. */
function openFolder(folder: string | null): void {
  if (!folder || !isDir(folder)) return
  if (rendererReady) send(IPC.appOpenFolder, folder)
  else pendingFolders.push(folder)
}

/** Deck's iPhone helper (macOS): in the app's resources when packaged, where `npm ci` builds it in a
 *  dev build (scripts/build-iphone-helper.mjs). null off macOS, and without one: a Mac without
 *  Xcode's command line tools builds none, and then shows no iPhones. */
function iphoneHelper(): string | null {
  if (process.platform !== 'darwin') return null
  const path = app.isPackaged ? join(process.resourcesPath, 'iphone-screen') : join(app.getAppPath(), 'native', 'iphone-screen', 'out', 'iphone-screen')
  try {
    return statSync(path).isFile() ? path : null
  } catch {
    return null
  }
}

function hasPwsh(): Promise<boolean> {
  const where = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'where.exe')
  return new Promise((resolve) => execFile(where, ['pwsh'], { windowsHide: true }, (err) => resolve(!err)))
}

async function start(): Promise<void> {
  // Windows runs `git`, `pwsh` and the like from the current folder before PATH, and Explorer's
  // "Open in Deck" may start us in a folder someone downloaded. --open folders are resolved already.
  if (process.platform === 'win32') process.chdir(homedir())
  const userData = app.getPath('userData')
  const integrationDir = await installShellIntegration(join(userData, 'shell-integration'))
  const pwsh = process.platform === 'win32' && (await hasPwsh())

  const ptys = new PtyManager(
    () => shellLaunch({ platform: process.platform, env: process.env, integrationDir, appVersion: app.getVersion(), hasPwsh: pwsh }),
    {
      data: (id, data) => send(IPC.ptyData, id, data),
      exit: (id, code) => send(IPC.ptyExit, id, code),
      process: (id, name) => send(IPC.ptyProcess, id, name),
    },
  )

  // ipcMain.on listeners can't reject like handle() can: a throw there becomes an
  // error dialog, so arguments are checked first (the pty calls guard themselves).
  ipcMain.handle(IPC.ptyCreate, (_e, opts: PtyCreateOptions) =>
    ptys.create({ ...opts, cwd: typeof opts?.cwd === 'string' && isDir(opts.cwd) ? opts.cwd : homedir() }))
  ipcMain.on(IPC.ptyWrite, (_e, id: unknown, data: unknown) => {
    if (typeof id === 'string' && typeof data === 'string') ptys.write(id, data)
  })
  ipcMain.on(IPC.ptyResize, (_e, id: unknown, cols: unknown, rows: unknown) => {
    if (typeof id === 'string' && typeof cols === 'number' && typeof rows === 'number') ptys.resize(id, cols, rows)
  })
  ipcMain.on(IPC.ptyAck, (_e, id: unknown, chars: unknown) => {
    if (typeof id === 'string' && typeof chars === 'number') ptys.ack(id, chars)
  })
  ipcMain.on(IPC.ptyKill, (_e, id: unknown) => {
    if (typeof id === 'string') ptys.kill(id)
  })

  ipcMain.handle(IPC.appInfo, (): AppInfo => ({
    home: homedir(),
    version: app.getVersion(),
    windowsBuild: process.platform === 'win32' ? Number(release().split('.')[2]) || undefined : undefined,
  }))
  ipcMain.on(IPC.appOpenExternal, (_e, url: unknown) => {
    // Web and mail links only, mailto: without its ?headers (see externalUrl).
    const safe = externalUrl(url)
    if (safe) void shell.openExternal(safe)
  })
  ipcMain.on(IPC.appCopyText, (_e, text: unknown) => {
    if (typeof text === 'string') clipboard.writeText(text)
  })
  ipcMain.on(IPC.appReady, () => {
    rendererReady = true
    for (const folder of pendingFolders.splice(0)) send(IPC.appOpenFolder, folder)
  })

  // Claude Code updated for Deck's default model (projects/claude-update.ts): put before a Claude tab's
  // command until a Claude panel sees that model reply.
  const claudeUpdate = createClaudeUpdate(join(userData, 'claude-update.json'))
  registerProjectsIpc({
    configFile: join(userData, 'projects.json'),
    claudeUpdate,
    home: homedir(),
    // First run takes over the WezTerm prototype's dashboard settings.
    importFrom: join(homedir(), '.config', 'wezterm', 'projects.json'),
  })

  registerGitIpc({ targetsFile: join(userData, 'git-targets.json') })
  // Keyed by this instance's userData, not just shared machine temp: a dev build started with its
  // own --user-data-dir must not clear or collide with the installed app's saved clipboard images.
  const clipboardRoot = join(app.getPath('temp'), 'Deck clipboard')
  const instance = createHash('sha1').update(userData).digest('hex').slice(0, 8)
  // Builds before per-instance folders existed saved images directly in clipboardRoot; clean those
  // up too. Never throws, and only removes the files save() writes (clipboard-* and image-*, and
  // their .tmp) and the folder if that empties it, so another instance's subfolder here is left alone.
  new TempImages(clipboardRoot).clear()
  const clip = registerClipboardIpc({
    tempDir: join(clipboardRoot, instance),
    platform: process.platform as Platform,
  })
  // The Claude panel's viewer opens copies of Claude's images from the same temp folder.
  registerClaudeIpc({ saveImage: (bytes, ext) => clip.saveImage(bytes, ext, 'image'), onModel: (model) => claudeUpdate.replied(model) })
  // The tabs' Claude status: Claude Code's presence files, matched to the tabs' shells.
  const presence = registerPresenceIpc({ shells: () => ptys.shells(), platform: process.platform })
  const attention = registerAttention(process.platform)
  const usage = registerUsageIpc({
    dir: join(userData, 'usage'),
    settingsFile: claudeSettingsFile(),
    platform: process.platform as Platform,
  })
  const devices = registerDeviceIpc({
    picksFile: join(userData, 'devices.json'),
    // scrcpy's server: in the app's resources when packaged, the repo's resources/ in a dev build.
    resources: app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'resources'),
    platform: process.platform as Platform,
    home: homedir(),
    env: process.env,
    // Keyed by this instance like the clipboard's folder, so a dev build has its own.
    socketDir: socketDirFor(app.getPath('temp'), instance, process.getuid?.() ?? 0),
    iphoneHelper: iphoneHelper(),
    // Keyed by this instance like the clipboard's folder; startAvd makes it (and falls back without
    // one) at each start, so nothing needs to create it here.
    emulatorLogDir: join(app.getPath('temp'), 'Deck emulators', instance),
    saveImage: (png) => clip.saveImage(png),
  })

  Menu.setApplicationMenu(buildMenu((cmd) => send(IPC.appMenu, cmd)))
  // The camera entitlement is the iPhone helper's: the page never gets the camera.
  denyMedia(session.defaultSession)
  win = createWindow()
  clip.attach(win)
  usage.attach(win)
  devices.attach(win)
  presence.attach(win)
  attention.attach(win)
  // A reload starts a fresh renderer whose tabs know nothing of the old shells.
  win.webContents.on('did-start-loading', () => {
    rendererReady = false
    ptys.killAll()
  })
  win.webContents.on('render-process-gone', () => ptys.killAll())
  win.on('closed', () => {
    ptys.killAll()
    win = null
  })
  app.on('before-quit', () => ptys.killAll())
  app.on('will-quit', () => {
    clip.dispose()
    usage.dispose()
    devices.dispose()
    presence.dispose()
  })
}

// A stray error in the main process is logged, not shown as a modal dialog over
// every open terminal.
process.on('uncaughtException', (err) => console.error('main: uncaught exception', err))
process.on('unhandledRejection', (reason) => console.error('main: unhandled rejection', reason))

// Passed to the running instance as additionalData: the argv it receives can be
// reordered by Chromium, which separates `--open` from its folder.
const launchFolder = folderFromArgv(process.argv)
if (!app.requestSingleInstanceLock({ folder: launchFolder })) {
  app.quit()
} else {
  app.on('second-instance', (_e, argv, workingDirectory, data) => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
    const folder = (data as { folder?: string | null } | null)?.folder ?? folderFromArgv(argv)
    openFolder(folder ? resolve(workingDirectory, folder) : null)
  })
  // macOS: a folder dropped on the Dock icon, or `open -a Deck <folder>`.
  app.on('open-file', (e, path) => {
    e.preventDefault()
    openFolder(path)
  })
  openFolder(launchFolder ? resolve(launchFolder) : null)
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(start)
}
