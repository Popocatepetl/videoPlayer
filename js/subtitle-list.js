/**
 * Subtitle List Panel Module
 * Displays subtitle list on the left side with playback sync highlighting
 * Supports bilingual subtitle tabs for single-file dual-language content
 */
class SubtitleList {
  constructor() {
    // DOM Elements
    this.panel = document.getElementById('subtitleListPanel');
    this.content = document.getElementById('subtitleListContent');
    this.itemsContainer = document.getElementById('subtitleListItems');
    this.emptyState = document.getElementById('subtitleListEmpty');
    this.closeBtn = document.getElementById('subtitleListCloseBtn');
    this.toggleBtn = document.getElementById('subtitleListBtn');
    this.tabsContainer = document.getElementById('subtitleListTabs');

    // State
    this.isOpen = false;
    this.subtitles = [];           // Original/merged subtitles
    this.primarySubtitles = [];    // Primary language subtitles
    this.secondarySubtitles = [];  // Secondary language subtitles
    this.currentIndex = -1;
    this.currentTab = 'primary';   // 'primary', 'secondary', 'dual'
    this.isDual = false;           // Whether subtitles are bilingual
    this.itemHeight = 0;

    // Auto-scroll throttle
    this.scrollThrottleTimer = null;

    this.init();
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    // Close button
    this.closeBtn.addEventListener('click', () => this.hide());

    // Toggle button
    this.toggleBtn.addEventListener('click', () => this.toggle());

    // Tab buttons
    this.tabsContainer.addEventListener('click', (e) => {
      const tabBtn = e.target.closest('.subtitle-list-tab');
      if (!tabBtn) return;
      const tab = tabBtn.dataset.tab;
      this.switchTab(tab);
    });

    // Click on list items - seek to subtitle time
    this.itemsContainer.addEventListener('click', (e) => {
      const item = e.target.closest('.subtitle-list-item');
      if (!item) return;
      const index = parseInt(item.dataset.index, 10);
      this.seekToSubtitle(index);
    });

    // Close on clicking outside
    document.addEventListener('click', (e) => {
      if (!this.isOpen) return;
      if (e.target.closest('.subtitle-list-panel')) return;
      if (e.target.closest('#subtitleListBtn')) return;
      if (e.target.closest('#appWrapper')) return;
      this.hide();
    });

    // Keyboard: Escape closes the panel
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.hide();
      }
    });
  }

  /**
   * Toggle panel visibility
   */
  toggle() {
    if (this.isOpen) {
      this.hide();
    } else {
      this.show();
    }
  }

  /**
   * Show the subtitle list panel
   */
  show() {
    this.isOpen = true;
    this.panel.classList.add('open');
  }

  /**
   * Hide the subtitle list panel
   */
  hide() {
    this.isOpen = false;
    this.panel.classList.remove('open');
  }

  /**
   * Switch between subtitle tabs
   * @param {string} tab - Tab name: 'primary', 'secondary', 'dual'
   */
  switchTab(tab) {
    this.currentTab = tab;
    
    // Update tab button states
    const tabBtns = this.tabsContainer.querySelectorAll('.subtitle-list-tab');
    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Re-render with new tab
    this.render();
  }

  /**
   * Set subtitles and render the list
   * Automatically detects if subtitles contain bilingual content
   * @param {Array} subtitles - Array of subtitle objects
   */
  setSubtitles(subtitles) {
    this.subtitles = subtitles || [];
    this.currentIndex = -1;

    // Try to detect and split bilingual subtitles
    this.detectDualSubtitles();

    // Show/hide tabs based on whether dual subtitles detected
    this.updateTabsVisibility();

    // Reset to primary tab
    this.switchTab('primary');
  }

  /**
   * Detect if subtitles contain bilingual content and split them
   */
  detectDualSubtitles() {
    if (this.subtitles.length === 0) {
      this.isDual = false;
      this.primarySubtitles = [];
      this.secondarySubtitles = [];
      return;
    }

    // Check first few subtitles for bilingual patterns
    const sampleSize = Math.min(10, this.subtitles.length);
    let bilingualCount = 0;

    for (let i = 0; i < sampleSize; i++) {
      const text = this.subtitles[i].text || '';
      if (this.containsBothLanguages(text)) {
        bilingualCount++;
      }
    }

    // If more than 50% of samples are bilingual, enable dual mode
    this.isDual = bilingualCount >= sampleSize * 0.5;

    if (this.isDual) {
      this.splitSubtitles();
    } else {
      // Single language - all to primary
      this.primarySubtitles = [...this.subtitles];
      this.secondarySubtitles = [];
    }
  }

  /**
   * Check if text contains both Chinese and English
   * @param {string} text - Subtitle text
   * @returns {boolean}
   */
  containsBothLanguages(text) {
    const hasChinese = /[\u4e00-\u9fff]/.test(text);
    const hasEnglish = /[a-zA-Z]/.test(text);
    return hasChinese && hasEnglish;
  }

  /**
   * Split subtitles into primary and secondary languages
   */
  splitSubtitles() {
    this.primarySubtitles = [];
    this.secondarySubtitles = [];

    for (const subtitle of this.subtitles) {
      const text = subtitle.text || '';
      const split = this.splitBilingualText(text);

      // Primary: extracted primary language only
      this.primarySubtitles.push({
        ...subtitle,
        text: split.primary || text
      });

      // Secondary: extracted secondary language
      if (split.secondary) {
        this.secondarySubtitles.push({
          ...subtitle,
          text: split.secondary
        });
      } else {
        // Create empty placeholder for alignment
        this.secondarySubtitles.push({
          ...subtitle,
          text: ''
        });
      }
    }
  }

  /**
   * Split bilingual text into two parts
   * @param {string} text - Bilingual text
   * @returns {{primary: string, secondary: string}}
   */
  splitBilingualText(text) {
    // Strategy 1: Check for \N separator (ASS format)
    if (text.includes('\\N')) {
      const parts = text.split('\\N');
      return {
        primary: parts[0].trim(),
        secondary: parts.slice(1).join('\\N').trim()
      };
    }

    // Strategy 2: Check for newline separator
    if (text.includes('\n')) {
      const lines = text.split('\n');
      if (lines.length >= 2) {
        return {
          primary: lines[0].trim(),
          secondary: lines.slice(1).join('\n').trim()
        };
      }
    }

    // Strategy 3: Separate by language using Unicode ranges
    let chinesePart = '';
    let englishPart = '';

    for (const char of text) {
      const code = char.charCodeAt(0);
      // CJK Unified Ideographs range
      if (code >= 0x4e00 && code <= 0x9fff) {
        chinesePart += char;
      }
      // Basic Latin and Latin-1 Supplement
      else if ((code >= 0x0041 && code <= 0x007a) || 
               (code >= 0x0041 && code <= 0x005a) ||
               (code >= 0x00c0 && code <= 0x024f)) {
        englishPart += char;
      }
      // Keep punctuation and spaces with both parts
      else if (/[\s\.,!?;:'"()\-—–。，、！？；：""''（）【】《》]/.test(char)) {
        chinesePart += char;
        englishPart += char;
      }
    }

    // If we found both languages, separate them
    if (chinesePart.trim() && englishPart.trim()) {
      return {
        primary: chinesePart.trim(),
        secondary: englishPart.trim()
      };
    }

    // Strategy 4: If text starts with Chinese, it's likely primary
    // Just return as primary, secondary empty
    return {
      primary: text,
      secondary: ''
    };
  }

  /**
   * Update tab visibility based on whether dual subtitles detected
   */
  updateTabsVisibility() {
    if (this.isDual) {
      this.tabsContainer.style.display = 'flex';
    } else {
      // Single language - hide secondary and dual tabs
      this.tabsContainer.style.display = 'flex';
      const secondaryTab = this.tabsContainer.querySelector('[data-tab="secondary"]');
      const dualTab = this.tabsContainer.querySelector('[data-tab="dual"]');
      if (secondaryTab) secondaryTab.style.display = 'none';
      if (dualTab) dualTab.style.display = 'none';
    }
  }

  /**
   * Clear subtitles and reset state
   */
  clearSubtitles() {
    this.subtitles = [];
    this.primarySubtitles = [];
    this.secondarySubtitles = [];
    this.currentIndex = -1;
    this.isDual = false;
    this.itemsContainer.innerHTML = '';
    this.emptyState.style.display = 'flex';
    this.itemsContainer.style.display = 'none';
    
    // Reset tabs
    this.tabsContainer.style.display = 'flex';
    const allTabs = this.tabsContainer.querySelectorAll('.subtitle-list-tab');
    allTabs.forEach(tab => tab.style.display = '');
  }

  /**
   * Get subtitles for current tab
   * @returns {Array} Subtitles to display
   */
  getCurrentSubtitles() {
    switch (this.currentTab) {
      case 'secondary':
        return this.secondarySubtitles;
      case 'dual':
        return this.subtitles;
      case 'primary':
      default:
        return this.primarySubtitles;
    }
  }

  /**
   * Render all subtitle items
   */
  render() {
    this.itemsContainer.innerHTML = '';

    const subtitles = this.getCurrentSubtitles();
    const isDualMode = this.currentTab === 'dual' && this.isDual;

    if (subtitles.length === 0) {
      this.emptyState.style.display = 'flex';
      this.itemsContainer.style.display = 'none';
      return;
    }

    this.emptyState.style.display = 'none';
    this.itemsContainer.style.display = 'flex';

    subtitles.forEach((subtitle, index) => {
      const item = document.createElement('div');
      item.className = 'subtitle-list-item';
      item.dataset.index = index;

      const startTime = this.formatTime(subtitle.startTime);

      if (isDualMode) {
        // Dual mode: show both languages
        const primary = this.primarySubtitles[index]?.text || '';
        const secondary = this.secondarySubtitles[index]?.text || '';

        item.innerHTML = `
          <span class="subtitle-list-item-time">${startTime}</span>
          <div class="subtitle-list-item-dual">
            <span class="subtitle-list-item-text primary">${this.escapeHtml(primary)}</span>
            <span class="subtitle-list-item-text secondary">${this.escapeHtml(secondary)}</span>
          </div>
        `;
      } else if (this.currentTab === 'primary') {
        // Primary language only
        const text = this.primarySubtitles[index]?.text || this.subtitles[index]?.text || '';
        item.innerHTML = `
          <span class="subtitle-list-item-time">${startTime}</span>
          <span class="subtitle-list-item-text">${this.escapeHtml(text)}</span>
        `;
      } else if (this.currentTab === 'secondary') {
        // Secondary language only
        const text = this.secondarySubtitles[index]?.text || '';
        item.innerHTML = `
          <span class="subtitle-list-item-time">${startTime}</span>
          <span class="subtitle-list-item-text">${this.escapeHtml(text)}</span>
        `;
      } else {
        // Fallback
        const text = subtitle.text || '';
        item.innerHTML = `
          <span class="subtitle-list-item-time">${startTime}</span>
          <span class="subtitle-list-item-text">${this.escapeHtml(text)}</span>
        `;
      }

      this.itemsContainer.appendChild(item);
    });
  }

  /**
   * Get the extracted primary text only (without secondary language)
   * @param {number} index - Subtitle index
   * @returns {string} Extracted primary text
   */
  getExtractedPrimaryText(index) {
    if (!this.isDual || !this.primarySubtitles[index]) {
      return this.subtitles[index]?.text || '';
    }

    const original = this.subtitles[index].text || '';
    const secondary = this.secondarySubtitles[index]?.text || '';

    if (!secondary) {
      return original;
    }

    // Remove secondary language from original
    let result = original;
    // Try to remove by the split result
    const split = this.splitBilingualText(original);
    if (split.secondary) {
      // Remove the secondary part from original
      result = result.replace(split.secondary, '').replace(/\\N/g, '\n').trim();
    }

    return result || original;
  }

  /**
   * Called on video time update - highlight current subtitle
   * @param {number} currentTime - Current video time in seconds
   */
  onTimeUpdate(currentTime) {
    const subtitles = this.getCurrentSubtitles();
    const index = this.findSubtitleIndexAtTime(currentTime, subtitles);

    if (index !== this.currentIndex) {
      this.setCurrentIndex(index);
    }
  }

  /**
   * Set the currently active subtitle index
   * @param {number} index - Subtitle index to highlight
   */
  setCurrentIndex(index) {
    // Remove previous active
    const prevItem = this.itemsContainer.querySelector('.subtitle-list-item.active');
    if (prevItem) {
      prevItem.classList.remove('active');
    }

    this.currentIndex = index;

    // Add new active
    const subtitles = this.getCurrentSubtitles();
    if (index >= 0 && index < subtitles.length) {
      const items = this.itemsContainer.querySelectorAll('.subtitle-list-item');
      if (items[index]) {
        items[index].classList.add('active');
        this.scrollToActive(index);
      }
    }
  }

  /**
   * Scroll the list to keep the active item visible
   * @param {number} index - Active subtitle index
   */
  scrollToActive(index) {
    if (this.scrollThrottleTimer) return;

    this.scrollThrottleTimer = setTimeout(() => {
      this.scrollThrottleTimer = null;
    }, 200);

    const items = this.itemsContainer.querySelectorAll('.subtitle-list-item');
    const targetItem = items[index];
    if (!targetItem) return;

    const containerHeight = this.content.clientHeight;
    const itemTop = targetItem.offsetTop;
    const itemHeight = targetItem.offsetHeight;

    const scrollTop = itemTop - (containerHeight / 2) + (itemHeight / 2);
    this.content.scrollTo({
      top: Math.max(0, scrollTop),
      behavior: 'smooth'
    });
  }

  /**
   * Seek video to the start of a subtitle
   * @param {number} index - Subtitle index
   */
  seekToSubtitle(index) {
    const subtitles = this.getCurrentSubtitles();
    if (index < 0 || index >= subtitles.length) return;

    const subtitle = subtitles[index];
    if (window.videoPlayer) {
      window.videoPlayer.setCurrentTime(subtitle.startTime);
      if (window.subtitleNav) {
        window.subtitleNav.onTimeUpdate(subtitle.startTime);
      }
    }
  }

  /**
   * Find subtitle index at given time
   * @param {number} time - Video time in seconds
   * @param {Array} subtitles - Subtitle array to search
   * @returns {number} Index of subtitle at time, or -1
   */
  findSubtitleIndexAtTime(time, subtitles) {
    if (!subtitles || subtitles.length === 0) return -1;

    let left = 0;
    let right = subtitles.length - 1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const sub = subtitles[mid];

      if (time < sub.startTime) {
        right = mid - 1;
      } else if (time > sub.endTime) {
        left = mid + 1;
      } else {
        return mid;
      }
    }

    return -1;
  }

  /**
   * Format time in seconds to MM:SS or HH:MM:SS
   * @param {number} seconds - Time in seconds
   * @returns {string} Formatted time string
   */
  formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  /**
   * Escape HTML special characters to prevent XSS
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Export for global access
window.SubtitleList = SubtitleList;
