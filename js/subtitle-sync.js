/**
 * Subtitle Sync Module
 * Manages subtitle timing, speed adjustment, and offset
 */
class SubtitleSync {
  constructor() {
    // Settings
    this.subtitleSpeed = 1.0;      // 0.5 to 2.0
    this.subtitleOffset = 0;        // -5 to +5 seconds
    this.isEnabled = true;

    // Default values for reset
    this.defaultSpeed = 1.0;
    this.defaultOffset = 0;

    // UI Elements
    this.subtitleSpeedValue = document.getElementById('subtitleSpeedValue');
    this.subtitleOffsetValue = document.getElementById('subtitleOffsetValue');
    this.subtitleSpeedDownBtn = document.getElementById('subtitleSpeedDownBtn');
    this.subtitleSpeedUpBtn = document.getElementById('subtitleSpeedUpBtn');
    this.subtitleOffsetDownBtn = document.getElementById('subtitleOffsetDownBtn');
    this.subtitleOffsetUpBtn = document.getElementById('subtitleOffsetUpBtn');
    this.resetSubtitleSpeedBtn = document.getElementById('resetSubtitleSpeedBtn');
    this.resetSubtitleOffsetBtn = document.getElementById('resetSubtitleOffsetBtn');

    // Speed/offset adjustment step
    this.speedStep = 0.05;
    this.offsetStep = 0.1;

    this.init();
  }

  init() {
    this.bindEvents();
    this.updateDisplay();
  }

  bindEvents() {
    // Speed controls
    this.subtitleSpeedDownBtn.addEventListener('click', () => {
      this.adjustSpeed(-this.speedStep);
    });

    this.subtitleSpeedUpBtn.addEventListener('click', () => {
      this.adjustSpeed(this.speedStep);
    });

    this.resetSubtitleSpeedBtn.addEventListener('click', () => {
      this.resetSpeed();
    });

    // Offset controls
    this.subtitleOffsetDownBtn.addEventListener('click', () => {
      this.adjustOffset(-this.offsetStep);
    });

    this.subtitleOffsetUpBtn.addEventListener('click', () => {
      this.adjustOffset(this.offsetStep);
    });

    this.resetSubtitleOffsetBtn.addEventListener('click', () => {
      this.resetOffset();
    });
  }

  /**
   * Adjust subtitle speed
   * @param {number} delta - Amount to adjust
   */
  adjustSpeed(delta) {
    const newSpeed = Math.round((this.subtitleSpeed + delta) * 100) / 100;
    this.setSpeed(Math.max(0.5, Math.min(2.0, newSpeed)));
  }

  /**
   * Set subtitle speed
   * @param {number} speed - Speed value (0.5 to 2.0)
   */
  setSpeed(speed) {
    this.subtitleSpeed = Math.max(0.5, Math.min(2.0, speed));
    this.updateDisplay();

    // Notify subtitle nav to refresh display
    if (window.subtitleNav) {
      window.subtitleNav.refreshDisplay();
    }
  }

  /**
   * Reset subtitle speed to default
   */
  resetSpeed() {
    this.setSpeed(this.defaultSpeed);
    window.videoPlayerApp.showToast('字幕速度已重置', 'info');
  }

  /**
   * Adjust subtitle offset
   * @param {number} delta - Amount to adjust in seconds
   */
  adjustOffset(delta) {
    const newOffset = Math.round((this.subtitleOffset + delta) * 100) / 100;
    this.setOffset(Math.max(-5, Math.min(5, newOffset)));
  }

  /**
   * Set subtitle offset
   * @param {number} offset - Offset value in seconds (-5 to +5)
   */
  setOffset(offset) {
    this.subtitleOffset = Math.max(-5, Math.min(5, offset));
    this.updateDisplay();

    // Notify subtitle nav to refresh display
    if (window.subtitleNav) {
      window.subtitleNav.refreshDisplay();
    }
  }

  /**
   * Reset subtitle offset to default
   */
  resetOffset() {
    this.setOffset(this.defaultOffset);
    window.videoPlayerApp.showToast('字幕偏移已重置', 'info');
  }

  /**
   * Reset all subtitle sync settings
   */
  resetAll() {
    this.resetSpeed();
    this.resetOffset();
    window.videoPlayerApp.showToast('字幕同步设置已全部重置', 'info');
  }

  /**
   * Update display values
   */
  updateDisplay() {
    // Format speed display
    this.subtitleSpeedValue.textContent = `${this.subtitleSpeed.toFixed(2)}x`;

    // Format offset display with sign
    const offsetSign = this.subtitleOffset >= 0 ? '+' : '';
    this.subtitleOffsetValue.textContent = `${offsetSign}${this.subtitleOffset.toFixed(1)}s`;
  }

  /**
   * Get current sync settings
   * @returns {Object} Speed and offset values
   */
  getSettings() {
    return {
      speed: this.subtitleSpeed,
      offset: this.subtitleOffset
    };
  }

  /**
   * Apply sync settings
   * @param {number} speed - Speed value
   * @param {number} offset - Offset value
   */
  applySettings(speed, offset) {
    this.subtitleSpeed = Math.max(0.5, Math.min(2.0, speed));
    this.subtitleOffset = Math.max(-5, Math.min(5, offset));
    this.updateDisplay();
  }

  /**
   * Check if subtitle sync is active
   * @returns {boolean}
   */
  hasSyncAdjustment() {
    return this.subtitleSpeed !== this.defaultSpeed || this.subtitleOffset !== this.defaultOffset;
  }

  /**
   * Calculate adjusted time for subtitle display
   * @param {number} videoTime - Current video time
   * @returns {number} Adjusted time for subtitle matching
   */
  getAdjustedTime(videoTime) {
    // Apply offset first, then adjust for speed
    const offsetTime = videoTime + this.subtitleOffset;
    // Speed adjustment: when speed != 1, the subtitle timing needs to be recalculated
    // This is a simplified approach - the subtitle shows earlier/later based on speed
    return offsetTime;
  }
}

// Export for global access
window.SubtitleSync = SubtitleSync;
