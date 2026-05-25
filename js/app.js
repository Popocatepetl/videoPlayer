/**
 * Video Player App - Main Application Controller
 * Initializes all modules and manages global state
 */
class VideoPlayerApp {
  constructor() {
    // Global state
    this.currentVideoPath = null;
    this.contextMenuVisible = false;
    this.modalVisible = false;
    this.isAlwaysOnTop = false;

    // DOM Elements
    this.toastContainer = document.getElementById('toastContainer');
    this.contextMenu = document.getElementById('contextMenu');
    this.subtitleSettingsModal = document.getElementById('subtitleSettingsModal');
    this.pinBtn = document.getElementById('pinBtn');

    // Subtitle settings elements
    this.subtitleFontSelect = document.getElementById('subtitleFontSelect');
    this.subtitleFontSizeRange = document.getElementById('subtitleFontSizeRange');
    this.subtitleFontSizeValue = document.getElementById('subtitleFontSizeValue');
    this.subtitleColorPicker = document.getElementById('subtitleColorPicker');
    this.subtitleBoldToggle = document.getElementById('subtitleBoldToggle');
    this.subtitleShadowToggle = document.getElementById('subtitleShadowToggle');
    this.subtitleShadowAlphaRange = document.getElementById('subtitleShadowAlphaRange');
    this.subtitleShadowAlphaValue = document.getElementById('subtitleShadowAlphaValue');
    this.subtitleBgAlphaRange = document.getElementById('subtitleBgAlphaRange');
    this.subtitleBgAlphaValue = document.getElementById('subtitleBgAlphaValue');
    this.subtitleShowToggle = document.getElementById('subtitleShowToggle');

    this.init();
  }

  init() {
    // Initialize modules in order
    this.initModules();

    // Bind global events
    this.bindGlobalEvents();

    // Load saved settings
    this.loadSettings();

    console.log('Video Player App initialized');
  }

  initModules() {
    // Initialize theme manager first
    window.themeManager = new ThemeManager();

    // Initialize video player
    window.videoPlayer = new VideoPlayer();

    // Initialize subtitle modules
    window.subtitleParser = new SubtitleParser();
    window.subtitleSync = new SubtitleSync();
    window.subtitleNav = new SubtitleNav();
    window.subtitleList = new SubtitleList();

    // Initialize playlist manager
    window.playlistManager = new PlaylistManager();

    // Initialize shortcut manager
    window.shortcutManager = new ShortcutManager();
  }

  bindGlobalEvents() {
    // Subtitle settings modal
    this.bindSubtitleSettingsEvents();

    // Context menu
    this.bindContextMenuEvents();

    // Window controls
    this.bindWindowControlEvents();

    // Click outside to close
    document.addEventListener('click', (e) => {
      // Close context menu on outside click
      if (this.contextMenuVisible && !e.target.closest('.context-menu')) {
        this.hideContextMenu();
      }
    });
  }

  bindSubtitleSettingsEvents() {
    const closeBtn = document.getElementById('closeSubtitleSettingsBtn');
    const settingsBtn = document.getElementById('subtitleSettingsBtn');
    const overlay = this.subtitleSettingsModal;

    // Open modal
    settingsBtn.addEventListener('click', () => {
      this.showSubtitleSettings();
    });

    // Close modal
    closeBtn.addEventListener('click', () => {
      this.hideSubtitleSettings();
    });

    // Close on overlay click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.hideSubtitleSettings();
      }
    });

    // Font selection
    this.subtitleFontSelect.addEventListener('change', (e) => {
      this.applySubtitleStyle({ font: e.target.value });
    });

    // Font size
    this.subtitleFontSizeRange.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.subtitleFontSizeValue.textContent = `${value}px`;
      this.applySubtitleStyle({ fontSize: value });
    });

    // Color
    this.subtitleColorPicker.addEventListener('input', (e) => {
      this.applySubtitleStyle({ color: e.target.value });
    });

    // Bold
    this.subtitleBoldToggle.addEventListener('change', (e) => {
      this.applySubtitleStyle({ bold: e.target.checked });
    });

    // Shadow
    this.subtitleShadowToggle.addEventListener('change', (e) => {
      this.applySubtitleStyle({ shadow: e.target.checked });
    });

    // Shadow alpha
    this.subtitleShadowAlphaRange.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.subtitleShadowAlphaValue.textContent = `${value}%`;
      this.applySubtitleStyle({ shadowAlpha: value });
    });

    // Background alpha
    this.subtitleBgAlphaRange.addEventListener('input', (e) => {
      const value = parseInt(e.target.value);
      this.subtitleBgAlphaValue.textContent = `${value}%`;
      this.applySubtitleStyle({ bgAlpha: value });
    });

    // Show toggle
    this.subtitleShowToggle.addEventListener('change', (e) => {
      if (window.subtitleParser) {
        window.subtitleParser.isVisible = e.target.checked;
        window.subtitleParser.updateVisibility();
      }
    });
  }

  bindContextMenuEvents() {
    const menu = this.contextMenu;

    // Prevent default context menu
    document.addEventListener('contextmenu', (e) => {
      // Only show custom menu in video container area
      if (e.target.closest('.video-container') || e.target.closest('.main-content')) {
        e.preventDefault();
        this.showContextMenu(e.clientX, e.clientY);
      }
    });

    // Handle menu item clicks
    menu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        this.handleContextMenuAction(action);
        this.hideContextMenu();
      });
    });
  }

  bindWindowControlEvents() {
    // Pin button
    this.pinBtn.addEventListener('click', () => {
      this.toggleAlwaysOnTop();
    });

    // Listen for menu always on top
    if (window.electronAPI) {
      window.electronAPI.onMenuAlwaysOnTop((event, value) => {
        this.isAlwaysOnTop = value;
        this.updatePinButton();
      });
    }
  }

  handleContextMenuAction(action) {
    switch (action) {
      case 'openVideo':
        if (window.videoPlayer) {
          window.videoPlayer.openVideoDialog();
        }
        break;
      case 'loadSubtitle':
        if (window.subtitleParser) {
          window.subtitleParser.openSubtitleDialog();
        }
        break;
      case 'toggleSubtitle':
        if (window.subtitleParser) {
          window.subtitleParser.toggleVisibility();
        }
        break;
      case 'toggleFullscreen':
        if (window.videoPlayer) {
          window.videoPlayer.toggleFullscreen();
        }
        break;
      case 'togglePin':
        this.toggleAlwaysOnTop();
        break;
      case 'toggleTheme':
        if (window.themeManager) {
          window.themeManager.toggleTheme();
        }
        break;
    }
  }

  showContextMenu(x, y) {
    const menu = this.contextMenu;
    const menuWidth = 180;
    const menuHeight = menu.offsetHeight || 200;

    // Adjust position if menu would go off screen
    const adjustedX = x + menuWidth > window.innerWidth ? x - menuWidth : x;
    const adjustedY = y + menuHeight > window.innerHeight ? y - menuHeight : y;

    menu.style.left = `${adjustedX}px`;
    menu.style.top = `${adjustedY}px`;
    menu.classList.add('visible');
    this.contextMenuVisible = true;
  }

  hideContextMenu() {
    this.contextMenu.classList.remove('visible');
    this.contextMenuVisible = false;
  }

  showSubtitleSettings() {
    this.subtitleSettingsModal.classList.add('visible');
    this.modalVisible = true;
  }

  hideSubtitleSettings() {
    this.subtitleSettingsModal.classList.remove('visible');
    this.modalVisible = false;
    this.saveSettings();
  }

  applySubtitleStyle(style) {
    if (window.subtitleParser) {
      window.subtitleParser.applyStyle(style);
    }
  }

  async toggleAlwaysOnTop() {
    this.isAlwaysOnTop = !this.isAlwaysOnTop;

    if (window.electronAPI) {
      await window.electronAPI.setAlwaysOnTop(this.isAlwaysOnTop);
    }

    this.updatePinButton();
    this.showToast(this.isAlwaysOnTop ? '窗口已置顶' : '已取消置顶', 'info');
  }

  updatePinButton() {
    if (this.isAlwaysOnTop) {
      this.pinBtn.classList.add('active');
    } else {
      this.pinBtn.classList.remove('active');
    }
  }

  /**
   * Show toast notification
   * @param {string} message - Toast message
   * @param {string} type - Toast type: 'info', 'success', 'warning', 'error'
   * @param {number} duration - Display duration in ms
   */
  showToast(message, type = 'info', duration = 2500) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    this.toastContainer.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Remove after duration
    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, duration);
  }

  loadSettings() {
    try {
      const settings = JSON.parse(localStorage.getItem('video-player-settings') || '{}');

      // Subtitle settings
      if (settings.subtitleStyle) {
        const style = settings.subtitleStyle;
        if (style.font) this.subtitleFontSelect.value = style.font;
        if (style.fontSize) {
          this.subtitleFontSizeRange.value = style.fontSize;
          this.subtitleFontSizeValue.textContent = `${style.fontSize}px`;
        }
        if (style.color) this.subtitleColorPicker.value = style.color;
        if (style.bold !== undefined) this.subtitleBoldToggle.checked = style.bold;
        if (style.shadow !== undefined) this.subtitleShadowToggle.checked = style.shadow;
        if (style.shadowAlpha !== undefined) {
          this.subtitleShadowAlphaRange.value = style.shadowAlpha;
          this.subtitleShadowAlphaValue.textContent = `${style.shadowAlpha}%`;
        }
        if (style.bgAlpha !== undefined) {
          this.subtitleBgAlphaRange.value = style.bgAlpha;
          this.subtitleBgAlphaValue.textContent = `${style.bgAlpha}%`;
        }

        // Apply loaded style
        this.applySubtitleStyle(style);
      }

      // Sync settings
      if (settings.subtitleSync) {
        if (window.subtitleSync) {
          window.subtitleSync.applySettings(settings.subtitleSync.speed, settings.subtitleSync.offset);
        }
      }
    } catch (e) {
      console.log('Failed to load settings:', e);
    }
  }

  saveSettings() {
    try {
      const settings = {
        subtitleStyle: {
          font: this.subtitleFontSelect.value,
          fontSize: parseInt(this.subtitleFontSizeRange.value),
          color: this.subtitleColorPicker.value,
          bold: this.subtitleBoldToggle.checked,
          shadow: this.subtitleShadowToggle.checked,
          shadowAlpha: parseInt(this.subtitleShadowAlphaRange.value),
          bgAlpha: parseInt(this.subtitleBgAlphaRange.value)
        },
        subtitleSync: window.subtitleSync ? window.subtitleSync.getSettings() : { speed: 1.0, offset: 0 }
      };

      localStorage.setItem('video-player-settings', JSON.stringify(settings));
    } catch (e) {
      console.log('Failed to save settings:', e);
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.videoPlayerApp = new VideoPlayerApp();
});
