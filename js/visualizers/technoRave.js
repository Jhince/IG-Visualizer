import { drawElectricArc, drawSoundSignatureDock } from './sharedHelpers.js';

/**
 * GROUP 4: TECHNO // RAVE & ACID (6 Visualizers)
 * TEC-01 ACID // 303 LIQUID   — Resonant 303 Lissajous ribbon driven by spectral centroid cutoff
 * TEC-02 WAREHOUSE // LASER   — Volumetric multi-beam sweeping club laser array & cones
 * TEC-03 CONDUIT // TUNNEL    — Brutalist octagonal 3D perspective corridor with clap snaps
 * TEC-04 MODULAR // PATCH     — Eurorack synth face with vibrating physical patch cords
 * TEC-05 MOIRE // POLAR       — Counter-spinning optical Moiré interference grates & strobes
 * TEC-06 LOOM // MANDALA      — 120 braided phase strings weaving sacred techno mandalas
 */
export class TechnoRavePack {
  constructor() {
    this.tunnelOffset = 0;
    this.tunnelSnapAng = 0;
    this.moireAng = 0;
    this.loomMult = 2.0;

    // Predefined Eurorack modular patch cord connections (index pairs on 4x3 jack grid)
    this.cables = [
      [0, 5], [1, 7], [2, 9], [3, 10], [4, 11], [6, 8], [1, 11], [2, 6]
    ];
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    if (id === 'rave_acid') this._renderAcid303(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'rave_laser') this._renderWarehouseLaser(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'rave_conduit') this._renderConduitTunnel(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else if (id === 'rave_modular') this._renderModularPatch(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'rave_moire') this._renderMoirePolar(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else this._renderLoomMandala(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
  }

  // =========================================================================
  // TEC-01: ACID // 303 LIQUID SCOPE
  // =========================================================================
  _renderAcid303(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    // Spectral centroid mimics TB-303 resonant filter cutoff opening & closing!
    const cutoffNorm = Math.min(1, audio.spectralCentroid / 4500);
    const freqA = 2 + Math.round(cutoffNorm * 4);
    const freqB = 3 + Math.round(audio.subPitchNorm * 4);
    const rMain = unit * (0.31 + audio.recoil * 0.035 * params.recoil);

    ctx.save();
    ctx.translate(cx, cy);

    // 3 Layered Liquid Resonant Lissajous Ribbons
    for (let layer = 0; layer < 3; layer++) {
      const phase = timeSec * (1.2 + layer * 0.45) * speed + audio.subPitchNorm * 2.0;
      const scale = rMain * (1 - layer * 0.14);
      ctx.strokeStyle = layer === 0 ? palette.accentHex : (layer === 1 ? palette.secondaryHex : palette.hotHex);
      ctx.globalAlpha = layer === 2 ? (0.45 + audio.leadPresence * 0.55) : 0.72;
      ctx.lineWidth = Math.max(1.8, unit * (0.0042 - layer * 0.001));

      ctx.beginPath();
      const segs = 220;
      for (let i = 0; i <= segs; i++) {
        const t = (i / segs) * Math.PI * 2;
        const sample = audio.timeMono[(i * 4) % audio.timeMono.length];
        const bVal = audio.logBands[i % 96];
        const squelch = 1 + sample * (0.18 + cutoffNorm * 0.25) + bVal * 0.14;
        const x = Math.sin(t * freqA + phase) * scale * squelch;
        const y = Math.sin(t * freqB - phase * 0.7) * scale * squelch;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Live TB-303 Resonance Cutoff Arc around perimeter
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2.5, unit * 0.004);
    ctx.beginPath();
    ctx.arc(0, 0, rMain * 1.12, -Math.PI * 0.5, -Math.PI * 0.5 + cutoffNorm * Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TEC-02: WAREHOUSE // LASER ARRAY
  // =========================================================================
  _renderWarehouseLaser(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const isTall = h / w > 1.4;
    const rigY = isTall ? h * 0.175 : h * 0.12;
    const floorY = isTall ? h * 0.665 : h * 0.78;
    const speed = params.speed;

    ctx.save();

    // Overhead laser truss bar + 5 emitter pods
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(2, unit * 0.003);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, rigY); ctx.lineTo(w * 0.92, rigY);
    ctx.stroke();

    const emitters = 5;
    for (let e = 0; e < emitters; e++) {
      const ex = w * (0.16 + (e / (emitters - 1)) * 0.68);
      const bVal = audio.logBands[8 + e * 16];
      const sweep = Math.sin(timeSec * (1.4 + e * 0.28) * speed + audio.subPitchNorm * 2.5) * 0.42;
      const fanSpread = 0.28 + bVal * 0.35 + audio.kickPulse * 0.22;
      const rays = 7;

      // Volumetric laser sheet polygon
      const leftAng = Math.PI * 0.5 + sweep - fanSpread;
      const rightAng = Math.PI * 0.5 + sweep + fanSpread;
      const len = (floorY - rigY) * 1.25;

      const grad = ctx.createLinearGradient(ex, rigY, ex, floorY);
      grad.addColorStop(0, palette.hotHex);
      grad.addColorStop(0.35, e % 2 === 0 ? palette.accentHex : palette.secondaryHex);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.12 + bVal * 0.22 + audio.kickPulse * 0.14;
      ctx.beginPath();
      ctx.moveTo(ex, rigY);
      ctx.lineTo(ex + Math.cos(leftAng) * len, rigY + Math.sin(leftAng) * len);
      ctx.lineTo(ex + Math.cos(rightAng) * len, rigY + Math.sin(rightAng) * len);
      ctx.closePath();
      ctx.fill();

      // Individual razor-sharp laser beams inside fan
      ctx.strokeStyle = e % 2 === 0 ? palette.accentHex : palette.secondaryHex;
      ctx.globalAlpha = 0.45 + bVal * 0.55;
      ctx.lineWidth = Math.max(1.2, unit * 0.0018);
      ctx.beginPath();
      for (let r = 0; r < rays; r++) {
        const ra = leftAng + (r / (rays - 1)) * (rightAng - leftAng);
        ctx.moveTo(ex, rigY);
        ctx.lineTo(ex + Math.cos(ra) * len, rigY + Math.sin(ra) * len);
      }
      ctx.stroke();

      // Strobe blinder pod flash on kicks & snares
      ctx.globalAlpha = 1;
      ctx.fillStyle = (audio.kickPulse > 0.5 || audio.snarePulse > 0.45) ? palette.hotHex : palette.accentHex;
      ctx.beginPath();
      ctx.arc(ex, rigY, unit * (0.009 + audio.kickPulse * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }

    // Reflective crowd/floor horizon wave bouncing laser light
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2, unit * 0.0028);
    ctx.beginPath();
    for (let i = 0; i < 96; i++) {
      const px = w * 0.08 + (i / 95) * w * 0.84;
      const py = floorY - audio.logBands[i] * unit * 0.075;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.restore();
  }

  // =========================================================================
  // TEC-03: CONDUIT // STROBE TUNNEL
  // =========================================================================
  _renderConduitTunnel(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    this.tunnelOffset = (this.tunnelOffset + dt * (1.2 + audio.sub * 2.2 + audio.kickPulse * 2.5 + chaosAmt) * speed) % 1.0;
    if (audio.snarePulse > 0.58) {
      this.tunnelSnapAng += Math.PI / 8;
    }

    ctx.save();
    ctx.translate(cx, cy);

    const sides = 8;
    const rings = 18;
    const maxR = unit * 0.58;

    // Draw radial corner rails rushing into vanishing point
    const baseRot = timeSec * 0.25 * speed + this.tunnelSnapAng;
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0015);
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + baseRot;
      ctx.moveTo(Math.cos(a) * unit * 0.04, Math.sin(a) * unit * 0.04);
      ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
    }
    ctx.stroke();

    // Perspective octagonal corridor frames rushing toward camera!
    for (let i = 0; i < rings; i++) {
      const z = ((i + this.tunnelOffset) / rings); // 0=deep, 1=front
      const persp = Math.pow(z, 2.1);
      const r = unit * 0.035 + persp * maxR;
      const twist = baseRot + (1 - z) * (0.45 + audio.subPitchNorm * 0.8);
      const bVal = audio.logBands[Math.floor((1 - z) * 72)];

      ctx.strokeStyle = (i % 4 === 0 && audio.kickPulse > 0.45) ? palette.hotHex : (bVal > 0.52 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.14 + z * 0.86;
      ctx.lineWidth = Math.max(1.2, unit * (0.0012 + persp * 0.0042));

      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2 + twist;
        const rr = r * (1 + bVal * 0.08 * z);
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Blazing core strobe gate at vanishing point
    ctx.globalAlpha = 1;
    ctx.fillStyle = audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex;
    ctx.beginPath();
    ctx.arc(0, 0, unit * (0.02 + audio.sub * 0.025 + audio.kickPulse * 0.025), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TEC-04: MODULAR // EURORACK PATCH
  // =========================================================================
  _renderModularPatch(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const rackW = unit * 0.74;
    const rackH = unit * 0.68;
    const rx = cx - rackW * 0.5;
    const ry = cy - rackH * 0.5;

    ctx.save();

    // Brushed Eurorack Faceplate
    ctx.fillStyle = 'rgba(10, 12, 16, 0.86)';
    ctx.fillRect(rx, ry, rackW, rackH);
    ctx.strokeStyle = palette.secondaryHex;
    ctx.lineWidth = Math.max(2, unit * 0.0028);
    ctx.strokeRect(rx, ry, rackW, rackH);

    // Module divider lines (3 vertical Eurorack modules)
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = 1;
    for (let m = 1; m < 3; m++) {
      const mx = rx + (rackW * m) / 3;
      ctx.beginPath(); ctx.moveTo(mx, ry); ctx.lineTo(mx, ry + rackH); ctx.stroke();
    }

    // Top row: Live Embedded Mini-Oscilloscope Screen
    const scX = rx + unit * 0.025, scY = ry + unit * 0.028;
    const scW = rackW - unit * 0.05, scH = rackH * 0.24;
    ctx.fillStyle = '#050709';
    ctx.fillRect(scX, scY, scW, scH);
    ctx.strokeStyle = palette.accentHex;
    ctx.strokeRect(scX, scY, scW, scH);

    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(1.8, unit * 0.0024);
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const px = scX + (i / 119) * scW;
      const py = scY + scH * 0.5 - audio.timeMono[i * 6] * scH * 0.42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Middle row: 8 Rotating Audio-Reactive Synth Potentiometer Knobs!
    const knobVals = [audio.sub, audio.kick, audio.subPitchNorm, audio.leadPresence, audio.leadPitchNorm, audio.hatDensity, audio.chaos, audio.energy];
    const knobLabels = ['SUB', 'DRV', '808', 'RES', 'CUT', 'HAT', 'CHS', 'OUT'];
    ctx.font = `700 ${Math.round(unit * 0.0095)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';

    for (let i = 0; i < 8; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const kx = rx + rackW * (0.14 + col * 0.24);
      const ky = ry + rackH * (0.39 + row * 0.17);
      const kr = unit * 0.032;

      ctx.fillStyle = '#181c24';
      ctx.strokeStyle = knobVals[i] > 0.55 ? palette.accentHex : palette.secondaryHex;
      ctx.lineWidth = Math.max(1.5, unit * 0.002);
      ctx.beginPath();
      ctx.arc(kx, ky, kr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating pointer needle driven by live audio parameter!
      const ang = -Math.PI * 1.25 + knobVals[i] * Math.PI * 1.5;
      ctx.strokeStyle = palette.hotHex;
      ctx.lineWidth = Math.max(2, unit * 0.003);
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.lineTo(kx + Math.cos(ang) * kr * 0.85, ky + Math.sin(ang) * kr * 0.85);
      ctx.stroke();

      ctx.fillStyle = palette.dimHex;
      ctx.fillText(knobLabels[i], kx, ky + kr + unit * 0.015);
    }

    // Bottom Patchbay: 12 3.5mm CV Jacks + 8 Vibrating Physical Patch Cables!
    const jacks = [];
    for (let i = 0; i < 12; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const jx = rx + rackW * (0.11 + col * 0.156);
      const jy = ry + rackH * (0.74 + row * 0.15);
      jacks.push({ x: jx, y: jy });

      ctx.fillStyle = '#090b0f';
      ctx.strokeStyle = palette.secondaryHex;
      ctx.lineWidth = Math.max(1.5, unit * 0.002);
      ctx.beginPath();
      ctx.arc(jx, jy, unit * 0.013, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Vibrating Catenary Patch Cables acting like live audio strings!
    for (let c = 0; c < this.cables.length; c++) {
      const a = jacks[this.cables[c][0]];
      const b = jacks[this.cables[c][1]];
      const bVal = audio.logBands[c * 10 + 2];
      const mx = (a.x + b.x) * 0.5;
      const sag = unit * 0.08 + Math.sin(timeSec * 36 + c * 1.7) * bVal * unit * 0.048;
      const my = Math.max(a.y, b.y) + sag;

      ctx.strokeStyle = c % 2 === 0 ? palette.accentHex : palette.secondaryHex;
      ctx.globalAlpha = 0.58 + bVal * 0.42;
      ctx.lineWidth = Math.max(2.4, unit * (0.0035 + bVal * 0.0025));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // TEC-05: MOIRE // POLAR STROBE
  // =========================================================================
  _renderMoirePolar(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    this.moireAng += dt * (0.45 + audio.sub * 1.2 + audio.kickPulse * 2.4) * speed;
    const maxR = unit * 0.39;

    ctx.save();
    ctx.translate(cx, cy);

    // 2 Offset Counter-Spinning Optical Grate Discs creating hypnotic Moiré interference!
    const offDist = unit * (0.025 + audio.sub * 0.055 + audio.recoil * 0.03 * params.recoil);
    const offAng = timeSec * 1.1 * speed;
    const ox = Math.cos(offAng) * offDist;
    const oy = Math.sin(offAng) * offDist;

    const drawGrate = (dx, dy, rot, col, spokes) => {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(rot);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.2, unit * 0.0016);
      ctx.globalAlpha = 0.65;

      // Concentric rings
      ctx.beginPath();
      for (let r = 1; r <= 12; r++) {
        const rad = (maxR * r) / 12;
        ctx.moveTo(rad, 0);
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
      }
      // Radial rays
      for (let s = 0; s < spokes; s++) {
        const a = (s / spokes) * Math.PI * 2;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawGrate(-ox, -oy, this.moireAng, palette.secondaryHex, 36);
    drawGrate(ox, oy, -this.moireAng * 1.15, palette.accentHex, 40);

    // Kick-synced hot polar strobe ring
    ctx.globalAlpha = 0.4 + audio.kickPulse * 0.6;
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2, unit * (0.003 + audio.kickPulse * 0.005));
    ctx.beginPath();
    ctx.arc(0, 0, maxR * (0.38 + audio.kickPulse * 0.42), 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TEC-06: LOOM // SACRED HARMONICS (120 Braided Modular Multiplication Strings)
  // =========================================================================
  _renderLoomMandala(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    // Multiplier glides smoothly through sacred cardioid/nephroid ratios driven by 808 & lead pitch!
    const targetMult = 2.0 + audio.subPitchNorm * 6.0 + audio.leadPresence * 4.0 + Math.sin(timeSec * 0.25) * 1.5;
    this.loomMult += (targetMult - this.loomMult) * Math.min(1, dt * 3.5 * speed);

    const N = 120;
    const R = unit * (0.355 + audio.recoil * 0.025 * params.recoil);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.14 * speed);

    // Outer precision loom rim
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1.5, unit * 0.002);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    // Batched 2-tier string weaving: i -> (i * mult) % N
    const drawTier = (hotOnly, color, width, alpha) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const bVal = audio.logBands[i % 96];
        const isHot = bVal > 0.52;
        if (isHot !== hotOnly) continue;
        const a1 = (i / N) * Math.PI * 2;
        const a2 = ((i * this.loomMult) / N) * Math.PI * 2;
        ctx.moveTo(Math.cos(a1) * R, Math.sin(a1) * R);
        ctx.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
      }
      ctx.stroke();
    };

    drawTier(false, palette.secondaryHex, Math.max(1, unit * 0.0012), 0.32);
    drawTier(true, audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex, Math.max(1.5, unit * 0.002), 0.78);
    ctx.globalAlpha = 1;

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }
}
