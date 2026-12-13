import { drawDualBrutalistBarcode, drawElectricArc, drawSoundSignatureDock } from './sharedHelpers.js';

/**
 * GROUP 3: TRAP // DRILL & 808 BASS (6 Visualizers)
 * TRP-01 SLIDE // 808 ROAD      — 3D banked highway curving live with 808 pitch slides
 * TRP-02 CHROME // SUB CONE     — Liquid metallic flexing subwoofer cone & shock rings
 * TRP-03 RATCHET // HAT GRID    — 64-cell ballistic hi-hat ratchet strobe matrix
 * TRP-04 DRILL // BLADE RIG     — Slicing angular steel razor rings & snare slashes
 * TRP-05 PHONK // CRT DRIFT     — VHS tracking warp + glowing cowbell diamond scope
 * TRP-06 VAULT // STACK WALL    — 4x4 club sound-system woofers, horns & VU ladders
 */
export class TrapDrillPack {
  constructor() {
    // TRP-01 808 highway road slices
    this.roadSlices = [];
    for (let i = 0; i < 28; i++) {
      this.roadSlices.push({ pitch: 0.35, kick: 0, sub: 0.1, lead: 0 });
    }
    this.roadTimer = 0;

    // TRP-03 8x8 Ratchet matrix cell heat
    this.cells = new Float32Array(64);
    this.cellHot = new Float32Array(64);
    this.hatSeq = 0;

    // TRP-04 Drill blade rotation & slash pool
    this.bladeAng = 0;
    this.slashes = [];

    // TRP-05 Phonk VHS tracking jitter
    this.vhsY = 0;
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    if (id === 'trap_slide') this._renderSlideRoad(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else if (id === 'trap_chrome') this._renderChromeCone(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'trap_ratchet') this._renderRatchetGrid(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else if (id === 'trap_drill') this._renderDrillBlades(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else if (id === 'trap_phonk') this._renderPhonkCrt(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else this._renderVaultStack(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
  }

  // =========================================================================
  // TRP-01: SLIDE // 808 ROAD
  // =========================================================================
  _renderSlideRoad(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    this.roadTimer += dt * params.speed;
    if (this.roadTimer >= 0.028) {
      this.roadTimer = 0;
      const s = this.roadSlices.pop();
      s.pitch = audio.subPitchNorm;
      s.kick = audio.kickPulse;
      s.sub = audio.sub;
      s.lead = audio.leadPresence;
      this.roadSlices.unshift(s);
    }

    const isTall = h / w > 1.4;
    const horizonY = isTall ? h * 0.25 : h * 0.22;
    const botY = isTall ? h * 0.67 : h * 0.78;
    const spanY = botY - horizonY;

    ctx.save();

    // Horizon 808 frequency sun-bar
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2, unit * 0.0028);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, horizonY);
    ctx.lineTo(w * 0.92, horizonY);
    ctx.stroke();

    // 48-bar skyline equalizer rising above horizon
    const skyW = w * 0.76;
    const skyX = w * 0.12;
    const barStep = skyW / 48;
    for (let i = 0; i < 48; i++) {
      const v = audio.logBands[i * 2];
      const bh = v * unit * 0.11;
      ctx.fillStyle = v > 0.6 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = 0.35 + v * 0.65;
      ctx.fillRect(skyX + i * barStep + 1, horizonY - bh, Math.max(2, barStep - 2), bh);
    }
    ctx.globalAlpha = 1;

    // Compute 3D curved highway edges bending dynamically with 808 pitch slides!
    const leftPts = [];
    const rightPts = [];
    const midPts = [];
    for (let i = 0; i < this.roadSlices.length; i++) {
      const depth = 1 - i / (this.roadSlices.length - 1); // 0=horizon, 1=foreground
      const persp = Math.pow(depth, 1.55);
      const sl = this.roadSlices[i];
      const y = horizonY + persp * spanY;
      const roadW = w * (0.08 + persp * 0.82);
      // 808 Pitch curve shifts highway center left/right like a banked drift track!
      const curveX = (sl.pitch - 0.45) * w * 0.48 * (1 - persp * 0.55);
      const mx = cx + curveX;

      leftPts.push({ x: mx - roadW * 0.5, y, persp, sl });
      rightPts.push({ x: mx + roadW * 0.5, y, persp, sl });
      midPts.push({ x: mx, y, persp, sl });
    }

    // Road asphalt body
    ctx.fillStyle = 'rgba(6, 7, 11, 0.82)';
    ctx.beginPath();
    for (let i = 0; i < leftPts.length; i++) {
      if (i === 0) ctx.moveTo(leftPts[i].x, leftPts[i].y);
      else ctx.lineTo(leftPts[i].x, leftPts[i].y);
    }
    for (let i = rightPts.length - 1; i >= 0; i--) {
      ctx.lineTo(rightPts[i].x, rightPts[i].y);
    }
    ctx.closePath();
    ctx.fill();

    // Transverse road ribs + kick shockwave arches!
    for (let i = 0; i < leftPts.length; i++) {
      const l = leftPts[i], r = rightPts[i], sl = l.sl;
      ctx.strokeStyle = sl.kick > 0.45 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = 0.16 + l.persp * 0.78;
      ctx.lineWidth = Math.max(1, unit * (0.0012 + l.persp * 0.0024));
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();

      // Overhead glowing highway portal arches on kick hits!
      if (sl.kick > 0.55 && i % 2 === 0) {
        const archH = (r.x - l.x) * 0.36;
        ctx.strokeStyle = palette.hotHex;
        ctx.lineWidth = Math.max(1.8, unit * 0.003 * l.persp);
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x, l.y - archH);
        ctx.lineTo(r.x, r.y - archH);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
      }
    }

    // Glowing Highway Guardrails & Dashed Centerline
    ctx.globalAlpha = 1;
    const drawCurve = (pts, col, lw, dash = []) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawCurve(leftPts, palette.hotHex, Math.max(2.2, unit * 0.0032));
    drawCurve(rightPts, palette.hotHex, Math.max(2.2, unit * 0.0032));
    drawCurve(midPts, palette.accentHex, Math.max(1.8, unit * 0.0026), [unit * 0.018, unit * 0.016]);

    // Live 808 Pitch Indicator badge floating above road center
    ctx.fillStyle = palette.hotHex;
    ctx.font = `700 ${Math.round(unit * 0.014)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`808 SLIDE // ${Math.round(audio.subPitchHz)} HZ`, midPts[4].x, horizonY + unit * 0.04);

    ctx.restore();
  }

  // =========================================================================
  // TRP-02: CHROME // SUB CONE
  // =========================================================================
  _renderChromeCone(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const outerR = unit * 0.365;
    const flex = (audio.sub * 0.14 + audio.kickPulse * 0.12 + audio.recoil * 0.06 * params.recoil);

    ctx.save();
    ctx.translate(cx, cy);

    // 1) Armored bolted outer speaker chassis ring
    ctx.fillStyle = 'rgba(10, 12, 16, 0.84)';
    ctx.strokeStyle = palette.secondaryHex;
    ctx.lineWidth = Math.max(2.5, unit * 0.004);
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    // 12 Chrome Hex Mounting Bolts around speaker bezel
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bx = Math.cos(a) * (outerR * 0.93);
      const by = Math.sin(a) * (outerR * 0.93);
      ctx.fillStyle = audio.hatPulse > 0.45 && i % 2 === 0 ? palette.hotHex : palette.secondaryHex;
      ctx.beginPath();
      ctx.arc(bx, by, unit * 0.008, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2) Concentric Flexing Liquid-Chrome Woofer Surround Rings!
    const numRings = 16;
    for (let i = numRings; i >= 1; i--) {
      const u = i / numRings;
      const bVal = audio.logBands[Math.floor((1 - u) * 60)];
      const r = outerR * (0.18 + u * 0.68) * (1 + flex * (1 - u * 0.45) + bVal * 0.04);
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, i % 2 === 0 ? '#1c212b' : '#0b0d12');
      grad.addColorStop(0.5, i % 3 === 0 ? palette.accentHex : palette.secondaryHex);
      grad.addColorStop(1, '#0c0e14');

      ctx.strokeStyle = bVal > 0.6 ? palette.hotHex : grad;
      ctx.lineWidth = Math.max(1.8, unit * (0.003 + (1 - u) * 0.004));
      ctx.globalAlpha = 0.35 + (1 - u) * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3) Center Glossy Chrome Dust Cap slamming outward on 808 sub & kicks
    const capR = outerR * (0.28 + flex * 0.32);
    const capGrad = ctx.createRadialGradient(-capR * 0.3, -capR * 0.3, capR * 0.08, 0, 0, capR);
    capGrad.addColorStop(0, palette.hotHex);
    capGrad.addColorStop(0.42, palette.accentHex);
    capGrad.addColorStop(0.85, '#131720');
    capGrad.addColorStop(1, '#06070a');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, capR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2, unit * 0.003);
    ctx.stroke();

    // 4) Hi-Hat Perimeter Laser Crosshair Ticks (72 radial needles)
    ctx.strokeStyle = audio.hatPulse > 0.35 ? palette.hotHex : palette.accentHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0018);
    ctx.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + timeSec * 0.12;
      const v = audio.logBands[i];
      const r0 = outerR * 1.03;
      const r1 = r0 + v * unit * 0.068 + audio.hatPulse * unit * 0.025;
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    }
    ctx.stroke();

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TRP-03: RATCHET // HAT GRID (64-Cell Ballistic Percussion Strobe Matrix)
  // =========================================================================
  _renderRatchetGrid(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    // Decay cells rapidly so 32nd-note hi-hat ratchets look razor crisp!
    for (let i = 0; i < 64; i++) {
      this.cells[i] *= Math.pow(0.018, dt);
      this.cellHot[i] *= Math.pow(0.008, dt);
    }

    // Map audio stems to distinct tactical grid patterns:
    // Kicks illuminate central 4x4 core
    if (audio.kickPulse > 0.45) {
      for (let r = 2; r < 6; r++) {
        for (let c = 2; c < 6; c++) {
          this.cells[r * 8 + c] = Math.max(this.cells[r * 8 + c], audio.kickPulse);
        }
      }
    }
    // Hi-Hat rolls race sequentially around outer ballistic perimeter!
    if (audio.hatPulse > 0.22) {
      const count = 2 + Math.floor(audio.hatPulse * 6 + audio.hatDensity * 5);
      for (let k = 0; k < count; k++) {
        const idx = (this.hatSeq + k * 5) % 64;
        this.cells[idx] = 1.0;
        this.cellHot[idx] = 1.0;
      }
      this.hatSeq = (this.hatSeq + 3) % 64;
    }
    // Snare/Clap flashes horizontal center cross-bars white-hot!
    if (audio.snarePulse > 0.4) {
      for (let i = 0; i < 8; i++) {
        this.cellHot[3 * 8 + i] = audio.snarePulse;
        this.cellHot[4 * 8 + i] = audio.snarePulse;
      }
    }
    // Lead synth illuminates pitch-mapped column!
    if (audio.leadPresence > 0.2) {
      const col = Math.min(7, Math.floor(audio.leadPitchNorm * 8));
      for (let r = 0; r < 8; r++) {
        this.cells[r * 8 + col] = Math.max(this.cells[r * 8 + col], audio.leadPresence);
      }
    }

    const gridSize = unit * 0.66;
    const gx0 = cx - gridSize * 0.5;
    const gy0 = cy - gridSize * 0.5;
    const gap = unit * 0.009;
    const cellSz = (gridSize - gap * 7) / 8;

    ctx.save();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const idx = r * 8 + c;
        const bandVal = audio.logBands[Math.floor((idx / 64) * 88)];
        const val = Math.max(this.cells[idx], bandVal * 0.72);
        const hot = this.cellHot[idx];
        const x = gx0 + c * (cellSz + gap);
        const y = gy0 + r * (cellSz + gap);

        // Recessed tactical pad
        ctx.fillStyle = 'rgba(10, 12, 16, 0.82)';
        ctx.fillRect(x, y, cellSz, cellSz);

        // Active inner fill scaled by energy
        if (val > 0.08 || hot > 0.1) {
          const inset = (1 - Math.min(1, val)) * cellSz * 0.28;
          ctx.fillStyle = hot > 0.42 ? palette.hotHex : (val > 0.5 ? palette.accentHex : palette.secondaryHex);
          ctx.globalAlpha = Math.min(1, 0.24 + val * 0.76 + hot * 0.5);
          ctx.fillRect(x + inset, y + inset, cellSz - inset * 2, cellSz - inset * 2);
          ctx.globalAlpha = 1;
        }

        ctx.strokeStyle = hot > 0.35 ? palette.hotHex : (val > 0.5 ? palette.accentHex : palette.dimHex);
        ctx.lineWidth = Math.max(1, unit * 0.0014);
        ctx.strokeRect(x, y, cellSz, cellSz);
      }
    }
    ctx.restore();

    const isTall = h / w > 1.4;
    const barY = isTall ? h * 0.60 : h * 0.66;
    drawDualBrutalistBarcode(ctx, isTall ? w * 0.076 : w * 0.08, barY, isTall ? w * 0.764 : w * 0.84, unit * 0.085, audio, palette, unit);
  }

  // =========================================================================
  // TRP-04: DRILL // BLADE RIG
  // =========================================================================
  _renderDrillBlades(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    // Sudden whip-spin on snare/clap + steady bass grind
    this.bladeAng += dt * (1.2 + audio.sub * 2.4 + audio.snarePulse * 8.5 + chaosAmt * 2.0) * speed;

    if (audio.snarePulse > 0.48 && this.slashes.length < 8) {
      this.slashes.push({
        ang: (Math.random() - 0.5) * Math.PI,
        off: (Math.random() - 0.5) * unit * 0.28,
        life: 1.0
      });
    }

    ctx.save();
    ctx.translate(cx, cy);

    // 1) 3 Counter-Rotating Slicing Razor Rings
    const ringConfigs = [
      { r: unit * 0.34, blades: 8, dir: 1, col: palette.secondaryHex },
      { r: unit * 0.24, blades: 6, dir: -1.4, col: palette.accentHex },
      { r: unit * 0.145, blades: 4, dir: 2.2, col: palette.hotHex }
    ];

    for (const rc of ringConfigs) {
      ctx.save();
      ctx.rotate(this.bladeAng * rc.dir);
      const rBoost = rc.r * (1 + audio.recoil * 0.08 * params.recoil);

      for (let i = 0; i < rc.blades; i++) {
        const a = (i / rc.blades) * Math.PI * 2;
        const bVal = audio.logBands[(i * 10) % 90];
        ctx.save();
        ctx.rotate(a);

        // Razor-sharp swept blade geometry
        ctx.fillStyle = 'rgba(12, 13, 18, 0.86)';
        ctx.strokeStyle = bVal > 0.55 ? palette.hotHex : rc.col;
        ctx.lineWidth = Math.max(1.5, unit * 0.0022);
        ctx.beginPath();
        ctx.moveTo(rBoost * 0.72, -unit * 0.008);
        ctx.lineTo(rBoost * (1.08 + bVal * 0.16), -unit * 0.032);
        ctx.lineTo(rBoost * 0.92, unit * 0.016);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 2) Blazing Diagonal Snare Slash Cuts tearing across the center!
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const sl = this.slashes[i];
      sl.life -= dt * 3.8;
      if (sl.life <= 0) { this.slashes.splice(i, 1); continue; }
      ctx.save();
      ctx.rotate(sl.ang);
      ctx.globalAlpha = sl.life;
      ctx.fillStyle = palette.hotHex;
      const len = unit * 0.88;
      const thick = unit * 0.007 * sl.life;
      ctx.fillRect(-len * 0.5, sl.off - thick * 0.5, len, thick);
      ctx.restore();
    }

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TRP-05: PHONK // CRT DRIFT (VHS Tracking + Cowbell Diamond Scope)
  // =========================================================================
  _renderPhonkCrt(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    this.vhsY = (this.vhsY + dt * (0.28 + audio.sub * 0.45)) % 1.0;

    ctx.save();

    // 1) Rotating Giant Cowbell / Mid-Range Diamond Oscilloscope
    const diaR = unit * (0.295 + audio.sub * 0.045 + audio.recoil * 0.04 * params.recoil);
    ctx.save();
    ctx.translate(cx, cy);

    // Outer double diamond frame
    for (let k = 0; k < 2; k++) {
      const rr = diaR * (1 + k * 0.12);
      ctx.strokeStyle = k === 0 ? palette.accentHex : palette.secondaryHex;
      ctx.lineWidth = Math.max(2, unit * (k === 0 ? 0.0038 : 0.0018));
      ctx.beginPath();
      ctx.moveTo(0, -rr); ctx.lineTo(rr, 0); ctx.lineTo(0, rr); ctx.lineTo(-rr, 0); ctx.closePath();
      ctx.stroke();
    }

    // Clipped Stereo Waveform plotted inside diamond!
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2.2, unit * 0.003);
    ctx.beginPath();
    const pts = 160;
    for (let i = 0; i < pts; i++) {
      const u = (i / (pts - 1)) * 2 - 1; // -1..1
      const maxAmp = (1 - Math.abs(u)) * diaR * 0.86;
      const s = audio.timeMono[i * 4];
      const px = u * diaR * 0.92;
      const py = Math.max(-maxAmp, Math.min(maxAmp, s * diaR * 0.72));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Vertical Cowbell/Lead spectrum spikes along diamond diagonals
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2, unit * 0.0035);
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const u = i / 31;
      const v = audio.logBands[16 + i * 2];
      const len = v * unit * 0.095;
      // Top-right edge
      const x1 = u * diaR, y1 = -(1 - u) * diaR;
      ctx.moveTo(x1, y1); ctx.lineTo(x1 + len * 0.7, y1 - len * 0.7);
      // Top-left edge
      ctx.moveTo(-x1, y1); ctx.lineTo(-x1 - len * 0.7, y1 - len * 0.7);
    }
    ctx.stroke();
    ctx.restore();

    // 2) Analog VHS Tracking Noise Band rolling vertically down frame
    const bandY = h * this.vhsY;
    const bandH = unit * (0.025 + audio.kickPulse * 0.035 + chaosAmt * 0.02);
    ctx.fillStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.08 + audio.kickPulse * 0.14;
    ctx.fillRect(0, bandY, w, bandH);
    ctx.globalAlpha = 1;

    // 3) Retro VHS Camcorder Stamp (`PLAY ▸ SP`) inside safe upper-left
    const isTall = h / w > 1.4;
    ctx.font = `700 ${Math.round(unit * 0.022)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.hotHex;
    ctx.textAlign = 'left';
    ctx.fillText('PLAY ▶  SP // VHS-HI8', w * 0.09, isTall ? h * 0.21 : h * 0.16);

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // TRP-06: VAULT // STACK WALL (4x4 Club Sound-System Wall)
  // =========================================================================
  _renderVaultStack(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const wallW = unit * 0.70;
    const wallH = unit * 0.70;
    const x0 = cx - wallW * 0.5;
    const y0 = cy - wallH * 0.5;
    const gap = unit * 0.012;
    const cellW = (wallW - gap * 3) / 4;
    const cellH = (wallH - gap * 3) / 4;

    ctx.save();
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const bx = x0 + c * (cellW + gap);
        const by = y0 + r * (cellH + gap);
        const bmx = bx + cellW * 0.5;
        const bmy = by + cellH * 0.5;

        // Top row = High Horns (Air/Hats), Mid 2 rows = Mid Drivers (Lead/Clap), Bottom row = Huge 808 Sub Woofers!
        const energy = r === 3 ? (audio.sub * 0.7 + audio.kickPulse * 0.6)
          : r === 0 ? (audio.air * 0.7 + audio.hatPulse * 0.6)
          : (audio.logBands[14 + (r * 4 + c) * 4]);

        // Speaker cabinet box
        ctx.fillStyle = 'rgba(11, 13, 18, 0.88)';
        ctx.fillRect(bx, by, cellW, cellH);
        ctx.strokeStyle = energy > 0.58 ? palette.accentHex : palette.dimHex;
        ctx.lineWidth = Math.max(1.4, unit * 0.002);
        ctx.strokeRect(bx, by, cellW, cellH);

        if (r === 0) {
          // Rectangular compression tweeter horn slot
          const slotW = cellW * (0.68 + energy * 0.18);
          const slotH = cellH * (0.34 + energy * 0.2);
          ctx.strokeStyle = energy > 0.45 ? palette.hotHex : palette.secondaryHex;
          ctx.strokeRect(bmx - slotW * 0.5, bmy - slotH * 0.5, slotW, slotH);
          ctx.fillStyle = palette.accentHex;
          ctx.globalAlpha = 0.2 + energy * 0.8;
          ctx.fillRect(bmx - slotW * 0.35, bmy - slotH * 0.25, slotW * 0.7, slotH * 0.5);
          ctx.globalAlpha = 1;
        } else {
          // Circular woofer / mid-driver flexing outward!
          const coneR = Math.min(cellW, cellH) * (0.36 + energy * 0.10);
          ctx.strokeStyle = palette.secondaryHex;
          ctx.lineWidth = Math.max(1.8, unit * 0.0026);
          ctx.beginPath();
          ctx.arc(bmx, bmy, coneR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = energy > 0.55 ? palette.accentHex : '#1d222c';
          ctx.beginPath();
          ctx.arc(bmx, bmy, coneR * (0.42 + energy * 0.18), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = palette.hotHex;
          ctx.lineWidth = Math.max(1.2, unit * 0.0016);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    const isTall = h / w > 1.4;
    const barY = isTall ? h * 0.60 : h * 0.66;
    drawDualBrutalistBarcode(ctx, isTall ? w * 0.076 : w * 0.08, barY, isTall ? w * 0.764 : w * 0.84, unit * 0.085, audio, palette, unit);
  }
}
