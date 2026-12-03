import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { app, BrowserWindow, dialog, Menu, shell, ipcMain } = require('electron')
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const HOST = '127.0.0.1'
const DEFAULT_WORKSPACE = process.cwd()
const settingsFile = () => path.join(app.getPath('userData'), 'desktop-settings.json')
let mainWindow
let viteProcess
let workspacePath
let serverPort
let stopping = false
const validWorkspace = (folder) => Boolean(folder) && existsSync(path.join(folder, 'package.json')) && existsSync(path.join(folder, 'vite.config.js'))
const baseUrl = () => 'http://' + HOST + ':' + serverPort
function readSettings() { try { return JSON.parse(readFileSync(settingsFile(), 'utf8')) } catch { return {} } }
function saveSettings() { writeFileSync(settingsFile(), JSON.stringify({ workspacePath }, null, 2), 'utf8') }
function sendState() { if (!mainWindow || mainWindow.isDestroyed()) return; mainWindow.webContents.send('desktop:state', { workspacePath, serverPort, url: serverPort ? baseUrl() : null, running: Boolean(viteProcess && !viteProcess.killed) }) }
function freePort() { return new Promise((resolve, reject) => { const server = createServer(); server.once('error', reject); server.listen(0, HOST, () => { const port = server.address().port; server.close(() => resolve(port)) }) }) }
function waitForServer(url, timeout = 30000) { const started = Date.now(); return new Promise((resolve, reject) => { const check = async () => { try { const response = await fetch(url); if (response.ok || response.status < 500) return resolve() } catch {} if (Date.now() - started > timeout) return reject(new Error('Vite server did not start at ' + url)); setTimeout(check, 250) }; check() }) }
function stopVite() { if (!viteProcess) return; const child = viteProcess; viteProcess = undefined; serverPort = undefined; if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true }); else child.kill('SIGTERM'); sendState() }
async function startVite() {
  if (!validWorkspace(workspacePath)) throw new Error('Selected folder is not a valid note project. It must contain package.json and vite.config.js.')
  stopVite(); serverPort = await freePort()
  const viteEntry = path.join(workspacePath, 'node_modules', 'vite', 'bin', 'vite.js')
  if (!existsSync(viteEntry)) throw new Error('This workspace has no Vite dependency. Run npm install in the selected folder first.')
  viteProcess = spawn(process.execPath, [viteEntry, '--host', HOST, '--port', String(serverPort)], { cwd: workspacePath, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', ELECTRON_NO_ATTACH_CONSOLE: '1', BROWSER: 'none' }, windowsHide: true })
  viteProcess.stdout?.on('data', (data) => console.log('[vite] ' + data))
  viteProcess.stderr?.on('data', (data) => console.error('[vite] ' + data))
  viteProcess.once('exit', (code) => { if (viteProcess && !stopping) console.error('Vite exited with code ' + code); if (!stopping) { viteProcess = undefined; serverPort = undefined; sendState() } })
  sendState(); await waitForServer(baseUrl() + '/')
}
async function chooseWorkspace() {
  const result = await dialog.showOpenDialog(mainWindow, { title: 'Choose note workspace', properties: ['openDirectory'] })
  if (result.canceled) return false
  const selected = result.filePaths[0]
  if (!validWorkspace(selected)) { await dialog.showMessageBox(mainWindow, { type: 'error', title: 'Invalid workspace', message: 'The folder must contain package.json and vite.config.js.' }); return false }
  workspacePath = selected; saveSettings(); await startAndLoad(); return true
}
async function startAndLoad() {
  try { await startVite(); await mainWindow.loadURL(baseUrl() + '/') }
  catch (error) { stopVite(); await dialog.showMessageBox(mainWindow, { type: 'error', title: 'Unable to start local server', message: error.message, detail: 'Run npm install in the selected folder and confirm npm run dev works.' }) }
}
function openNotes() { if (serverPort) mainWindow.loadURL(baseUrl() + '/') }
function openEditor() { if (serverPort) mainWindow.loadURL(baseUrl() + '/editor/page/home') }
function openBrowser() { if (serverPort) shell.openExternal(baseUrl() + '/') }
function createMenu() { Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Notes', submenu: [{ label: 'Open notes home', click: openNotes }, { label: 'Open editor', click: openEditor }, { label: 'Open in system browser', click: openBrowser }, { type: 'separator' }, { label: 'Switch workspace', click: () => chooseWorkspace().catch(console.error) }, { label: 'Restart local server', click: () => startAndLoad().catch(console.error) }, { type: 'separator' }, { role: 'quit', label: 'Quit' }] }, { role: 'viewMenu' }, { role: 'windowMenu' }])) }
async function createWindow() {
  mainWindow = new BrowserWindow({ width: 1440, height: 920, minWidth: 960, minHeight: 640, title: 'Game Designers Note', webPreferences: { preload: path.join(app.getAppPath(), 'electron', 'preload.mjs'), contextIsolation: true, nodeIntegration: false } })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('http://' + HOST + ':')) mainWindow.loadURL(url); else shell.openExternal(url); return { action: 'deny' } })
  createMenu(); const settings = readSettings(); workspacePath = validWorkspace(settings.workspacePath) ? settings.workspacePath : DEFAULT_WORKSPACE
  if (validWorkspace(workspacePath)) { saveSettings(); await startAndLoad(); return }
  if (!(await chooseWorkspace())) { await dialog.showMessageBox(mainWindow, { type: 'info', title: 'Workspace required', message: 'Select a folder containing package.json and vite.config.js.' }); app.quit() }
}
ipcMain.handle('desktop:get-state', () => ({ workspacePath, serverPort, url: serverPort ? baseUrl() : null, running: Boolean(viteProcess && !viteProcess.killed) }))
  ipcMain.handle('desktop:open-notes', () => openNotes())
  ipcMain.handle('desktop:open-editor', () => openEditor())
  ipcMain.handle('desktop:open-browser', () => openBrowser())
  ipcMain.handle('desktop:choose-workspace', () => chooseWorkspace())
  ipcMain.handle('desktop:restart-server', () => startAndLoad())

app.whenReady().then(createWindow)
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
app.on('before-quit', () => { stopping = true; stopVite() })
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
