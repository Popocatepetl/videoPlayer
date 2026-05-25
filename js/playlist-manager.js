/**
 * Playlist Manager Module
 * Manages video playlist with drawer UI
 */
class PlaylistManager {
  constructor() {
    // DOM Elements
    this.drawer = document.getElementById('playlistDrawer');
    this.content = document.getElementById('playlistContent');
    this.items = document.getElementById('playlistItems');
    this.empty = document.getElementById('playlistEmpty');
    this.addBtn = document.getElementById('playlistAddBtn');
    this.appContainer = document.getElementById('app');

    // State
    this.playlist = [];
    this.currentIndex = -1;
    this.isOpen = false;
    this.autoOpenTimeout = null;
    this.autoCloseTimeout = null;

    // Settings
    this.hoverZoneWidth = 30; // pixels from edge to trigger auto-open
    this.autoOpenDelay = 200; // ms before auto-open
    this.autoCloseDelay = 300; // ms before auto-close

    this.init();
  }

  init() {
    this.bindEvents();
    this.loadFromStorage();
  }

  bindEvents() {
    // Add video button
    this.addBtn.addEventListener('click', () => {
      this.openAddDialog();
    });

    // Mouse movement detection for auto-open/close - use document for full coverage
    document.addEventListener('mousemove', (e) => {
      this.handleMouseMove(e);
    });

    // Keep drawer open when hovering over it
    this.drawer.addEventListener('mouseenter', () => {
      this.cancelClose();
    });

    this.drawer.addEventListener('mouseleave', () => {
      this.scheduleClose();
    });

    // Keyboard shortcut to toggle playlist
    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  handleMouseMove(e) {
    const windowWidth = window.innerWidth;
    const mouseX = e.clientX;

    // Check if mouse is near the right edge
    if (windowWidth - mouseX <= this.hoverZoneWidth) {
      this.cancelClose();
      this.open();
    } else if (this.isOpen && !this.isMouseOverDrawer(e)) {
      this.scheduleClose();
    }
  }

  isMouseOverDrawer(e) {
    const rect = this.drawer.getBoundingClientRect();
    return e.clientX >= rect.left && e.clientX <= rect.right &&
           e.clientY >= rect.top && e.clientY <= rect.bottom;
  }

  scheduleOpen() {
    this.cancelClose();
    if (!this.isOpen) {
      this.autoOpenTimeout = setTimeout(() => {
        this.open();
      }, this.autoOpenDelay);
    }
  }

  scheduleClose() {
    this.cancelOpen();
    if (this.isOpen) {
      this.autoCloseTimeout = setTimeout(() => {
        this.close();
      }, this.autoCloseDelay);
    }
  }

  cancelOpen() {
    if (this.autoOpenTimeout) {
      clearTimeout(this.autoOpenTimeout);
      this.autoOpenTimeout = null;
    }
  }

  cancelClose() {
    if (this.autoCloseTimeout) {
      clearTimeout(this.autoCloseTimeout);
      this.autoCloseTimeout = null;
    }
  }

  open() {
    this.isOpen = true;
    this.drawer.classList.add('open');
  }

  close() {
    this.isOpen = false;
    this.drawer.classList.remove('open');
  }

  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  async openAddDialog() {
    try {
      const result = await window.electronAPI.openVideoDialog();
      if (!result.canceled && result.filePaths.length > 0) {
        for (const filePath of result.filePaths) {
          this.addVideo(filePath);
        }
      }
    } catch (error) {
      console.error('Failed to open video dialog:', error);
    }
  }

  addVideo(filePath) {
    // Check if already in playlist
    if (this.playlist.some(v => v.path === filePath)) {
      window.videoPlayerApp.showToast('视频已在播放列表中', 'warning');
      return;
    }

    const fileName = filePath.split(/[\\/]/).pop();
    const video = {
      path: filePath,
      name: fileName,
      duration: null,
      index: this.playlist.length
    };

    this.playlist.push(video);
    this.renderPlaylist();
    this.saveToStorage();

    // If this is the first video, load it
    if (this.playlist.length === 1) {
      this.playVideo(0);
    }

    window.videoPlayerApp.showToast(`已添加: ${video.name}`, 'success');
  }

  removeVideo(index) {
    if (index < 0 || index >= this.playlist.length) return;

    this.playlist.splice(index, 1);

    // Update indices
    this.playlist.forEach((v, i) => {
      v.index = i;
    });

    // Adjust current index
    if (this.currentIndex >= this.playlist.length) {
      this.currentIndex = this.playlist.length - 1;
    } else if (index < this.currentIndex) {
      this.currentIndex--;
    }

    this.renderPlaylist();
    this.saveToStorage();

    // If playlist is empty, unload current video
    if (this.playlist.length === 0) {
      this.currentIndex = -1;
      if (window.videoPlayer) {
        window.videoPlayer.video.src = '';
      }
    }
  }

  playVideo(index) {
    if (index < 0 || index >= this.playlist.length) return;

    this.currentIndex = index;
    const video = this.playlist[index];

    if (window.videoPlayer) {
      window.videoPlayer.loadVideo(video.path);
    }

    this.renderPlaylist();
  }

  playNext() {
    if (this.playlist.length === 0) return;

    let nextIndex = this.currentIndex + 1;
    if (nextIndex >= this.playlist.length) {
      nextIndex = 0; // Loop to start
    }

    this.playVideo(nextIndex);
  }

  playPrevious() {
    if (this.playlist.length === 0) return;

    let prevIndex = this.currentIndex - 1;
    if (prevIndex < 0) {
      prevIndex = this.playlist.length - 1; // Loop to end
    }

    this.playVideo(prevIndex);
  }

  renderPlaylist() {
    if (this.playlist.length === 0) {
      this.empty.style.display = 'flex';
      this.items.innerHTML = '';
      return;
    }

    this.empty.style.display = 'none';

    this.items.innerHTML = this.playlist.map((video, index) => `
      <div class="playlist-item ${index === this.currentIndex ? 'active' : ''}" data-index="${index}">
        <div class="playlist-item-thumb">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="5 3 19 12 5 21 5 3"/>
          </svg>
        </div>
        <div class="playlist-item-info">
          <div class="playlist-item-name" title="${video.name}">${video.name}</div>
          <div class="playlist-item-duration">${video.duration ? this.formatDuration(video.duration) : '加载中...'}</div>
        </div>
        <button class="playlist-item-remove" data-index="${index}" title="移除">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    `).join('');

    // Bind click events
    this.items.querySelectorAll('.playlist-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (!e.target.closest('.playlist-item-remove')) {
          const index = parseInt(item.dataset.index, 10);
          this.playVideo(index);
        }
      });
    });

    this.items.querySelectorAll('.playlist-item-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const index = parseInt(btn.dataset.index, 10);
        this.removeVideo(index);
      });
    });
  }

  updateVideoDuration(path, duration) {
    const video = this.playlist.find(v => v.path === path);
    if (video) {
      video.duration = duration;
      this.renderPlaylist();
    }
  }

  formatDuration(seconds) {
    if (!seconds || isNaN(seconds)) return '00:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  saveToStorage() {
    try {
      const data = this.playlist.map(v => ({ path: v.path, name: v.name }));
      localStorage.setItem('video-player-playlist', JSON.stringify(data));
    } catch (e) {
      console.log('Failed to save playlist:', e);
    }
  }

  loadFromStorage() {
    try {
      const data = localStorage.getItem('video-player-playlist');
      if (data) {
        const items = JSON.parse(data);
        if (Array.isArray(items) && items.length > 0) {
          this.checkExistingFiles(items);
        }
      }
    } catch (e) {
      console.log('Failed to load playlist:', e);
    }
  }

  async checkExistingFiles(items) {
    const existingItems = [];

    for (const item of items) {
      try {
        const exists = await window.electronAPI.checkFileExists(item.path);
        if (exists) {
          existingItems.push(item);
        }
      } catch (e) {
        // File doesn't exist, skip
      }
    }

    if (existingItems.length > 0) {
      this.playlist = existingItems.map((v, i) => ({ ...v, index: i }));
      this.renderPlaylist();

      if (window.videoPlayer) {
        this.playVideo(0);
      }
    }
  }

  getCurrentVideo() {
    if (this.currentIndex >= 0 && this.currentIndex < this.playlist.length) {
      return this.playlist[this.currentIndex];
    }
    return null;
  }

  getNextVideo() {
    if (this.playlist.length === 0) return null;
    const nextIndex = (this.currentIndex + 1) % this.playlist.length;
    return this.playlist[nextIndex];
  }

  hasNext() {
    return this.playlist.length > 1;
  }

  hasPrevious() {
    return this.playlist.length > 1;
  }

  isEmpty() {
    return this.playlist.length === 0;
  }
}

// Export for global access
window.PlaylistManager = PlaylistManager;
