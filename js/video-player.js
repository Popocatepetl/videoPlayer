/**
 * Video Player Core Module
 * Handles video playback, controls, and basic interactions
 */
class VideoPlayer {
  constructor() {
    // DOM Elements
    this.video = document.getElementById('videoPlayer');
    this.videoContainer = document.getElementById('videoContainer');
    this.centerPlayBtn = document.getElementById('centerPlayBtn');
    this.loadingIndicator = document.getElementById('loadingIndicator');
    this.topBar = document.querySelector('.top-bar');
    this.controlBar = document.getElementById('controlBar');

    // Controls
    this.playBtn = document.getElementById('playBtn');
    this.progressBar = document.getElementById('progressBar');
    this.progressPlayed = document.getElementById('progressPlayed');
    this.progressBuffered = document.getElementById('progressBuffered');
    this.progressThumb = document.getElementById('progressThumb');
    this.currentTimeDisplay = document.getElementById('currentTime');
    this.totalTimeDisplay = document.getElementById('totalTime');
    this.volumeBtn = document.getElementById('volumeBtn');
    this.volumeControl = document.getElementById('volumeControl');
    this.volumeVerticalPopup = document.getElementById('volumeVerticalPopup');
    this.volumeVerticalFill = document.getElementById('volumeVerticalFill');
    this.volumeVerticalThumb = document.getElementById('volumeVerticalThumb');
    this.volumeVerticalValue = document.getElementById('volumeVerticalValue');
    this.speedBtn = document.getElementById('speedBtn');
    this.speedDisplay = document.getElementById('speedDisplay');
    this.speedMenu = document.getElementById('speedMenu');
    this.aspectBtn = document.getElementById('aspectBtn');
    this.aspectMenu = document.getElementById('aspectMenu');
    this.loopBtn = document.getElementById('loopBtn');
    this.fullscreenBtn = document.getElementById('fullscreenBtn');
    this.enterFsIcon = document.querySelector('.enter-fs-icon');
    this.exitFsIcon = document.querySelector('.exit-fs-icon');

    // Window controls
    this.minimizeBtn = document.getElementById('minimizeBtn');
    this.maximizeBtn = document.getElementById('maximizeBtn');
    this.closeBtn = document.getElementById('closeBtn');
    this.pinBtn = document.getElementById('pinBtn');

    // State
    this.currentVideoPath = null;
    this.currentAspect = 'auto';
    this.isPlaying = false;
    this.isLooping = false;
    this.currentSpeed = 1.0;

    // Subtitle related
    this.subtitlePrevBtn = document.getElementById('subtitlePrevBtn');
    this.subtitleNextBtn = document.getElementById('subtitleNextBtn');
    this.subtitleToggleBtn = document.getElementById('subtitleToggleBtn');

    // Bind methods
    this.init();
  }

  init() {
    this.bindVideoEvents();
    this.bindControlEvents();
    this.bindWindowControls();
    this.updatePlayButton();
    this.updateVerticalVolumeUI();
  }

  bindVideoEvents() {
    // Video loaded metadata
    this.video.addEventListener('loadedmetadata', () => {
      this.totalTimeDisplay.textContent = this.formatTime(this.video.duration);
      this.loadingIndicator.classList.remove('visible');
      this.centerPlayBtn.classList.add('visible');
      this.enableSubtitleButtons();
      this.autoLoadSubtitle();
    });

    // Video time update
    this.video.addEventListener('timeupdate', () => {
      this.updateProgress();
    });

    // Video seeking (progress bar drag or programmatic seek)
    this.video.addEventListener('seeking', () => {
      if (window.subtitleNav) {
        window.subtitleNav.onTimeUpdate(this.video.currentTime);
      }
    });

    // Video progress (buffered)
    this.video.addEventListener('progress', () => {
      this.updateBuffered();
    });

    // Video play
    this.video.addEventListener('play', () => {
      this.isPlaying = true;
      this.updatePlayButton();
      this.centerPlayBtn.classList.remove('visible');
    });

    // Video pause
    this.video.addEventListener('pause', () => {
      this.isPlaying = false;
      this.updatePlayButton();
      if (this.video.currentTime < this.video.duration) {
        this.centerPlayBtn.classList.add('visible');
      }
    });

    // Video ended
    this.video.addEventListener('ended', () => {
      this.isPlaying = false;
      this.updatePlayButton();

      if (this.isLooping) {
        this.video.play();
      } else if (window.playlistManager && window.playlistManager.hasNext()) {
        // Play next video in playlist
        window.playlistManager.playNext();
      }
    });

    // Video waiting (buffering)
    this.video.addEventListener('waiting', () => {
      this.loadingIndicator.classList.add('visible');
    });

    // Video can play
    this.video.addEventListener('canplay', () => {
      this.loadingIndicator.classList.remove('visible');
    });

    // Video error
    this.video.addEventListener('error', (e) => {
      // Only toggle if not clicking on subtitle overlay or other controls
      this.loadingIndicator.classList.remove('visible');
      this.centerPlayBtn.classList.remove('visible');
      window.videoPlayerApp.showToast('视频播放失败，请检查文件完整性', 'error');
    });

    // Handle video click to play/pause
    this.video.addEventListener('click', (e) => {
      if (!e.target.closest('.subtitle-overlay, .center-play-btn, .loading-indicator')) {
        this.togglePlay();
      }
    });

    // Show/hide top bar and control bar
    // - Show when mouse is over video container (always, regardless of play state)
    // - Hide 1000ms after mouse leaves video container entirely
    let hideTimeout = null;
    let isMouseInContainer = false;
    const hideDelay = 1000;

    const showControls = () => {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      if (this.topBar) this.topBar.classList.add('visible');
      if (this.controlBar) this.controlBar.classList.add('visible');
    };

    const scheduleHideControls = () => {
      if (hideTimeout) return;
      hideTimeout = setTimeout(() => {
        if (!isMouseInContainer) {
          if (this.topBar) this.topBar.classList.remove('visible');
          if (this.controlBar) this.controlBar.classList.remove('visible');
        }
        hideTimeout = null;
      }, hideDelay);
    };

    this.videoContainer.addEventListener('mouseenter', () => {
      isMouseInContainer = true;
      showControls();
    });
    this.videoContainer.addEventListener('mouseleave', () => {
      isMouseInContainer = false;
      scheduleHideControls();
    });

    // Keep controls visible when hovering over top bar or control bar
    if (this.topBar) {
      this.topBar.addEventListener('mouseenter', showControls);
      this.topBar.addEventListener('mouseleave', scheduleHideControls);
    }

    if (this.controlBar) {
      this.controlBar.addEventListener('mouseenter', showControls);
      this.controlBar.addEventListener('mouseleave', scheduleHideControls);
    }
  }

  bindControlEvents() {
    // Play button
    this.playBtn.addEventListener('click', () => this.togglePlay());

    // Center play button
    this.centerPlayBtn.addEventListener('click', () => this.togglePlay());

    // Progress bar - click to seek
    this.progressBar.addEventListener('click', (e) => this.seekTo(e));

    // Progress bar - drag to seek
    this.initProgressDrag();

    // Volume - click to toggle mute
    this.volumeBtn.addEventListener('click', () => this.toggleMute());

    // Vertical volume popup - show on hover
    this.volumeControl.addEventListener('mouseenter', () => this.showVolumePopup());
    this.volumeControl.addEventListener('mouseleave', () => this.hideVolumePopup());

    // Vertical volume slider interaction
    this.initVerticalVolume();

    // Speed menu
    this.speedBtn.addEventListener('click', () => {
      this.speedMenu.classList.toggle('visible');
      this.aspectMenu.classList.remove('visible');
    });

    // Speed options
    this.speedMenu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const speed = parseFloat(e.target.dataset.speed);
        this.setSpeed(speed);
        this.speedMenu.classList.remove('visible');
      });
    });

    // Aspect ratio menu
    this.aspectBtn.addEventListener('click', () => {
      this.aspectMenu.classList.toggle('visible');
      this.speedMenu.classList.remove('visible');
    });

    // Aspect options
    this.aspectMenu.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const aspect = e.target.dataset.aspect;
        this.setAspectRatio(aspect);
        this.aspectMenu.classList.remove('visible');
      });
    });

    // Loop
    this.loopBtn.addEventListener('click', () => this.toggleLoop());

    // Fullscreen
    this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());

    // Close menus on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.speed-control')) {
        this.speedMenu.classList.remove('visible');
      }
      if (!e.target.closest('.aspect-control')) {
        this.aspectMenu.classList.remove('visible');
      }
      if (!e.target.closest('.volume-control')) {
        this.hideVolumePopup();
      }
    });

    // Keyboard shortcuts handled by shortcut-manager
  }

  bindWindowControls() {
    // Minimize button
    this.minimizeBtn.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.minimizeWindow();
      }
    });

    // Maximize button
    this.maximizeBtn.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.maximizeWindow();
      }
    });

    // Close button
    this.closeBtn.addEventListener('click', () => {
      if (window.electronAPI) {
        window.electronAPI.closeWindow();
      }
    });
  }

  async openVideoDialog() {
    try {
      const result = await window.electronAPI.openVideoDialog();
      if (!result.canceled && result.filePaths.length > 0) {
        await this.loadVideo(result.filePaths[0]);
      }
    } catch (error) {
      console.error('Failed to open video dialog:', error);
    }
  }

  async loadVideo(filePath) {
    try {
      this.loadingIndicator.classList.add('visible');
      this.currentVideoPath = filePath;

      // Convert to file:// URL for local files
      const fileUrl = `file://${filePath.replace(/\\/g, '/')}`;
      this.video.src = fileUrl;
      this.video.load();

      window.videoPlayerApp.currentVideoPath = filePath;
      window.videoPlayerApp.showToast('视频加载成功', 'success');
    } catch (error) {
      console.error('Failed to load video:', error);
      this.loadingIndicator.classList.remove('visible');
      window.videoPlayerApp.showToast('视频加载失败', 'error');
    }
  }

  togglePlay() {
    if (!this.video.src || this.video.src === '' || this.currentVideoPath === null) {
      return;
    }

    if (this.video.paused) {
      this.video.play().catch(err => {
        console.error('Play failed:', err);
      });
    } else {
      this.video.pause();
    }
  }

  updatePlayButton() {
    const playIcon = this.playBtn.querySelector('.play-icon');
    const pauseIcon = this.playBtn.querySelector('.pause-icon');

    if (this.isPlaying) {
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
    } else {
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
    }
  }

  updateProgress() {
    const progress = (this.video.currentTime / this.video.duration) * 100;
    this.progressPlayed.style.width = `${progress}%`;
    this.progressThumb.style.left = `${progress}%`;
    this.currentTimeDisplay.textContent = this.formatTime(this.video.currentTime);

    // Notify subtitle module
    if (window.subtitleNav) {
      window.subtitleNav.onTimeUpdate(this.video.currentTime);
    }
  }

  updateBuffered() {
    if (this.video.buffered.length > 0) {
      const bufferedEnd = this.video.buffered.end(this.video.buffered.length - 1);
      const duration = this.video.duration;
      if (duration > 0) {
        const bufferedPercent = (bufferedEnd / duration) * 100;
        this.progressBuffered.style.width = `${bufferedPercent}%`;
      }
    }
  }

  seekTo(e) {
    const rect = this.progressBar.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    this.video.currentTime = pos * this.video.duration;
  }

  initProgressDrag() {
    let isDragging = false;

    const updateProgressFromEvent = (e) => {
      const rect = this.progressBar.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      this.video.currentTime = pos * this.video.duration;
    };

    this.progressBar.addEventListener('mousedown', (e) => {
      isDragging = true;
      updateProgressFromEvent(e);
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        updateProgressFromEvent(e);
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  toggleMute() {
    this.video.muted = !this.video.muted;
    this.updateVolumeIcon();
  }

  setVolume(value) {
    this.video.volume = value;
    this.video.muted = value === 0;
    this.updateVolumeIcon();
    this.updateVerticalVolumeUI();
  }

  updateVolumeIcon() {
    const volumeHigh = this.volumeBtn.querySelector('.volume-high-icon');
    const volumeLow = this.volumeBtn.querySelector('.volume-low-icon');
    const volumeMute = this.volumeBtn.querySelector('.volume-mute-icon');

    const volume = this.video.muted ? 0 : this.video.volume;

    if (volume === 0) {
      volumeHigh.style.display = 'none';
      volumeLow.style.display = 'none';
      volumeMute.style.display = 'block';
    } else if (volume < 0.5) {
      volumeHigh.style.display = 'none';
      volumeLow.style.display = 'block';
      volumeMute.style.display = 'none';
    } else {
      volumeHigh.style.display = 'block';
      volumeLow.style.display = 'none';
      volumeMute.style.display = 'none';
    }
  }

  showVolumePopup() {
    if (this.volumeVerticalPopup) {
      this.volumeVerticalPopup.classList.add('visible');
    }
  }

  hideVolumePopup() {
    if (this.volumeVerticalPopup) {
      this.volumeVerticalPopup.classList.remove('visible');
    }
  }

  updateVerticalVolumeUI() {
    const volume = this.video.muted ? 0 : this.video.volume;
    const percent = volume * 100;

    if (this.volumeVerticalFill) {
      this.volumeVerticalFill.style.height = `${percent}%`;
    }

    if (this.volumeVerticalThumb) {
      const trackHeight = 100;
      const thumbPosition = (1 - volume) * trackHeight;
      this.volumeVerticalThumb.style.bottom = `${percent}%`;
      this.volumeVerticalThumb.style.transform = 'translateX(-50%) translateY(50%)';
    }

    if (this.volumeVerticalValue) {
      this.volumeVerticalValue.textContent = `${Math.round(percent)}%`;
    }
  }

  initVerticalVolume() {
    const track = this.volumeVerticalPopup.querySelector('.volume-vertical-track');
    if (!track) return;

    let isDragging = false;

    const updateVolumeFromEvent = (e) => {
      const rect = track.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const percent = Math.max(0, Math.min(1, 1 - y / rect.height));
      this.setVolume(percent);
    };

    track.addEventListener('mousedown', (e) => {
      isDragging = true;
      updateVolumeFromEvent(e);
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        updateVolumeFromEvent(e);
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
    });
  }

  setSpeed(speed) {
    this.currentSpeed = speed;
    this.video.playbackRate = speed;
    this.speedDisplay.textContent = `${speed}x`;

    // Update active state
    this.speedMenu.querySelectorAll('button').forEach(btn => {
      btn.classList.toggle('active', parseFloat(btn.dataset.speed) === speed);
    });
  }

  setAspectRatio(aspect) {
    this.currentAspect = aspect;
    this.videoContainer.classList.remove('aspect-16-9', 'aspect-4-3', 'aspect-fill');

    switch (aspect) {
      case '16:9':
        this.videoContainer.classList.add('aspect-16-9');
        break;
      case '4:3':
        this.videoContainer.classList.add('aspect-4-3');
        break;
      case 'fill':
        this.videoContainer.classList.add('aspect-fill');
        break;
      default:
        // Auto - no class added
        break;
    }

    // Update active state
    this.aspectMenu.querySelectorAll('button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.aspect === aspect);
    });
  }

  toggleLoop() {
    this.isLooping = !this.isLooping;
    this.video.loop = this.isLooping;
    this.loopBtn.classList.toggle('active', this.isLooping);
  }

  async toggleFullscreen() {
    try {
      const isFullScreen = await window.electronAPI.toggleFullscreen();
      this.updateFullscreenIcon(isFullScreen);
    } catch (error) {
      console.error('Failed to toggle fullscreen:', error);
    }
  }

  updateFullscreenIcon(isFullScreen) {
    if (isFullScreen) {
      this.enterFsIcon.style.display = 'none';
      this.exitFsIcon.style.display = 'block';
    } else {
      this.enterFsIcon.style.display = 'block';
      this.exitFsIcon.style.display = 'none';
    }
  }

  formatTime(seconds) {
    if (isNaN(seconds) || !isFinite(seconds)) return '00:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  enableSubtitleButtons() {
    // Enable subtitle navigation buttons if subtitle is loaded
    if (window.subtitleNav && window.subtitleNav.subtitles.length > 0) {
      this.subtitlePrevBtn.disabled = false;
      this.subtitleNextBtn.disabled = false;
      this.subtitleToggleBtn.disabled = false;
    }
  }

  async autoLoadSubtitle() {
    if (this.currentVideoPath) {
      const videoDir = await window.electronAPI.getFileDir(this.currentVideoPath);
      const videoName = this.currentVideoPath.split(/[\\/]/).pop().replace(/\.[^/.]+$/, '');

      // Supported subtitle extensions
      const subtitleExtensions = ['srt', 'vtt', 'ass', 'ssa', 'lrc'];

      for (const ext of subtitleExtensions) {
        const subtitlePath = `${videoDir}/${videoName}.${ext}`;
        const exists = await window.electronAPI.checkFileExists(subtitlePath);
        if (exists) {
          const parseResult = await window.electronAPI.parseSubtitle(subtitlePath);
          if (parseResult.success && parseResult.subtitles.length > 0) {
            window.subtitleParser.currentSubtitleFile = subtitlePath;
            window.subtitleParser.currentFormat = parseResult.format || ext;
            window.subtitleParser.subtitles = parseResult.subtitles;
            window.subtitleParser.isLoaded = true;
            window.subtitleParser.updateSubtitleInfo();
            window.subtitleParser.enableSubtitleControls();
            if (window.subtitleNav) {
              window.subtitleNav.setSubtitles(parseResult.subtitles);
            }
            const extName = ext.toUpperCase();
            window.videoPlayerApp.showToast(`已自动加载同目录 [${extName}] 字幕`, 'info');
            return;
          }
        }
      }
    }
  }

  getCurrentTime() {
    return this.video.currentTime;
  }

  setCurrentTime(time) {
    this.video.currentTime = time;
  }

  getPlaybackState() {
    return !this.video.paused;
  }

  getDuration() {
    return this.video.duration;
  }
}

// Export for global access
window.VideoPlayer = VideoPlayer;
