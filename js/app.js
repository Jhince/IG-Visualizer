import { PALETTES, buildCustomPalette } from './palettes.js';
import { AudioEngine } from './audioEngine.js';
import { generateIndustrialDemoBeat } from './demoSynth.js';
import { ShaderEngine } from './shaderEngine.js';
import { VisualModes } from './visualModes.js';
import { HudRenderer } from './hudRenderer.js';
import { WaveformTrimmer } from './waveformTrimmer.js';
import { VideoExporter } from './recorder.js';
import { OfflineMp4Exporter } from './offlineExporter.js';
import { AutoDirector } from './director.js';
import { FxDeck, FX_PADS } from './fxDeck.js';
import { MediaBackdrop } from './mediaBackdrop.js';
import { GENRES, GENRE_MAP, VISUALIZERS, VISUALIZER_MAP, getVisualizersByGenre } from './visualizers/registry.js';

const STORAGE_KEY = 'ferro_telemetry_producer_v3';

const ASPECT_CONFIGS = {
  '9:16':   { w1080: 1080, h1080: 1920, w720: 720,  h720: 1280, label: '9:16 REELS',   cssClass: '' },
  'canvas': { w1080: 1080, h1080: 1920, w720: 720,  h720: 1280, label: 'SPOTIFY 8S',   cssClass: '', autoSpan: 8.0 },
  '16:9':   { w1080: 1920, h1080: 1080, w720: 1280, h720: 720,  label: '16:9 YOUTUBE', cssClass: 'ratio-16-9' },
  '4:5':    { w1080: 1080, h1080: 1350, w720: 720,  h720: 900,  label: '4:5 FEED',     cssClass: 'ratio-4-5' },
  '1:1':    { w1080: 1080, h1080: 1080, w720: 720,  h720: 720,  label: '1:1 SQUARE',   cssClass: 'ratio-1-1' }
};

const SAFE_ZONES = {
  ig:     { top: 'IG TOP BAR / CAMERA',      bot: 'IG CAPTION & AUDIO BAR ZONE' },
  tiktok: { top: 'TIKTOK FOLLOWING / FOR YOU', bot: 'TIKTOK CAPTION & SOUND DISC' },
  shorts: { top: 'YT SHORTS HEADER',          bot: 'YT SHORTS CHANNEL & TITLE' }
};

class App {
  constructor() {
    this.canvas = document.getElementById('masterCanvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });

    this.audio = new AudioEngine();
    this.shader = new ShaderEngine();
    this.visuals = new VisualModes();
    this.hud = new HudRenderer();
    this.liveExporter = new VideoExporter(this.canvas, this.audio);
    this.offlineExporter = new OfflineMp4Exporter();
    this.director = new AutoDirector();
    this.fxDeck = new FxDeck();
    this.mediaBackdrop = new MediaBackdrop();

    const saved = this._loadSavedProfile();
    const urlPreset = this._readUrlPreset();
    const init = { ...saved, ...urlPreset };

    this.customColors = {
      accent: init.customAccent || '#ff4800',
      secondary: init.customSecondary || '#d2d7df',
      bg: init.customBg || '#070709'
    };
    this.customPalette = buildCustomPalette(this.customColors.accent, this.customColors.secondary, this.customColors.bg);

    this.state = {
      activeTab: init.activeTab || 'industrial',
      searchQuery: '',
      visualizerId: init.visualizerId && VISUALIZER_MAP[init.visualizerId] ? init.visualizerId : 'ind_sonar',
      modeCode: 'IND-03 // SONAR // TERRAIN',
      shaderMode: 2,
      shaderOverride: init.shaderOverride || 'auto',
      mixer: {
        layerBId: init.layerBId || 'none',
        layerBOpacity: init.layerBOpacity !== undefined ? Number(init.layerBOpacity) : 0.55,
        layerBBlend: init.layerBBlend || 'screen'
      },
      autoTuneGenre: init.autoTuneGenre !== undefined ? init.autoTuneGenre : true,
      favorites: new Set(Array.isArray(init.favorites) ? init.favorites : ['ind_sonar', 'xeno_tesseract', 'xeno_attractor']),
      paletteId: (init.paletteId === 'custom' || PALETTES[init.paletteId]) ? init.paletteId : 'tungsten',
      aspect: init.aspect && ASPECT_CONFIGS[init.aspect] ? init.aspect : '9:16',
      aspectLabel: ASPECT_CONFIGS[init.aspect || '9:16']?.label || '9:16 REELS',
      exportRes: init.exportRes || '1080',
      exportEngine: OfflineMp4Exporter.isSupported() ? 'offline' : 'live',
      loopFade: true,
      hudDensity: init.hudDensity || 'full',
      fontPreset: init.fontPreset || 'chakra',
      title: 'CHAOS_DROP_03',
      artist: init.artist || 'PROD. BY // @YOURHANDLE',
      bpm: '144',
      keyTag: init.keyTag || 'RAW // MASTER',
      logoImage: null,
      theaterMode: false,
      params: init.params ? { ...GENRE_MAP.industrial.drive, ...init.params } : { ...GENRE_MAP.industrial.drive }
    };

    this.trimmer = new WaveformTrimmer(
      document.getElementById('waveformCanvas'),
      this.audio,
      () => {
        this._updateTimeRangeReadout();
        if (this.audio.buffer) {
          this.director.detectDropInsideFragment(this.audio.buffer, this.audio.inTime, this.audio.outTime);
        }
      }
    );

    this.lastFrameTime = performance.now();
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.uiMeterTimer = 0;
    this.dragDepth = 0;
    this.isExportingNow = false;

    this._cacheDom();
    this._populateSelects();
    this._renderFxPads();
    this._hydrateInputsFromState();
    this._renderGenreTabs();
    this._renderVisualizerCards();
    this._bindEvents();

    this._selectVisualizer(this.state.visualizerId, false);
    this._applyPalette(this.state.paletteId, false);
    this._applyCanvasResolution();
    this.dom.codecReadout.textContent = OfflineMp4Exporter.isSupported()
      ? 'MP4 60FPS'
      : this.liveExporter.selectedMime.label;

    // Load user's chaotic demo beat (assets/demo_chaotic.mp3 with synth fallback)
    this._loadDemoBeat(false);

    requestAnimationFrame((t) => this._loop(t));
  }

  _getPaletteObj(id) {
    if (id === 'custom') return this.customPalette;
    return PALETTES[id] || PALETTES.tungsten;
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        activeTab: this.state.activeTab,
        visualizerId: this.state.visualizerId,
        shaderOverride: this.state.shaderOverride,
        layerBId: this.state.mixer.layerBId,
        layerBOpacity: this.state.mixer.layerBOpacity,
        layerBBlend: this.state.mixer.layerBBlend,
        autoTuneGenre: this.state.autoTuneGenre,
        favorites: Array.from(this.state.favorites),
        paletteId: this.state.paletteId,
        customAccent: this.customColors.accent,
        customSecondary: this.customColors.secondary,
        customBg: this.customColors.bg,
        aspect: this.state.aspect,
        exportRes: this.state.exportRes,
        hudDensity: this.state.hudDensity,
        fontPreset: this.state.fontPreset,
        artist: this.state.artist,
        keyTag: this.state.keyTag
      }));
    } catch (_) {}
  }

  _readUrlPreset() {
    try {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#preset=')) return {};
      const json = atob(decodeURIComponent(hash.slice(8)));
      return JSON.parse(json) || {};
    } catch (_) {
      return {};
    }
  }

  _copySharePresetUrl() {
    const payload = {
      activeTab: this.state.activeTab,
      visualizerId: this.state.visualizerId,
      shaderOverride: this.state.shaderOverride,
      layerBId: this.state.mixer.layerBId,
      layerBOpacity: this.state.mixer.layerBOpacity,
      layerBBlend: this.state.mixer.layerBBlend,
      paletteId: this.state.paletteId,
      customAccent: this.customColors.accent,
      customSecondary: this.customColors.secondary,
      customBg: this.customColors.bg,
      aspect: this.state.aspect,
      fontPreset: this.state.fontPreset,
      params: this.state.params
    };
    const encoded = encodeURIComponent(btoa(JSON.stringify(payload)));
    const url = `${window.location.origin}${window.location.pathname}#preset=${encoded}`;
    window.history.replaceState(null, '', `#preset=${encoded}`);
    navigator.clipboard?.writeText(url).catch(() => {});
    this.dom.btnSharePreset.textContent = '✓ COPIED!';
    setTimeout(() => { this.dom.btnSharePreset.textContent = '🔗 SHARE'; }, 1800);
  }

  _cacheDom() {
    const $ = (id) => document.getElementById(id);
    this.dom = {
      appShell: $('appShell'),
      workspace: $('workspace'),
      mobileNav: $('mobileNav'),
      globalDropOverlay: $('globalDropOverlay'),
      btnSharePreset: $('btnSharePreset'),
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
      btnLiveInput: $('btnLiveInput'),
      liveDeviceRow: $('liveDeviceRow'),
      selectAudioDevice: $('selectAudioDevice'),
      btnStopLive: $('btnStopLive'),

      inputRigSearch: $('inputRigSearch'),
      genreTabs: $('genreTabs'),
      genreSubtitle: $('genreSubtitle'),
      toggleAutoTune: $('toggleAutoTune'),
      btnRandomize: $('btnRandomize'),
      modeGrid: $('modeGrid'),

      selectShaderOverride: $('selectShaderOverride'),
      selectLayerB: $('selectLayerB'),
      selectLayerBBlend: $('selectLayerBBlend'),
      paramLayerBOpacity: $('paramLayerBOpacity'),
      valLayerBOpacity: $('valLayerBOpacity'),
      mediaFileInput: $('mediaFileInput'),
      btnUploadMedia: $('btnUploadMedia'),
      btnExtractPalette: $('btnExtractPalette'),
      btnClearMedia: $('btnClearMedia'),
      selectMediaMode: $('selectMediaMode'),
      paramMediaOpacity: $('paramMediaOpacity'),
      valMediaOpacity: $('valMediaOpacity'),

      paletteRow: $('paletteRow'),
      colorAccent: $('colorAccent'),
      colorSecondary: $('colorSecondary'),
      colorBg: $('colorBg'),
      btnApplyCustomPal: $('btnApplyCustomPal'),

      aspectRow: $('aspectRow'),
      selectSafeZone: $('selectSafeZone'),
      selectFontPreset: $('selectFontPreset'),
      igSafeOverlay: $('igSafeOverlay'),
      safeTopLabel: $('safeTopLabel'),
      safeBotLabel: $('safeBotLabel'),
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
      btnAddCue: $('btnAddCue'),
      toggleLoop: $('toggleLoop'),
      timeRangeReadout: $('timeRangeReadout'),
      trimmerEmpty: $('trimmerEmpty'),

      selectExportEngine: $('selectExportEngine'),
      selectExportRes: $('selectExportRes'),
      toggleLoopFade: $('toggleLoopFade'),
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

      fxPadGrid: $('fxPadGrid'),
      toggleRecFx: $('toggleRecFx'),
      btnClearFx: $('btnClearFx'),
      fxStatusLine: $('fxStatusLine'),

      toggleDirector: $('toggleDirector'),
      selectDropRig: $('selectDropRig'),
      selectDropPalette: $('selectDropPalette'),
      selectTransType: $('selectTransType'),
      btnClearCues: $('btnClearCues'),
      toggleCallout: $('toggleCallout'),
      inputCalloutText: $('inputCalloutText'),

      toggleAgc: $('toggleAgc'),
      btnResetParams: $('btnResetParams')
    };
  }

  _populateSelects() {
    // Populate Layer B & Auto-Director Drop Rig selectors with all 36 rigs grouped by Genre
    const optGroups = GENRES.map(g => {
      const opts = getVisualizersByGenre(g.id)
        .map(v => `<option value="${v.id}">${v.code} · ${v.name}</option>`)
        .join('');
      return `<optgroup label="${g.fullName}">${opts}</optgroup>`;
    }).join('');

    this.dom.selectLayerB.innerHTML = `<option value="none">OFF (SINGLE RIG)</option>${optGroups}`;
    this.dom.selectDropRig.innerHTML = optGroups;
    this.dom.selectDropRig.value = this.director.dropRigId;

    this.dom.selectDropPalette.innerHTML = Object.values(PALETTES)
      .map(p => `<option value="${p.id}">${p.name}</option>`)
      .join('') + `<option value="custom">CUSTOM // FORGE</option>`;
    this.dom.selectDropPalette.value = this.director.dropPaletteId;
  }

  _renderFxPads() {
    this.dom.fxPadGrid.innerHTML = FX_PADS.map(p => `
      <button class="fx-pad" data-pad="${p.id}" title="${p.desc} (Hold ${p.key})" type="button">
        <span class="fx-pad-key">${p.key}</span>
        <span class="fx-pad-name">${p.label}</span>
      </button>
    `).join('');
  }

  _hydrateInputsFromState() {
    this.dom.workspace.dataset.mobileView = 'stage';
    this.dom.inputTitle.value = this.state.title;
    this.dom.inputArtist.value = this.state.artist;
    this.dom.inputBpm.value = this.state.bpm;
    this.dom.inputKey.value = this.state.keyTag;
    this.dom.selectHudDensity.value = this.state.hudDensity;
    this.dom.selectFontPreset.value = this.state.fontPreset;
    this.dom.selectExportRes.value = this.state.exportRes;
    this.dom.selectExportEngine.value = this.state.exportEngine;
    this.dom.toggleAutoTune.checked = this.state.autoTuneGenre;
    this.dom.selectShaderOverride.value = this.state.shaderOverride;
    this.dom.selectLayerB.value = this.state.mixer.layerBId;
    this.dom.selectLayerBBlend.value = this.state.mixer.layerBBlend;
    this.dom.paramLayerBOpacity.value = this.state.mixer.layerBOpacity;
    this.dom.valLayerBOpacity.textContent = `${Math.round(this.state.mixer.layerBOpacity * 100)}%`;

    this.dom.colorAccent.value = this.customColors.accent;
    this.dom.colorSecondary.value = this.customColors.secondary;
    this.dom.colorBg.value = this.customColors.bg;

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

    if (this.state.searchQuery) {
      this.dom.genreSubtitle.textContent = `Searching all 36 rigs for "${this.state.searchQuery}"`;
    } else if (this.state.activeTab === 'favorites') {
      this.dom.genreSubtitle.textContent = 'Your starred go-to rigs across all 6 genres';
    } else {
      const g = GENRE_MAP[this.state.activeTab];
      this.dom.genreSubtitle.textContent = g ? g.subtitle : '';
    }
  }

  _renderVisualizerCards() {
    const q = this.state.searchQuery.trim().toLowerCase();
    let list;
    if (q) {
      list = VISUALIZERS.filter(v =>
        v.name.toLowerCase().includes(q) ||
        v.desc.toLowerCase().includes(q) ||
        v.genre.toLowerCase().includes(q) ||
        (v.tags || []).some(t => t.toLowerCase().includes(q))
      );
    } else if (this.state.activeTab === 'favorites') {
      list = VISUALIZERS.filter(v => this.state.favorites.has(v.id));
    } else {
      list = getVisualizersByGenre(this.state.activeTab);
    }

    if (list.length === 0) {
      this.dom.modeGrid.innerHTML = `<div class="mode-empty-favs">${q ? 'No visualizers match that search.' : 'Click ★ on any visualizer card to pin favorites here.'}</div>`;
      return;
    }

    this.dom.modeGrid.innerHTML = list.map((v, idx) => {
      const active = v.id === this.state.visualizerId;
      const starred = this.state.favorites.has(v.id);
      const tags = (v.tags || []).map(t => `<span class="mode-tag">${t}</span>`).join('');
      return `
        <div class="mode-card ${active ? 'active' : ''}" data-viz="${v.id}" role="button" tabindex="0">
          <div class="mode-card-top">
            <span class="mode-code">${v.code}${!q && idx < 6 ? ` · [${idx + 1}]` : ''}</span>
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
    // Mobile Tab Bar
    this.dom.mobileNav.addEventListener('click', (e) => {
      const btn = e.target.closest('.m-tab');
      if (!btn) return;
      this.dom.mobileNav.querySelectorAll('.m-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.dom.workspace.dataset.mobileView = btn.dataset.mtab;
      if (btn.dataset.mtab === 'stage') setTimeout(() => this.trimmer._resize(), 40);
    });

    // Full-window Drag & Drop (Smartly handles BOTH Audio beats AND Cover-Art Images/Videos!)
    window.addEventListener('dragenter', (e) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        this.dragDepth++;
        this.dom.globalDropOverlay.classList.remove('hidden');
      }
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('dragleave', () => {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0) this.dom.globalDropOverlay.classList.add('hidden');
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dragDepth = 0;
      this.dom.globalDropOverlay.classList.add('hidden');
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        this._handleMediaFile(file);
      } else if (file.type.startsWith('audio/') || /\.(wav|mp3|flac|ogg|m4a)$/i.test(file.name)) {
        this._handleAudioFile(file);
      }
    });

    // Dedicated audio browse click
    const dz = this.dom.dropzone;
    dz.addEventListener('click', () => this.dom.audioFileInput.click());
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') this.dom.audioFileInput.click(); });
    this.dom.audioFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this._handleAudioFile(file);
    });
    this.dom.btnLoadDemo.addEventListener('click', () => this._loadDemoBeat(true));

    // 🎙 Live DAW / Audio Interface Input
    this.dom.btnLiveInput.addEventListener('click', () => this._toggleLiveInput());
    this.dom.btnStopLive.addEventListener('click', () => this._stopLiveInput());
    this.dom.selectAudioDevice.addEventListener('change', () => {
      if (this.audio.isLiveInput) this._startLiveWithDevice(this.dom.selectAudioDevice.value);
    });

    // Share Preset & Focus Mode
    this.dom.btnSharePreset.addEventListener('click', () => this._copySharePresetUrl());
    this.dom.btnTheater.addEventListener('click', () => this._toggleTheaterMode());

    // Search & Genre Tabs
    this.dom.inputRigSearch.addEventListener('input', (e) => {
      this.state.searchQuery = e.target.value;
      this._renderGenreTabs();
      this._renderVisualizerCards();
    });
    this.dom.genreTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.genre-tab');
      if (!btn) return;
      this.state.searchQuery = '';
      this.dom.inputRigSearch.value = '';
      this._switchGenreTab(btn.dataset.genre);
    });
    this.dom.toggleAutoTune.addEventListener('change', (e) => {
      this.state.autoTuneGenre = e.target.checked;
      this._saveProfile();
    });
    this.dom.btnRandomize.addEventListener('click', () => this._randomizeInGenre());

    // Visualizer Cards + Favorite Stars
    this.dom.modeGrid.addEventListener('click', (e) => {
      const star = e.target.closest('.fav-star');
      if (star) { e.stopPropagation(); this._toggleFavorite(star.dataset.fav); return; }
      const card = e.target.closest('.mode-card');
      if (card) this._selectVisualizer(card.dataset.viz, false);
    });

    // DNA Mixer controls
    this.dom.selectShaderOverride.addEventListener('change', (e) => {
      this.state.shaderOverride = e.target.value;
      this._saveProfile();
    });
    this.dom.selectLayerB.addEventListener('change', (e) => {
      this.state.mixer.layerBId = e.target.value;
      this._saveProfile();
    });
    this.dom.selectLayerBBlend.addEventListener('change', (e) => {
      this.state.mixer.layerBBlend = e.target.value;
      this._saveProfile();
    });
    this.dom.paramLayerBOpacity.addEventListener('input', (e) => {
      this.state.mixer.layerBOpacity = parseFloat(e.target.value);
      this.dom.valLayerBOpacity.textContent = `${Math.round(this.state.mixer.layerBOpacity * 100)}%`;
      this._saveProfile();
    });

    // Cover-Art / Video Backdrop Reactor
    this.dom.btnUploadMedia.addEventListener('click', () => this.dom.mediaFileInput.click());
    this.dom.mediaFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this._handleMediaFile(file);
    });
    this.dom.btnClearMedia.addEventListener('click', () => {
      this.mediaBackdrop.clear();
      this.mediaBackdrop.mode = 'off';
      this.dom.selectMediaMode.value = 'off';
      this.dom.mediaFileInput.value = '';
      this.dom.btnUploadMedia.textContent = '📁 UPLOAD IMG / MP4';
    });
    this.dom.selectMediaMode.addEventListener('change', (e) => {
      this.mediaBackdrop.mode = e.target.value;
    });
    this.dom.paramMediaOpacity.addEventListener('input', (e) => {
      this.mediaBackdrop.opacity = parseFloat(e.target.value);
      this.dom.valMediaOpacity.textContent = `${Math.round(this.mediaBackdrop.opacity * 100)}%`;
    });
    this.dom.btnExtractPalette.addEventListener('click', () => {
      const extracted = this.mediaBackdrop.extractPalette();
      if (!extracted) {
        this._setStatus('UPLOAD ARTWORK FIRST TO EXTRACT COLORS', this.audio.isPlaying);
        return;
      }
      this.customColors = { accent: extracted.accentHex, secondary: extracted.secondaryHex, bg: extracted.bgHex };
      this.dom.colorAccent.value = extracted.accentHex;
      this.dom.colorSecondary.value = extracted.secondaryHex;
      this.dom.colorBg.value = extracted.bgHex;
      this._applyCustomPalette();
      this._setStatus('EXTRACTED PALETTE FROM ARTWORK!', this.audio.isPlaying);
    });

    // Palettes + Custom Forge
    this.dom.paletteRow.addEventListener('click', (e) => {
      const btn = e.target.closest('.swatch');
      if (btn) this._applyPalette(btn.dataset.palette, true);
    });
    const onColorPick = () => {
      this.customColors = {
        accent: this.dom.colorAccent.value,
        secondary: this.dom.colorSecondary.value,
        bg: this.dom.colorBg.value
      };
      this._applyCustomPalette();
    };
    this.dom.colorAccent.addEventListener('input', onColorPick);
    this.dom.colorSecondary.addEventListener('input', onColorPick);
    this.dom.colorBg.addEventListener('input', onColorPick);
    this.dom.btnApplyCustomPal.addEventListener('click', onColorPick);

    // Multi-Platform Aspect Ratios (including 8s Spotify Canvas & 16:9 YouTube!)
    this.dom.aspectRow.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      this.dom.aspectRow.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.state.aspect = btn.dataset.aspect;
      const cfg = ASPECT_CONFIGS[this.state.aspect];
      this.state.aspectLabel = cfg.label;
      this._applyCanvasResolution();
      if (cfg.autoSpan && this.audio.buffer) {
        const span = Math.min(cfg.autoSpan, this.audio.duration);
        this.audio.setFragment(this.audio.inTime, Math.min(this.audio.duration, this.audio.inTime + span));
        this._updateTimeRangeReadout();
      }
      this._saveProfile();
    });

    // Multi-Platform Safe-Zone Selector
    this.dom.selectSafeZone.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'off') {
        this.dom.igSafeOverlay.classList.add('hidden');
      } else {
        this.dom.igSafeOverlay.classList.remove('hidden');
        this.dom.safeTopLabel.textContent = SAFE_ZONES[val].top;
        this.dom.safeBotLabel.textContent = SAFE_ZONES[val].bot;
      }
    });

    this.dom.selectFontPreset.addEventListener('change', (e) => {
      this.state.fontPreset = e.target.value;
      this._saveProfile();
    });

    // Metadata
    this.dom.inputTitle.addEventListener('input', (e) => { this.state.title = e.target.value; });
    this.dom.inputArtist.addEventListener('input', (e) => { this.state.artist = e.target.value; this._saveProfile(); });
    this.dom.inputBpm.addEventListener('input', (e) => { this.state.bpm = e.target.value; });
    this.dom.inputKey.addEventListener('input', (e) => { this.state.keyTag = e.target.value; this._saveProfile(); });
    this.dom.selectHudDensity.addEventListener('change', (e) => { this.state.hudDensity = e.target.value; this._saveProfile(); });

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

    // Transport & Auto-Drop & Cue Pinning
    this.dom.btnPlayPause.addEventListener('click', () => this._togglePlay());
    this.dom.btnRestart.addEventListener('click', () => {
      if (!this.audio.buffer) return;
      this.director.resetPlaybackState();
      this.audio.seek(this.audio.inTime);
    });
    this.dom.toggleLoop.addEventListener('change', (e) => { this.audio.loop = e.target.checked; });

    this.dom.btnAutoDrop.addEventListener('click', () => {
      if (!this.audio.buffer) return;
      const currentSpan = Math.max(8, Math.min(30, this.audio.outTime - this.audio.inTime || 15));
      const { inTime, outTime } = this.audio.autoFindDrop(currentSpan);
      this.director.detectDropInsideFragment(this.audio.buffer, inTime, outTime);
      this._updateTimeRangeReadout();
      if (this.audio.isPlaying) this.audio.play(inTime);
      else this.audio.seek(inTime);
      this._setStatus(`LOCKED DROP @ ${inTime.toFixed(1)}S`, this.audio.isPlaying);
    });

    this.dom.btnAddCue.addEventListener('click', () => {
      if (!this.audio.buffer) return;
      const t = this.audio.getCurrentTime();
      this.director.enabled = true;
      this.dom.toggleDirector.checked = true;
      this.director.addCue(t, this.state.visualizerId, this.state.paletteId, this.director.calloutEnabled ? this.director.calloutText : '');
      this.dom.btnClearCues.textContent = `CLEAR (${this.director.cues.length})`;
      this._setStatus(`PINNED CUE #${this.director.cues.length} @ ${t.toFixed(1)}S`, this.audio.isPlaying);
    });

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
        this.director.detectDropInsideFragment(this.audio.buffer, this.audio.inTime, this.audio.outTime);
        this._updateTimeRangeReadout();
      });
    });

    // Export Controls
    this.dom.selectExportEngine.addEventListener('change', (e) => { this.state.exportEngine = e.target.value; });
    this.dom.selectExportRes.addEventListener('change', (e) => { this.state.exportRes = e.target.value; this._applyCanvasResolution(); this._saveProfile(); });
    this.dom.toggleLoopFade.addEventListener('change', (e) => { this.state.loopFade = e.target.checked; });
    this.dom.btnExportVideo.addEventListener('click', () => this._startExport());
    this.dom.btnCancelExport.addEventListener('click', () => {
      this.offlineExporter.abort();
      this.liveExporter.abort();
    });

    // SP-404 Live FX Pads (Pointer Hold + Touch + Record Automation)
    const padKeyMap = Object.fromEntries(FX_PADS.map(p => [p.key.toLowerCase(), p.id]));
    const getRelTime = () => Math.max(0, this.audio.getCurrentTime() - this.audio.inTime);

    this.dom.fxPadGrid.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('.fx-pad');
      if (!btn) return;
      btn.setPointerCapture(e.pointerId);
      this.fxDeck.pressPad(btn.dataset.pad, getRelTime());
      btn.classList.add('active');
      this._updateFxStatus();
    });
    const releasePointerPad = (e) => {
      const btn = e.target.closest('.fx-pad');
      if (!btn) return;
      this.fxDeck.releasePad(btn.dataset.pad, getRelTime());
      btn.classList.remove('active');
      this._updateFxStatus();
    };
    this.dom.fxPadGrid.addEventListener('pointerup', releasePointerPad);
    this.dom.fxPadGrid.addEventListener('pointercancel', releasePointerPad);

    this.dom.toggleRecFx.addEventListener('change', (e) => {
      this.fxDeck.recording = e.target.checked;
      this._updateFxStatus();
    });
    this.dom.btnClearFx.addEventListener('click', () => {
      this.fxDeck.clearAutomation();
      this._updateFxStatus();
    });

    // Auto-Director Controls
    this.dom.toggleDirector.addEventListener('change', (e) => {
      this.director.enabled = e.target.checked;
      this.director.resetPlaybackState();
      if (this.director.enabled && this.audio.buffer) {
        this.director.detectDropInsideFragment(this.audio.buffer, this.audio.inTime, this.audio.outTime);
      }
    });
    this.dom.selectDropRig.addEventListener('change', (e) => { this.director.dropRigId = e.target.value; });
    this.dom.selectDropPalette.addEventListener('change', (e) => { this.director.dropPaletteId = e.target.value; });
    this.dom.selectTransType.addEventListener('change', (e) => { this.director.transitionType = e.target.value; });
    this.dom.btnClearCues.addEventListener('click', () => {
      this.director.clearCues();
      this.dom.btnClearCues.textContent = 'CLEAR (0)';
    });
    this.dom.toggleCallout.addEventListener('change', (e) => { this.director.calloutEnabled = e.target.checked; });
    this.dom.inputCalloutText.addEventListener('input', (e) => { this.director.calloutText = e.target.value; });

    // Kinetic Drive Sliders
    this.dom.toggleAgc.addEventListener('change', (e) => { this.audio.agcEnabled = e.target.checked; });
    const bindSlider = (id, key, valId, fmt) => {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      el.addEventListener('input', () => {
        const num = parseFloat(el.value);
        this.state.params[key] = num;
        out.textContent = fmt(num);
      });
    };
    bindSlider('paramGain', 'gain', 'valGain', v => `${v.toFixed(2)}x`);
    bindSlider('paramChaos', 'chaosDrive', 'valChaos', v => `${v.toFixed(2)}x`);
    bindSlider('paramRecoil', 'recoil', 'valRecoil', v => `${Math.round(v * 100)}%`);
    bindSlider('paramGlitch', 'glitch', 'valGlitch', v => `${Math.round(v * 100)}%`);
    bindSlider('paramShake', 'shake', 'valShake', v => `${Math.round(v * 100)}%`);
    bindSlider('paramBloom', 'bloom', 'valBloom', v => `${Math.round(v * 100)}%`);
    bindSlider('paramGrain', 'grain', 'valGrain', v => `${Math.round(v * 100)}%`);
    bindSlider('paramSpeed', 'speed', 'valSpeed', v => `${v.toFixed(2)}x`);

    this.dom.btnResetParams.addEventListener('click', () => {
      const viz = VISUALIZER_MAP[this.state.visualizerId];
      this._applyGenreDriveProfile(GENRE_MAP[viz?.genre || 'industrial'], false);
    });

    // Global Keyboard Shortcuts + Hold-to-Trigger FX Pads (Q W E A S D)
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
      const low = e.key.toLowerCase();
      if (padKeyMap[low] && !e.repeat) {
        const pid = padKeyMap[low];
        this.fxDeck.pressPad(pid, getRelTime());
        this.dom.fxPadGrid.querySelector(`[data-pad="${pid}"]`)?.classList.add('active');
        this._updateFxStatus();
        return;
      }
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
      } else if (low === 'p') {
        const keys = Object.keys(PALETTES);
        const next = keys[(keys.indexOf(this.state.paletteId) + 1) % keys.length];
        this._applyPalette(next, true);
      } else if (low === 'f') {
        this._toggleTheaterMode();
      } else if (low === 'r') {
        if (this.audio.buffer) {
          this.director.resetPlaybackState();
          this.audio.seek(this.audio.inTime);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const low = e.key.toLowerCase();
      if (padKeyMap[low]) {
        const pid = padKeyMap[low];
        this.fxDeck.releasePad(pid, getRelTime());
        this.dom.fxPadGrid.querySelector(`[data-pad="${pid}"]`)?.classList.remove('active');
        this._updateFxStatus();
      }
    });
  }

  _updateFxStatus() {
    const n = this.fxDeck.events.length;
    if (this.fxDeck.recording) {
      this.dom.fxStatusLine.textContent = `● REC FX ARMED — ${n} AUTOMATION HITS SAVED`;
    } else if (n > 0) {
      this.dom.fxStatusLine.textContent = `${n} RECORDED FX HITS ACTIVE IN LOOP & EXPORT`;
    } else {
      this.dom.fxStatusLine.textContent = 'HOLD PADS OR KEYS Q W E A S D LIVE';
    }
  }

  async _toggleLiveInput() {
    if (this.audio.isLiveInput) {
      this._stopLiveInput();
      return;
    }
    await this._startLiveWithDevice('');
  }

  async _startLiveWithDevice(deviceId) {
    try {
      await this.audio.startLiveInput(deviceId);
      const devs = await this.audio.listAudioInputDevices();
      this.dom.selectAudioDevice.innerHTML = devs.map((d, i) =>
        `<option value="${d.deviceId}" ${d.deviceId === deviceId ? 'selected' : ''}>${d.label || `Audio Input ${i + 1}`}</option>`
      ).join('');
      this.dom.liveDeviceRow.classList.remove('hidden');
      this.dom.btnLiveInput.classList.add('live-on');
      this.dom.btnLiveInput.textContent = '● LIVE ON';
      this._syncPlayButton();
      this._setStatus('LIVE DAW / AUDIO INPUT ACTIVE', true);
    } catch (err) {
      this._setStatus(`LIVE INPUT DENIED: ${err.message}`, false);
    }
  }

  _stopLiveInput() {
    this.audio.stopLiveInput();
    this.dom.liveDeviceRow.classList.add('hidden');
    this.dom.btnLiveInput.classList.remove('live-on');
    this.dom.btnLiveInput.textContent = '🎙 LIVE DAW';
    this._setStatus('LIVE INPUT STOPPED', false);
  }

  async _handleMediaFile(file) {
    try {
      const info = await this.mediaBackdrop.loadFile(file);
      this.dom.selectMediaMode.value = this.mediaBackdrop.mode;
      this.dom.btnUploadMedia.textContent = `✓ ${info.isVideo ? 'VIDEO' : 'IMG'} LOADED`;
      this._setStatus(`ARTWORK LOADED: ${file.name.slice(0, 22).toUpperCase()}`, this.audio.isPlaying);
    } catch (err) {
      this._setStatus('INVALID IMAGE OR VIDEO FILE', false);
    }
  }

  _applyCustomPalette() {
    this.customPalette = buildCustomPalette(this.customColors.accent, this.customColors.secondary, this.customColors.bg);
    this._applyPalette('custom', true);
  }

  _toggleTheaterMode() {
    this.state.theaterMode = !this.state.theaterMode;
    this.dom.appShell.classList.toggle('theater', this.state.theaterMode);
    this.dom.btnTheater.textContent = this.state.theaterMode ? '✕ EXIT' : '⛶ FOCUS';
    setTimeout(() => this.trimmer._resize(), 60);
  }

  _switchGenreTab(genreId) {
    this.state.activeTab = genreId;
    this._renderGenreTabs();
    this._renderVisualizerCards();

    if (genreId !== 'favorites') {
      const list = getVisualizersByGenre(genreId);
      const currentViz = VISUALIZER_MAP[this.state.visualizerId];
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
    this._applyPalette(palPool[Math.floor(Math.random() * palPool.length)], true);
  }

  _applyPalette(paletteId, persist = true) {
    const pal = this._getPaletteObj(paletteId);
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
    const cfg = ASPECT_CONFIGS[this.state.aspect] || ASPECT_CONFIGS['9:16'];
    const is1080 = this.state.exportRes === '1080';
    const w = is1080 ? cfg.w1080 : cfg.w720;
    const h = is1080 ? cfg.h1080 : cfg.h720;

    this.canvas.width = w;
    this.canvas.height = h;
    this.shader.resizeForMaster(w, h);

    this.dom.viewportFrame.classList.remove('ratio-4-5', 'ratio-1-1', 'ratio-16-9');
    if (cfg.cssClass) this.dom.viewportFrame.classList.add(cfg.cssClass);
    this.dom.resReadout.textContent = `${w}×${h}`;
  }

  async _handleAudioFile(file) {
    if (this.isExportingNow) return;
    if (this.audio.isLiveInput) this._stopLiveInput();
    this._setStatus('DECODING AUDIO...', false);
    try {
      const decoded = await this.audio.loadAudioFile(file);
      const { inTime, outTime } = this.audio.autoFindDrop(Math.min(15.0, decoded.duration));
      this.director.detectDropInsideFragment(decoded, inTime, outTime);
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
    if (this.isExportingNow) return;
    if (this.audio.isLiveInput) this._stopLiveInput();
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

      const { inTime, outTime } = this.audio.autoFindDrop(Math.min(15.0, decoded.duration));
      this.director.detectDropInsideFragment(decoded, inTime, outTime);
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
    if (this.isExportingNow || !this.audio.buffer) return;
    if (this.audio.isPlaying) {
      this.audio.pause();
      this._setStatus('PAUSED // READY', false);
    } else {
      this.director.resetPlaybackState();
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

  /**
   * Unified Frame Composer (shared identically by live 60fps loop AND deterministic offline MP4 renderer!)
   */
  _composeFrame(absTimeSec, relTimeSec, dt, isExporting = false) {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 1) Auto-Director evaluation (handles drop switching, timeline cues & transition FX!)
    const dir = this.director.evaluate(absTimeSec, this.audio.inTime, this.state.visualizerId, this.state.paletteId, dt);
    const activeViz = VISUALIZER_MAP[dir.rigId] || VISUALIZER_MAP[this.state.visualizerId];
    const palette = this._getPaletteObj(dir.paletteId);
    const shaderMode = this.state.shaderOverride === 'auto'
      ? (activeViz ? activeViz.shaderMode : 0)
      : Number(this.state.shaderOverride);

    // 2) GPU WebGL2 Shader Backdrop
    const usedShader = this.shader.render(this.audio, palette, shaderMode, this.state.params, absTimeSec, dt);
    if (usedShader) {
      this.ctx.drawImage(this.shader.canvas, 0, 0, w, h);
    } else {
      this.ctx.fillStyle = palette.bgHex;
      this.ctx.fillRect(0, 0, w, h);
    }

    // 3) Optional Warped Cover-Art / Video Loop Backdrop
    if (this.mediaBackdrop.hasMedia && this.mediaBackdrop.mode === 'backdrop') {
      this.mediaBackdrop.renderBackdrop(this.ctx, w, h, this.audio, palette, this.state.params, absTimeSec);
    }

    // 4) Foreground Rig (Layer A) + Optional DNA Mixer Layer B + Optional 3D Art Slab
    this.visuals.render(
      this.ctx, w, h, this.audio, palette, activeViz.id,
      this.state.params, absTimeSec, dt, this.state.mixer, this.mediaBackdrop
    );

    // 5) HUD Typography & Platform Telemetry (syncs active mode code if Auto-Director switched!)
    const hudState = activeViz.id === this.state.visualizerId
      ? this.state
      : { ...this.state, modeCode: `${activeViz.code} // ${activeViz.name}` };
    this.hud.render(this.ctx, w, h, this.audio, palette, hudState, absTimeSec, absTimeSec);

    // 6) Auto-Director Transition FX & Timed Kinetic Callout Banner
    this.director.renderTransitionAndCallout(this.ctx, w, h, dir, palette, this.audio);

    // 7) Live / Recorded SP-404 Visual Performance FX Pads
    this.fxDeck.apply(this.ctx, w, h, this.audio, palette, relTimeSec, dt, isExporting);
  }

  _startExport() {
    if (!this.audio.buffer || this.isExportingNow) return;
    if (this.audio.isLiveInput) this._stopLiveInput();

    this.isExportingNow = true;
    this.dom.btnExportVideo.disabled = true;
    this.dom.btnExportVideo.classList.add('recording');
    this.dom.btnExportLabel.textContent = 'RENDERING...';
    this.dom.exportProgressWrap.classList.remove('hidden');
    this.dom.recOverlay.classList.remove('hidden');

    const aspectSlug = this.state.aspect.replace(':', 'x');
    const filenameBase = `${this.state.title || 'FERRO_BEAT'}_${aspectSlug}`;
    const useOffline = this.state.exportEngine === 'offline' && OfflineMp4Exporter.isSupported();

    const finishUi = (statusMsg, ok) => {
      this.isExportingNow = false;
      this.dom.btnExportVideo.disabled = false;
      this.dom.btnExportVideo.classList.remove('recording');
      this.dom.btnExportLabel.textContent = 'EXPORT VIDEO';
      this.dom.exportProgressWrap.classList.add('hidden');
      this.dom.recOverlay.classList.add('hidden');
      this._syncPlayButton();
      this._setStatus(statusMsg, ok);
    };

    if (useOffline) {
      // Deterministic 60.00 FPS Faster-Than-Realtime WebCodecs H.264/AAC MP4 Render!
      this.audio.pause();
      this.audio.resetOfflineState();
      this.director.resetPlaybackState();
      this._setStatus('RENDERING 60FPS MP4 (WEBCODECS)...', false, true);

      this.offlineExporter.export({
        canvas: this.canvas,
        audioBuffer: this.audio.buffer,
        inTime: this.audio.inTime,
        outTime: this.audio.outTime,
        fps: 60,
        is1080p: this.state.exportRes === '1080',
        loopFade: this.state.loopFade,
        filenameBase,
        renderFrameAt: (absTime, relTime, dt) => {
          this.audio.analyzeOfflineFrame(absTime, dt, this.state.params.gain);
          this._composeFrame(absTime, relTime, dt, true);
        },
        onProgress: ({ pct, frame, totalFrames, speedX }) => {
          this.dom.exportProgressBar.style.width = `${pct.toFixed(1)}%`;
          const txt = `60FPS MP4 · ${frame}/${totalFrames} (${Math.round(pct)}%) · ${speedX}x`;
          this.dom.exportProgressText.textContent = txt;
          this.dom.recOverlayText.textContent = txt;
        },
        onComplete: ({ aborted, filename, sizeMb }) => {
          if (aborted) finishUi('EXPORT ABORTED', false);
          else finishUi(`EXPORTED ${filename} (${sizeMb} MB · 60FPS MP4)`, true);
        },
        onError: (msg) => {
          console.warn('WebCodecs failed, falling back to Live Recorder:', msg);
          this._runLiveRecorderFallback(filenameBase, finishUi);
        }
      });
    } else {
      this._runLiveRecorderFallback(filenameBase, finishUi);
    }
  }

  _runLiveRecorderFallback(filenameBase, finishUi) {
    this.director.resetPlaybackState();
    this._setStatus('RECORDING LIVE STREAM...', false, true);
    this.liveExporter.startExport({
      filenameBase,
      is1080p: this.state.exportRes === '1080',
      onProgress: ({ elapsed, total, pct }) => {
        this.dom.exportProgressBar.style.width = `${pct.toFixed(1)}%`;
        const txt = `RECORDING ${elapsed.toFixed(1)}s / ${total.toFixed(1)}s (${Math.round(pct)}%)`;
        this.dom.exportProgressText.textContent = txt;
        this.dom.recOverlayText.textContent = txt;
      },
      onComplete: ({ aborted, filename, sizeMb }) => {
        if (aborted) finishUi('EXPORT ABORTED', false);
        else finishUi(`EXPORTED ${filename} (${sizeMb} MB)`, true);
      },
      onError: (msg) => finishUi(`EXPORT FAILED: ${msg}`, false)
    });
  }

  _loop(nowMs) {
    requestAnimationFrame((t) => this._loop(t));
    if (this.offlineExporter.isExporting) return; // Offline renderer drives the canvas deterministically!

    const dt = Math.min(0.05, Math.max(0.004, (nowMs - this.lastFrameTime) / 1000));
    this.lastFrameTime = nowMs;
    const wallSec = nowMs / 1000;

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.dom.fpsReadout.textContent = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.audio.update(dt, this.state.params.gain, wallSec);

    const curT = this.audio.isLiveInput ? wallSec : this.audio.getCurrentTime();
    const relT = this.audio.isLiveInput ? wallSec : Math.max(0, curT - this.audio.inTime);
    const animTime = this.audio.isPlaying || this.audio.isLiveInput ? curT : wallSec;

    this._composeFrame(animTime, relT, dt, this.liveExporter.isRecording);
    this.trimmer.render(this.director);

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
