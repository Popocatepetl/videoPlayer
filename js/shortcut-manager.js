/**
 * Shortcut Manager Module
 * Handles keyboard shortcuts for video player
 */
class ShortcutManager {
  constructor() {
    this.shortcuts = new Map();
    this.enabled = true;

    this.init();
  }

  init() {
    this.registerShortcuts();
    this.bindEvents();

    // Register with Electron if available
    this.registerElectronShortcuts();
  }

  registerShortcuts() {
    // Key: shortcut string, Value: handler function
    this.shortcuts.set('Space', () => this.handleSpace());
    this.shortcuts.set('ArrowLeft', () => this.handleArrowLeft());
    this.shortcuts.set('ArrowRight', () => this.handleArrowRight());
    this.shortcuts.set('ArrowUp', () => this.handleArrowUp());
    this.shortcuts.set('ArrowDown', () => this.handleArrowDown());
    this.shortcuts.set('KeyF', () => this.handleKeyF());
    this.shortcuts.set('KeyM', () => this.handleKeyM());
    this.shortcuts.set('KeyL', () => this.handleKeyL());
    this.shortcuts.set('Escape', () => this.handleEscape());
    this.shortcuts.set('Enter', () => this.handleEnter());
  }

  bindEvents() {
    document.addEventListener('keydown', (e) => {
      if (!this.enabled) return;

      // Don't handle shortcuts when typing in input fields
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }

      // Don't handle if context menu is open
      if (window.videoPlayerApp && window.videoPlayerApp.contextMenuVisible) {
        return;
      }

      // Don't handle if modal is open (except Escape)
      if (window.videoPlayerApp && window.videoPlayerApp.modalVisible && e.code !== 'Escape') {
        return;
      }

      const handler = this.shortcuts.get(e.code);
      if (handler) {
        e.preventDefault();
        handler();
      }
    });
  }

  registerElectronShortcuts() {
    // Handle menu-triggered shortcuts from main process
    if (window.electronAPI) {
      window.electronAPI.onMenuTogglePlay(() => {
        if (window.videoPlayer) {
          window.videoPlayer.togglePlay();
        }
      });

      window.electronAPI.onMenuSubtitlePrev(() => {
        if (window.subtitleNav) {
          window.subtitleNav.prevSubtitle();
        }
      });

      window.electronAPI.onMenuSubtitleNext(() => {
        if (window.subtitleNav) {
          window.subtitleNav.nextSubtitle();
        }
      });

      window.electronAPI.onMenuToggleFullscreen(() => {
        if (window.videoPlayer) {
          window.videoPlayer.toggleFullscreen();
        }
      });

      window.electronAPI.onMenuOpenVideo(() => {
        if (window.videoPlayer) {
          window.videoPlayer.openVideoDialog();
        }
      });

      window.electronAPI.onMenuLoadSubtitle(() => {
        if (window.subtitleParser) {
          window.subtitleParser.openSubtitleDialog();
        }
      });
    }
  }

  handleSpace() {
    if (window.videoPlayer) {
      window.videoPlayer.togglePlay();
    }
  }

  handleArrowLeft() {
    if (window.subtitleNav && window.subtitleNav.isEnabled) {
      window.subtitleNav.prevSubtitle();
    } else {
      // Fallback: seek backward 5 seconds
      if (window.videoPlayer) {
        const newTime = Math.max(0, window.videoPlayer.getCurrentTime() - 5);
        window.videoPlayer.setCurrentTime(newTime);
      }
    }
  }

  handleArrowRight() {
    if (window.subtitleNav && window.subtitleNav.isEnabled) {
      window.subtitleNav.nextSubtitle();
    } else {
      // Fallback: seek forward 5 seconds
      if (window.videoPlayer) {
        const newTime = Math.min(window.videoPlayer.getDuration(), window.videoPlayer.getCurrentTime() + 5);
        window.videoPlayer.setCurrentTime(newTime);
      }
    }
  }

  handleArrowUp() {
    if (window.videoPlayer) {
      const newVolume = Math.min(1, window.videoPlayer.video.volume + 0.05);
      window.videoPlayer.setVolume(newVolume);
      window.videoPlayerApp.showToast(`音量: ${Math.round(newVolume * 100)}%`, 'info');
    }
  }

  handleArrowDown() {
    if (window.videoPlayer) {
      const newVolume = Math.max(0, window.videoPlayer.video.volume - 0.05);
      window.videoPlayer.setVolume(newVolume);
      window.videoPlayerApp.showToast(`音量: ${Math.round(newVolume * 100)}%`, 'info');
    }
  }

  handleKeyF() {
    if (window.videoPlayer) {
      window.videoPlayer.toggleFullscreen();
    }
  }

  handleKeyM() {
    if (window.videoPlayer) {
      window.videoPlayer.toggleMute();
      const muted = window.videoPlayer.video.muted;
      window.videoPlayerApp.showToast(muted ? '已静音' : '已取消静音', 'info');
    }
  }

  handleKeyL() {
    if (window.subtitleList) {
      window.subtitleList.toggle();
    }
  }

  handleEscape() {
    // Close any open menus or modals
    const speedMenu = document.getElementById('speedMenu');
    const aspectMenu = document.getElementById('aspectMenu');
    const subtitleModal = document.getElementById('subtitleSettingsModal');
    const contextMenu = document.getElementById('contextMenu');

    if (speedMenu) speedMenu.classList.remove('visible');
    if (aspectMenu) aspectMenu.classList.remove('visible');
    if (subtitleModal) subtitleModal.classList.remove('visible');
    if (contextMenu) contextMenu.classList.remove('visible');

    // Close subtitle list if open
    if (window.subtitleList) {
      window.subtitleList.hide();
    }

    // Exit fullscreen if in fullscreen
    if (window.electronAPI) {
      window.electronAPI.isFullscreen().then(isFullScreen => {
        if (isFullScreen) {
          window.electronAPI.toggleFullscreen();
        }
      });
    }
  }

  handleEnter() {
    // Double enter for fullscreen on center play button
    if (window.videoPlayer) {
      window.videoPlayer.togglePlay();
    }
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  /**
   * Register custom shortcut
   * @param {string} code - KeyboardEvent.code
   * @param {Function} handler - Handler function
   */
  registerShortcut(code, handler) {
    this.shortcuts.set(code, handler);
  }

  /**
   * Unregister shortcut
   * @param {string} code - KeyboardEvent.code
   */
  unregisterShortcut(code) {
    this.shortcuts.delete(code);
  }
}

// Export for global access
window.ShortcutManager = ShortcutManager;
