/**
 * LIVE SP-404 STYLE VISUAL FX PERFORMANCE PADS (Keys Q, W, E, A, S, D)
 * Supports live hold/click performance AND optional timestamped FX recording
 * so your live FX performance replays frame-accurately inside exported MP4s!
 */

export const FX_PADS = [
  { id: 'invert',   key: 'Q', label: 'INVERT',   desc: 'Negative strobe flash' },
  { id: 'stutter',  key: 'W', label: 'STUTTER',  desc: 'Visual beat-repeat freeze' },
  { id: 'zoom',     key: 'E', label: 'HYPER-Z',  desc: 'Dolly punch-in zoom' },
  { id: 'vhs',      key: 'A', label: 'VHS CRUSH',desc: 'Pixel crush + RGB tear' },
  { id: 'kaleido',  key: 'S', label: 'KALEIDO',  desc: '4-way mirror fold' },
  { id: 'blackout', key: 'D', label: 'BLACKOUT', desc: 'Void black + raw scope' }
];

export class FxDeck {
  constructor() {
    this.liveActive = new Set();     // Currently held pads
    this.recording = false;          // Record live taps to fragment timeline
    this.events = [];                // [{ padId, startRel, endRel }]
    this.openRecordings = new Map(); // padId -> event obj currently being held

    // Offscreen scratch buffers for Stutter freeze & VHS Crush / Kaleido
    this.stutterCanvas = document.createElement('canvas');
    this.stutterCtx = this.stutterCanvas.getContext('2d');
    this.stutterTimer = 0;
    this.stutterCaptured = false;

    this.crushCanvas = document.createElement('canvas');
    this.crushCtx = this.crushCanvas.getContext('2d');
  }

  pressPad(padId, relTimeSec = 0) {
    if (this.liveActive.has(padId)) return;
    this.liveActive.add(padId);
    if (this.recording) {
      const ev = { padId, startRel: Math.max(0, relTimeSec), endRel: Math.max(0, relTimeSec) + 0.25 };
      this.events.push(ev);
      this.openRecordings.set(padId, ev);
    }
  }

  releasePad(padId, relTimeSec = 0) {
    this.liveActive.delete(padId);
    if (this.openRecordings.has(padId)) {
      const ev = this.openRecordings.get(padId);
      ev.endRel = Math.max(ev.startRel + 0.08, relTimeSec);
      this.openRecordings.delete(padId);
    }
  }

  clearAutomation() {
    this.events = [];
    this.openRecordings.clear();
  }

  /**
   * Returns active pad set at current relative fragment time (combining live held + recorded automation)
   */
  getActivePads(relTimeSec, isExporting = false) {
    const out = new Set(isExporting ? [] : this.liveActive);
    for (const ev of this.events) {
      if (relTimeSec >= ev.startRel && relTimeSec <= ev.endRel) {
        out.add(ev.padId);
      }
    }
    return out;
  }

  /**
   * Applies active live/recorded post-processing performance FX onto the master canvas
   */
  apply(ctx, w, h, audio, palette, relTimeSec, dt, isExporting = false) {
    const active = this.getActivePads(relTimeSec, isExporting);
    if (active.size === 0) {
      this.stutterCaptured = false;
      return active;
    }

    const unit = Math.min(w, h);

    // 1) [W] FRAME STUTTER (captures frame & chops/repeats every 1/8th second!)
    if (active.has('stutter')) {
      if (this.stutterCanvas.width !== w || this.stutterCanvas.height !== h) {
        this.stutterCanvas.width = w;
        this.stutterCanvas.height = h;
      }
      this.stutterTimer += dt;
      if (!this.stutterCaptured || this.stutterTimer >= 0.115) {
        this.stutterCtx.drawImage(ctx.canvas, 0, 0);
        this.stutterCaptured = true;
        this.stutterTimer = 0;
      } else {
        ctx.drawImage(this.stutterCanvas, 0, 0);
        // Subtle horizontal chop shift on repeated frames
        const shift = (Math.sin(relTimeSec * 90) > 0 ? 1 : -1) * unit * 0.012;
        ctx.globalAlpha = 0.35;
        ctx.drawImage(this.stutterCanvas, shift, 0);
        ctx.globalAlpha = 1;
      }
    } else {
      this.stutterCaptured = false;
    }

    // 2) [S] 4-WAY KALEIDO MIRROR FOLD
    if (active.has('kaleido')) {
      if (this.stutterCanvas.width !== w || this.stutterCanvas.height !== h) {
        this.stutterCanvas.width = w;
        this.stutterCanvas.height = h;
      }
      this.stutterCtx.drawImage(ctx.canvas, 0, 0);
      const hw = w * 0.5, hh = h * 0.5;
      ctx.save();
      // Top-left quadrant mirrored to all 4 quadrants!
      ctx.drawImage(this.stutterCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
      ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1);
      ctx.drawImage(this.stutterCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
      ctx.restore();
      ctx.save(); ctx.translate(0, h); ctx.scale(1, -1);
      ctx.drawImage(this.stutterCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
      ctx.restore();
      ctx.save(); ctx.translate(w, h); ctx.scale(-1, -1);
      ctx.drawImage(this.stutterCanvas, 0, 0, hw, hh, 0, 0, hw, hh);
      ctx.restore();
      ctx.restore();
    }

    // 3) [E] HYPER-ZOOM DOLLY PUNCH
    if (active.has('zoom')) {
      if (this.stutterCanvas.width !== w || this.stutterCanvas.height !== h) {
        this.stutterCanvas.width = w;
        this.stutterCanvas.height = h;
      }
      this.stutterCtx.drawImage(ctx.canvas, 0, 0);
      const z = 1.24 + audio.kickPulse * 0.22 + Math.sin(relTimeSec * 18) * 0.04;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.44);
      ctx.scale(z, z);
      ctx.translate(-w * 0.5, -h * 0.44);
      ctx.drawImage(this.stutterCanvas, 0, 0);
      ctx.restore();
    }

    // 4) [A] VHS CRUSH (Low-res pixelation + heavy tracking RGB tear)
    if (active.has('vhs')) {
      const cw = Math.max(90, Math.round(w * 0.14));
      const ch = Math.max(90, Math.round(h * 0.14));
      if (this.crushCanvas.width !== cw || this.crushCanvas.height !== ch) {
        this.crushCanvas.width = cw;
        this.crushCanvas.height = ch;
      }
      this.crushCtx.drawImage(ctx.canvas, 0, 0, cw, ch);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.crushCanvas, 0, 0, w, h);
      // Heavy chromatic shear band
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.45;
      ctx.drawImage(this.crushCanvas, unit * 0.018, 0, w, h);
      ctx.restore();
    }

    // 5) [Q] INVERT STROBE (Brutal high-contrast negative polarity flash!)
    if (active.has('invert')) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = audio.kickPulse > 0.35 ? '#ffffff' : palette.hotHex;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 6) [D] BLACKOUT DROP (Void black + razor-white single oscilloscope trace!)
    if (active.has('blackout')) {
      ctx.save();
      ctx.fillStyle = '#020204';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2.5, unit * 0.0038);
      ctx.beginPath();
      const pts = 240;
      const cy = h * 0.44;
      const amp = unit * 0.22;
      for (let i = 0; i < pts; i++) {
        const u = i / (pts - 1);
        const px = u * w;
        const py = cy - audio.timeMono[Math.floor(u * (audio.timeMono.length - 1))] * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    return active;
  }
}
