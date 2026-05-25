# Electron 视频播放器

基于 Electron + HTML5 原生技术栈开发的跨平台桌面视频播放器，支持 SRT 字幕精准同步与单句字幕进退跳转功能。

## 功能特性

### 基础视频播放
- 支持拖拽或选择本地视频文件（MP4、MKV、MOV、AVI、FLV、WMV）
- 播放/暂停、进度拖拽、音量控制
- 播放倍速调节（0.5x - 2.0x）
- 全屏切换、视频循环播放
- 画面比例调节（原始/16:9/4:3/窗口填充）
- 亮度/对比度/饱和度调节

### 多格式字幕支持
- 支持 SRT、WebVTT、ASS/SSA、LRC 等多种字幕格式
- 自动扫描同目录同名字幕文件
- 手动加载/卸载字幕
- 字幕显示/隐藏
- 字幕样式自定义（字体、颜色、大小、阴影、背景）
- **字幕独立调速**（0.5x - 2.0x）
- 字幕时间偏移微调（±5秒）

### 核心特色：单句字幕进退跳转
- 「字幕倒退一句」- 精准跳转到上一句字幕
- 「字幕前进一句」- 精准跳转到下一句字幕
- 跳转后保持原有播放状态

### 界面与主题
- 深色/浅色双模式一键切换
- 窗口置顶功能
- 右键快捷菜单
- 控制栏自动隐藏

### 快捷键
| 快捷键 | 功能 |
|--------|------|
| 空格 | 播放/暂停 |
| ← | 字幕倒退一句 |
| → | 字幕前进一句 |
| ↑/↓ | 音量调节 |
| F | 全屏切换 |
| M | 静音 |

## 运行项目

```bash
# 安装依赖
npm install

# 运行开发模式
npm start

# 打包 macOS 应用
npm run build:mac

# 打包 Windows 应用
npm run build:win

# 打包 Linux 应用
npm run build:linux
```

## 构建产物

macOS: `dist/VideoPlayer-1.0.0-arm64.dmg`
Windows: `dist/VideoPlayer-1.0.0.exe`
Linux: `dist/VideoPlayer-1.0.0.AppImage`

## 技术栈

- Electron 28
- 原生 HTML5/CSS3/JavaScript
- electron-builder

## 项目结构

```
videoPlayer/
├── main.js           # Electron 主进程
├── preload.js        # 预加载脚本
├── index.html        # 主界面
├── css/
│   ├── main.css      # 深色主题样式
│   └── light-theme.css
├── js/
│   ├── app.js              # 主应用控制器
│   ├── video-player.js     # 视频播放模块
│   ├── subtitle-parser.js  # SRT字幕解析
│   ├── subtitle-sync.js    # 字幕同步调校
│   ├── subtitle-nav.js     # 字幕导航
│   ├── theme-manager.js     # 主题管理
│   └── shortcut-manager.js # 快捷键
└── package.json
```
