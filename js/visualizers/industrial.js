import { drawElectricArc, drawSoundSignatureDock, drawVerticalGauge } from './sharedHelpers.js';

/**
 * GROUP 1: INDUSTRIAL // BRUTALIST — New Rigs (IND-05 & IND-06)
 * IND-01..IND-04 delegate to the existing flagship implementations in visualModes.js.
 */
export class IndustrialExtras {
  constructor() {
    // IND-05 FORGE // HYDRAULIC PRESS state
    this.pressPos = 0;
    this.pressVel = 0;
    this.anvilHeat = 0;
    this.pressSparks = [];
    for (let i = 0; i < 160; i++) {
      this.pressSparks.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1 });
    }
    this.cracks = [];

    // IND-06 BUNKER // SEISMIC RADAR state
    this.radarAngle = 0;
    this.epicenters = [];
    this.drumHistory = new Float32Array(180);
    this.drumIdx = 0;
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    if (id === 'ind_press') {
      this._renderForgePress(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    } else {
      this._renderBunkerRadar(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    }
  }

  // =========================================================================
  // IND-05: FORGE // HYDRAULIC PRESS
  // Massive vertical industrial drop-hammer crushing incandescent steel slab on kicks
  // =========================================================================
  _renderForgePress(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const isTall = h / w > 1.4;
    const anvilY = isTall ? h * 0.495 : h * 0.56;
    const topMountY = isTall ? h * 0.165 : h * 0.12;
    const slamSpan = anvilY - topMountY - unit * 0.14;

    // Kick slams hammer violently downward onto anvil; spring rebounds upward!
    if (audio.kickPulse > 0.56) {
      this.pressVel = Math.max(this.pressVel, 7.5 + audio.kickPulse * 6.5);
      this.anvilHeat = Math.min(1, this.anvilHeat + 0.55);
      // Spawn lateral molten blast sparks from impact seam!
      let spawned = 0;
      for (const sp of this.pressSparks) {
        if (sp.active) continue;
        const side = Math.random() > 0.5 ? 1 : -1;
        sp.active = true;
        sp.x = cx + (Math.random() - 0.5) * unit * 0.34;
        sp.y = anvilY - unit * 0.015;
        sp.vx = side * unit * (0.35 + Math.random() * 0.95);
        sp.vy = -unit * (0.12 + Math.random() * 0.55);
        sp.life = 0;
        sp.maxLife = 0.25 + Math.random() * 0.45;
        spawned++;
        if (spawned >= 26) break;
      }
      // Generate fresh fracture lines on slab
      this.cracks = [];
      for (let c = 0; c < 6; c++) {
        this.cracks.push({
          x: cx + (Math.random() - 0.5) * unit * 0.4,
          dx: (Math.random() - 0.5) * unit * 0.16,
          dy: unit * (0.04 + Math.random() * 0.06)
        });
      }
    }

    // Spring-damper hammer kinematics
    const target = audio.sub * 0.55 + audio.kickPulse * 0.6;
    this.pressVel += ((target - this.pressPos) * 58 - this.pressVel * 11.5) * dt;
    this.pressPos = Math.max(0, Math.min(1.06, this.pressPos + this.pressVel * dt));
    this.anvilHeat *= Math.pow(0.18, dt);

    const hammerBottomY = topMountY + unit * 0.11 + this.pressPos * slamSpan;
    const ramW = unit * 0.52;
    const ramH = unit * 0.115;

    ctx.save();

    // 1) Twin vertical steel guide columns with tick graduations
    const colOff = ramW * 0.58;
    ctx.fillStyle = '#0d1015';
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1.5, unit * 0.002);
    for (const s of [-1, 1]) {
      const gx = cx + s * colOff - unit * 0.018;
      ctx.fillRect(gx, topMountY, unit * 0.036, anvilY - topMountY + unit * 0.09);
      ctx.strokeRect(gx, topMountY, unit * 0.036, anvilY - topMountY + unit * 0.09);
    }

    // 2) Twin Hydraulic Pistons pushing the hammer down
    const pisW = unit * 0.048;
    for (const s of [-1, 1]) {
      const px = cx + s * ramW * 0.28 - pisW * 0.5;
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(px, topMountY, pisW, Math.max(8, hammerBottomY - ramH - topMountY));
      ctx.strokeStyle = palette.secondaryHex;
      ctx.strokeRect(px, topMountY, pisW, Math.max(8, hammerBottomY - ramH - topMountY));
      // Glowing hydraulic fluid core
      ctx.fillStyle = palette.accentHex;
      ctx.globalAlpha = 0.4 + audio.sub * 0.6;
      ctx.fillRect(px + pisW * 0.32, topMountY, pisW * 0.36, Math.max(4, hammerBottomY - ramH - topMountY));
      ctx.globalAlpha = 1;
    }

    // 3) Armored Forging Hammer Head + Hazard Chevrons + Live Spectrum Embedded Inside Head!
    const hx = cx - ramW * 0.5;
    const hy = hammerBottomY - ramH;
    ctx.fillStyle = '#12151c';
    ctx.fillRect(hx, hy, ramW, ramH);
    ctx.strokeStyle = audio.kickPulse > 0.45 ? palette.hotHex : palette.secondaryHex;
    ctx.lineWidth = Math.max(2, unit * 0.003);
    ctx.strokeRect(hx, hy, ramW, ramH);

    // Embedded 32-band pressure EQ inside hammer face
    const eqPad = unit * 0.022;
    const eqW = ramW - eqPad * 2;
    const eqH = ramH * 0.52;
    const step = eqW / 32;
    for (let i = 0; i < 32; i++) {
      const v = audio.logBands[i * 2];
      const bh = Math.max(3, v * eqH);
      ctx.fillStyle = v > 0.6 ? palette.hotHex : palette.accentHex;
      ctx.fillRect(hx + eqPad + i * step + 1, hy + ramH * 0.72 - bh, Math.max(2, step - 3), bh);
    }

    // Glowing impact face plate at bottom of hammer
    ctx.fillStyle = this.anvilHeat > 0.4 ? palette.hotHex : palette.accentHex;
    ctx.fillRect(hx + unit * 0.02, hammerBottomY - unit * 0.012, ramW - unit * 0.04, unit * 0.012);

    // 4) Incandescent Molten Steel Slab & Heavy Anvil Base
    const slabW = ramW * (0.94 + this.anvilHeat * 0.14);
    const slabH = unit * (0.045 - this.pressPos * 0.016);
    const slabGrad = ctx.createLinearGradient(cx - slabW * 0.5, anvilY - slabH, cx + slabW * 0.5, anvilY);
    slabGrad.addColorStop(0, palette.accentHex);
    slabGrad.addColorStop(0.5, this.anvilHeat > 0.3 ? palette.hotHex : palette.accentHex);
    slabGrad.addColorStop(1, palette.accentHex);
    ctx.fillStyle = slabGrad;
    ctx.fillRect(cx - slabW * 0.5, anvilY - slabH, slabW, slabH);

    // Lower Steel Anvil Block + Structural Stress Cracks
    ctx.fillStyle = '#0f1217';
    ctx.fillRect(cx - ramW * 0.58, anvilY, ramW * 1.16, unit * 0.082);
    ctx.strokeStyle = palette.secondaryHex;
    ctx.strokeRect(cx - ramW * 0.58, anvilY, ramW * 1.16, unit * 0.082);

    if (this.anvilHeat > 0.15 && this.cracks.length > 0) {
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = this.anvilHeat;
      ctx.lineWidth = Math.max(1.5, unit * 0.0022);
      ctx.beginPath();
      for (const cr of this.cracks) {
        ctx.moveTo(cr.x, anvilY);
        ctx.lineTo(cr.x + cr.dx * 0.5, anvilY + cr.dy * 0.5);
        ctx.lineTo(cr.x + cr.dx, anvilY + cr.dy);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5) High-Voltage Arcs across the press gap on Lead Synth / Snare!
    if (audio.leadPresence > 0.2 || audio.snarePulse > 0.4) {
      const gapY = hammerBottomY;
      const targetY = anvilY - slabH;
      if (targetY > gapY + 6) {
        for (let k = 0; k < 3; k++) {
          const ax = cx + (k - 1) * ramW * 0.3;
          drawElectricArc(ctx, ax, gapY, ax + (Math.random() - 0.5) * unit * 0.08, targetY, unit * 0.025, 4, palette.accentHex, palette.hotHex, unit);
        }
      }
    }

    // 6) Batched Molten Impact Sparks
    const sparkLines = [];
    for (const sp of this.pressSparks) {
      if (!sp.active) continue;
      const px = sp.x, py = sp.y;
      sp.vy += unit * 1.45 * dt;
      sp.vx *= Math.pow(0.42, dt);
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life += dt;
      if (sp.life >= sp.maxLife) { sp.active = false; continue; }
      sparkLines.push(px, py, sp.x, sp.y);
    }
    if (sparkLines.length > 0) {
      ctx.strokeStyle = palette.hotHex;
      ctx.lineWidth = Math.max(2, unit * 0.0028);
      ctx.beginPath();
      for (let i = 0; i < sparkLines.length; i += 4) {
        ctx.moveTo(sparkLines[i], sparkLines[i + 1]);
        ctx.lineTo(sparkLines[i + 2], sparkLines[i + 3]);
      }
      ctx.stroke();
    }

    // Dual Side Pressure Gauges
    if (isTall) {
      drawVerticalGauge(ctx, w * 0.072, topMountY + unit * 0.05, unit * 0.018, anvilY - topMountY, this.pressPos, audio.subPitchNorm, 'TON', palette, unit);
      drawVerticalGauge(ctx, w * 0.905, topMountY + unit * 0.05, unit * 0.018, anvilY - topMountY, this.anvilHeat, audio.leadPresence, 'TMP', palette, unit);
    }

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // IND-06: BUNKER // SEISMIC RADAR
  // 360° dual-beam subterranean bunker radar + triangulated 808 shock epicenters
  // =========================================================================
  _renderBunkerRadar(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    this.radarAngle += dt * (1.75 + audio.lowMid * 1.4 + chaosAmt) * speed;

    // Push live seismic fault sample
    this.drumHistory[this.drumIdx] = (audio.sub * 0.65 + audio.kickPulse * 0.85) * (audio.subWave[0] >= 0 ? 1 : -1);
    this.drumIdx = (this.drumIdx + 1) % this.drumHistory.length;

    const radR = unit * 0.345;

    // Spawn shock epicenter ping inside radar scope on kicks & lead hits
    if ((audio.kickPulse > 0.6 || audio.snarePulse > 0.55) && this.epicenters.length < 10) {
      const a = audio.kickPulse > 0.6 ? this.radarAngle : (this.radarAngle + Math.PI);
      const dist = radR * (0.18 + audio.subPitchNorm * 0.66);
      this.epicenters.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
        r: unit * 0.008,
        maxR: unit * (0.095 + audio.kickPulse * 0.08),
        alpha: 1,
        label: audio.kickPulse > 0.6 ? `808:${Math.round(audio.subPitchHz)}HZ` : `CLP:${Math.round(audio.leadPitchHz)}HZ`
      });
    }

    ctx.save();
    ctx.translate(cx, cy);

    // 1) Concentric Bunker Range Rings & Azimuth Crosshairs
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0015);
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, (radR * i) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 12 radial spokes
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * radR, Math.sin(a) * radR);
    }
    ctx.stroke();

    // 2) Dual Opposing Sweep Cones (Main 808 radar + Opposing Lead Synth sweep)
    for (let s = 0; s < 2; s++) {
      const ang = this.radarAngle + s * Math.PI;
      const sweepSpan = 0.55;
      ctx.fillStyle = s === 0 ? palette.accentHex : palette.secondaryHex;
      ctx.globalAlpha = s === 0 ? (0.16 + audio.sub * 0.16) : (0.08 + audio.leadPresence * 0.18);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radR, ang - sweepSpan, ang);
      ctx.closePath();
      ctx.fill();

      // Leading laser arm
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = s === 0 ? palette.hotHex : palette.secondaryHex;
      ctx.lineWidth = Math.max(2, unit * 0.0026);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * radR, Math.sin(ang) * radR);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3) Polar 96-Band Perimeter Stress Waveform
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(1.6, unit * 0.0022);
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const v = audio.logBands[i % 96];
      const r = radR * (0.72 + v * 0.34);
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.restore();

    // 4) Triangulated Shock Epicenter Rings + Coordinate Callouts
    ctx.font = `700 ${Math.round(unit * 0.01)}px "JetBrains Mono", monospace`;
    for (let i = this.epicenters.length - 1; i >= 0; i--) {
      const ep = this.epicenters[i];
      ep.r += unit * 0.24 * dt * speed;
      ep.alpha = Math.max(0, 1 - ep.r / ep.maxR);
      if (ep.alpha <= 0.02) { this.epicenters.splice(i, 1); continue; }

      ctx.strokeStyle = ep.alpha > 0.65 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = ep.alpha;
      ctx.lineWidth = Math.max(1.5, unit * 0.0022);
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
      ctx.stroke();

      // Target crosshair + label
      ctx.beginPath();
      ctx.moveTo(ep.x - 6, ep.y); ctx.lineTo(ep.x + 6, ep.y);
      ctx.moveTo(ep.x, ep.y - 6); ctx.lineTo(ep.x, ep.y + 6);
      ctx.stroke();
      ctx.fillStyle = palette.hotHex;
      ctx.textAlign = 'left';
      ctx.fillText(ep.label, ep.x + 9, ep.y - 6);
    }
    ctx.globalAlpha = 1;

    // 5) Bottom Sound-Signature Dock
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }
}
