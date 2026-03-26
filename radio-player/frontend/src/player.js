const POLL_INTERVAL = 60_000;
const SKIP_DELAY = 1500;

export function createPlayer() {
  const audio = new Audio();
  let tracks = [];
  let currentTrackId = null;
  let isPlaying = false;
  let hasUserInteracted = false;
  let errorCount = 0;
  const MAX_CONSECUTIVE_ERRORS = 5;

  // DOM elements
  const els = {
    playlistName: document.getElementById('playlist-name'),
    trackTitle: document.getElementById('track-title'),
    playBtn: document.getElementById('play-btn'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    progressBar: document.getElementById('progress-bar'),
    currentTime: document.getElementById('current-time'),
    duration: document.getElementById('duration'),
    volumeSlider: document.getElementById('volume-slider'),
    equalizer: document.getElementById('equalizer'),
    emptyState: document.getElementById('empty-state'),
    statusMessage: document.getElementById('status-message'),
    nowPlayingSection: document.getElementById('now-playing-section'),
    progressSection: document.getElementById('progress-section'),
    controls: document.getElementById('controls'),
    volumeSection: document.getElementById('volume-section')
  };

  // Restore volume from localStorage
  const savedVolume = localStorage.getItem('radio-volume');
  if (savedVolume !== null) {
    audio.volume = parseFloat(savedVolume);
    els.volumeSlider.value = audio.volume;
  } else {
    audio.volume = 0.7;
  }

  function getCurrentIndex() {
    if (!currentTrackId) return -1;
    return tracks.findIndex(t => t.id === currentTrackId);
  }

  function updateUI() {
    const hasTracks = tracks.length > 0;

    els.emptyState.hidden = hasTracks;
    els.nowPlayingSection.style.display = hasTracks ? '' : 'none';
    els.progressSection.style.display = hasTracks ? '' : 'none';
    els.controls.style.display = hasTracks ? '' : 'none';
    els.volumeSection.style.display = hasTracks ? '' : 'none';

    els.playBtn.disabled = !hasTracks;
    els.prevBtn.disabled = !hasTracks;
    els.nextBtn.disabled = !hasTracks;

    if (!hasTracks) {
      els.trackTitle.textContent = 'No tracks available';
      return;
    }

    const idx = getCurrentIndex();
    const track = idx >= 0 ? tracks[idx] : tracks[0];
    els.trackTitle.textContent = track.title;

    els.playBtn.textContent = isPlaying ? '⏸' : '▶';
    els.playBtn.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play');
    els.equalizer.classList.toggle('playing', isPlaying);
  }

  function showStatus(msg, duration = 3000) {
    els.statusMessage.textContent = msg;
    els.statusMessage.hidden = false;
    setTimeout(() => { els.statusMessage.hidden = true; }, duration);
  }

  function formatTime(seconds) {
    if (!seconds || !isFinite(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function loadTrack(trackId, autoplay = false) {
    const track = tracks.find(t => t.id === trackId);
    if (!track) return;

    currentTrackId = trackId;
    audio.src = track.url;

    if (autoplay && hasUserInteracted) {
      isPlaying = true;
      updateUI();

      const tryPlay = () => {
        audio.play().catch(() => {
          showStatus('Playback failed, skipping…');
          skipToNext();
        });
      };

      // Wait for enough data if not ready yet
      if (audio.readyState >= 2) {
        tryPlay();
      } else {
        audio.addEventListener('canplay', tryPlay, { once: true });
      }
    } else {
      audio.load();
      updateUI();
    }
  }

  function skipToNext() {
    if (tracks.length === 0) return;
    const idx = getCurrentIndex();
    const nextIdx = (idx + 1) % tracks.length;
    errorCount++;

    if (errorCount >= MAX_CONSECUTIVE_ERRORS) {
      showStatus('No playable tracks found');
      isPlaying = false;
      updateUI();
      return;
    }

    setTimeout(() => loadTrack(tracks[nextIdx].id, true), SKIP_DELAY);
  }

  function playNext() {
    if (tracks.length === 0) return;
    errorCount = 0;
    const idx = getCurrentIndex();
    const nextIdx = (idx + 1) % tracks.length;
    loadTrack(tracks[nextIdx].id, true);
  }

  function playPrev() {
    if (tracks.length === 0) return;
    errorCount = 0;
    const idx = getCurrentIndex();
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    loadTrack(tracks[prevIdx].id, true);
  }

  function togglePlay() {
    if (tracks.length === 0) return;
    hasUserInteracted = true;
    errorCount = 0;

    if (!currentTrackId || !audio.src) {
      loadTrack(currentTrackId || tracks[0].id, true);
      return;
    }

    if (isPlaying) {
      audio.pause();
      isPlaying = false;
    } else {
      audio.play().catch(() => {
        showStatus('Playback failed');
      });
      isPlaying = true;
    }
    updateUI();
  }

  // Audio events
  audio.addEventListener('ended', () => {
    playNext();
  });

  audio.addEventListener('error', () => {
    if (!currentTrackId) return;
    showStatus('Track error, skipping…');
    skipToNext();
  });

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    els.progressBar.value = pct;
    els.currentTime.textContent = formatTime(audio.currentTime);
  });

  audio.addEventListener('loadedmetadata', () => {
    els.duration.textContent = formatTime(audio.duration);
    els.progressBar.value = 0;
  });

  audio.addEventListener('playing', () => {
    errorCount = 0;
  });

  // UI events
  els.playBtn.addEventListener('click', togglePlay);

  els.nextBtn.addEventListener('click', () => {
    hasUserInteracted = true;
    playNext();
  });

  els.prevBtn.addEventListener('click', () => {
    hasUserInteracted = true;
    playPrev();
  });

  els.progressBar.addEventListener('input', () => {
    if (!audio.duration) return;
    audio.currentTime = (els.progressBar.value / 100) * audio.duration;
  });

  els.volumeSlider.addEventListener('input', () => {
    audio.volume = parseFloat(els.volumeSlider.value);
    localStorage.setItem('radio-volume', audio.volume);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowRight':
        e.preventDefault();
        hasUserInteracted = true;
        playNext();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        hasUserInteracted = true;
        playPrev();
        break;
    }
  });

  // Fetch and refresh tracks
  async function fetchTracks() {
    try {
      const res = await fetch('/api/tracks');
      if (res.status === 304) return;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      document.title = data.playlistName;
      els.playlistName.textContent = data.playlistName;

      const newTracks = data.tracks;

      if (tracks.length === 0 && newTracks.length > 0) {
        // First load
        tracks = newTracks;
        currentTrackId = tracks[0].id;
        updateUI();
        return;
      }

      tracks = newTracks;

      if (tracks.length === 0) {
        currentTrackId = null;
        isPlaying = false;
        audio.pause();
        audio.removeAttribute('src');
        updateUI();
        return;
      }

      // If current track was removed, it will finish naturally then advance
      updateUI();
    } catch (err) {
      console.error('Failed to fetch tracks:', err);
      showStatus('Could not refresh playlist');
    }
  }

  // Initial load and polling
  fetchTracks();
  setInterval(fetchTracks, POLL_INTERVAL);

  return { audio, togglePlay, playNext, playPrev };
}
