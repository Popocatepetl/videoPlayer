/**
 * Subtitle Parser Module - Multi-format Support via subsrt-ts
 * Supports SRT, VTT, ASS/SSA, LRC formats
 * Uses subsrt-ts library for robust parsing
 */
class SubtitleParser {
  constructor() {
    this.subtitles = [];
    this.currentSubtitleFile = null;
    this.currentFormat = null;
    this.subtitleOverlay = document.getElementById('subtitleOverlay');
    this.subtitleText = document.getElementById('subtitleText');
    this.subtitleToggleBtn = document.getElementById('subtitleToggleBtn');
    this.currentSubtitleInfo = document.getElementById('currentSubtitleInfo');
    this.loadSubtitleBtn = document.getElementById('loadSubtitleBtn');
    this.unloadSubtitleBtn = document.getElementById('unloadSubtitleBtn');

    this.isVisible = true;
    this.isLoaded = false;

    // Supported formats with extensions
    this.supportedFormats = [
      { name: 'SRT 字幕', extensions: ['srt'] },
      { name: 'WebVTT 字幕', extensions: ['vtt'] },
      { name: 'ASS/SSA 字幕', extensions: ['ass', 'ssa'] },
      { name: 'LRC 歌词', extensions: ['lrc'] }
    ];

    this.init();
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    this.subtitleToggleBtn.addEventListener('click', () => this.toggleVisibility());
    this.loadSubtitleBtn.addEventListener('click', () => this.openSubtitleDialog());
    this.unloadSubtitleBtn.addEventListener('click', () => this.unloadSubtitle());
  }

  /**
   * Detect subtitle format from file extension
   * @param {string} filePath - File path
   * @returns {string|null} Format name or null
   */
  detectFormat(filePath) {
    const ext = filePath.split('.').pop().toLowerCase();
    for (const format of this.supportedFormats) {
      if (format.extensions.includes(ext)) {
        return format.extensions[0];
      }
    }
    return null;
  }

  /**
   * Parse subtitle content using subsrt-ts via IPC
   * @param {string} content - Subtitle file content
   * @param {string} filePath - File path for format detection
   * @returns {Array} Array of subtitle objects
   */
  async parse(content, filePath) {
    try {
      // Use IPC to call main process subsrt-ts parser
      const result = await window.electronAPI.parseSubtitle(filePath);

      if (result.success && result.subtitles) {
        return result.subtitles;
      } else {
        console.error('Failed to parse subtitle via IPC:', result.error);
        // Fallback to native parsing
        return this.nativeParse(content, filePath);
      }
    } catch (error) {
      console.error('IPC parse error, using native fallback:', error);
      return this.nativeParse(content, filePath);
    }
  }

  /**
   * Native fallback parser (simplified version)
   * @param {string} content - Subtitle file content
   * @param {string} filePath - File path for format detection
   * @returns {Array} Subtitle array
   */
  nativeParse(content, filePath) {
    const ext = this.detectFormat(filePath) || 'srt';

    switch (ext) {
      case 'vtt':
        return this.parseVTT(content);
      case 'ass':
      case 'ssa':
        return this.parseASS(content);
      case 'lrc':
        return this.parseLRC(content);
      case 'srt':
      default:
        return this.parseSRT(content);
    }
  }

  /**
   * Parse SRT (SubRip) format - native fallback
   * @param {string} content - SRT content
   * @returns {Array} Subtitle array
   */
  parseSRT(content) {
    const subtitles = [];
    const blocks = content.trim().split(/\n\n+/);

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const lines = block.split('\n');
      if (lines.length < 3) continue;

      const index = parseInt(lines[0], 10);
      if (isNaN(index)) continue;

      const timecodeLine = lines[1];
      const timecodeMatch = timecodeLine.match(
        /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/
      );

      if (!timecodeMatch) continue;

      const startTime = this.timecodeToSeconds([
        timecodeMatch[1], timecodeMatch[2], timecodeMatch[3], timecodeMatch[4]
      ]);
      const endTime = this.timecodeToSeconds([
        timecodeMatch[5], timecodeMatch[6], timecodeMatch[7], timecodeMatch[8]
      ]);

      const text = lines.slice(2).join('\n').trim();

      if (text) {
        subtitles.push({ index: i + 1, startTime, endTime, text });
      }
    }

    return subtitles;
  }

  /**
   * Parse VTT (WebVTT) format - native fallback
   * @param {string} content - VTT content
   * @returns {Array} Subtitle array
   */
  parseVTT(content) {
    const subtitles = [];
    const lines = content.split('\n');
    let i = 0;

    while (i < lines.length && !lines[i].includes('-->')) {
      i++;
    }

    let index = 1;
    while (i < lines.length) {
      const line = lines[i].trim();

      const timecodeMatch = line.match(
        /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/
      ) || line.match(
        /(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2})[,.](\d{3})/
      );

      if (timecodeMatch) {
        let startTime, endTime;

        if (timecodeMatch.length === 9) {
          startTime = this.timecodeToSeconds([
            timecodeMatch[1], timecodeMatch[2], timecodeMatch[3], timecodeMatch[4]
          ]);
          endTime = this.timecodeToSeconds([
            timecodeMatch[5], timecodeMatch[6], timecodeMatch[7], timecodeMatch[8]
          ]);
        } else {
          startTime = this.timecodeToSeconds([
            '00', timecodeMatch[1], timecodeMatch[2], timecodeMatch[3]
          ]);
          endTime = this.timecodeToSeconds([
            '00', timecodeMatch[4], timecodeMatch[5], timecodeMatch[6]
          ]);
        }

        const textLines = [];
        i++;
        while (i < lines.length && lines[i].trim() !== '' && !lines[i].includes('-->')) {
          const textLine = lines[i].trim();
          const cleanText = textLine.replace(/<[^>]+>/g, '');
          if (cleanText) {
            textLines.push(cleanText);
          }
          i++;
        }

        if (textLines.length > 0) {
          subtitles.push({
            index: index++,
            startTime,
            endTime,
            text: textLines.join('\n')
          });
        }
      } else {
        i++;
      }
    }

    return subtitles;
  }

  /**
   * Parse ASS/SSA (Advanced SubStation Alpha) format - native fallback
   * @param {string} content - ASS content
   * @returns {Array} Subtitle array
   */
  parseASS(content) {
    const subtitles = [];
    const lines = content.split('\n');
    let inEvents = false;
    let formatOrder = [];

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed === '[Events]') {
        inEvents = true;
        continue;
      }

      if (trimmed.startsWith('[') && inEvents) {
        inEvents = false;
      }

      if (inEvents && trimmed.startsWith('Format:')) {
        formatOrder = trimmed.substring(7).split(',').map(s => s.trim());
        continue;
      }

      if (inEvents && trimmed.startsWith('Dialogue:')) {
        const dialogue = trimmed.substring(9);
        const parts = this.splitASSDialogue(dialogue, formatOrder);

        if (parts.text) {
          const startTime = this.parseASSTime(parts.Start || '0:00:00.00');
          const endTime = this.parseASSTime(parts.End || '0:00:00.00');
          const text = this.cleanASSText(parts.Text || '');

          if (text && endTime > startTime) {
            subtitles.push({
              index: subtitles.length + 1,
              startTime,
              endTime,
              text
            });
          }
        }
      }
    }

    return subtitles;
  }

  /**
   * Split ASS dialogue line by format
   */
  splitASSDialogue(dialogue, formatOrder) {
    const result = {};
    const parts = dialogue.split(',');
    let currentPart = '';
    let partIndex = 0;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];

      if (partIndex < formatOrder.length) {
        if (formatOrder[partIndex] === 'Text' || i === parts.length - 1) {
          let textParts = parts.slice(i);
          currentPart = textParts.join(',');
          result[formatOrder[partIndex]] = currentPart.trim();
          break;
        }
        result[formatOrder[partIndex]] = part.trim();
        partIndex++;
      }
    }

    return result;
  }

  /**
   * Parse ASS time format (H:MM:SS.CC)
   */
  parseASSTime(timeStr) {
    const match = timeStr.match(/(\d+):(\d{2}):(\d{2})\.(\d{2})/);
    if (!match) return 0;

    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const seconds = parseInt(match[3], 10);
    const centiseconds = parseInt(match[4], 10);

    return hours * 3600 + minutes * 60 + seconds + centiseconds / 100;
  }

  /**
   * Clean ASS text (remove override codes)
   */
  cleanASSText(text) {
    return text
      .replace(/\{[^}]*\}/g, '')
      .replace(/\\N/g, '\n')
      .replace(/\\n/g, '\n')
      .replace(/\\h/g, ' ')
      .replace(/\{[^}]*$/g, '')
      .trim();
  }

  /**
   * Parse LRC (Lyrics) format - native fallback
   * @param {string} content - LRC content
   * @returns {Array} Subtitle array
   */
  parseLRC(content) {
    const subtitles = [];
    const lines = content.split('\n');
    const timeTagRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/;

    const metadata = {};
    for (const line of lines) {
      const metaMatch = line.match(/\[(ti|ar|al|by|offset):(.+)\]/);
      if (metaMatch) {
        metadata[metaMatch[1]] = metaMatch[2].trim();
      }
    }

    let index = 1;
    for (const line of lines) {
      const timeMatch = line.match(timeTagRegex);
      if (timeMatch) {
        const minutes = parseInt(timeMatch[1], 10);
        const seconds = parseInt(timeMatch[2], 10);
        const milliseconds = timeMatch[3]
          ? (timeMatch[3].length === 2
            ? parseInt(timeMatch[3], 10) * 10
            : parseInt(timeMatch[3], 10))
          : 0;

        const startTime = minutes * 60 + seconds + milliseconds / 1000;

        let text = line;
        text = text.replace(timeTagRegex, '').trim();

        if (text) {
          subtitles.push({
            index: index++,
            startTime,
            endTime: startTime + 5,
            text
          });
        }
      }
    }

    for (let i = 0; i < subtitles.length - 1; i++) {
      subtitles[i].endTime = subtitles[i + 1].startTime;
    }

    return subtitles;
  }

  /**
   * Convert timecode parts to seconds
   */
  timecodeToSeconds(parts) {
    const hours = parseInt(parts[0], 10) || 0;
    const minutes = parseInt(parts[1], 10) || 0;
    const seconds = parseInt(parts[2], 10) || 0;
    const ms = parseInt(parts[3], 10) || 0;
    return hours * 3600 + minutes * 60 + seconds + ms / 1000;
  }

  /**
   * Load subtitle from content
   * @param {string} content - Subtitle file content
   * @param {string} filePath - File path for display
   */
  async loadSubtitle(content, filePath = null) {
    try {
      this.currentFormat = this.detectFormat(filePath) || 'srt';

      // Use subsrt-ts via IPC first, fallback to native
      if (window.electronAPI && window.electronAPI.parseSubtitle) {
        const result = await window.electronAPI.parseSubtitle(filePath);
        if (result.success && result.subtitles) {
          this.subtitles = result.subtitles;
          this.currentFormat = result.format || this.currentFormat;
        } else {
          // Fallback to native parsing
          this.subtitles = await this.nativeParse(content, filePath);
        }
      } else {
        // Fallback to native parsing
        this.subtitles = await this.nativeParse(content, filePath);
      }

      this.currentSubtitleFile = filePath;
      this.isLoaded = true;

      if (this.subtitles.length === 0) {
        window.videoPlayerApp.showToast('字幕文件为空或格式错误', 'warning');
        return false;
      }

      this.updateSubtitleInfo();
      this.enableSubtitleControls();

      if (window.subtitleNav) {
        window.subtitleNav.setSubtitles(this.subtitles);
      }

      const formatName = this.supportedFormats.find(f => f.extensions.includes(this.currentFormat))?.name || this.currentFormat.toUpperCase();
      window.videoPlayerApp.showToast(`${formatName} 字幕加载成功 (${this.subtitles.length} 条)`, 'success');
      return true;
    } catch (error) {
      console.error('Failed to load subtitle:', error);
      window.videoPlayerApp.showToast('字幕文件解析异常', 'error');
      return false;
    }
  }

  /**
   * Unload current subtitle
   */
  unloadSubtitle() {
    this.subtitles = [];
    this.currentSubtitleFile = null;
    this.currentFormat = null;
    this.isLoaded = false;
    this.subtitleText.textContent = '';

    this.updateSubtitleInfo();
    this.disableSubtitleControls();

    if (window.subtitleNav) {
      window.subtitleNav.clearSubtitles();
    }

    window.videoPlayerApp.showToast('字幕已卸载', 'info');
  }

  /**
   * Open subtitle file dialog
   */
  async openSubtitleDialog() {
    try {
      const result = await window.electronAPI.openSubtitleDialog();
      if (!result.canceled && result.filePaths.length > 0) {
        const filePath = result.filePaths[0];
        const fileResult = await window.electronAPI.readFile(filePath);

        if (fileResult.success) {
          await this.loadSubtitle(fileResult.content, filePath);
        } else {
          window.videoPlayerApp.showToast('字幕文件读取失败', 'error');
        }
      }
    } catch (error) {
      console.error('Failed to open subtitle dialog:', error);
    }
  }

  /**
   * Toggle subtitle visibility
   */
  toggleVisibility() {
    this.isVisible = !this.isVisible;
    this.updateVisibility();
  }

  /**
   * Update subtitle visibility in UI
   */
  updateVisibility() {
    if (this.isVisible) {
      this.subtitleOverlay.style.display = 'flex';
      this.subtitleToggleBtn.classList.remove('dimmed');
    } else {
      this.subtitleOverlay.style.display = 'none';
      this.subtitleToggleBtn.classList.add('dimmed');
    }
  }

  /**
   * Update subtitle text display
   * @param {number} currentTime - Current video time
   * @param {number} offset - Time offset adjustment
   * @param {number} speed - Subtitle speed multiplier
   */
  updateDisplay(currentTime, offset = 0, speed = 1.0) {
    if (!this.isLoaded || !this.isVisible) {
      this.subtitleText.textContent = '';
      return null;
    }

    const adjustedTime = (currentTime - offset) * speed;

    let currentSubtitle = null;
    for (const subtitle of this.subtitles) {
      if (adjustedTime >= subtitle.startTime && adjustedTime <= subtitle.endTime) {
        currentSubtitle = subtitle;
        break;
      }
    }

    if (!currentSubtitle) {
      for (const subtitle of this.subtitles) {
        if (adjustedTime >= subtitle.startTime - 0.1 && adjustedTime < subtitle.endTime) {
          currentSubtitle = subtitle;
          break;
        }
      }
    }

    if (currentSubtitle) {
      this.subtitleText.textContent = currentSubtitle.text;
    } else {
      this.subtitleText.textContent = '';
    }

    return currentSubtitle;
  }

  /**
   * Get subtitle at specific time
   */
  getSubtitleAtTime(time) {
    for (const subtitle of this.subtitles) {
      if (time >= subtitle.startTime && time <= subtitle.endTime) {
        return subtitle;
      }
    }
    return null;
  }

  /**
   * Get subtitle by index
   */
  getSubtitleByIndex(index) {
    if (index >= 0 && index < this.subtitles.length) {
      return this.subtitles[index];
    }
    return null;
  }

  /**
   * Find subtitle index at given time
   */
  findSubtitleIndexAtTime(time) {
    for (let i = 0; i < this.subtitles.length; i++) {
      if (time >= this.subtitles[i].startTime && time <= this.subtitles[i].endTime) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Update subtitle info display
   */
  updateSubtitleInfo() {
    if (this.currentSubtitleFile) {
      const fileName = this.currentSubtitleFile.split(/[\\/]/).pop();
      const formatName = this.currentFormat?.toUpperCase() || 'SUB';
      this.currentSubtitleInfo.innerHTML = `<span class="subtitle-loaded">[${formatName}] ${fileName}</span>`;
      this.unloadSubtitleBtn.disabled = false;
    } else {
      this.currentSubtitleInfo.innerHTML = '<span class="no-subtitle">未加载字幕</span>';
      this.unloadSubtitleBtn.disabled = true;
    }
  }

  /**
   * Enable subtitle-related controls
   */
  enableSubtitleControls() {
    this.subtitleToggleBtn.disabled = false;
    if (window.videoPlayer) {
      window.videoPlayer.subtitlePrevBtn.disabled = false;
      window.videoPlayer.subtitleNextBtn.disabled = false;
    }
  }

  /**
   * Disable subtitle-related controls
   */
  disableSubtitleControls() {
    this.subtitleToggleBtn.disabled = true;
    if (window.videoPlayer) {
      window.videoPlayer.subtitlePrevBtn.disabled = true;
      window.videoPlayer.subtitleNextBtn.disabled = true;
    }
  }

  /**
   * Apply subtitle style settings
   */
  applyStyle(style) {
    if (style.font) {
      this.subtitleText.style.fontFamily = style.font;
    }
    if (style.fontSize) {
      this.subtitleText.style.fontSize = `${style.fontSize}px`;
    }
    if (style.color) {
      this.subtitleText.style.color = style.color;
    }
    if (style.bold !== undefined) {
      this.subtitleText.style.fontWeight = style.bold ? 'bold' : 'normal';
    }
    if (style.shadow !== undefined) {
      if (style.shadow) {
        const alpha = style.shadowAlpha !== undefined ? style.shadowAlpha : 80;
        this.subtitleText.style.textShadow = `2px 2px 4px rgba(0, 0, 0, ${alpha / 100})`;
      } else {
        this.subtitleText.style.textShadow = 'none';
      }
    }
    if (style.bgAlpha !== undefined) {
      this.subtitleText.style.backgroundColor = `rgba(0, 0, 0, ${style.bgAlpha / 100})`;
    }
  }
}

// Export for global access
window.SubtitleParser = SubtitleParser;
