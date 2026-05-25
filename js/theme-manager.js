/**
 * Theme Manager Module
 * Handles dark/light theme switching
 */
class ThemeManager {
  constructor() {
    this.currentTheme = 'dark';
    this.themeBtn = document.getElementById('themeBtn');
    this.themeStylesheet = document.getElementById('theme-stylesheet');
    this.app = document.getElementById('app');

    // Theme settings storage key
    this.storageKey = 'video-player-theme';

    this.init();
  }

  init() {
    this.loadSavedTheme();
    this.bindEvents();
    this.applyTheme(this.currentTheme);
  }

  bindEvents() {
    // Theme toggle button
    this.themeBtn.addEventListener('click', () => {
      this.toggleTheme();
    });

    // Listen for menu theme toggle
    if (window.electronAPI) {
      window.electronAPI.onMenuToggleTheme(() => {
        this.toggleTheme();
      });
    }
  }

  /**
   * Load saved theme from storage
   */
  loadSavedTheme() {
    try {
      const savedTheme = localStorage.getItem(this.storageKey);
      if (savedTheme && (savedTheme === 'dark' || savedTheme === 'light')) {
        this.currentTheme = savedTheme;
      }
    } catch (e) {
      console.log('Failed to load saved theme:', e);
    }
  }

  /**
   * Save theme to storage
   */
  saveTheme() {
    try {
      localStorage.setItem(this.storageKey, this.currentTheme);
    } catch (e) {
      console.log('Failed to save theme:', e);
    }
  }

  /**
   * Toggle between dark and light themes
   */
  toggleTheme() {
    const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.setTheme(newTheme);
  }

  /**
   * Set specific theme
   * @param {string} theme - 'dark' or 'light'
   */
  setTheme(theme) {
    this.currentTheme = theme;
    this.applyTheme(theme);
    this.saveTheme();
  }

  /**
   * Apply theme to DOM
   * @param {string} theme - Theme name
   */
  applyTheme(theme) {
    if (theme === 'light') {
      // Enable light theme stylesheet
      this.themeStylesheet.disabled = false;
      document.body.classList.add('light-theme');
      this.app.classList.remove('dark-theme');
      this.app.classList.add('light-theme');
      this.themeBtn.classList.add('active');
    } else {
      // Disable light theme stylesheet (use dark as default)
      this.themeStylesheet.disabled = true;
      document.body.classList.remove('light-theme');
      this.app.classList.remove('light-theme');
      this.app.classList.add('dark-theme');
      this.themeBtn.classList.remove('active');
    }
  }

  /**
   * Get current theme
   * @returns {string} Current theme name
   */
  getTheme() {
    return this.currentTheme;
  }

  /**
   * Check if current theme is dark
   * @returns {boolean}
   */
  isDarkTheme() {
    return this.currentTheme === 'dark';
  }

  /**
   * Check if current theme is light
   * @returns {boolean}
   */
  isLightTheme() {
    return this.currentTheme === 'light';
  }
}

// Export for global access
window.ThemeManager = ThemeManager;
