import { PALETTES } from './palettes.js';
import { AudioEngine } from './audioEngine.js';
import { generateIndustrialDemoBeat } from './demoSynth.js';
import { ShaderEngine } from './shaderEngine.js';
import { VisualModes } from './visualModes.js';
import { HudRenderer } from './hudRenderer.js';
import { WaveformTrimmer } from './waveformTrimmer.js';
import { VideoExporter } from './recorder.js';
import { GENRES, GENRE_MAP, VISUALIZERS, VISUALIZER_MAP, getVisualizersByGenre } from './visualizers/registry.js';

const STORAGE_KEY = 'ferro_telemetry_producer_v3';

const ASPECT_CONFIGS = {
  '9:16': { w1080: 1080, h1080: 1920, w720: 720, h720: 1280, label: '9:16 REELS', cssClass: '' },
  '4:5':  { w1080: 1080, h1080: 1350, w720: 720, h720: 900,  label: '4:5 FEED',   cssClass: 'ratio-4-5' },
  '1:1':  { w1080: 1080, h1080: 1080, w720: 720, h720: 720,  label: '1:1 SQUARE', cssClass: 'ratio-1-1' }
};

class App {
  constructor() {
    this.canvas = document.getElementById('masterCanvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });

    this.audio = new AudioEngine();
    this.shader = new ShaderEngine();
    this.visuals = new VisualModes();
    this.hud = new HudRenderer();
    this.exporter = new VideoExporter(this.canvas, this.audio);

    const saved = this._loadSavedProfile();

    this.state = {
      activeTab: saved.activeTab || 'industrial', // genre id or 'favorites'
      visualizerId: saved.visualizerId && VISUALIZER_MAP[saved.visualizerId] ? saved.visualizerId : 'ind_sonar',
      modeCode: 'IND-03 // SONAR // TERRAIN',
      shaderMode: 2,
      autoTuneGenre: saved.autoTuneGenre !== undefined ? saved.autoTuneGenre : true,
      favorites: new Set(Array.isArray(saved.favorites) ? saved.favorites : ['ind_sonar', 'xeno_tesseract', 'xeno_attractor']),
      paletteId: saved.paletteId && PALETTES[saved.paletteId] ? saved.paletteId : 'tungsten',
      aspect: saved.aspect && ASPECT_CONFIGS[saved.aspect] ? saved.aspect : '9:16',
      aspectLabel: ASPECT_CONFIGS[saved.aspect || '9:16']?.label || '9:16 REELS',
      exportRes: saved.exportRes || '1080',
      hudDensity: saved.hudDensity || 'full',
      title: 'CHAOS_DROP',
      artist: saved.artist || 'PROD. BY // @YOURHANDLE',
      bpm: '144',
      keyTag: saved.keyTag || 'RAW // MASTER',
      logoImage: null,
      theaterMode: false,
      params: { ...GENRE_MAP.industrial.drive }
    };

    this.trimmer = new WaveformTrimmer(
      document.getElementById('waveformCanvas'),
      this.audio,
      () => this._updateTimeRangeReadout()
    );

    this.lastFrameTime = performance.now();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.uiMeterTimer = 0;
    this.dragDepth = 0;

    this._cacheDom();
    this._hydrateInputsFromState();
    this._renderGenreTabs();
    this._renderVisualizerCards();
    this._bindEvents();

    // Select initial visualizer cleanly
    this._selectVisualizer(this.state.visualizerId, false);
    this._applyPalette(this.state.paletteId, false);
    this._applyCanvasResolution();
    this.dom.codecReadout.textContent = this.exporter.selectedMime.label;

    // Load user's chaotic demo beat (assets/demo_chaotic.mp3 with synth fallback)
    this._loadDemoBeat(false);

    requestAnimationFrame((t) => this._loop(t));
  }

  _loadSavedProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  _saveProfile() {
    try {
      const payload = {
        activeTab: this.state.activeTab,
        visualizerId: this.state.visualizerId,
        autoTuneGenre: this.state.autoTuneGenre,
        favorites: Array.from(this.state.favorites),
        paletteId: this.state.paletteId,
        aspect: this.state.aspect,
        exportRes: this.state.exportRes,
        hudDensity: this.state.hudDensity,
        artist: this.state.artist,
        keyTag: this.state.keyTag
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      appShell: $('appShell'),
      globalDropOverlay: $('globalDropOverlay'),
      btnTheater: $('btnTheater'),
      statusLed: $('statusLed'),
      statusText: $('statusText'),
      fpsReadout: $('fpsReadout'),
      resReadout: $('resReadout'),
      codecReadout: $('codecReadout'),

      dropzone: $('dropzone'),
      dropzoneTitle: $('dropzoneTitle'),
      dropzoneSub: $('dropzoneSub'),
      audioFileInput: $('audioFileInput'),
      btnLoadDemo: $('btnLoadDemo'),

      genreTabs: $('genreTabs'),
      genreSubtitle: $('genreSubtitle'),
      toggleAutoTune: $('toggleAutoTune'),
      btnRandomize: $('btnRandomize'),
      modeGrid: $('modeGrid'),

      paletteRow: $('paletteRow'),
      aspectRow: $('aspectRow'),
      toggleSafeZone: $('toggleSafeZone'),
      igSafeOverlay: $('igSafeOverlay'),
      viewportFrame: $('viewportFrame'),

      inputTitle: $('inputTitle'),
      inputArtist: $('inputArtist'),
      inputBpm: $('inputBpm'),
      inputKey: $('inputKey'),
      selectHudDensity: $('selectHudDensity'),
      logoFileInput: $('logoFileInput'),
      btnUploadLogo: $('btnUploadLogo'),
      btnClearLogo: $('btnClearLogo'),

      btnPlayPause: $('btnPlayPause'),
      playIcon: $('playIcon'),
      playLabel: $('playLabel'),
      btnRestart: $('btnRestart'),
      btnAutoDrop: $('btnAutoDrop'),
      toggleLoop: $('toggleLoop'),
      timeRangeReadout: $('timeRangeReadout'),
      trimmerEmpty: $('trimmerEmpty'),

      selectExportRes: $('selectExportRes'),
      btnExportVideo: $('btnExportVideo'),
      btnExportLabel: $('btnExportLabel'),
      exportProgressWrap: $('exportProgressWrap'),
      exportProgressBar: $('exportProgressBar'),
      exportProgressText: $('exportProgressText'),
      btnCancelExport: $('btnCancelExport'),
      recOverlay: $('recOverlay'),
      recOverlayText: $('recOverlayText'),

      beatLed: $('beatLed'),
      clapLed: $('clapLed'),
      leadLed: $('leadLed'),
      clipLed: $('clipLed'),
      mSub: $('mSub'),
      mKick: $('mKick'),
      mClap: $('mClap'),
      mLead: $('mLead'),
      mHat: $('mHat'),
      mChaos: $('mChaos'),
      statSubHz: $('statSubHz'),
      statLeadHz: $('statLeadHz'),
      statDb: $('statDb'),
      statChaos: $('statChaos'),
      phaseNeedle: $('phaseNeedle'),
      toggleAgc: $('toggleAgc'),
      btnResetParams: $('btnResetParams')
    };
  }

  _hydrateInputsFromState() {
    this.dom.inputTitle.value = this.state.title;
    this.dom.inputArtist.value = this.state.artist;
    this.dom.inputBpm.value = this.state.bpm;
    this.dom.inputKey.value = this.state.keyTag;
    this.dom.selectHudDensity.value = this.state.hudDensity;
    this.dom.selectExportRes.value = this.state.exportRes;
    this.dom.toggleAutoTune.checked = this.state.autoTuneGenre;
    this.dom.aspectRow.querySelectorAll('.seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.aspect === this.state.aspect);
    });
  }

  _renderGenreTabs() {
    const html = GENRES.map(g => `
      <button class="genre-tab ${this.state.activeTab === g.id ? 'active' : ''}" data-genre="${g.id}" title="${g.fullName}">
        ${g.label}
      </button>
    `).join('') + `
      <button class="genre-tab fav-tab ${this.state.activeTab === 'favorites' ? 'active' : ''}" data-genre="favorites">
        ★ FAVORITES (${this.state.favorites.size})
      </button>
    `;
    this.dom.genreTabs.innerHTML = html;

    if (this.state.activeTab === 'favorites') {
      this.dom.genreSubtitle.textContent = 'Your starred go-to rigs across all 6 genres';
    } else {
      const g = GENRE_MAP[this.state.activeTab];
      this.dom.genreSubtitle.textContent = g ? g.subtitle : '';
    }
  }

  _renderVisualizerCards() {
    const list = this.state.activeTab === 'favorites'
      ? VISUALIZERS.filter(v => this.state.favorites.has(v.id))
      : getVisualizersByGenre(this.state.activeTab);

    if (list.length === 0) {
      this.dom.modeGrid.innerHTML = `<div class="mode-empty-favs">Click ★ on any visualizer card to pin your favorites here.</div>`;
      return;
    }

    this.dom.modeGrid.innerHTML = list.map((v, idx) => {
      const active = v.id === this.state.visualizerId;
      const starred = this.state.favorites.has(v.id);
      const tags = (v.tags || []).map(t => `<span class="mode-tag">${t}</span>`).join('');
      return `
        <div class="mode-card ${active ? 'active' : ''}" data-viz="${v.id}" role="button" tabindex="0">
          <div class="mode-card-top">
            <span class="mode-code">${v.code} · [${idx + 1}]</span>
            <button class="fav-star ${starred ? 'starred' : ''}" data-fav="${v.id}" title="Toggle Favorite" type="button">★</button>
          </div>
          <span class="mode-name">${v.name}</span>
          <span class="mode-desc">${v.desc}</span>
          <div class="mode-tags">${tags}</div>
        </div>
      `;
    }).join('');
  }

  _bindEvents() {
    // Full-window drag & drop anywhere on page
    window.addEventListener('dragenter', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        this.dragDepth++;
        this.dom.globalDropOverlay.classList.remove('hidden');
      }
    });
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
    });
    window.addEventListener('dragleave', () => {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0) {
        this.dom.globalDropOverlay.classList.add('hidden');
      }
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dragDepth = 0;
      this.dom.globalDropOverlay.classList.add('hidden');
      const file = e.dataTransfer?.files?.[0];
      if (file && (file.type.startsWith('audio/') || /\.(wav|mp3|flac|ogg|m4a)$/i.test(file.name))) {
        this._handleAudioFile(file);
      }
    });

    // Dedicated dropzone browse click
    const dz = this.dom.dropzone;
    dz.addEventListener('click', () => this.dom.audioFileInput.click());
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') this.dom.audioFileInput.click();
    });
    this.dom.audioFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this._handleAudioFile(file);
    });

    this.dom.btnLoadDemo.addEventListener('click', () => this._loadDemoBeat(true));

    // Focus / Theater Mode toggle
    this.dom.btnTheater.addEventListener('click', () => this._toggleTheaterMode());

    // Genre Tabs
    this.dom.genreTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.genre-tab');
      if (!btn) return;
      this._switchGenreTab(btn.dataset.genre);
    });

    // Auto-Tune toggle
    this.dom.toggleAutoTune.addEventListener('change', (e) => {
      this.state.autoTuneGenre = e.target.checked;
      this._saveProfile();
    });

    // Randomize combo button
    this.dom.btnRandomize.addEventListener('click', () => this._randomizeInGenre());

    // Visualizer Cards + Favorite Stars
    this.dom.modeGrid.addEventListener('click', (e) => {
      const star = e.target.closest('.fav-star');
      if (star) {
        e.stopPropagation();
        this._toggleFavorite(star.dataset.fav);
        return;
      }
      const card = e.target.closest('.mode-card');
      if (!card) return;
      this._selectVisualizer(card.dataset.viz, false);
    });

    // Palettes
    this.dom.paletteRow.addEventListener('click', (e) => {
      const btn = e.target.closest('.swatch');
      if (!btn) return;
      this._applyPalette(btn.dataset.palette, true);
    });

    // Aspect ratios
    this.dom.aspectRow.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      this.dom.aspectRow.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.state.aspect = btn.dataset.aspect;
      this.state.aspectLabel = ASPECT_CONFIGS[this.state.aspect].label;
      this._applyCanvasResolution();
      this._saveProfile();
    });

    // Export resolution
    this.dom.selectExportRes.addEventListener('change', (e) => {
      this.state.exportRes = e.target.value;
      this._applyCanvasResolution();
      this._saveProfile();
    });

    // IG Safe Zone Overlay toggle
    this.dom.toggleSafeZone.addEventListener('change', (e) => {
      this.dom.igSafeOverlay.classList.toggle('hidden', !e.target.checked);
    });

    // Baked metadata inputs (auto-save producer tag & preferences)
    this.dom.inputTitle.addEventListener('input', (e) => { this.state.title = e.target.value; });
    this.dom.inputArtist.addEventListener('input', (e) => { this.state.artist = e.target.value; this._saveProfile(); });
    this.dom.inputBpm.addEventListener('input', (e) => { this.state.bpm = e.target.value; });
    this.dom.inputKey.addEventListener('input', (e) => { this.state.keyTag = e.target.value; this._saveProfile(); });
    this.dom.selectHudDensity.addEventListener('change', (e) => { this.state.hudDensity = e.target.value; this._saveProfile(); });

    // Optional Logo / Art upload
    this.dom.btnUploadLogo.addEventListener('click', () => this.dom.logoFileInput.click());
    this.dom.logoFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => { this.state.logoImage = img; };
      img.src = URL.createObjectURL(file);
    });
    this.dom.btnClearLogo.addEventListener('click', () => {
      this.state.logoImage = null;
      this.dom.logoFileInput.value = '';
    });

    // Transport buttons
    this.dom.btnPlayPause.addEventListener('click', () => this._togglePlay());
    this.dom.btnRestart.addEventListener('click', () => {
      if (!this.audio.buffer) return;
      this.audio.seek(this.audio.inTime);
    });
    this.dom.toggleLoop.addEventListener('change', (e) => {
      this.audio.loop = e.target.checked;
    });

    // ⚡ Auto-Find Hardest Drop button!
    this.dom.btnAutoDrop.addEventListener('click', () => {
      if (!this.audio.buffer) return;
      const currentSpan = Math.max(8, Math.min(30, this.audio.outTime - this.audio.inTime || 15));
      const { inTime } = this.audio.autoFindDrop(currentSpan);
      this._updateTimeRangeReadout();
      if (this.audio.isPlaying) this.audio.play(inTime);
      else this.audio.seek(inTime);
      this._setStatus(`LOCKED DROP @ ${inTime.toFixed(1)}S`, this.audio.isPlaying);
    });

    // Fragment duration preset buttons (15s / 30s / 60s / FULL)
    document.querySelectorAll('[data-dur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.audio.buffer) return;
        const dur = this.audio.duration;
        const v = btn.dataset.dur;
        if (v === 'all') {
          this.audio.setFragment(0, dur);
        } else {
          const span = Math.min(Number(v), dur);
          let start = this.audio.inTime;
          if (start + span > dur) start = Math.max(0, dur - span);
          this.audio.setFragment(start, start + span);
        }
        this._updateTimeRangeReadout();
      });
    });

    // Export button & Abort
    this.dom.btnExportVideo.addEventListener('click', () => this._startExport());
    this.dom.btnCancelExport.addEventListener('click', () => this.exporter.abort());

    // Parameter sliders + AGC toggle
    this.dom.toggleAgc.addEventListener('change', (e) => {
      this.audio.agcEnabled = e.target.checked;
    });

    const bindSlider = (id, key, valId, fmt) => {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      el.addEventListener('input', () => {
        const num = parseFloat(el.value);
        this.state.params[key] = num;
        out.textContent = fmt(num);
      });
    };
    bindSlider('paramGain', 'gain', 'valGain', (v) => `${v.toFixed(2)}x`);
    bindSlider('paramChaos', 'chaosDrive', 'valChaos', (v) => `${v.toFixed(2)}x`);
    bindSlider('paramRecoil', 'recoil', 'valRecoil', (v) => `${Math.round(v * 100)}%`);
    bindSlider('paramGlitch', 'glitch', 'valGlitch', (v) => `${Math.round(v * 100)}%`);
    bindSlider('paramShake', 'shake', 'valShake', (v) => `${Math.round(v * 100)}%`);
    bindSlider('paramBloom', 'bloom', 'valBloom', (v) => `${Math.round(v * 100)}%`);
    bindSlider('paramGrain', 'grain', 'valGrain', (v) => `${Math.round(v * 100)}%`);
    bindSlider('paramSpeed', 'speed', 'valSpeed', (v) => `${v.toFixed(2)}x`);

    this.dom.btnResetParams.addEventListener('click', () => {
      const viz = VISUALIZER_MAP[this.state.visualizerId];
      const genre = GENRE_MAP[viz?.genre || 'industrial'];
      this._applyGenreDriveProfile(genre, false);
    });

    // Producer Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        this._togglePlay();
      } else if (e.key >= '1' && e.key <= '6') {
        const list = this.state.activeTab === 'favorites'
          ? VISUALIZERS.filter(v => this.state.favorites.has(v.id))
          : getVisualizersByGenre(this.state.activeTab);
        const pick = list[Number(e.key) - 1];
        if (pick) this._selectVisualizer(pick.id, false);
      } else if (e.key === '[' || e.key === ']') {
        const ids = GENRES.map(g => g.id);
        let idx = ids.indexOf(this.state.activeTab);
        if (idx < 0) idx = 0;
        idx = (idx + (e.key === ']' ? 1 : -1) + ids.length) % ids.length;
        this._switchGenreTab(ids[idx]);
      } else if (e.key.toLowerCase() === 'p') {
        const keys = Object.keys(PALETTES);
        const next = keys[(keys.indexOf(this.state.paletteId) + 1) % keys.length];
        this._applyPalette(next, true);
      } else if (e.key.toLowerCase() === 'f') {
        this._toggleTheaterMode();
      } else if (e.key.toLowerCase() === 'r') {
        if (this.audio.buffer) this.audio.seek(this.audio.inTime);
      }
    });
  }

  _toggleTheaterMode() {
    this.state.theaterMode = !this.state.theaterMode;
    this.dom.appShell.classList.toggle('theater', this.state.theaterMode);
    this.dom.btnTheater.textContent = this.state.theaterMode ? '✕ EXIT FOCUS' : '⛶ FOCUS';
    setTimeout(() => this.trimmer._resize(), 60);
  }

  _switchGenreTab(genreId) {
    this.state.activeTab = genreId;
    this._renderGenreTabs();
    this._renderVisualizerCards();

    if (genreId !== 'favorites') {
      const list = getVisualizersByGenre(genreId);
      const currentViz = VISUALIZER_MAP[this.state.visualizerId];
      // Select first visualizer in this genre if current one belongs to another genre
      if (!currentViz || currentViz.genre !== genreId) {
        if (list[0]) this._selectVisualizer(list[0].id, this.state.autoTuneGenre);
      } else if (this.state.autoTuneGenre) {
        this._applyGenreDriveProfile(GENRE_MAP[genreId], true);
      }
    }
    this._saveProfile();
  }

  _selectVisualizer(vizId, applyAutoTune = false) {
    const viz = VISUALIZER_MAP[vizId];
    if (!viz) return;
    this.state.visualizerId = viz.id;
    this.state.modeCode = `${viz.code} // ${viz.name}`;
    this.state.shaderMode = viz.shaderMode;

    if (applyAutoTune) {
      const genre = GENRE_MAP[viz.genre];
      if (genre) this._applyGenreDriveProfile(genre, true);
    }

    this.dom.modeGrid.querySelectorAll('.mode-card').forEach((c) => {
      c.classList.toggle('active', c.dataset.viz === viz.id);
    });
    this._saveProfile();
  }

  _applyGenreDriveProfile(genre, includePalette = true) {
    if (!genre) return;
    this.audio.applyDspProfile(genre.dsp);
    this.dom.toggleAgc.checked = !!genre.dsp.agc;

    this.state.params = { ...genre.drive };
    const sync = (id, val, valId, fmt) => {
      document.getElementById(id).value = val;
      document.getElementById(valId).textContent = fmt(val);
    };
    sync('paramGain', genre.drive.gain, 'valGain', v => `${v.toFixed(2)}x`);
    sync('paramChaos', genre.drive.chaosDrive, 'valChaos', v => `${v.toFixed(2)}x`);
    sync('paramRecoil', genre.drive.recoil, 'valRecoil', v => `${Math.round(v * 100)}%`);
    sync('paramGlitch', genre.drive.glitch, 'valGlitch', v => `${Math.round(v * 100)}%`);
    sync('paramShake', genre.drive.shake, 'valShake', v => `${Math.round(v * 100)}%`);
    sync('paramBloom', genre.drive.bloom, 'valBloom', v => `${Math.round(v * 100)}%`);
    sync('paramGrain', genre.drive.grain, 'valGrain', v => `${Math.round(v * 100)}%`);
    sync('paramSpeed', genre.drive.speed, 'valSpeed', v => `${v.toFixed(2)}x`);

    if (includePalette && genre.defaultPalette) {
      this._applyPalette(genre.defaultPalette, false);
    }
  }

  _toggleFavorite(vizId) {
    if (this.state.favorites.has(vizId)) this.state.favorites.delete(vizId);
    else this.state.favorites.add(vizId);
    this._renderGenreTabs();
    this._renderVisualizerCards();
    this._saveProfile();
  }

  _randomizeInGenre() {
    const pool = this.state.activeTab === 'favorites' && this.state.favorites.size > 0
      ? VISUALIZERS.filter(v => this.state.favorites.has(v.id))
      : (this.state.activeTab === 'favorites' ? VISUALIZERS : getVisualizersByGenre(this.state.activeTab));

    if (pool.length === 0) return;
    const filtered = pool.length > 1 ? pool.filter(v => v.id !== this.state.visualizerId) : pool;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    this._selectVisualizer(pick.id, false);

    const genre = GENRE_MAP[pick.genre];
    const palPool = genre?.recommendedPalettes || Object.keys(PALETTES);
    const palPick = palPool[Math.floor(Math.random() * palPool.length)];
    this._applyPalette(palPick, true);
  }

  _applyPalette(paletteId, persist = true) {
    const pal = PALETTES[paletteId];
    if (!pal) return;
    this.state.paletteId = paletteId;
    document.documentElement.style.setProperty('--accent', pal.accentHex);
    document.documentElement.style.setProperty('--accent-glow', pal.glowHex);
    this.trimmer.setAccent(pal.accentHex);

    this.dom.paletteRow.querySelectorAll('.swatch').forEach((s) => {
      s.classList.toggle('active', s.dataset.palette === paletteId);
    });
    if (persist) this._saveProfile();
  }

  _applyCanvasResolution() {
    const cfg = ASPECT_CONFIGS[this.state.aspect];
    const is1080 = this.state.exportRes === '1080';
    const w = is1080 ? cfg.w1080 : cfg.w720;
    const h = is1080 ? cfg.h1080 : cfg.h720;

    this.canvas.width = w;
    this.canvas.height = h;
    this.shader.resizeForMaster(w, h);

    this.dom.viewportFrame.classList.remove('ratio-4-5', 'ratio-1-1');
    if (cfg.cssClass) this.dom.viewportFrame.classList.add(cfg.cssClass);
    this.dom.resReadout.textContent = `${w}×${h}`;
  }

  async _handleAudioFile(file) {
    if (this.exporter.isRecording) return;
    this._setStatus('DECODING AUDIO...', false);
    try {
      const decoded = await this.audio.loadAudioFile(file);
      this.audio.autoFindDrop(Math.min(15.0, decoded.duration));
      this.trimmer.buildPeaks(decoded);
      this.dom.trimmerEmpty.classList.add('hidden');

      const cleanTitle = file.name.replace(/\.[^.]+$/, '').toUpperCase().slice(0, 26);
      this.state.title = cleanTitle;
      this.dom.inputTitle.value = cleanTitle;
      this.state.bpm = String(this.audio.detectedBpm);
      this.dom.inputBpm.value = this.state.bpm;

      this.dom.dropzoneTitle.textContent = file.name.toUpperCase();
      this.dom.dropzoneSub.textContent = `${decoded.duration.toFixed(1)}s · ${decoded.sampleRate}Hz · ~${this.audio.detectedBpm} BPM`;

      this._updateTimeRangeReadout();
      this.audio.play(this.audio.inTime);
      this._syncPlayButton();
      this._setStatus('SIGNAL LOCKED // AUTO-DROP READY', true);
    } catch (err) {
      console.error(err);
      this._setStatus('DECODE ERROR — INVALID AUDIO', false);
    }
  }

  async _loadDemoBeat(autoPlay = true) {
    if (this.exporter.isRecording) return;
    this._setStatus('LOADING CHAOTIC DEMO BEAT...', false);
    try {
      let decoded;
      let isRealFile = false;
      try {
        decoded = await this.audio.loadAudioUrl('assets/demo_chaotic.mp3');
        isRealFile = true;
      } catch (_) {
        decoded = await generateIndustrialDemoBeat();
        this.audio.setAudioBuffer(decoded);
      }

      // Snap automatically to the hardest 15s drop of the chaotic demo beat!
      this.audio.autoFindDrop(Math.min(15.0, decoded.duration));
      this.trimmer.buildPeaks(decoded);
      this.dom.trimmerEmpty.classList.add('hidden');

      this.state.title = isRealFile ? 'CHAOS_DROP_03' : 'CONCRETE_04';
      this.dom.inputTitle.value = this.state.title;
      this.state.bpm = String(this.audio.detectedBpm);
      this.dom.inputBpm.value = this.state.bpm;
      this.dom.dropzoneTitle.textContent = isRealFile ? 'DEMO // CHAOS_BEAT.MP3' : 'DEMO // SYNTH_144BPM.WAV';
      this.dom.dropzoneSub.textContent = `${decoded.duration.toFixed(1)}s · ${decoded.sampleRate}Hz · ~${this.audio.detectedBpm} BPM (DROP YOUR OWN FILE ANYTIME)`;
      this._updateTimeRangeReadout();

      if (autoPlay) {
        this.audio.play(this.audio.inTime);
        this._setStatus('DEMO SIGNAL ACTIVE // LIVE', true);
      } else {
        this._setStatus('DEMO READY // PRESS SPACE OR DROP BEAT', false);
      }
      this._syncPlayButton();
    } catch (err) {
      console.error(err);
      this._setStatus('DEMO LOAD ERROR', false);
    }
  }

  _togglePlay() {
    if (this.exporter.isRecording || !this.audio.buffer) return;
    if (this.audio.isPlaying) {
      this.audio.pause();
      this._setStatus('PAUSED // READY', false);
    } else {
      this.audio.play();
      this._setStatus('SIGNAL LOCKED // LIVE', true);
    }
    this._syncPlayButton();
  }

  _syncPlayButton() {
    const playing = this.audio.isPlaying;
    this.dom.btnPlayPause.classList.toggle('playing', playing);
    this.dom.playIcon.textContent = playing ? '⏸' : '▶';
    this.dom.playLabel.textContent = playing ? 'PAUSE' : 'PLAY';
  }

  _updateTimeRangeReadout() {
    const fmt = (s) => {
      const m = Math.floor(s / 60);
      const r = (s % 60).toFixed(1).padStart(4, '0');
      return `${String(m).padStart(2, '0')}:${r}`;
    };
    const span = Math.max(0, this.audio.outTime - this.audio.inTime);
    this.dom.timeRangeReadout.textContent = `${fmt(this.audio.inTime)} → ${fmt(this.audio.outTime)} (${span.toFixed(1)}s)`;
  }

  _setStatus(text, isLive, isRec = false) {
    this.dom.statusText.textContent = text;
    this.dom.statusLed.className = 'led' + (isRec ? ' recording' : isLive ? ' active' : '');
  }

  _startExport() {
    if (!this.audio.buffer || this.exporter.isRecording) return;

    this.dom.btnExportVideo.disabled = true;
    this.dom.btnExportVideo.classList.add('recording');
    this.dom.btnExportLabel.textContent = 'RECORDING...';
    this.dom.exportProgressWrap.classList.remove('hidden');
    this.dom.recOverlay.classList.remove('hidden');
    this._setStatus('EXPORTING IG FRAGMENT...', false, true);

    const aspectSlug = this.state.aspect.replace(':', 'x');
    const filenameBase = `${this.state.title || 'FERRO_BEAT'}_${aspectSlug}`;

    this.exporter.startExport({
      filenameBase,
      is1080p: this.state.exportRes === '1080',
      onProgress: ({ elapsed, total, pct }) => {
        this.dom.exportProgressBar.style.width = `${pct.toFixed(1)}%`;
        const txt = `RECORDING ${elapsed.toFixed(1)}s / ${total.toFixed(1)}s (${Math.round(pct)}%)`;
        this.dom.exportProgressText.textContent = txt;
        this.dom.recOverlayText.textContent = txt;
      },
      onComplete: ({ aborted, filename, sizeMb }) => {
        this.dom.btnExportVideo.disabled = false;
        this.dom.btnExportVideo.classList.remove('recording');
        this.dom.btnExportLabel.textContent = 'EXPORT IG VIDEO';
        this.dom.exportProgressWrap.classList.add('hidden');
        this.dom.recOverlay.classList.add('hidden');
        this._syncPlayButton();

        if (aborted) {
          this._setStatus('EXPORT ABORTED', false);
        } else {
          this._setStatus(`EXPORTED ${filename} (${sizeMb} MB)`, true);
        }
      },
      onError: (msg) => {
        this.dom.btnExportVideo.disabled = false;
        this.dom.btnExportVideo.classList.remove('recording');
        this.dom.btnExportLabel.textContent = 'EXPORT IG VIDEO';
        this.dom.exportProgressWrap.classList.add('hidden');
        this.dom.recOverlay.classList.add('hidden');
        this._setStatus(`EXPORT FAILED: ${msg}`, false);
      }
    });
  }

  _loop(nowMs) {
    requestAnimationFrame((t) => this._loop(t));

    const dt = Math.min(0.05, Math.max(0.004, (nowMs - this.lastFrameTime) / 1000));
    this.lastFrameTime = nowMs;
    const timeSec = nowMs / 1000;

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.dom.fpsReadout.textContent = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.audio.update(dt, this.state.params.gain, timeSec);

    const palette = PALETTES[this.state.paletteId];
    const w = this.canvas.width;
    const h = this.canvas.height;

    const usedShader = this.shader.render(this.audio, palette, this.state.shaderMode, this.state.params, timeSec, dt);
    if (usedShader) {
      this.ctx.drawImage(this.shader.canvas, 0, 0, w, h);
    } else {
      this.ctx.fillStyle = palette.bgHex;
      this.ctx.fillRect(0, 0, w, h);
    }

    this.visuals.render(
      this.ctx,
      w,
      h,
      this.audio,
      palette,
      this.state.visualizerId,
      this.state.params,
      timeSec,
      dt
    );

    this.hud.render(this.ctx, w, h, this.audio, palette, this.state, timeSec);
    this.trimmer.render();

    this.uiMeterTimer += dt;
    if (this.uiMeterTimer >= 0.033) {
      this.uiMeterTimer = 0;
      this._updateHardwareMeters();
    }
  }

  _updateHardwareMeters() {
    const a = this.audio;
    this.dom.mSub.style.height = `${Math.max(4, Math.round(a.sub * 100))}%`;
    this.dom.mKick.style.height = `${Math.max(4, Math.round(Math.min(1, a.kickPulse * 0.8 + a.kick * 0.35) * 100))}%`;
    this.dom.mClap.style.height = `${Math.max(4, Math.round(a.snarePulse * 100))}%`;
    this.dom.mLead.style.height = `${Math.max(4, Math.round(a.leadPresence * 100))}%`;
    this.dom.mHat.style.height = `${Math.max(4, Math.round(Math.min(1, a.hatPulse * 0.75 + a.hatDensity * 0.5) * 100))}%`;
    this.dom.mChaos.style.height = `${Math.max(4, Math.round(a.chaos * 100))}%`;

    this.dom.beatLed.classList.toggle('hit', a.kickPulse > 0.42);
    this.dom.clapLed.classList.toggle('hot', a.snarePulse > 0.38);
    this.dom.leadLed.classList.toggle('hit', a.leadPresence > 0.25);
    this.dom.clipLed.classList.toggle('hot', a.clipRatio > 0.28);

    this.dom.statSubHz.textContent = `${Math.round(a.subPitchHz)} Hz`;
    this.dom.statLeadHz.textContent = a.leadPresence > 0.16 ? `${Math.round(a.leadPitchHz)} Hz` : '---';
    this.dom.statDb.textContent = a.dbPeak > -59 ? `${a.dbPeak.toFixed(1)} dB` : '-∞ dB';
    this.dom.statChaos.textContent = `${Math.round(a.chaos * 100)}%`;

    const needlePct = ((a.phaseCorrelation + 1) * 0.5) * 100;
    this.dom.phaseNeedle.style.left = `${Math.max(4, Math.min(96, needlePct))}%`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__FERRO_APP = new App();
});
