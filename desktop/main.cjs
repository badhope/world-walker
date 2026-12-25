/**
 * StarBridge（星桥）Windows 桌面客户端主进程。
 *
 * 客户端加载线上站点 https://starbridge.badhope.top ，前端更新后无需重新安装；
 * 站内导航与 GitHub / Gitee OAuth 登录留在窗口内，外部仓库链接交给系统默认浏览器。
 */
const { app, BrowserWindow, Menu, nativeTheme, screen, session, shell } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

const SITE_URL = 'https://starbridge.badhope.top/'
const SITE_HOST = 'starbridge.badhope.top'
const APP_NAME = 'StarBridge'
const APP_USER_MODEL_ID = 'top.badhope.starbridge'
const OFFLINE_PAGE = path.join(__dirname, 'offline.html')

let mainWindow = null
let authInProgress = false
let showingOffline = false

function isStarbridge(urlString) {
  try {
    const u = new URL(urlString)
    return u.protocol === 'https:' && u.hostname === SITE_HOST
  } catch {
    return false
  }
}

function isAuthHost(urlString) {
  try {
    const u = new URL(urlString)
    if (u.protocol !== 'https:') return false
    return (
      u.hostname === 'github.com' ||
      u.hostname === 'www.github.com' ||
      u.hostname === 'gitee.com' ||
      u.hostname === 'www.gitee.com'
    )
  } catch {
    return false
  }
}

function isOfflinePage(urlString) {
  try {
    const u = new URL(urlString)
    return u.protocol === 'file:' && decodeURIComponent(u.pathname).endsWith('/offline.html')
  } catch {
    return false
  }
}

function openExternal(urlString) {
  let u
  try {
    u = new URL(urlString)
  } catch {
    return
  }
  if (!['http:', 'https:', 'mailto:'].includes(u.protocol)) return
  shell.openExternal(u.toString()).catch(() => {})
}

function trackAuthState(urlString) {
  try {
    const u = new URL(urlString)
    if (u.protocol === 'https:' && u.hostname === SITE_HOST) {
      authInProgress = u.pathname.startsWith('/oauth/')
    }
  } catch {
    // 忽略无法解析的地址
  }
}

function loadOfflinePage() {
  if (!mainWindow || mainWindow.isDestroyed() || showingOffline) return
  showingOffline = true
  mainWindow.webContents.loadFile(OFFLINE_PAGE).catch(() => {})
}

function stateFile() {
  return path.join(app.getPath('userData'), 'window-state.json')
}

function readWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), 'utf8'))
    const state = {
      width: Number(raw.width) || 1320,
      height: Number(raw.height) || 860,
      x: Number.isFinite(raw.x) ? raw.x : undefined,
      y: Number.isFinite(raw.y) ? raw.y : undefined,
    }
    state.width = Math.max(960, Math.min(state.width, 3840))
    state.height = Math.max(640, Math.min(state.height, 2160))
    if (Number.isFinite(state.x) && Number.isFinite(state.y)) {
      const visible = screen.getAllDisplays().some((display) => {
        const area = display.workArea
        return (
          state.x < area.x + area.width - 80 &&
          state.x + state.width > area.x + 80 &&
          state.y < area.y + area.height - 80 &&
          state.y + state.height > area.y + 80
        )
      })
      if (!visible) {
        state.x = undefined
        state.y = undefined
      }
    }
    return state
  } catch {
    return {}
  }
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  try {
    const bounds = mainWindow.getBounds()
    fs.mkdirSync(app.getPath('userData'), { recursive: true })
    fs.writeFileSync(stateFile(), JSON.stringify(bounds), 'utf8')
  } catch {
    // 窗口状态写失败不影响使用
  }
}

function buildContextMenu(win, params) {
  const template = []
  if (params.isEditable) {
    template.push(
      { role: 'cut', label: '剪切' },
      { role: 'copy', label: '复制' },
      { role: 'paste', label: '粘贴' },
      { type: 'separator' },
      { role: 'selectAll', label: '全选' },
    )
  } else if (params.selectionText) {
    template.push({ role: 'copy', label: '复制' })
  }
  if (params.linkURL && !isStarbridge(params.linkURL)) {
    if (template.length) template.push({ type: 'separator' })
    template.push({
      label: '在浏览器中打开链接',
      click: () => openExternal(params.linkURL),
    })
  }
  if (template.length) template.push({ type: 'separator' })
  const history = win.webContents.navigationHistory
  template.push(
    {
      label: '后退',
      enabled: Boolean(history && history.canGoBack()),
      click: () => history && history.canGoBack() && history.goBack(),
    },
    { label: '刷新', click: () => win.webContents.reload() },
  )
  return Menu.buildFromTemplate(template)
}

function createWindow() {
  const saved = readWindowState()
  const win = new BrowserWindow({
    width: saved.width,
    height: saved.height,
    x: saved.x,
    y: saved.y,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'StarBridge 星桥',
    backgroundColor: '#f3efe5',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  })
  mainWindow = win

  win.once('ready-to-show', () => win.show())
  win.on('close', saveWindowState)
  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null
  })

  // 伪装成普通桌面 Chrome UA，避免 OAuth 页面因 Electron 标识产生额外验证。
  const ua = win.webContents
    .getUserAgent()
    .replace(/\sElectron\/\S+/, '')
    .replace(/\sstarbridge-desktop\/\S+/, '')
  win.webContents.setUserAgent(ua)

  const guardNavigation = (event, url) => {
    if (showingOffline && isOfflinePage(url)) return
    if (isStarbridge(url)) {
      showingOffline = false
      trackAuthState(url)
      return
    }
    if (authInProgress && isAuthHost(url)) return
    event.preventDefault()
    openExternal(url)
  }
  win.webContents.on('will-navigate', guardNavigation)
  win.webContents.on('will-redirect', guardNavigation)

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isStarbridge(url)) {
      win.webContents.loadURL(url)
    } else {
      openExternal(url)
    }
    return { action: 'deny' }
  })

  win.webContents.on('did-start-navigation', (_event, url, _isInPlace, isMainFrame) => {
    if (isMainFrame) trackAuthState(url)
  })

  win.webContents.on('did-finish-load', () => {
    if (isStarbridge(win.webContents.getURL())) showingOffline = false
  })

  win.webContents.on('did-fail-load', (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    // -3 = ERR_ABORTED，重定向/主动取消导航时忽略
    if (!isMainFrame || errorCode === -3) return
    if (validatedURL && isStarbridge(validatedURL)) loadOfflinePage()
  })

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    const key = String(input.key || '').toLowerCase()
    const history = win.webContents.navigationHistory
    if (key === 'f5' || (input.control && key === 'r')) {
      event.preventDefault()
      win.webContents.reload()
      return
    }
    if (input.alt && key === 'left' && history && history.canGoBack()) {
      event.preventDefault()
      history.goBack()
      return
    }
    if (input.alt && key === 'right' && history && history.canGoForward()) {
      event.preventDefault()
      history.goForward()
      return
    }
    if (key === 'f12' && !app.isPackaged) {
      event.preventDefault()
      win.webContents.toggleDevTools()
    }
  })

  win.webContents.on('context-menu', (_event, params) => {
    buildContextMenu(win, params).popup({ window: win })
  })

  win.loadURL(SITE_URL).catch(() => loadOfflinePage())
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    app.setAppUserModelId(APP_USER_MODEL_ID)
    nativeTheme.themeSource = 'light'
    Menu.setApplicationMenu(null)
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
      callback(false)
    })
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('before-quit', saveWindowState)
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}