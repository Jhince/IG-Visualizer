import { drawDualBrutalistBarcode, drawElectricArc, drawSoundSignatureDock } from './sharedHelpers.js';

/**
 * GROUP 5: DNB // BREAKBEAT & HALFTIME (6 Visualizers)
 * DNB-01 NEURO // FIELD      — 400-vector Reese stereo magnetic force grid
 * DNB-02 AMEN // SLICER      — 3D perspective live drum transient tracker timeline
 * DNB-03 VELOCITY // WARP    — 174 BPM starfield & hyper-grid jump tunnel
 * DNB-04 FIBER // TWIN DATA  — Dual high-speed fiber-optic phase ribbons & beat gates
 * DNB-05 MERCURY // LIQUID   — Glossy liquid-chrome horizon waves & orbiting drops
 * DNB-06 BREAKCORE // SHARD  — Hyper-chaotic micro-stutter blocks & transient storm
 */
export class DnbBreaksPack {
  constructor() {
    // DNB-01 Neuro vector field flip polarity on snares
    this.polarity = 1;

    // DNB-02 Amen break slicer history (32 time slices × 6 stem lanes)
    this.slicerRows = [];
    for (let i = 0; i < 32; i++) {
      this.slicerRows.push([0, 0, 0, 0, 0, 0]);
    }
    this.slicerTimer = 0;

    // DNB-03 Velocity starfield pool (240 stars in 3D z-space)
    this.stars = [];
    for (let i = 0; i < 240; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2.4,
        y: (Math.random() - 0.5) * 2.4,
        z: 0.1 + Math.random() * 1.9,
        pz: 1.0
      });
    }

    // DNB-05 Liquid mercury floating orbs
    this.drops = [];
    for (let i = 0; i < 14; i++) {
      this.drops.push({
        ang: (i / 14) * Math.PI * 2,
        rad: 0.14 + (i % 3) * 0.085,
        size: 0.014 + (i % 4) * 0.006,
        spd: (i % 2 === 0 ? 1 : -1) * (0.4 + (i % 5) * 0.14)
      });
    }

    // DNB-06 Breakcore shard blocks
    this.shards = [];
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    if (id === 'dnb_neuro') this._renderNeuroField(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'dnb_amen') this._renderAmenSlicer(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'dnb_velocity') this._renderVelocityWarp(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    else if (id === 'dnb_fiber') this._renderFiberData(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'dnb_mercury') this._renderMercuryLiquid(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else this._renderBreakcoreShard(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
  }

  // =========================================================================
  // DNB-01: NEURO // REESE VECTOR FIELD (20x20 = 400 Magnetic Needles)
  // =========================================================================
  _renderNeuroField(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    if (audio.snarePulse > 0.58) this.polarity *= -1;

    const cols = 18, rows = 18;
    const gridW = unit * 0.74;
    const gridH = unit * 0.74;
    const x0 = cx - gridW * 0.5;
    const y0 = cy - gridH * 0.5;
    const dx = gridW / (cols - 1);
    const dy = gridH / (rows - 1);

    // Stereo Reese phase correlation warps dipole separation!
    const dipoleOff = unit * (0.12 + (1 - Math.abs(audio.phaseCorrelation)) * 0.25 + audio.sub * 0.08);
    const dAng = timeSec * (1.2 + audio.lowMid * 1.8) * params.speed;
    const p1x = cx + Math.cos(dAng) * dipoleOff, p1y = cy + Math.sin(dAng) * dipoleOff;
    const p2x = cx - Math.cos(dAng) * dipoleOff, p2y = cy - Math.sin(dAng) * dipoleOff;

    const normalVecs = [];
    const hotVecs = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = x0 + c * dx;
        const py = y0 + r * dy;
        const a1 = Math.atan2(py - p1y, px - p1x);
        const a2 = Math.atan2(py - p2y, px - p2x);
        const fieldAng = (a1 - a2) * this.polarity + audio.subPitchNorm * 2.5 + Math.sin((c + r) * 0.35 - timeSec * 4.0) * 0.35;

        const bVal = audio.logBands[((r * cols + c) % 90)];
        const len = dx * (0.38 + bVal * 0.58 + audio.kickPulse * 0.22);
        const ex = px + Math.cos(fieldAng) * len;
        const ey = py + Math.sin(fieldAng) * len;

        if (bVal > 0.55 || audio.snarePulse > 0.5) hotVecs.push(px, py, ex, ey);
        else normalVecs.push(px, py, ex, ey);
      }
    }

    ctx.save();
    const drawBatch = (arr, col, lw, alpha) => {
      if (arr.length === 0) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    };
    drawBatch(normalVecs, palette.secondaryHex, Math.max(1.3, unit * 0.0018), 0.55);
    drawBatch(hotVecs, palette.accentHex, Math.max(2.1, unit * 0.0028), 0.92);

    // Glowing Dipole Cores
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.hotHex;
    ctx.beginPath();
    ctx.arc(p1x, p1y, unit * (0.01 + audio.sub * 0.012), 0, Math.PI * 2);
    ctx.arc(p2x, p2y, unit * (0.01 + audio.sub * 0.012), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // DNB-02: AMEN // BREAK SLICER (3D Perspective Live Transient Tracker)
  // =========================================================================
  _renderAmenSlicer(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    // High-speed 45Hz transient scroll for 174 BPM breakbeats!
    this.slicerTimer += dt * params.speed;
    if (this.slicerTimer >= 0.022) {
      this.slicerTimer = 0;
      const row = this.slicerRows.pop();
      row[0] = audio.sub;
      row[1] = audio.kickPulse;
      row[2] = audio.snarePulse;
      row[3] = audio.leadPresence;
      row[4] = audio.hatPulse;
      row[5] = audio.chaos;
      this.slicerRows.unshift(row);
    }

    const isTall = h / w > 1.4;
    const topY = isTall ? h * 0.18 : h * 0.14;
    const botY = isTall ? h * 0.665 : h * 0.77;
    const topW = w * 0.36;
    const botW = w * 0.84;
    const lanes = 6;
    const laneNames = ['SUB', 'KCK', 'SNR', 'LED', 'HAT', 'BRK'];

    ctx.save();

    // Draw 7 perspective lane rails
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1, unit * 0.0014);
    ctx.beginPath();
    for (let l = 0; l <= lanes; l++) {
      const u = l / lanes;
      ctx.moveTo(cx - topW * 0.5 + u * topW, topY);
      ctx.lineTo(cx - botW * 0.5 + u * botW, botY);
    }
    ctx.stroke();

    // Render 32 scrolling transient beat blocks back-to-front!
    for (let r = this.slicerRows.length - 1; r >= 0; r--) {
      const depth0 = 1 - (r + 1) / this.slicerRows.length;
      const depth1 = 1 - r / this.slicerRows.length;
      const p0 = Math.pow(depth0, 1.5);
      const p1 = Math.pow(depth1, 1.5);
      const y0 = topY + p0 * (botY - topY);
      const y1 = topY + p1 * (botY - topY);
      const w0 = topW + p0 * (botW - topW);
      const w1 = topW + p1 * (botW - topW);
      const vals = this.slicerRows[r];

      for (let l = 0; l < lanes; l++) {
        const v = vals[l];
        if (v < 0.22) continue;
        const u0 = (l + 0.08) / lanes;
        const u1 = (l + 0.92) / lanes;
        const lx0 = cx - w0 * 0.5 + u0 * w0, rx0 = cx - w0 * 0.5 + u1 * w0;
        const lx1 = cx - w1 * 0.5 + u0 * w1, rx1 = cx - w1 * 0.5 + u1 * w1;

        ctx.fillStyle = v > 0.68 ? palette.hotHex : (l % 2 === 0 ? palette.accentHex : palette.secondaryHex);
        ctx.globalAlpha = Math.min(1, (0.2 + p1 * 0.8) * v);
        ctx.beginPath();
        ctx.moveTo(lx0, y0);
        ctx.lineTo(rx0, y0);
        ctx.lineTo(rx1, y1);
        ctx.lineTo(lx1, y1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Front Hit-Gate Strike Line + Lane Labels
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2.5, unit * 0.0036);
    ctx.beginPath();
    ctx.moveTo(cx - botW * 0.5, botY);
    ctx.lineTo(cx + botW * 0.5, botY);
    ctx.stroke();

    ctx.font = `700 ${Math.round(unit * 0.012)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    for (let l = 0; l < lanes; l++) {
      const lx = cx - botW * 0.5 + ((l + 0.5) / lanes) * botW;
      ctx.fillStyle = this.slicerRows[0][l] > 0.45 ? palette.hotHex : palette.secondaryHex;
      ctx.fillText(laneNames[l], lx, botY + unit * 0.02);
    }

    ctx.restore();
  }

  // =========================================================================
  // DNB-03: VELOCITY // HYPER-GRID WARP (174 BPM Starfield Hyperjump)
  // =========================================================================
  _renderVelocityWarp(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const warpSpeed = (1.1 + audio.sub * 2.2 + audio.kickPulse * 4.5 + audio.snarePulse * 3.0 + chaosAmt * 1.5) * params.speed;
    const scale = unit * 0.55;

    const streaks = [];
    const hotStreaks = [];
    for (const st of this.stars) {
      st.pz = st.z;
      st.z -= dt * warpSpeed;
      if (st.z <= 0.08) {
        st.x = (Math.random() - 0.5) * 2.4;
        st.y = (Math.random() - 0.5) * 2.4;
        st.z = 1.6 + Math.random() * 0.6;
        st.pz = st.z;
      }
      const x0 = cx + (st.x / st.pz) * scale;
      const y0 = cy + (st.y / st.pz) * scale;
      const x1 = cx + (st.x / st.z) * scale;
      const y1 = cy + (st.y / st.z) * scale;

      if (st.z < 0.7 || audio.snarePulse > 0.45) hotStreaks.push(x0, y0, x1, y1);
      else streaks.push(x0, y0, x1, y1);
    }

    ctx.save();
    const flush = (arr, col, lw, alpha) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    };
    flush(streaks, palette.secondaryHex, Math.max(1.2, unit * 0.0018), 0.55);
    flush(hotStreaks, audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex, Math.max(2, unit * 0.0028), 0.92);

    // Central HUD Velocity Reticle & Radial 64-Band Speedometer
    ctx.globalAlpha = 1;
    const rRet = unit * (0.24 + audio.recoil * 0.03 * params.recoil);
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(1.6, unit * 0.0022);
    ctx.beginPath();
    ctx.arc(cx, cy, rRet, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palette.hotHex;
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const v = audio.logBands[i];
      const r0 = rRet;
      const r1 = rRet + v * unit * 0.11;
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    }
    ctx.stroke();
    ctx.restore();

    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // DNB-04: FIBER // TWIN DATA RIBBONS
  // =========================================================================
  _renderFiberData(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const isTall = h / w > 1.4;
    const x0 = w * 0.08, x1 = w * 0.92;
    const spanW = x1 - x0;
    const pts = 160;
    const amp = unit * (0.13 + audio.sub * 0.08 + audio.recoil * 0.04 * params.recoil);

    ctx.save();

    // Vertical Beat-Gate Strobe Dividers pulsing on kicks/hats
    const gates = 16;
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let g = 0; g <= gates; g++) {
      const gx = x0 + (g / gates) * spanW;
      ctx.moveTo(gx, cy - unit * 0.24);
      ctx.lineTo(gx, cy + unit * 0.24);
    }
    ctx.stroke();

    // 4 Intertwined High-Speed Optical Fiber Ribbons (L, R, Sub, Lead)
    const configs = [
      { col: palette.accentHex, lw: 3.2, phase: 0, wave: audio.timeL, mul: 1.0 },
      { col: palette.secondaryHex, lw: 2.6, phase: Math.PI, wave: audio.timeR, mul: 1.0 },
      { col: palette.hotHex, lw: 1.6, phase: Math.PI * 0.5, wave: audio.subWave, mul: 0.85 }
    ];

    for (const cfg of configs) {
      ctx.strokeStyle = cfg.col;
      ctx.lineWidth = Math.max(1.5, unit * 0.001 * cfg.lw);
      ctx.beginPath();
      for (let i = 0; i < pts; i++) {
        const u = i / (pts - 1);
        const px = x0 + u * spanW;
        const carrier = Math.sin(u * Math.PI * 6 - timeSec * 5.5 * params.speed + cfg.phase);
        const sample = cfg.wave[Math.floor(u * (cfg.wave.length - 1))];
        const env = Math.sin(u * Math.PI);
        const py = cy + (carrier * unit * 0.065 + sample * amp * cfg.mul) * env;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Vertical FFT data spikes riding along center axis
    ctx.strokeStyle = palette.accentHex;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = Math.max(1.5, unit * 0.002);
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const u = i / 63;
      const px = x0 + u * spanW;
      const hBar = audio.logBands[i] * unit * 0.14 * Math.sin(u * Math.PI);
      ctx.moveTo(px, cy - hBar);
      ctx.lineTo(px, cy + hBar);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // DNB-05: MERCURY // LIQUID CHROME
  // =========================================================================
  _renderMercuryLiquid(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    ctx.save();

    // 1) 7 Smooth Layered Glossy Liquid-Mercury Horizon Waves
    const layers = 7;
    for (let l = 0; l < layers; l++) {
      const lu = l / (layers - 1);
      const baseY = cy + (lu - 0.5) * unit * 0.34;
      ctx.strokeStyle = l === 3 ? palette.hotHex : (l % 2 === 0 ? palette.secondaryHex : palette.accentHex);
      ctx.globalAlpha = 0.32 + (1 - Math.abs(lu - 0.5) * 1.6) * 0.65;
      ctx.lineWidth = Math.max(1.5, unit * (0.0034 - Math.abs(lu - 0.5) * 0.002));

      ctx.beginPath();
      const segs = 120;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const px = w * 0.06 + u * w * 0.88;
        const bVal = audio.logBands[Math.floor(u * 80)];
        const wave = Math.sin(u * Math.PI * (3 + l * 0.6) + timeSec * (1.8 + l * 0.22) * speed) * unit * (0.032 + audio.sub * 0.045);
        const py = baseY + wave - bVal * unit * 0.065;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 2) 14 Orbiting Reflective Liquid-Mercury Chrome Droplets
    for (let i = 0; i < this.drops.length; i++) {
      const dr = this.drops[i];
      dr.ang += dt * dr.spd * (0.8 + audio.energy * 1.4) * speed;
      const bVal = audio.logBands[(i * 6) % 90];
      const rad = unit * (dr.rad + bVal * 0.06 + audio.recoil * 0.03 * params.recoil);
      const dx = cx + Math.cos(dr.ang) * rad * 1.15;
      const dy = cy + Math.sin(dr.ang) * rad * 0.72;
      const r = unit * dr.size * (0.85 + bVal * 0.65);

      const g = ctx.createRadialGradient(dx - r * 0.35, dy - r * 0.35, r * 0.1, dx, dy, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, palette.secondaryHex);
      g.addColorStop(0.85, palette.accentHex);
      g.addColorStop(1, '#080a0e');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // DNB-06: BREAKCORE // SHARD STORM
  // =========================================================================
  _renderBreakcoreShard(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    // Spawn aggressive rectangular data-stutter shards on kicks, claps, hats, or chaos!
    if (audio.kickPulse > 0.45 || audio.snarePulse > 0.4 || audio.hatPulse > 0.38 || chaosAmt > 0.5) {
      const count = 3 + Math.floor((audio.snarePulse + audio.kickPulse + chaosAmt) * 5);
      for (let k = 0; k < count; k++) {
        if (this.shards.length > 48) this.shards.shift();
        this.shards.push({
          x: w * (0.1 + Math.random() * 0.8),
          y: h * (0.18 + Math.random() * 0.42),
          bw: unit * (0.04 + Math.random() * 0.24),
          bh: unit * (0.008 + Math.random() * 0.045),
          life: 1.0,
          invert: Math.random() > 0.65 || audio.snarePulse > 0.5
        });
      }
    }

    ctx.save();
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dt * (4.2 + chaosAmt * 2.5);
      if (s.life <= 0) { this.shards.splice(i, 1); continue; }

      ctx.globalAlpha = s.life * 0.88;
      if (s.invert) {
        ctx.fillStyle = palette.hotHex;
        ctx.fillRect(s.x - s.bw * 0.5, s.y - s.bh * 0.5, s.bw, s.bh);
      } else {
        ctx.fillStyle = 'rgba(8, 10, 14, 0.85)';
        ctx.fillRect(s.x - s.bw * 0.5, s.y - s.bh * 0.5, s.bw, s.bh);
        ctx.strokeStyle = palette.accentHex;
        ctx.lineWidth = Math.max(1.5, unit * 0.0022);
        ctx.strokeRect(s.x - s.bw * 0.5, s.y - s.bh * 0.5, s.bw, s.bh);
      }
    }
    ctx.globalAlpha = 1;

    // Jagged central breakcore lightning strike connecting top-left to bottom-right shards!
    if (this.shards.length >= 2 && (audio.snarePulse > 0.3 || audio.leadPresence > 0.22)) {
      const a = this.shards[0], b = this.shards[this.shards.length - 1];
      drawElectricArc(ctx, a.x, a.y, b.x, b.y, unit * 0.045, 4, palette.accentHex, palette.hotHex, unit);
    }

    ctx.restore();
    const isTall = h / w > 1.4;
    const barY = isTall ? h * 0.595 : h * 0.66;
    drawDualBrutalistBarcode(ctx, isTall ? w * 0.076 : w * 0.08, barY, isTall ? w * 0.764 : w * 0.84, unit * 0.095, audio, palette, unit);
  }
}
