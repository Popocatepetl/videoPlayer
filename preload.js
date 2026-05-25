const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Dialog operations
  openVideoDialog: () => ipcRenderer.invoke('open-video-dialog'),
  openSubtitleDialog: () => ipcRenderer.invoke('open-subtitle-dialog'),

  // File operations
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  checkFileExists: (filePath) => ipcRenderer.invoke('check-file-exists', filePath),
  getFileDir: (filePath) => ipcRenderer.invoke('get-file-dir', filePath),

  // Subtitle operations (using subsrt-ts in main process)
  parseSubtitle: (filePath) => ipcRenderer.invoke('parse-subtitle', filePath),

  // Window operations
  setAlwaysOnTop: (value) => ipcRenderer.invoke('set-always-on-top', value),
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  toggleFullscreen: () => ipcRenderer.invoke('toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('is-fullscreen'),
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),

  // Menu event listeners
  onMenuOpenVideo: (callback) => ipcRenderer.on('menu-open-video', callback),
  onMenuLoadSubtitle: (callback) => ipcRenderer.on('menu-load-subtitle', callback),
  onMenuTogglePlay: (callback) => ipcRenderer.on('menu-toggle-play', callback),
  onMenuToggleFullscreen: (callback) => ipcRenderer.on('menu-toggle-fullscreen', callback),
  onMenuSubtitlePrev: (callback) => ipcRenderer.on('menu-subtitle-prev', callback),
  onMenuSubtitleNext: (callback) => ipcRenderer.on('menu-subtitle-next', callback),
  onMenuToggleTheme: (callback) => ipcRenderer.on('menu-toggle-theme', callback),
  onMenuAlwaysOnTop: (callback) => ipcRenderer.on('menu-always-on-top', callback),

  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
