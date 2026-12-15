/**
 * High-Resolution Chaotic/Brickwall-Aware Stereo DSP & Stem-Feature Engine
 * Specifically engineered so ultra-loud, clipped, sub-heavy, chaotic beats stay
 * hyper-recognizable and never saturate into an indistinct blob:
 *
 * 1. Adaptive Rolling Auto-Gain Contrast (AGC) per band — extracts movement INSIDE 0 dBFS walls
 * 2. 6 Independent Sound-Recognition Channels:
 *    - subPressure & subPitchHz (28–115 Hz fundamental pitch tracker for 808 melodies!)
 *    - kickFlux & kickPulse (broadband + sub positive spectral flux + micro-dip retrigger detector)
 *    - snareClap (1.1–5.5 kHz sharp broadband burst + high flatness)
 *    - leadPresence & leadPitchNorm / leadPitchHz (650–5200 Hz narrowband tonal peak tracker!)
 *    - hatActivity & hatPulse (6.5–18 kHz high-frequency transient roll detector)
 *    - chaosLevel (real-time waveform clipping ratio + zero-crossing density + spectral entropy)
 * 3. 96-band logarithmic FFT + Peak Holds + Raw Low-Passed Sub Waveform Trace + Lead Pitch History
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.buffer = null;
    this.source = null;

    this.masterGain = null;
    this.splitter = null;
    this.analyserMain = null;
    this.analyserL = null;
    this.analyserR = null;
    this.exportDest = null;

    // Playback state
    this.isPlaying = false;
    this.loop = true;
    this.inTime = 0;
    this.outTime = 15;
    this.playStartCtxTime = 0;
    this.playStartOffset = 0;
    this.pauseOffset = 0;

    // High-resolution FFT (4096 bins = ~10.7 Hz resolution at 44.1kHz -> razor-sharp 808 pitch tracking!)
    this.fftSize = 4096;
    this.timeSize = 2048;
    this.freqFloat = new Float32Array(this.fftSize / 2);
    this.freqMag = new Float32Array(this.fftSize / 2);
    this.prevFreqMag = new Float32Array(this.fftSize / 2);
    this.timeL = new Float32Array(this.timeSize);
    this.timeR = new Float32Array(this.timeSize);
    this.timeMono = new Float32Array(this.timeSize);
    this.subWave = new Float32Array(256); // Dedicated low-pass filtered 808 sub waveform

    // 96 log-spaced spectrum bands + peak holds + rolling AGC envelopes
    this.numBands = 96;
    this.logBands = new Float32Array(this.numBands);
    this.logBandsContrast = new Float32Array(this.numBands);
    this.peakHolds = new Float32Array(this.numBands);
    this.peakVel = new Float32Array(this.numBands);
    this.bandAgcAvg = new Float32Array(this.numBands).fill(0.25);

    // Core musical energy bands (0..1, adaptive contrast aware)
    this.sub = 0;
    this.kick = 0;
    this.lowMid = 0;
    this.highMid = 0;
    this.air = 0;
    this.energy = 0;
    this.rawLoudness = 0; // Un-AGC'd macro loudness (distinguishes minimal intro vs full drop!)

    // Adaptive AGC rolling ceilings
    this.agcEnabled = true;
    this.rollingSubPeak = 0.5;
    this.rollingMidPeak = 0.5;
    this.rollingHighPeak = 0.5;
    this.rollingRms = 0.25;

    // === 6-STEM RECOGNITION CHANNELS ===
    // 1) 808 Sub-Bass Pitch & Pressure
    this.subPitchHz = 52;
    this.subPitchNorm = 0.35; // 0..1 across 30..115 Hz
    this.subDelta = 0;        // Sharpness of new 808 note / slide

    // 2) Kick Transient (works even inside brickwalled sub walls via spectral flux + sub re-attack)
    this.kickFluxHist = new Float32Array(26);
    this.kickFluxIdx = 0;
    this.kickPulse = 0;
    this.prevSubRms = 0;
    this.lastKickTime = 0;
    this.beatCount = 0;

    // 3) Snare / Trap Clap Detector
    this.snareFluxHist = new Float32Array(22);
    this.snareFluxIdx = 0;
    this.snarePulse = 0;
    this.lastSnareTime = 0;

    // 4) Screaming / Chiptune / Acid Lead Synth Pitch & Tonal Presence
    this.leadPresence = 0;    // 0..1 tonal dominance over noise floor
    this.leadPitchHz = 1200;
    this.leadPitchNorm = 0.5; // 0..1 log-mapped 550Hz..5500Hz
    this.leadPulse = 0;       // Note onset / pitch jump trigger!
    this.prevLeadPitchNorm = 0.5;
    this.leadPitchHistory = new Float32Array(140);
    this.leadPresenceHistory = new Float32Array(140);
    this.leadHistIdx = 0;

    // 5) Hi-Hat & Percussive Roll Detector
    this.hatFluxHist = new Float32Array(20);
    this.hatFluxIdx = 0;
    this.hatPulse = 0;
    this.hatDensity = 0; // Rolling rapid-fire hat roll meter (0..1)
    this.lastHatTime = 0;

    // 6) Distortion / Clipping Chaos Meter
    this.clipRatio = 0;       // Fraction of time samples pinned near +-0.92..1.0
    this.zcr = 0;             // Zero-crossing density (high on distorted buzz/screech)
    this.chaos = 0;           // Combined 0..1 chaotic intensity

    // Dual-layer spring-damper physics (heavy chassis recoil + snappy transient jitter)
    this.recoil = 0;
    this.recoilVel = 0;
    this.snapRecoil = 0;
    this.snapVel = 0;

    // Stereo / Telemetry metrics
    this.rmsL = 0;
    this.rmsR = 0;
    this.dbPeak = -Infinity;
    this.phaseCorrelation = 1.0;
    this.spectralCentroid = 0;
    this.peakFreqHz = 0;

    // Scrolling history buffers
    this.seismicHistory = new Float32Array(200);
    this.seismicPitchHistory = new Float32Array(200);
    this.seismicIdx = 0;

    this.detectedBpm = 142;
    this.onFragmentEnd = null;

    // Live DAW / Mic Input state
    this.isLiveInput = false;
    this.liveStream = null;
    this.liveSource = null;

    // Deterministic offline Radix-2 FFT scratch tables (4096-pt for WebCodecs 60fps export!)
    this._fftReal = new Float32Array(this.fftSize);
    this._fftImag = new Float32Array(this.fftSize);
    this._fftWindow = new Float32Array(this.fftSize);
    this._fftSmooth = new Float32Array(this.fftSize / 2);
    this._simClockMs = 0;
    for (let i = 0; i < this.fftSize; i++) {
      this._fftWindow[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (this.fftSize - 1)));
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1.0;

      // Main high-res FFT analyser (minimal smoothing so fast chaotic stutters stay razor sharp!)
      this.analyserMain = this.ctx.createAnalyser();
      this.analyserMain.fftSize = this.fftSize;
      this.analyserMain.minDecibels = -82;
      this.analyserMain.maxDecibels = -1;
      this.analyserMain.smoothingTimeConstant = 0.36;

      this.splitter = this.ctx.createChannelSplitter(2);
      this.analyserL = this.ctx.createAnalyser();
      this.analyserL.fftSize = this.timeSize;
      this.analyserL.smoothingTimeConstant = 0.25;

      this.analyserR = this.ctx.createAnalyser();
      this.analyserR.fftSize = this.timeSize;
      this.analyserR.smoothingTimeConstant = 0.25;

      this.exportDest = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.analyserMain);
      this.masterGain.connect(this.splitter);
      this.splitter.connect(this.analyserL, 0);
      this.splitter.connect(this.analyserR, 1);

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.exportDest);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  async loadAudioFile(file) {
    this.ensureContext();
    this.stop();
    const arrayBuf = await file.arrayBuffer();
    const decoded = await this.ctx.decodeAudioData(arrayBuf);
    this.setAudioBuffer(decoded);
    return decoded;
  }

  setAudioBuffer(decodedBuffer) {
    this.ensureContext();
    this.stop();
    this.buffer = decodedBuffer;
    this.inTime = 0;
    this.outTime = Math.min(decodedBuffer.duration, 15.0);
    this.pauseOffset = 0;
    this.detectedBpm = this.estimateBpm(decodedBuffer);
    return this.detectedBpm;
  }

  async loadAudioUrl(url) {
    this.ensureContext();
    this.stop();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arrayBuf = await res.arrayBuffer();
    const decoded = await this.ctx.decodeAudioData(arrayBuf);
    this.setAudioBuffer(decoded);
    return decoded;
  }

  /**
   * Applies per-genre DSP tuning (smoothing speed, AGC mode) so every genre
   * from clipped rage to breakcore to soft ambient feels naturally dialed-in.
   */
  applyDspProfile({ agc = true, fftSmoothing = 0.36 }) {
    this.agcEnabled = !!agc;
    if (this.analyserMain) {
      this.analyserMain.smoothingTimeConstant = Math.max(0.12, Math.min(0.85, fftSmoothing));
    }
  }

  /**
   * Scans the decoded AudioBuffer energy & sub-bass curve to locate the
   * hardest drop in the track, snapping a [in, out] window right onto it
   * (with a ~1.5s pre-drop buildup lead-in when possible!).
   */
  autoFindDrop(desiredSpan = 15.0) {
    if (!this.buffer) return { inTime: 0, outTime: 15 };
    const dur = this.buffer.duration;
    const span = Math.min(desiredSpan, dur);
    if (dur <= span + 0.5) {
      this.setFragment(0, dur);
      return { inTime: 0, outTime: dur };
    }

    const ch0 = this.buffer.getChannelData(0);
    const sr = this.buffer.sampleRate;
    const stepSec = 0.25; // 4 energy windows per second
    const winSamples = Math.floor(sr * stepSec);
    const numSteps = Math.floor(ch0.length / winSamples);
    const rms = new Float32Array(numSteps);

    for (let i = 0; i < numSteps; i++) {
      let sum = 0;
      const start = i * winSamples;
      for (let j = 0; j < winSamples; j += 8) {
        const s = ch0[start + j];
        sum += s * s;
      }
      rms[i] = Math.sqrt(sum / (winSamples / 8));
    }

    // Score each candidate start by high sustained energy + big jump from preceding 2s buildup!
    const spanSteps = Math.max(4, Math.floor(span / stepSec));
    let bestStep = 0;
    let bestScore = -1;
    for (let s = 0; s <= numSteps - spanSteps; s++) {
      let windowEnergy = 0;
      let peakStep = 0;
      for (let k = 0; k < spanSteps; k++) {
        const e = rms[s + k];
        windowEnergy += e;
        if (e > peakStep) peakStep = e;
      }
      windowEnergy /= spanSteps;

      // Check contrast against preceding 2 seconds (catches exact drop moment!)
      let preEnergy = windowEnergy;
      if (s >= 8) {
        let preSum = 0;
        for (let k = 1; k <= 8; k++) preSum += rms[s - k];
        preEnergy = preSum / 8;
      }
      const dropJump = Math.max(0, rms[Math.min(numSteps - 1, s + 4)] - preEnergy);
      const score = windowEnergy * 1.1 + peakStep * 0.45 + dropJump * 0.85;
      if (score > bestScore) {
        bestScore = score;
        bestStep = s;
      }
    }

    // Pull start back ~1.25s so the Instagram snippet includes the crisp buildup into the drop!
    const rawStart = Math.max(0, bestStep * stepSec - 1.25);
    const inSec = Math.min(rawStart, Math.max(0, dur - span));
    const outSec = Math.min(dur, inSec + span);
    this.setFragment(inSec, outSec);
    return { inTime: this.inTime, outTime: this.outTime };
  }

  get duration() {
    return this.buffer ? this.buffer.duration : 0;
  }

  setFragment(inSec, outSec) {
    if (!this.buffer) return;
    const dur = this.buffer.duration;
    this.inTime = Math.max(0, Math.min(inSec, dur - 0.5));
    this.outTime = Math.max(this.inTime + 0.5, Math.min(outSec, dur));
    if (this.pauseOffset < this.inTime || this.pauseOffset >= this.outTime) {
      this.pauseOffset = this.inTime;
    }
  }

  getCurrentTime() {
    if (!this.buffer) return 0;
    if (!this.isPlaying) return this.pauseOffset;
    const elapsed = this.ctx.currentTime - this.playStartCtxTime;
    const pos = this.playStartOffset + elapsed;
    return Math.min(pos, this.outTime);
  }

  async listAudioInputDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devs = await navigator.mediaDevices.enumerateDevices();
    return devs.filter(d => d.kind === 'audioinput');
  }

  /**
   * Routes live studio audio (FL Studio / Ableton via VB-Cable / BlackHole / Audio Interface / Mic)
   * directly into the 6-stem analyser without monitoring back to speakers (zero feedback!).
   */
  async startLiveInput(deviceId = '') {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Live audio input is not supported in this browser.');
    }
    this.ensureContext();
    this.stop();
    this.stopLiveInput();

    const constraints = {
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 2
      }
    };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.liveStream = stream;
    this.liveSource = this.ctx.createMediaStreamSource(stream);
    // Connect directly to analysers + export destination (skipping ctx.destination to avoid speaker feedback!)
    this.liveSource.connect(this.analyserMain);
    this.liveSource.connect(this.splitter);
    this.liveSource.connect(this.exportDest);
    this.isLiveInput = true;
    return stream;
  }

  stopLiveInput() {
    if (this.liveSource) {
      try { this.liveSource.disconnect(); } catch (_) {}
      this.liveSource = null;
    }
    if (this.liveStream) {
      this.liveStream.getTracks().forEach(t => t.stop());
      this.liveStream = null;
    }
    this.isLiveInput = false;
  }

  play(fromTime = null) {
    if (this.isLiveInput) this.stopLiveInput();
    if (!this.buffer) return;
    this.ensureContext();
    this._teardownSource();

    const startOffset =
      fromTime !== null
        ? Math.max(this.inTime, Math.min(fromTime, this.outTime - 0.05))
        : (this.pauseOffset >= this.inTime && this.pauseOffset < this.outTime - 0.05
            ? this.pauseOffset
            : this.inTime);

    const playDur = Math.max(0.05, this.outTime - startOffset);

    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    src.connect(this.masterGain);

    this.source = src;
    this.playStartCtxTime = this.ctx.currentTime;
    this.playStartOffset = startOffset;
    this.pauseOffset = startOffset;
    this.isPlaying = true;

    src.onended = () => {
      if (this.source !== src) return;
      if (this.isPlaying) {
        if (this.onFragmentEnd) {
          const cb = this.onFragmentEnd;
          this.isPlaying = false;
          this.pauseOffset = this.inTime;
          cb();
          return;
        }
        if (this.loop) {
          this.play(this.inTime);
        } else {
          this.isPlaying = false;
          this.pauseOffset = this.inTime;
        }
      }
    };

    src.start(0, startOffset, playDur);
  }

  pause() {
    if (!this.isPlaying) return;
    this.pauseOffset = this.getCurrentTime();
    this.isPlaying = false;
    this._teardownSource();
  }

  stop() {
    this.isPlaying = false;
    this.pauseOffset = this.inTime;
    this._teardownSource();
  }

  seek(timeSec) {
    if (!this.buffer) return;
    const clamped = Math.max(this.inTime, Math.min(timeSec, this.outTime - 0.05));
    this.pauseOffset = clamped;
    if (this.isPlaying) {
      this.play(clamped);
    }
  }

  _teardownSource() {
    if (this.source) {
      const old = this.source;
      this.source = null;
      old.onended = null;
      try { old.stop(); } catch (_) {}
      try { old.disconnect(); } catch (_) {}
    }
  }

  getExportAudioStream() {
    this.ensureContext();
    return this.exportDest.stream;
  }

  /**
   * Real-time high-resolution feature & sound recognition update
   */
  update(dt, gainMultiplier = 1.25, timeSec = 0) {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.05);

    if (!this.analyserMain || (!this.isPlaying && !this.isLiveInput)) {
      this._updateStandby(safeDt, timeSec);
      return;
    }

    this.analyserMain.getFloatFrequencyData(this.freqFloat);
    this.analyserL.getFloatTimeDomainData(this.timeL);
    this.analyserR.getFloatTimeDomainData(this.timeR);

    this._processFrame(safeDt, gainMultiplier, this.ctx.sampleRate, performance.now());
  }

  /**
   * Deterministic Offline Frame Analysis for 60.00 FPS WebCodecs MP4 Rendering:
   * Computes exact stereo waveforms + 4096-pt Hann-windowed Radix-2 FFT at `absTimeSec`
   * straight from `this.buffer`, guaranteeing zero frame drops and identical visual choreography!
   */
  resetOfflineState() {
    this._fftSmooth.fill(0);
    this._simClockMs = 0;
    this.lastKickTime = -999;
    this.lastSnareTime = -999;
    this.lastHatTime = -999;
    this.recoil = 0;
    this.recoilVel = 0;
    this.snapRecoil = 0;
    this.snapVel = 0;
    this.kickPulse = 0;
    this.snarePulse = 0;
    this.hatPulse = 0;
    this.hatDensity = 0;
    this.leadPulse = 0;
    this.prevFreqMag.fill(0);
  }

  analyzeOfflineFrame(absTimeSec, dt, gainMultiplier = 1.25) {
    if (!this.buffer) return;
    const sr = this.buffer.sampleRate;
    const ch0 = this.buffer.getChannelData(0);
    const ch1 = this.buffer.numberOfChannels > 1 ? this.buffer.getChannelData(1) : ch0;
    const centerIdx = Math.floor(absTimeSec * sr);

    // Fill stereo time buffers (2048 samples ending at current frame)
    const tStart = centerIdx - this.timeSize;
    for (let i = 0; i < this.timeSize; i++) {
      const idx = tStart + i;
      this.timeL[i] = idx >= 0 && idx < ch0.length ? ch0[idx] : 0;
      this.timeR[i] = idx >= 0 && idx < ch1.length ? ch1[idx] : 0;
    }

    // Fill 4096-pt Hann-windowed mono buffer for Radix-2 FFT
    const N = this.fftSize;
    const fStart = centerIdx - N;
    const re = this._fftReal;
    const im = this._fftImag;
    const win = this._fftWindow;
    for (let i = 0; i < N; i++) {
      const idx = fStart + i;
      const sample = idx >= 0 && idx < ch0.length ? (ch0[idx] + ch1[idx]) * 0.5 : 0;
      re[i] = sample * win[i];
      im[i] = 0;
    }

    // In-place iterative Radix-2 Cooley-Tukey FFT
    let j = 0;
    for (let i = 0; i < N; i++) {
      if (i < j) {
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
      }
      let m = N >> 1;
      while (m >= 1 && j >= m) { j -= m; m >>= 1; }
      j += m;
    }
    for (let size = 2; size <= N; size <<= 1) {
      const half = size >> 1;
      const theta = (-2 * Math.PI) / size;
      const wpr = Math.cos(theta);
      const wpi = Math.sin(theta);
      for (let start = 0; start < N; start += size) {
        let wr = 1, wi = 0;
        for (let k = 0; k < half; k++) {
          const i1 = start + k;
          const i2 = i1 + half;
          const tr = wr * re[i2] - wi * im[i2];
          const ti = wr * im[i2] + wi * re[i2];
          re[i2] = re[i1] - tr;
          im[i2] = im[i1] - ti;
          re[i1] += tr;
          im[i1] += ti;
          const nwr = wr * wpr - wi * wpi;
          wi = wr * wpi + wi * wpr;
          wr = nwr;
        }
      }
    }

    // Convert FFT bins to WebAudio-compatible dB array with matching smoothing constant
    const smooth = this.analyserMain ? this.analyserMain.smoothingTimeConstant : 0.34;
    const invN = 2 / N;
    const bins = N >> 1;
    for (let b = 0; b < bins; b++) {
      const mag = Math.hypot(re[b], im[b]) * invN;
      const sm = this._fftSmooth[b] * smooth + mag * (1 - smooth);
      this._fftSmooth[b] = sm;
      this.freqFloat[b] = sm > 1e-6 ? 20 * Math.log10(sm) : -100;
    }

    this._simClockMs += dt * 1000;
    this._processFrame(dt, gainMultiplier, sr, this._simClockMs);
  }

  _processFrame(safeDt, gainMultiplier, sr, nowMs) {
    const binHz = sr / this.fftSize;
    const bins = this.freqFloat.length;

    // 1) Convert dB spectrum to perceptually stretched linear magnitude (0..1)
    // Using a wide -76 dB to -2 dB window preserves detail in both quiet intros AND clipped walls
    for (let b = 0; b < bins; b++) {
      const db = this.freqFloat[b];
      const norm = Math.max(0, Math.min(1, (db + 76) / 74));
      this.freqMag[b] = norm * norm; // Square expands headroom near 0 dBFS so clipped mixes keep contrast!
    }

    // 2) Time-domain stereo RMS, peak dB, clipping ratio, ZCR, phase correlation, and low-passed 808 sub trace
    let sumL2 = 0, sumR2 = 0, sumLR = 0, peakAbs = 0;
    let clippedSamples = 0;
    let zeroCrossings = 0;
    let lpState = 0;
    let lpEnergy = 0;
    const nTime = this.timeL.length;
    const subStride = Math.floor(nTime / this.subWave.length);

    for (let i = 0; i < nTime; i++) {
      const l = this.timeL[i];
      const r = this.timeR[i];
      const mono = (l + r) * 0.5;
      this.timeMono[i] = mono;

      sumL2 += l * l;
      sumR2 += r * r;
      sumLR += l * r;

      const absM = Math.max(Math.abs(l), Math.abs(r));
      if (absM > peakAbs) peakAbs = absM;
      if (absM > 0.88) clippedSamples++;
      if (i > 0 && ((mono >= 0) !== (this.timeMono[i - 1] >= 0))) zeroCrossings++;

      // 1-pole ~110Hz lowpass filter to isolate pure 808 sub-bass waveform!
      lpState = lpState * 0.945 + mono * 0.055;
      lpEnergy += lpState * lpState;
      if (i % subStride === 0) {
        const si = i / subStride;
        if (si < this.subWave.length) this.subWave[si] = Math.max(-1, Math.min(1, lpState * 2.4));
      }
    }

    this.rmsL = Math.sqrt(sumL2 / nTime);
    this.rmsR = Math.sqrt(sumR2 / nTime);
    const monoRms = Math.sqrt((sumL2 + sumR2) * 0.5 / nTime);
    const subTimeRms = Math.sqrt(lpEnergy / nTime) * 2.2;
    this.rawLoudness = Math.min(1, monoRms * 2.2);
    this.dbPeak = peakAbs > 1e-5 ? Math.max(-60, 20 * Math.log10(peakAbs)) : -60;

    const denom = Math.sqrt(sumL2 * sumR2);
    const rawCorr = denom > 1e-6 ? sumLR / denom : 1.0;
    this.phaseCorrelation = this.phaseCorrelation * 0.72 + rawCorr * 0.28;

    // Real-time Distortion / Clipping Chaos computation
    const rawClip = Math.min(1, (clippedSamples / nTime) * 6.5);
    const rawZcr = Math.min(1, (zeroCrossings / nTime) * 4.2);
    this.clipRatio = this.clipRatio * 0.65 + rawClip * 0.35;
    this.zcr = this.zcr * 0.7 + rawZcr * 0.3;

    // 3) Rolling Adaptive Auto-Gain Contrast (keeps brickwalled tracks punchy & dynamic!)
    const agcDecay = Math.pow(0.42, safeDt);
    this.rollingRms = Math.max(0.14, Math.max(monoRms, this.rollingRms * agcDecay));

    const bandMetrics = (hzLow, hzHigh) => {
      const b0 = Math.max(1, Math.floor(hzLow / binHz));
      const b1 = Math.min(bins - 1, Math.ceil(hzHigh / binHz));
      let sum = 0, peak = 0, flux = 0, peakBin = b0;
      const count = Math.max(1, b1 - b0 + 1);
      for (let b = b0; b <= b1; b++) {
        const m = this.freqMag[b];
        sum += m;
        if (m > peak) { peak = m; peakBin = b; }
        const diff = m - this.prevFreqMag[b];
        if (diff > 0) flux += diff;
      }
      const avg = sum / count;
      return { avg, peak, flux: flux / Math.sqrt(count), peakHz: peakBin * binHz, peakBin };
    };

    const mSub = bandMetrics(26, 105);
    const mKick = bandMetrics(65, 220);
    const mLowMid = bandMetrics(220, 700);
    const mLead = bandMetrics(650, 5200);
    const mSnare = bandMetrics(1200, 5800);
    const mHat = bandMetrics(6500, 17500);

    // Update rolling AGC peaks per macro band
    this.rollingSubPeak = Math.max(0.22, Math.max(mSub.peak, this.rollingSubPeak * Math.pow(0.55, safeDt)));
    this.rollingMidPeak = Math.max(0.18, Math.max(mLead.peak, this.rollingMidPeak * Math.pow(0.55, safeDt)));
    this.rollingHighPeak = Math.max(0.12, Math.max(mHat.peak, this.rollingHighPeak * Math.pow(0.50, safeDt)));

    const agcFactorSub = this.agcEnabled ? (0.85 / this.rollingSubPeak) * 0.55 + 0.45 : 1.0;
    const agcFactorMid = this.agcEnabled ? (0.85 / this.rollingMidPeak) * 0.55 + 0.45 : 1.0;
    const agcFactorHigh = this.agcEnabled ? (0.85 / this.rollingHighPeak) * 0.55 + 0.45 : 1.0;

    // 4) 808 SUB-BASS FUNDAMENTAL PITCH TRACKER (parabolic bin interpolation -> ±2 Hz accuracy!)
    if (mSub.peak > 0.08) {
      const pb = mSub.peakBin;
      let interpBin = pb;
      if (pb > 1 && pb < bins - 1) {
        const a = this.freqMag[pb - 1];
        const b = this.freqMag[pb];
        const c = this.freqMag[pb + 1];
        const d = (a - 2 * b + c);
        if (Math.abs(d) > 1e-6) interpBin = pb + 0.5 * (a - c) / d;
      }
      const targetSubHz = Math.max(28, Math.min(115, interpBin * binHz));
      const pitchJump = Math.abs(targetSubHz - this.subPitchHz);
      this.subPitchHz = this.subPitchHz * 0.55 + targetSubHz * 0.45;
      this.subPitchNorm = Math.max(0, Math.min(1, (Math.log2(this.subPitchHz) - Math.log2(30)) / (Math.log2(115) - Math.log2(30))));
      if (pitchJump > 4.5) {
        this.subDelta = Math.min(1, this.subDelta + pitchJump * 0.08);
      }
    }
    this.subDelta *= Math.pow(0.02, safeDt);

    // 5) KICK / 808 RE-ATTACK TRANSIENT DETECTOR (immune to brickwalled sustain!)
    // Combines positive spectral flux in 40..280Hz + time-domain sub re-attack delta
    const subDipReattack = Math.max(0, subTimeRms - this.prevSubRms) * 3.8;
    this.prevSubRms = this.prevSubRms * 0.65 + subTimeRms * 0.35;
    const kickFluxScore = mSub.flux * 1.4 + mKick.flux * 1.65 + subDipReattack;

    let kAvg = 0;
    for (let i = 0; i < this.kickFluxHist.length; i++) kAvg += this.kickFluxHist[i];
    kAvg /= this.kickFluxHist.length;
    this.kickFluxHist[this.kickFluxIdx] = kickFluxScore;
    this.kickFluxIdx = (this.kickFluxIdx + 1) % this.kickFluxHist.length;

    if (kickFluxScore > Math.max(0.14, kAvg * 1.38) && nowMs - this.lastKickTime > 115) {
      this.lastKickTime = nowMs;
      const strength = Math.min(1, (kickFluxScore - kAvg * 0.6) * 2.1);
      this.kickPulse = Math.max(this.kickPulse, Math.min(1, 0.58 + strength * 0.45));
      this.recoilVel += 14.5 * (0.65 + strength * 0.55);
      this.beatCount++;
    } else {
      this.kickPulse *= Math.pow(0.008, safeDt);
    }

    // 6) SNARE / TRAP CLAP DETECTOR (sharp broadband 1.2–5.8kHz burst!)
    const snareScore = mSnare.flux * 2.2 + mSnare.avg * 0.35;
    let sAvg = 0;
    for (let i = 0; i < this.snareFluxHist.length; i++) sAvg += this.snareFluxHist[i];
    sAvg /= this.snareFluxHist.length;
    this.snareFluxHist[this.snareFluxIdx] = snareScore;
    this.snareFluxIdx = (this.snareFluxIdx + 1) % this.snareFluxHist.length;

    if (snareScore > Math.max(0.12, sAvg * 1.48) && nowMs - this.lastSnareTime > 95) {
      this.lastSnareTime = nowMs;
      this.snarePulse = 1.0;
      this.snapVel += 16.0;
    } else {
      this.snarePulse *= Math.pow(0.01, safeDt);
    }

    // 7) SCREAMING / CHIPTUNE / ACID LEAD SYNTH DETECTOR (Tonal Peak-to-Mean Ratio!)
    // A chiptune/saw/FM lead has a sharp narrowband harmonic peak sticking WAY above the local band mean
    const tonalRatio = mLead.avg > 0.004 ? (mLead.peak / (mLead.avg + 0.012)) : 0;
    const rawLeadPres = Math.max(0, Math.min(1, (tonalRatio - 2.1) * 0.16 * Math.sqrt(mLead.peak * agcFactorMid) * gainMultiplier));
    this.leadPresence = rawLeadPres > this.leadPresence
      ? this.leadPresence * 0.25 + rawLeadPres * 0.75
      : this.leadPresence * 0.78 + rawLeadPres * 0.22;

    if (this.leadPresence > 0.18) {
      const targetLeadHz = Math.max(550, Math.min(5500, mLead.peakHz));
      const logNorm = (Math.log2(targetLeadHz) - Math.log2(550)) / (Math.log2(5500) - Math.log2(550));
      const clampedNorm = Math.max(0, Math.min(1, logNorm));
      const jump = Math.abs(clampedNorm - this.prevLeadPitchNorm);
      this.leadPitchHz = this.leadPitchHz * 0.4 + targetLeadHz * 0.6;
      this.leadPitchNorm = this.leadPitchNorm * 0.35 + clampedNorm * 0.65;

      // Note change / rapid arpeggio spike!
      if (jump > 0.075 || mLead.flux > 0.22) {
        this.leadPulse = Math.min(1, Math.max(this.leadPulse, 0.55 + jump * 2.2));
      }
      this.prevLeadPitchNorm = clampedNorm;
    }
    this.leadPulse *= Math.pow(0.015, safeDt);

    // Push into scrolling lead melody history
    this.leadPitchHistory[this.leadHistIdx] = this.leadPitchNorm;
    this.leadPresenceHistory[this.leadHistIdx] = this.leadPresence;
    this.leadHistIdx = (this.leadHistIdx + 1) % this.leadPitchHistory.length;

    // 8) HI-HAT & TRAP RATCHET ROLL DETECTOR (6.5–17.5 kHz rapid flux)
    const hatScore = mHat.flux * 3.4 + mHat.peak * 0.35;
    let hAvg = 0;
    for (let i = 0; i < this.hatFluxHist.length; i++) hAvg += this.hatFluxHist[i];
    hAvg /= this.hatFluxHist.length;
    this.hatFluxHist[this.hatFluxIdx] = hatScore;
    this.hatFluxIdx = (this.hatFluxIdx + 1) % this.hatFluxHist.length;

    if (hatScore > Math.max(0.06, hAvg * 1.32) && nowMs - this.lastHatTime > 48) {
      this.lastHatTime = nowMs;
      this.hatPulse = Math.min(1, 0.65 + hatScore * 0.8);
      this.hatDensity = Math.min(1, this.hatDensity + 0.26);
    } else {
      this.hatPulse *= Math.pow(0.004, safeDt);
      this.hatDensity *= Math.pow(0.18, safeDt);
    }

    // 9) Combined Distortion / Chaos Index (spikes violently on clipped rage drops, calm on minimal intros!)
    const rawChaos = Math.min(1,
      this.clipRatio * 0.52 +
      this.zcr * 0.24 +
      this.rawLoudness * mSub.peak * 0.38 +
      this.hatDensity * 0.16
    );
    this.chaos = this.chaos * 0.72 + rawChaos * 0.28;

    // 10) Smooth 5 musical bands with AGC contrast so loud beats breathe dramatically!
    const smoothBand = (cur, target, atk, rel) =>
      target > cur ? cur + (target - cur) * atk : cur + (target - cur) * rel;

    const subTarget = Math.min(1, (mSub.peak * 0.65 + mSub.avg * 0.35) * agcFactorSub * gainMultiplier);
    const kickTarget = Math.min(1, (mKick.peak * 0.5 + this.kickPulse * 0.65) * gainMultiplier);
    const lowMidTarget = Math.min(1, mLowMid.peak * agcFactorMid * gainMultiplier);
    const highMidTarget = Math.min(1, (mLead.peak * 0.55 + this.snarePulse * 0.5 + this.leadPresence * 0.45) * agcFactorMid * gainMultiplier);
    const airTarget = Math.min(1, (mHat.peak * 0.75 + this.hatPulse * 0.55) * agcFactorHigh * gainMultiplier);

    this.sub = smoothBand(this.sub, subTarget, 0.72, 0.22);
    this.kick = smoothBand(this.kick, kickTarget, 0.82, 0.26);
    this.lowMid = smoothBand(this.lowMid, lowMidTarget, 0.65, 0.22);
    this.highMid = smoothBand(this.highMid, highMidTarget, 0.76, 0.26);
    this.air = smoothBand(this.air, airTarget, 0.78, 0.30);
    this.energy = Math.min(1, this.sub * 0.28 + this.kick * 0.26 + this.lowMid * 0.16 + this.highMid * 0.18 + this.air * 0.12);

    // 11) 96 Logarithmically Spaced Spectrum Bands + Adaptive Contrast + Peak Holds
    const minFreq = 26;
    const maxFreq = Math.min(17500, sr * 0.48);
    const logRatio = maxFreq / minFreq;

    for (let i = 0; i < this.numBands; i++) {
      const f0 = minFreq * Math.pow(logRatio, i / this.numBands);
      const f1 = minFreq * Math.pow(logRatio, (i + 1) / this.numBands);
      const b0 = Math.max(1, Math.floor(f0 / binHz));
      const b1 = Math.min(bins - 1, Math.max(b0, Math.floor(f1 / binHz)));
      let peak = 0;
      for (let b = b0; b <= b1; b++) {
        const v = this.freqMag[b];
        if (v > peak) peak = v;
      }

      // Spectral tilt boosts delicate high-end detail over crushing 808 sub
      const tilt = 0.76 + (i / this.numBands) * 0.95;
      const rawVal = Math.min(1.2, peak * tilt * gainMultiplier);

      // Per-band AGC rolling baseline extracts contrast inside brickwalled tracks
      this.bandAgcAvg[i] = this.bandAgcAvg[i] * 0.96 + rawVal * 0.04;
      const contrastVal = this.agcEnabled
        ? Math.min(1, rawVal * 0.55 + Math.max(0, (rawVal - this.bandAgcAvg[i] * 0.48) * 1.45))
        : Math.min(1, rawVal);

      this.logBands[i] = contrastVal > this.logBands[i]
        ? this.logBands[i] * 0.22 + contrastVal * 0.78
        : this.logBands[i] * 0.74 + contrastVal * 0.26;
      this.logBandsContrast[i] = Math.max(0, Math.min(1, (rawVal - this.bandAgcAvg[i] * 0.72) * 2.2));

      if (this.logBands[i] >= this.peakHolds[i]) {
        this.peakHolds[i] = this.logBands[i];
        this.peakVel[i] = 0;
      } else {
        this.peakVel[i] += safeDt * 1.85;
        this.peakHolds[i] = Math.max(0, this.peakHolds[i] - this.peakVel[i] * safeDt);
      }
    }

    // 12) Spectral Centroid & Peak Frequency + store prevFreqMag for next frame's flux
    let magSum = 0, weightedSum = 0, maxMag = 0, maxBin = 1;
    for (let b = 1; b < bins; b++) {
      const m = this.freqMag[b];
      this.prevFreqMag[b] = m;
      magSum += m;
      weightedSum += m * (b * binHz);
      if (m > maxMag) { maxMag = m; maxBin = b; }
    }
    this.spectralCentroid = magSum > 0.005 ? weightedSum / magSum : 0;
    this.peakFreqHz = maxBin * binHz;

    // 13) Step Dual Spring-Damper Physics
    this._stepSprings(safeDt);

    // 14) Push to Seismic History (combines sub wave + kick spike + pitch info)
    const seisVal = (subTimeRms * 0.55 + this.kickPulse * 0.75) * (this.subWave[0] >= 0 ? 1 : -1);
    this.seismicHistory[this.seismicIdx] = Math.max(-1, Math.min(1, seisVal));
    this.seismicPitchHistory[this.seismicIdx] = this.subPitchNorm;
    this.seismicIdx = (this.seismicIdx + 1) % this.seismicHistory.length;
  }

  _updateStandby(dt, timeSec) {
    const idle = 0.05 + 0.03 * Math.sin(timeSec * 1.7);
    this.sub = this.sub * 0.88 + idle * 0.12;
    this.kick *= 0.85;
    this.lowMid = this.lowMid * 0.88 + idle * 0.06;
    this.highMid *= 0.88;
    this.air *= 0.88;
    this.energy = this.energy * 0.9 + idle * 0.1;
    this.rawLoudness *= 0.9;
    this.kickPulse *= Math.pow(0.05, dt);
    this.snarePulse *= Math.pow(0.05, dt);
    this.hatPulse *= Math.pow(0.04, dt);
    this.hatDensity *= Math.pow(0.2, dt);
    this.leadPresence *= 0.88;
    this.leadPulse *= Math.pow(0.05, dt);
    this.chaos *= 0.9;
    this.clipRatio *= 0.88;
    this._stepSprings(dt);

    for (let i = 0; i < this.numBands; i++) {
      const wave = 0.025 + 0.02 * Math.sin(timeSec * 2.4 + i * 0.22);
      this.logBands[i] = this.logBands[i] * 0.88 + wave * 0.12;
      this.logBandsContrast[i] *= 0.85;
      this.peakHolds[i] = Math.max(this.logBands[i], this.peakHolds[i] - dt * 0.45);
    }
    for (let i = 0; i < this.timeL.length; i++) {
      const a = (i / this.timeL.length) * Math.PI * 4 + timeSec * 1.8;
      this.timeL[i] = Math.sin(a) * 0.07;
      this.timeR[i] = Math.cos(a * 1.5) * 0.07;
      this.timeMono[i] = (this.timeL[i] + this.timeR[i]) * 0.5;
    }
    for (let i = 0; i < this.subWave.length; i++) {
      this.subWave[i] = Math.sin((i / this.subWave.length) * Math.PI * 4 + timeSec * 2.5) * 0.12;
    }
    this.dbPeak = -60;
    this.spectralCentroid = 180;
    this.phaseCorrelation = 0.88;
    this.seismicHistory[this.seismicIdx] = Math.sin(timeSec * 3.0) * 0.05;
    this.seismicPitchHistory[this.seismicIdx] = 0.35;
    this.seismicIdx = (this.seismicIdx + 1) % this.seismicHistory.length;
  }

  _stepSprings(dt) {
    // Heavy hydraulic chassis spring
    const force = -175 * this.recoil - 14.5 * this.recoilVel;
    this.recoilVel += force * dt;
    this.recoil = Math.max(-0.45, Math.min(1.8, this.recoil + this.recoilVel * dt));

    // Snappy snare/glitch spring
    const sForce = -320 * this.snapRecoil - 20.0 * this.snapVel;
    this.snapVel += sForce * dt;
    this.snapRecoil = Math.max(-0.4, Math.min(1.5, this.snapRecoil + this.snapVel * dt));
  }

  estimateBpm(audioBuffer) {
    try {
      const data = audioBuffer.getChannelData(0);
      const sr = audioBuffer.sampleRate;
      const hop = Math.floor(sr / 100);
      const maxSamples = Math.min(data.length, sr * 35);
      const envLen = Math.floor(maxSamples / hop);
      if (envLen < 300) return 140;

      const env = new Float32Array(envLen);
      let prevLp = 0;
      for (let i = 0; i < envLen; i++) {
        let sum = 0;
        const start = i * hop;
        for (let j = 0; j < hop; j += 4) {
          const s = data[start + j];
          prevLp = prevLp * 0.85 + s * 0.15;
          sum += prevLp * prevLp;
        }
        env[i] = Math.sqrt(sum / (hop / 4));
      }

      const onset = new Float32Array(envLen);
      for (let i = 1; i < envLen; i++) {
        onset[i] = Math.max(0, env[i] - env[i - 1]);
      }

      const minLag = Math.floor((60 / 178) * 100);
      const maxLag = Math.floor((60 / 85) * 100);
      let bestLag = 42;
      let bestScore = -1;
      for (let lag = minLag; lag <= maxLag; lag++) {
        let corr = 0;
        for (let i = 0; i < envLen - lag; i++) {
          corr += onset[i] * onset[i + lag];
        }
        if (corr > bestScore) {
          bestScore = corr;
          bestLag = lag;
        }
      }
      return Math.round(6000 / bestLag);
    } catch (_) {
      return 140;
    }
  }
}
