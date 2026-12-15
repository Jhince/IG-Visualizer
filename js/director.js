/**
 * AUTO-DIRECTOR // Drop-Triggered Rig Switching, Timeline Cues & Transition FX
 * Turns a single beat snippet into an edited-looking multi-camera music video
 * automatically synced to the beat drop and user-placed waveform cue markers.
 */

export const TRANSITION_TYPES = [
  { id: 'glitch', label: 'GLITCH TEAR' },
  { id: 'flash',  label: 'WHITEOUT FLASH' },
  { id: 'zoom',   label: 'ZOOM PUNCH' },
  { id: 'crt',    label: 'CRT COLLAPSE' }
];

export class AutoDirector {
  constructor() {
    this.enabled = false;
    this.dropTimeSec = 0;           // Absolute timestamp of detected/pinned drop inside fragment
    this.dropRigId = 'xeno_attractor';
    this.dropPaletteId = 'voidIridescent';
    this.transitionType = 'glitch'; // 'glitch' | 'flash' | 'zoom' | 'crt'
    this.calloutText = 'WAIT FOR THE DROP...';
    this.calloutEnabled = false;

    // Optional manual timeline cues: [{ timeSec, rigId, paletteId, text }]
    this.cues = [];

    // Live transition envelope (0..1)
    this.transProgress = 0;
    this.transActive = false;
    this.lastActiveSection = 'intro';
    this.lastEvalTime = -1;
  }

  /**
   * Finds the exact loudest energy-jump moment INSIDE [inTime, outTime]
   * so Drop-Switch triggers right on the real drop (not at 0.0s!).
   */
  detectDropInsideFragment(audioBuffer, inTime, outTime) {
    if (!audioBuffer) return inTime + 3.0;
    const span = Math.max(0.5, outTime - inTime);
    const ch0 = audioBuffer.getChannelData(0);
    const sr = audioBuffer.sampleRate;
    const stepSec = 0.1;
    const win = Math.floor(sr * stepSec);

    const startIdx = Math.floor(inTime * sr);
    const endIdx = Math.min(ch0.length, Math.floor(outTime * sr));
    const nSteps = Math.max(1, Math.floor((endIdx - startIdx) / win));
    const rms = new Float32Array(nSteps);

    for (let i = 0; i < nSteps; i++) {
      let sum = 0;
      const off = startIdx + i * win;
      for (let j = 0; j < win; j += 8) {
        const s = ch0[off + j] || 0;
        sum += s * s;
      }
      rms[i] = Math.sqrt(sum / (win / 8));
    }

    // Look for biggest positive jump between 12% and 78% into the fragment
    const minS = Math.max(2, Math.floor(nSteps * 0.10));
    const maxS = Math.max(minS + 1, Math.floor(nSteps * 0.78));
    let bestStep = Math.floor(nSteps * 0.25);
    let bestJump = -1;

    for (let s = minS; s < maxS; s++) {
      const pre = (rms[s - 2] + rms[s - 1]) * 0.5;
      const post = (rms[s] + rms[Math.min(nSteps - 1, s + 1)] + rms[Math.min(nSteps - 1, s + 2)]) / 3;
      const jump = post - pre * 1.15;
      if (jump > bestJump) {
        bestJump = jump;
        bestStep = s;
      }
    }

    this.dropTimeSec = inTime + bestStep * stepSec;
    // Clamp gracefully
    if (this.dropTimeSec <= inTime + 0.4 || this.dropTimeSec >= outTime - 0.5) {
      this.dropTimeSec = inTime + span * 0.25;
    }
    return this.dropTimeSec;
  }

  addCue(timeSec, rigId, paletteId, text = '') {
    if (this.cues.length >= 4) this.cues.shift();
    this.cues.push({ timeSec, rigId, paletteId, text });
    this.cues.sort((a, b) => a.timeSec - b.timeSec);
  }

  clearCues() {
    this.cues = [];
  }

  resetPlaybackState() {
    this.lastActiveSection = 'intro';
    this.lastEvalTime = -1;
    this.transProgress = 0;
    this.transActive = false;
  }

  /**
   * Evaluates which rig, palette, transition intensity, and kinetic callout text
   * should be active at exact playback timestamp `curTimeSec`.
   * Deterministic so offline 60fps export matches live preview frame-for-frame!
   */
  evaluate(curTimeSec, inTime, baseRigId, basePaletteId, dt) {
    let activeRigId = baseRigId;
    let activePaletteId = basePaletteId;
    let sectionKey = 'intro';
    let activeCallout = '';
    let calloutAlpha = 0;

    if (this.enabled) {
      // Check manual cues first (sorted chronologically)
      if (this.cues.length > 0) {
        for (let i = 0; i < this.cues.length; i++) {
          const c = this.cues[i];
          if (curTimeSec >= c.timeSec) {
            activeRigId = c.rigId || activeRigId;
            activePaletteId = c.paletteId || activePaletteId;
            sectionKey = `cue_${i}`;
            const age = curTimeSec - c.timeSec;
            if (c.text && age >= 0 && age < 2.2) {
              activeCallout = c.text;
              calloutAlpha = age < 0.18 ? age / 0.18 : (age > 1.8 ? Math.max(0, (2.2 - age) / 0.4) : 1);
            }
          }
        }
      } else {
        // Automatic 2-Stage Drop-Switch Mode
        if (curTimeSec >= this.dropTimeSec) {
          activeRigId = this.dropRigId || baseRigId;
          activePaletteId = this.dropPaletteId || basePaletteId;
          sectionKey = 'drop';
        }
        // Pre-drop hype callout text right before the drop!
        if (this.calloutEnabled && this.calloutText) {
          const timeToDrop = this.dropTimeSec - curTimeSec;
          if (timeToDrop > 0.05 && timeToDrop < 2.4) {
            activeCallout = this.calloutText;
            calloutAlpha = timeToDrop > 2.0 ? (2.4 - timeToDrop) / 0.4 : (timeToDrop < 0.25 ? timeToDrop / 0.25 : 1);
          }
        }
      }

      // Trigger crisp beat-synced transition FX when crossing into a new section
      if (this.lastEvalTime >= 0 && curTimeSec >= this.lastEvalTime && sectionKey !== this.lastActiveSection) {
        this.transActive = true;
        this.transProgress = 0;
      }
      this.lastActiveSection = sectionKey;
      this.lastEvalTime = curTimeSec;
    }

    // Step transition progress (0 -> 1 over 0.34s)
    if (this.transActive) {
      this.transProgress += dt * 2.95;
      if (this.transProgress >= 1) {
        this.transProgress = 0;
        this.transActive = false;
      }
    }

    return {
      rigId: activeRigId,
      paletteId: activePaletteId,
      transActive: this.transActive,
      transProgress: this.transProgress,
      transType: this.transitionType,
      calloutText: activeCallout,
      calloutAlpha
    };
  }

  /**
   * Renders the Director's transition FX overlay & brutalist kinetic callout banner
   */
  renderTransitionAndCallout(ctx, w, h, evalRes, palette, audio) {
    const unit = Math.min(w, h);

    // 1) Transition FX
    if (evalRes.transActive) {
      const t = evalRes.transProgress; // 0..1
      const env = Math.sin(t * Math.PI); // Peaks sharply at 0.5

      ctx.save();
      if (evalRes.transType === 'flash') {
        ctx.fillStyle = palette.hotHex;
        ctx.globalAlpha = env * 0.88;
        ctx.fillRect(0, 0, w, h);
      } else if (evalRes.transType === 'glitch') {
        const bands = 14;
        for (let i = 0; i < bands; i++) {
          const sy = (i / bands) * h;
          const sh = h / bands;
          const dx = ((i % 2 === 0 ? 1 : -1) * w * 0.14 * env);
          try {
            ctx.drawImage(ctx.canvas, 0, sy, w, sh, dx, sy, w, sh);
          } catch (_) {}
        }
        ctx.fillStyle = palette.accentHex;
        ctx.globalAlpha = env * 0.28;
        ctx.fillRect(0, 0, w, h);
      } else if (evalRes.transType === 'zoom') {
        const z = 1 + env * 0.32;
        ctx.translate(w * 0.5, h * 0.5);
        ctx.scale(z, z);
        ctx.translate(-w * 0.5, -h * 0.5);
        ctx.globalAlpha = env * 0.55;
        try { ctx.drawImage(ctx.canvas, 0, 0); } catch (_) {}
      } else if (evalRes.transType === 'crt') {
        // Classic horizontal CRT collapse beam flash
        const barH = Math.max(4, h * (1 - env * 0.96));
        const pad = (h - barH) * 0.5;
        ctx.fillStyle = '#030406';
        ctx.fillRect(0, 0, w, pad);
        ctx.fillRect(0, h - pad, w, pad);
        ctx.fillStyle = palette.hotHex;
        ctx.globalAlpha = env;
        ctx.fillRect(0, h * 0.5 - unit * 0.008, w, unit * 0.016);
      }
      ctx.restore();
    }

    // 2) Timed Brutalist Kinetic Callout Banner (e.g., "WAIT FOR THE DROP...")
    if (evalRes.calloutText && evalRes.calloutAlpha > 0.02) {
      ctx.save();
      const txt = evalRes.calloutText.toUpperCase();
      const cy = h * 0.24;
      const fontSize = Math.round(unit * 0.044);
      ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
      const tw = ctx.measureText(txt).width;
      const padX = unit * 0.032;
      const padY = unit * 0.018;
      const bx = (w - tw) * 0.5 - padX;
      const by = cy - fontSize * 0.72 - padY;
      const bw = tw + padX * 2;
      const bh = fontSize + padY * 1.7;

      const punch = 1 + (1 - evalRes.calloutAlpha) * 0.12 + audio.kickPulse * 0.04;
      ctx.translate(w * 0.5, cy);
      ctx.scale(punch, punch);
      ctx.translate(-w * 0.5, -cy);

      ctx.globalAlpha = evalRes.calloutAlpha * 0.92;
      ctx.fillStyle = '#06070a';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = palette.accentHex;
      ctx.lineWidth = Math.max(2, unit * 0.0032);
      ctx.strokeRect(bx, by, bw, bh);

      ctx.fillStyle = palette.hotHex;
      ctx.textAlign = 'center';
      ctx.fillText(txt, w * 0.5, cy);
      ctx.restore();
    }
  }
}
