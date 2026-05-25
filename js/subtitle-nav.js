/**
 * Subtitle Navigation Module
 * Core feature: Previous/Next subtitle navigation with precise seeking
 */
class SubtitleNav {
  constructor() {
    this.subtitles = [];
    this.currentSubtitleIndex = -1;
    this.lastSeekTime = -1;

    // DOM Elements
    this.prevBtn = document.getElementById('subtitlePrevBtn');
    this.nextBtn = document.getElementById('subtitleNextBtn');

    // State
    this.isEnabled = false;

    this.init();
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    // Previous subtitle button
    this.prevBtn.addEventListener('click', () => {
      this.prevSubtitle();
    });

    // Next subtitle button
    this.nextBtn.addEventListener('click', () => {
      this.nextSubtitle();
    });
  }

  /**
   * Set subtitles array
   * @param {Array} subtitles - Array of subtitle objects
   */
  setSubtitles(subtitles) {
    this.subtitles = subtitles;
    this.isEnabled = subtitles.length > 0;
    this.updateButtonStates();

    // Also sync subtitle list panel
    if (window.subtitleList) {
      window.subtitleList.setSubtitles(subtitles);
    }
  }

  /**
   * Clear subtitles
   */
  clearSubtitles() {
    this.subtitles = [];
    this.currentSubtitleIndex = -1;
    this.isEnabled = false;
    this.updateButtonStates();

    // Also clear subtitle list panel
    if (window.subtitleList) {
      window.subtitleList.clearSubtitles();
    }
  }

  /**
   * Update button enabled/disabled states
   */
  updateButtonStates() {
    this.prevBtn.disabled = !this.isEnabled;
    this.nextBtn.disabled = !this.isEnabled;
  }

  /**
   * Find subtitle index at given time
   * @param {number} time - Video time in seconds
   * @returns {number} Index of subtitle at time, or -1
   */
  findSubtitleIndexAtTime(time) {
    for (let i = 0; i < this.subtitles.length; i++) {
      const subtitle = this.subtitles[i];
      if (time >= subtitle.startTime && time <= subtitle.endTime) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Navigate to previous subtitle
   */
  prevSubtitle() {
    if (!this.isEnabled || this.subtitles.length === 0) {
      window.videoPlayerApp.showToast('请先加载SRT字幕文件', 'warning');
      return;
    }

    const currentTime = window.videoPlayer.getCurrentTime();
    const currentIndex = this.findSubtitleIndexAtTime(currentTime);

    // If no current subtitle or at first subtitle, show warning
    if (currentIndex <= 0) {
      window.videoPlayerApp.showToast('已抵达第一条字幕，无法继续倒退', 'warning');
      return;
    }

    // Get previous subtitle
    const prevSubtitle = this.subtitles[currentIndex - 1];

    // Store playback state
    const wasPlaying = window.videoPlayer.getPlaybackState();

    // Seek to previous subtitle start
    window.videoPlayer.setCurrentTime(prevSubtitle.startTime);
    this.currentSubtitleIndex = currentIndex - 1;
    this.lastSeekTime = prevSubtitle.startTime;

    // Refresh subtitle display
    this.refreshDisplay();
  }

  /**
   * Navigate to next subtitle
   */
  nextSubtitle() {
    if (!this.isEnabled || this.subtitles.length === 0) {
      window.videoPlayerApp.showToast('请先加载SRT字幕文件', 'warning');
      return;
    }

    const currentTime = window.videoPlayer.getCurrentTime();
    const currentIndex = this.findSubtitleIndexAtTime(currentTime);

    // If at last subtitle, show warning
    if (currentIndex >= this.subtitles.length - 1) {
      window.videoPlayerApp.showToast('已抵达最后一条字幕，无法继续前进', 'warning');
      return;
    }

    // Get next subtitle
    const nextSubtitle = this.subtitles[currentIndex + 1];

    // Store playback state
    const wasPlaying = window.videoPlayer.getPlaybackState();

    // Seek to next subtitle start
    window.videoPlayer.setCurrentTime(nextSubtitle.startTime);
    this.currentSubtitleIndex = currentIndex + 1;
    this.lastSeekTime = nextSubtitle.startTime;

    // Refresh subtitle display
    this.refreshDisplay();
  }

  /**
   * Called on video time update
   * @param {number} currentTime - Current video time
   */
  onTimeUpdate(currentTime) {
    if (!this.isEnabled) return;

    // Find current subtitle
    const index = this.findSubtitleIndexAtTime(currentTime);

    // Only update if changed
    if (index !== this.currentSubtitleIndex) {
      this.currentSubtitleIndex = index;
    }

    // Update subtitle display with sync settings
    this.updateSubtitleDisplay(currentTime);

    // Sync subtitle list highlight
    if (window.subtitleList) {
      window.subtitleList.onTimeUpdate(currentTime);
    }
  }

  /**
   * Update subtitle display based on current time and sync settings
   * @param {number} currentTime - Current video time
   */
  updateSubtitleDisplay(currentTime) {
    if (!window.subtitleParser) return;

    // Get sync settings
    const syncSettings = window.subtitleSync ? window.subtitleSync.getSettings() : { speed: 1.0, offset: 0 };

    // Update display with adjusted time
    window.subtitleParser.updateDisplay(currentTime, syncSettings.offset, syncSettings.speed);
  }

  /**
   * Refresh subtitle display (called after settings change or seek)
   */
  refreshDisplay() {
    if (!window.videoPlayer) return;

    const currentTime = window.videoPlayer.getCurrentTime();
    this.updateSubtitleDisplay(currentTime);
  }

  /**
   * Get current subtitle info
   * @returns {Object|null} Current subtitle info
   */
  getCurrentSubtitleInfo() {
    if (this.currentSubtitleIndex >= 0 && this.currentSubtitleIndex < this.subtitles.length) {
      const subtitle = this.subtitles[this.currentSubtitleIndex];
      return {
        index: this.currentSubtitleIndex,
        total: this.subtitles.length,
        text: subtitle.text,
        startTime: subtitle.startTime,
        endTime: subtitle.endTime
      };
    }
    return null;
  }

  /**
   * Jump to specific subtitle by index
   * @param {number} index - Subtitle index
   */
  jumpToSubtitle(index) {
    if (!this.isEnabled || index < 0 || index >= this.subtitles.length) return;

    const subtitle = this.subtitles[index];
    window.videoPlayer.setCurrentTime(subtitle.startTime);
    this.currentSubtitleIndex = index;
    this.lastSeekTime = subtitle.startTime;
    this.refreshDisplay();
  }

  /**
   * Check if we can go to previous subtitle
   * @returns {boolean}
   */
  canGoPrev() {
    if (!this.isEnabled) return false;
    const currentTime = window.videoPlayer ? window.videoPlayer.getCurrentTime() : 0;
    const currentIndex = this.findSubtitleIndexAtTime(currentTime);
    return currentIndex > 0;
  }

  /**
   * Check if we can go to next subtitle
   * @returns {boolean}
   */
  canGoNext() {
    if (!this.isEnabled) return false;
    const currentTime = window.videoPlayer ? window.videoPlayer.getCurrentTime() : 0;
    const currentIndex = this.findSubtitleIndexAtTime(currentTime);
    return currentIndex >= 0 && currentIndex < this.subtitles.length - 1;
  }
}

// Export for global access
window.SubtitleNav = SubtitleNav;
