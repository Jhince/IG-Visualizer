/**
 * Interactive DAW-style Waveform Fragment Trimmer
 * - Visualizes full beat waveform envelope
 * - Draggable IN / OUT handles + draggable middle selection window to slide 15s/30s fragments
 * - Click-to-seek playhead
 */
export class WaveformTrimmer {
  constructor(canvas, audioEngine, onRangeChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audioEngine;
    this.onRangeChange = onRangeChange;

    this.peaks = null;
    this.dragMode = null; // 'in' | 'out' | 'window' | 'seek'
    this.dragStartX = 0;
    this.dragOrigIn = 0;
    this.dragOrigOut = 0;
    this.accentColor = '#ff4800';

    this._bindEvents();
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  setAccent(hex) {
    this.accentColor = hex;
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (rect.width > 10 && rect.height > 10) {
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
    }
  }

  buildPeaks(audioBuffer) {
    const bars = 420;
    const peaks = new Float32Array(bars);
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;
    const blockSize = Math.max(1, Math.floor(ch0.length / bars));

    let maxVal = 0.001;
    for (let i = 0; i < bars; i++) {
      const start = i * blockSize;
      const end = Math.min(ch0.length, start + blockSize);
      let peak = 0;
      const step = Math.max(1, Math.floor((end - start) / 120));
      for (let j = start; j < end; j += step) {
        const v = Math.max(Math.abs(ch0[j]), Math.abs(ch1[j]));
        if (v > peak) peak = v;
      }
      peaks[i] = peak;
      if (peak > maxVal) maxVal = peak;
    }

    for (let i = 0; i < bars; i++) {
      peaks[i] /= maxVal;
    }
    this.peaks = peaks;
  }

  _bindEvents() {
    const getNormX = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.audio.buffer) return;
      const dur = this.audio.duration;
      const nx = getNormX(e);
      const t = nx * dur;

      const inNorm = this.audio.inTime / dur;
      const outNorm = this.audio.outTime / dur;
      const handleTol = 0.022;

      if (Math.abs(nx - inNorm) < handleTol) {
        this.dragMode = 'in';
      } else if (Math.abs(nx - outNorm) < handleTol) {
        this.dragMode = 'out';
      } else if (nx > inNorm && nx < outNorm) {
        this.dragMode = e.shiftKey ? 'seek' : 'window';
      } else {
        this.dragMode = 'seek';
      }

      this.dragStartX = nx;
      this.dragOrigIn = this.audio.inTime;
      this.dragOrigOut = this.audio.outTime;
      this.moved = false;

      if (this.dragMode === 'seek') {
        const clamped = Math.max(this.audio.inTime, Math.min(t, this.audio.outTime - 0.1));
        this.audio.seek(clamped);
      }

      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.audio.buffer) return;
      const dur = this.audio.duration;
      const nx = getNormX(e);

      if (!this.dragMode) {
        // Hover cursor hints
        const inNorm = this.audio.inTime / dur;
        const outNorm = this.audio.outTime / dur;
        if (Math.abs(nx - inNorm) < 0.022 || Math.abs(nx - outNorm) < 0.022) {
          this.canvas.style.cursor = 'ew-resize';
        } else if (nx > inNorm && nx < outNorm) {
          this.canvas.style.cursor = 'grab';
        } else {
          this.canvas.style.cursor = 'pointer';
        }
        return;
      }

      const deltaNorm = nx - this.dragStartX;
      if (Math.abs(deltaNorm) > 0.004) this.moved = true;
      const deltaSec = deltaNorm * dur;
      const minLen = Math.min(1.0, dur);

      if (this.dragMode === 'in') {
        const newIn = Math.max(0, Math.min(this.dragOrigIn + deltaSec, this.audio.outTime - minLen));
        this.audio.setFragment(newIn, this.audio.outTime);
        this.onRangeChange?.();
      } else if (this.dragMode === 'out') {
        const newOut = Math.min(dur, Math.max(this.dragOrigOut + deltaSec, this.audio.inTime + minLen));
        this.audio.setFragment(this.audio.inTime, newOut);
        this.onRangeChange?.();
      } else if (this.dragMode === 'window') {
        const span = this.dragOrigOut - this.dragOrigIn;
        let newIn = this.dragOrigIn + deltaSec;
        newIn = Math.max(0, Math.min(newIn, dur - span));
        this.audio.setFragment(newIn, newIn + span);
        this.onRangeChange?.();
      } else if (this.dragMode === 'seek') {
        this.audio.seek(nx * dur);
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.dragMode) return;
      // Single click inside window without dragging seeks to that exact point!
      if (this.dragMode === 'window' && !this.moved && this.audio.buffer) {
        const nx = getNormX(e);
        this.audio.seek(nx * this.audio.duration);
      }
      this.dragMode = null;
      try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });
  }

  render(director = null) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle background grid
    ctx.fillStyle = '#090b0e';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    if (!this.peaks || !this.audio.buffer) return;

    const dur = this.audio.duration;
    const inX = (this.audio.inTime / dur) * w;
    const outX = (this.audio.outTime / dur) * w;
    const curX = (this.audio.getCurrentTime() / dur) * w;

    // Active fragment highlight backdrop
    ctx.fillStyle = 'rgba(255, 72, 0, 0.11)';
    ctx.fillRect(inX, 0, Math.max(1, outX - inX), h);

    // Waveform bars
    const n = this.peaks.length;
    const barW = w / n;
    const midY = h * 0.5;
    const maxH = h * 0.42;

    for (let i = 0; i < n; i++) {
      const bx = i * barW;
      const amp = this.peaks[i] * maxH;
      const inRegion = bx >= inX && bx <= outX;
      const played = inRegion && bx <= curX;

      if (played) {
        ctx.fillStyle = this.accentColor;
      } else if (inRegion) {
        ctx.fillStyle = '#d4d9e2';
      } else {
        ctx.fillStyle = '#2d323c';
      }

      const bh = Math.max(2, amp * 2);
      ctx.fillRect(bx, midY - bh * 0.5, Math.max(1, barW - 1), bh);
    }

    // Dimmed masks outside IN/OUT
    ctx.fillStyle = 'rgba(4, 5, 7, 0.55)';
    ctx.fillRect(0, 0, inX, h);
    ctx.fillRect(outX, 0, w - outX, h);

    // Top/Bottom fragment selection rail
    ctx.fillStyle = this.accentColor;
    ctx.fillRect(inX, 0, outX - inX, 3);
    ctx.fillRect(inX, h - 3, outX - inX, 3);

    // IN Handle bracket
    ctx.fillStyle = this.accentColor;
    ctx.fillRect(inX, 0, 4, h);
    ctx.fillRect(inX, 0, 14, 15);
    ctx.fillStyle = '#08090b';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText('IN', inX + 2, 11);

    // OUT Handle bracket
    ctx.fillStyle = this.accentColor;
    ctx.fillRect(outX - 4, 0, 4, h);
    ctx.fillRect(outX - 22, 0, 22, 15);
    ctx.fillStyle = '#08090b';
    ctx.fillText('OUT', outX - 20, 11);

    // Auto-Director Drop Pin & Custom Timeline Cue Pins!
    if (director && director.enabled) {
      if (director.cues.length > 0) {
        for (let i = 0; i < director.cues.length; i++) {
          const cxPin = (director.cues[i].timeSec / dur) * w;
          ctx.fillStyle = '#00f2ff';
          ctx.fillRect(cxPin - 1, 0, 2, h);
          ctx.fillRect(cxPin - 1, h - 14, 24, 14);
          ctx.fillStyle = '#050608';
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.fillText(`C${i + 1}`, cxPin + 4, h - 4);
        }
      } else if (director.dropTimeSec > this.audio.inTime && director.dropTimeSec < this.audio.outTime) {
        const dxPin = (director.dropTimeSec / dur) * w;
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(dxPin - 1, 0, 2, h);
        ctx.fillRect(dxPin - 1, h - 14, 32, 14);
        ctx.fillStyle = '#050608';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillText('DROP', dxPin + 2, h - 4);
      }
    }

    // Playhead needle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(curX - 1, 0, 2, h);
  }
}
