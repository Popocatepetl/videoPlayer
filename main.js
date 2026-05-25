const { app, BrowserWindow, ipcMain, dialog, Menu, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const jschardet = require('jschardet');

// Dynamic import for ESM module
let subsrt = null;
async function getSubsrt() {
  if (!subsrt) {
    subsrt = await import('subsrt-ts');
    subsrt = subsrt.default || subsrt;
  }
  return subsrt;
}

// Store window bounds for memory restoration
let windowBounds = {
  width: 1280,
  height: 720,
  x: undefined,
  y: undefined
};

// Load saved window bounds
const boundsFile = path.join(app.getPath('userData'), 'window-bounds.json');
if (fs.existsSync(boundsFile)) {
  try {
    const content = fs.readFileSync(boundsFile, 'utf8').trim();
    if (content) {
      const saved = JSON.parse(content);
      windowBounds = { ...windowBounds, ...saved };
    }
  } catch (e) {
    // Invalid JSON file, delete it to reset
    console.log('Invalid window bounds file, resetting:', e.message);
    try {
      fs.unlinkSync(boundsFile);
    } catch (unlinkErr) {
      // Ignore unlink errors
    }
  }
}

let mainWindow;
let isAlwaysOnTop = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: windowBounds.width,
    height: windowBounds.height,
    x: windowBounds.x,
    y: windowBounds.y,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    },
    backgroundColor: '#1a1a1a',
    show: false,
    frame: false
  });

  mainWindow.loadFile('index.html');

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Save window bounds on close
  mainWindow.on('close', () => {
    const bounds = mainWindow.getBounds();
    fs.writeFileSync(boundsFile, JSON.stringify(bounds));
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Create application menu
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '打开视频',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            mainWindow.webContents.send('menu-open-video');
          }
        },
        {
          label: '加载字幕',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => {
            mainWindow.webContents.send('menu-load-subtitle');
          }
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '播放',
      submenu: [
        {
          label: '播放/暂停',
          accelerator: 'Space',
          click: () => {
            mainWindow.webContents.send('menu-toggle-play');
          }
        },
        {
          label: '全屏',
          accelerator: 'F',
          click: () => {
            mainWindow.webContents.send('menu-toggle-fullscreen');
          }
        },
        { type: 'separator' },
        {
          label: '字幕倒退一句',
          accelerator: 'Left',
          click: () => {
            mainWindow.webContents.send('menu-subtitle-prev');
          }
        },
        {
          label: '字幕前进一句',
          accelerator: 'Right',
          click: () => {
            mainWindow.webContents.send('menu-subtitle-next');
          }
        }
      ]
    },
    {
      label: '视图',
      submenu: [
        {
          label: '切换主题',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            mainWindow.webContents.send('menu-toggle-theme');
          }
        },
        {
          label: '窗口置顶',
          type: 'checkbox',
          checked: false,
          click: (menuItem) => {
            isAlwaysOnTop = menuItem.checked;
            mainWindow.setAlwaysOnTop(isAlwaysOnTop);
            mainWindow.webContents.send('menu-always-on-top', isAlwaysOnTop);
          }
        },
        { type: 'separator' },
        {
          label: '开发者工具',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => {
            mainWindow.webContents.toggleDevTools();
          }
        }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '关于',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: '关于',
              message: 'Electron 视频播放器',
              detail: '版本 1.0.0\n支持 SRT 字幕精准同步与单句字幕进退跳转'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// App ready
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed (except macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('open-video-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择视频文件',
    filters: [
      { name: '视频文件', extensions: ['mp4', 'mkv', 'mov', 'avi', 'flv', 'wmv', 'webm'] },
      { name: '所有文件', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  return result;
});

ipcMain.handle('open-subtitle-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择字幕文件',
    filters: [
      { name: '所有支持的字幕', extensions: ['srt', 'vtt', 'ass', 'ssa', 'lrc'] },
      { name: 'SRT 字幕', extensions: ['srt'] },
      { name: 'WebVTT 字幕', extensions: ['vtt'] },
      { name: 'ASS/SSA 字幕', extensions: ['ass', 'ssa'] },
      { name: 'LRC 歌词', extensions: ['lrc'] },
      { name: '所有文件', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  return result;
});

ipcMain.handle('read-file', async (event, filePath) => {
  try {
    const buffer = fs.readFileSync(filePath);
    const detected = jschardet.detect(buffer);
    const encoding = detected.encoding || 'utf8';
    const normalizedEncoding = encoding.toLowerCase().replace(/^windows-/, 'cp');
    let content = buffer.toString(normalizedEncoding);
    // Remove UTF-8 BOM if present
    if (content.charCodeAt(0) === 0xFEFF) {
      content = content.slice(1);
    }
    return { success: true, content, path: filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('parse-subtitle', async (event, filePath) => {
  try {
    const buffer = fs.readFileSync(filePath);
    const detected = jschardet.detect(buffer);
    const encoding = detected.encoding || 'utf8';
    const normalizedEncoding = encoding.toLowerCase().replace(/^windows-/, 'cp');
    let content = buffer.toString(normalizedEncoding);
    // Remove UTF-8 BOM if present
    if (content.charCodeAt(0) === 0xFEFF) {
      content = content.slice(1);
    }

    const parser = await getSubsrt();

    // Detect format using subsrt-ts
    const detectedFormat = parser.detect(content);

    // Parse using subsrt-ts
    const captions = parser.parse(content);

    // Convert to our internal format
    const subtitles = [];
    for (const cap of captions) {
      if (cap.type === 'caption' && cap.start !== undefined) {
        subtitles.push({
          index: subtitles.length + 1,
          startTime: cap.start / 1000, // subsrt-ts uses milliseconds
          endTime: cap.end / 1000,
          text: cleanSubtitleText(cap.text || '')
        });
      }
    }

    return {
      success: true,
      format: detectedFormat,
      subtitles,
      path: filePath
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Clean subtitle text (shared utility for parse-subtitle)
// Handles malformed ASS tags like {\fad(1000,1000)} where } appears inside the tag
function cleanSubtitleText(text) {
  return text
    .replace(/\{[^}]*\}/g, '')  // Remove normal {\...} overrides
    .replace(/\\N/g, '\n')       // Convert \N to newline
    .replace(/\\n/g, '\n')       // Convert \n to newline
    .replace(/\\h/g, ' ')        // Convert \h to space
    .replace(/\r/g, '')          // Remove carriage returns
    .trim();
}

ipcMain.handle('check-file-exists', async (event, filePath) => {
  return fs.existsSync(filePath);
});

ipcMain.handle('get-file-dir', async (event, filePath) => {
  return path.dirname(filePath);
});

ipcMain.handle('set-always-on-top', async (event, value) => {
  isAlwaysOnTop = value;
  mainWindow.setAlwaysOnTop(value);
  return value;
});

ipcMain.handle('get-always-on-top', async () => {
  return isAlwaysOnTop;
});

ipcMain.handle('toggle-fullscreen', async () => {
  const isFullScreen = mainWindow.isFullScreen();
  mainWindow.setFullScreen(!isFullScreen);
  return !isFullScreen;
});

ipcMain.handle('is-fullscreen', async () => {
  return mainWindow.isFullScreen();
});

ipcMain.handle('minimize-window', async () => {
  mainWindow.minimize();
});

ipcMain.handle('maximize-window', async () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.handle('close-window', async () => {
  mainWindow.close();
});
