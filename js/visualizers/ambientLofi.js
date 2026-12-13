/**
 * GROUP 6: AMBIENT // LO-FI & CINEMATIC (6 Visualizers)
 * AMB-01 HORIZON // OUTRUN   — 3D synthwave mountain ridge, horizon sun & starlight
 * AMB-02 REEL // ANALOG TAPE — Spinning aluminum tape reels, wow/flutter & dual VU meters
 * AMB-03 NEBULA // DRIFT     — Slow-breathing cosmic halo rings & chime star motes
 * AMB-04 SILK // RIBBONS     — 14 layered translucent gliding harmonic silk curves
 * AMB-05 SOLAR // CORONA     — Minimalist planetary eclipse, corona flares & embers
 * AMB-06 NOCTURNE // RAIN    — Lo-fi rain streaks, glass bokeh & minimal waveform
 */
export class AmbientLofiPack {
  constructor() {
    this.reelAngle = 0;

    // AMB-03 Chime star motes
    this.motes = [];
    for (let i = 0; i < 120; i++) {
      this.motes.push({
        x: Math.random(), y: Math.random(),
        r: 1.0 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        spd: 0.015 + Math.random() * 0.03
      });
    }

    // AMB-05 Rising warm embers
    this.embers = [];
    for (let i = 0; i < 90; i++) {
      this.embers.push({
        x: Math.random(), y: Math.random(),
        vy: -0.04 - Math.random() * 0.09,
        vx: (Math.random() - 0.5) * 0.03,
        r: 1.2 + Math.random() * 2.4
      });
    }

    // AMB-06 Lo-Fi Raindrop streaks
    this.drops = [];
    for (let i = 0; i < 95; i++) {
      this.drops.push({
        x: Math.random(), y: Math.random(),
        len: 0.025 + Math.random() * 0.055,
        spd: 0.25 + Math.random() * 0.45
      });
    }

    // Smooth analog VU needle states (AMB-02)
    this.vuL = 0;
    this.vuR = 0;
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    if (id === 'amb_horizon') this._renderHorizonOutrun(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'amb_tape') this._renderAnalogTape(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'amb_nebula') this._renderNebulaDrift(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'amb_silk') this._renderSilkRibbons(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else if (id === 'amb_eclipse') this._renderSolarCorona(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
    else this._renderNocturneRain(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt);
  }

  // =========================================================================
  // AMB-01: HORIZON // OUTRUN
  // =========================================================================
  _renderHorizonOutrun(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const isTall = h / w > 1.4;
    const hY = isTall ? h * 0.43 : h * 0.48;

    ctx.save();

    // 1) Twin Vector Mountain Silhouettes framing the Outrun Sun!
    const drawRidge = (offsetY, scaleH, color, alpha, shift) => {
      ctx.fillStyle = palette.bgHex;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, hY + offsetY);
      const pts = 64;
      for (let i = 0; i <= pts; i++) {
        const u = i / pts;
        const edgeMask = Math.pow(Math.abs(u * 2 - 1), 1.35); // Valley in center reveals the sun!
        const bVal = audio.logBands[Math.floor(Math.abs(u * 2 - 1) * 58)];
        const mtn = (Math.sin(u * 14 + shift) * 0.5 + 0.5) * 0.55 + (Math.cos(u * 27 - shift) * 0.5 + 0.5) * 0.45;
        const py = hY + offsetY - (mtn * scaleH + bVal * unit * 0.085) * (0.25 + edgeMask * 0.95);
        ctx.lineTo(u * w, py);
      }
      ctx.lineTo(w, hY + offsetY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.5, unit * 0.0022);
      ctx.stroke();
    };

    drawRidge(0, unit * 0.14, palette.secondaryHex, 0.55, 1.2);
    drawRidge(unit * 0.015, unit * 0.09, palette.accentHex, 0.9, 2.8);
    ctx.globalAlpha = 1;

    // 2) Crisp Symmetrical Retro-Wave Reflection Spectrum below horizon
    const specY = hY + unit * 0.095;
    const nBars = 48;
    const specW = w * 0.78;
    const startX = (w - specW) * 0.5;
    const step = specW / nBars;

    for (let i = 0; i < nBars; i++) {
      const sym = i < 24 ? (23 - i) * 2 : (i - 24) * 2;
      const v = audio.logBands[sym];
      const bh = Math.max(2, v * unit * 0.11);
      ctx.fillStyle = v > 0.55 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = 0.25 + v * 0.65;
      ctx.fillRect(startX + i * step + 2, specY - bh * 0.4, Math.max(2, step - 4), bh);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // AMB-02: REEL // ANALOG TAPE DECK
  // =========================================================================
  _renderAnalogTape(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    // Subtle analog wow/flutter tape speed wobble!
    const flutter = 1 + Math.sin(timeSec * 5.2) * 0.04 + audio.sub * 0.35;
    this.reelAngle += dt * 1.25 * flutter * params.speed;

    // Smooth ballistics for warm analog VU needles
    this.vuL += (Math.min(1, audio.rmsL * 2.6) - this.vuL) * Math.min(1, dt * 11);
    this.vuR += (Math.min(1, audio.rmsR * 2.6) - this.vuR) * Math.min(1, dt * 11);

    const deckW = unit * 0.76;
    const deckH = unit * 0.54;
    const dx = cx - deckW * 0.5;
    const dy = cy - deckH * 0.5;

    ctx.save();

    // Brushed Dark Analog Tape Chassis
    ctx.fillStyle = 'rgba(12, 11, 14, 0.82)';
    ctx.fillRect(dx, dy, deckW, deckH);
    ctx.strokeStyle = palette.secondaryHex;
    ctx.lineWidth = Math.max(1.8, unit * 0.0024);
    ctx.strokeRect(dx, dy, deckW, deckH);

    // Twin Spinning 3-Spoke Aluminum Tape Reels
    const reelR = deckW * 0.205;
    const reelY = dy + deckH * 0.37;
    const reelLx = cx - deckW * 0.24;
    const reelRx = cx + deckW * 0.24;

    const drawReel = (rx, ry, ang, tapeFill) => {
      ctx.save();
      ctx.translate(rx, ry);
      // Outer metallic flange
      ctx.strokeStyle = palette.secondaryHex;
      ctx.lineWidth = Math.max(2, unit * 0.0028);
      ctx.beginPath(); ctx.arc(0, 0, reelR, 0, Math.PI * 2); ctx.stroke();

      // Wound magnetic tape pack
      ctx.fillStyle = 'rgba(28, 22, 24, 0.9)';
      ctx.beginPath(); ctx.arc(0, 0, reelR * tapeFill, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.accentHex;
      ctx.lineWidth = Math.max(1.2, unit * 0.0016);
      ctx.stroke();

      // 3 Rotating Aluminum Cutout Spokes
      ctx.rotate(ang);
      for (let s = 0; s < 3; s++) {
        const a = (s / 3) * Math.PI * 2;
        ctx.strokeStyle = palette.hotHex;
        ctx.lineWidth = Math.max(2.5, unit * 0.004);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * reelR * 0.24, Math.sin(a) * reelR * 0.24);
        ctx.lineTo(Math.cos(a) * reelR * 0.92, Math.sin(a) * reelR * 0.92);
        ctx.stroke();
      }
      // Hub cap
      ctx.fillStyle = palette.accentHex;
      ctx.beginPath(); ctx.arc(0, 0, reelR * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    drawReel(reelLx, reelY, this.reelAngle, 0.82);
    drawReel(reelRx, reelY, this.reelAngle * 1.12, 0.64);

    // Magnetic tape ribbon passing over playback heads (vibrates subtly with waveform!)
    const headY = dy + deckH * 0.64;
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(1.8, unit * 0.0022);
    ctx.beginPath();
    ctx.moveTo(reelLx - reelR * 0.65, reelY + reelR * 0.45);
    ctx.lineTo(reelLx - reelR * 0.4, headY);
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const px = (reelLx - reelR * 0.4) + u * ((reelRx + reelR * 0.4) - (reelLx - reelR * 0.4));
      const py = headY + audio.timeMono[i * 10] * unit * 0.018;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(reelRx + reelR * 0.65, reelY + reelR * 0.45);
    ctx.stroke();

    // Dual Warm Glowing Analog VU Needle Meters (Left & Right)
    const vuW = deckW * 0.39;
    const vuH = deckH * 0.22;
    const vuY = dy + deckH * 0.72;
    const drawVu = (vx, val, label) => {
      ctx.fillStyle = 'rgba(255, 190, 118, 0.08)';
      ctx.fillRect(vx, vuY, vuW, vuH);
      ctx.strokeStyle = palette.dimHex;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(vx, vuY, vuW, vuH);

      const pivX = vx + vuW * 0.5;
      const pivY = vuY + vuH * 1.05;
      const rArc = vuH * 0.82;
      ctx.strokeStyle = palette.secondaryHex;
      ctx.beginPath();
      ctx.arc(pivX, pivY, rArc, -Math.PI * 0.82, -Math.PI * 0.18);
      ctx.stroke();

      // Analog needle sweeping smoothly with stereo RMS
      const ang = -Math.PI * 0.82 + Math.min(1, val) * (Math.PI * 0.64);
      ctx.strokeStyle = val > 0.78 ? palette.hotHex : palette.accentHex;
      ctx.lineWidth = Math.max(1.8, unit * 0.0025);
      ctx.beginPath();
      ctx.moveTo(pivX, pivY);
      ctx.lineTo(pivX + Math.cos(ang) * rArc * 0.96, pivY + Math.sin(ang) * rArc * 0.96);
      ctx.stroke();

      ctx.fillStyle = palette.secondaryHex;
      ctx.font = `700 ${Math.round(unit * 0.01)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`VU-${label}`, vx + 6, vuY + Math.round(unit * 0.015));
    };

    drawVu(dx + deckW * 0.08, this.vuL, 'L');
    drawVu(dx + deckW * 0.53, this.vuR, 'R');

    ctx.restore();
  }

  // =========================================================================
  // AMB-03: NEBULA // DRIFT CLOUD
  // =========================================================================
  _renderNebulaDrift(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    ctx.save();

    // 1) Batched Shimmering Chime Star Motes
    ctx.fillStyle = palette.hotHex;
    ctx.globalAlpha = 0.55 + audio.air * 0.45;
    ctx.beginPath();
    for (const m of this.motes) {
      m.y -= m.spd * (0.6 + audio.energy) * dt * speed;
      if (m.y < 0.04) { m.y = 0.95; m.x = Math.random(); }
      const px = m.x * w, py = m.y * h;
      const rad = m.r * (unit / 1080) * (0.7 + 0.5 * Math.sin(timeSec * 3.0 + m.phase) + audio.air * 0.8);
      ctx.moveTo(px + rad, py);
      ctx.arc(px, py, rad, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // 2) 10 Breathing Organic Cosmic Halo Orbits
    ctx.translate(cx, cy);
    for (let r = 0; r < 10; r++) {
      const u = (r + 1) / 10;
      const bVal = audio.logBands[r * 8];
      const baseR = unit * (0.08 + u * 0.31 + audio.sub * 0.025);
      ctx.strokeStyle = r % 2 === 0 ? palette.accentHex : palette.secondaryHex;
      ctx.globalAlpha = 0.22 + (1 - u * 0.5) * 0.55 + bVal * 0.25;
      ctx.lineWidth = Math.max(1.2, unit * (0.0014 + bVal * 0.0022));

      ctx.beginPath();
      const segs = 96;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const breath = Math.sin(a * (2 + (r % 3)) + timeSec * (0.45 + r * 0.08) * speed) * unit * (0.012 + bVal * 0.032);
        const rr = baseR + breath;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // AMB-04: SILK // HARMONIC RIBBONS (14 Layered Translucent Waves)
  // =========================================================================
  _renderSilkRibbons(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    const count = 14;
    const pts = 110;

    ctx.save();
    for (let k = 0; k < count; k++) {
      const ku = k / (count - 1);
      const yBase = cy + (ku - 0.5) * unit * 0.42;
      const bVal = audio.logBands[Math.floor(ku * 72)];

      ctx.strokeStyle = k % 3 === 0 ? palette.hotHex : (k % 2 === 0 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.16 + Math.sin(ku * Math.PI) * 0.52 + bVal * 0.28;
      ctx.lineWidth = Math.max(1.4, unit * (0.0016 + Math.sin(ku * Math.PI) * 0.0022));

      ctx.beginPath();
      for (let i = 0; i <= pts; i++) {
        const u = i / pts;
        const px = u * w;
        const env = Math.sin(u * Math.PI);
        const w1 = Math.sin(u * Math.PI * (2.2 + ku * 2.0) + timeSec * (0.75 + ku * 0.35) * speed);
        const w2 = Math.cos(u * Math.PI * 5.0 - timeSec * 1.1 * speed + k * 0.6);
        const sample = audio.timeMono[Math.floor(u * (audio.timeMono.length - 1))];
        const py = yBase + (w1 * unit * 0.068 + w2 * unit * 0.028 * (0.5 + bVal) + sample * unit * 0.055) * env;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // AMB-05: SOLAR // ECLIPSE CORONA
  // =========================================================================
  _renderSolarCorona(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    const rDisc = unit * (0.205 + audio.sub * 0.022);

    ctx.save();

    // 1) Batched Rising Warm Embers
    ctx.fillStyle = palette.accentHex;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (const em of this.embers) {
      em.x += em.vx * dt * speed;
      em.y += em.vy * (0.8 + audio.energy * 1.2) * dt * speed;
      if (em.y < 0.06) { em.y = 0.92; em.x = Math.random(); }
      const px = em.x * w, py = em.y * h;
      const rad = em.r * (unit / 1080);
      ctx.moveTo(px + rad, py);
      ctx.arc(px, py, rad, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // 2) Corona Plasma Ray Filaments radiating smoothly from eclipse rim
    ctx.translate(cx, cy);
    const rays = 96;
    ctx.strokeStyle = palette.accentHex;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = Math.max(1.4, unit * 0.002);
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + timeSec * 0.06 * speed;
      const v = audio.logBands[i];
      const flare = unit * (0.025 + v * 0.145 + audio.sub * 0.035);
      ctx.moveTo(Math.cos(a) * rDisc, Math.sin(a) * rDisc);
      ctx.lineTo(Math.cos(a) * (rDisc + flare), Math.sin(a) * (rDisc + flare));
    }
    ctx.stroke();

    // 3) Pitch-Black Planetary Silhouette + Luminous Rim Crescent
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#030306';
    ctx.beginPath();
    ctx.arc(0, 0, rDisc, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(2.2, unit * (0.003 + audio.sub * 0.003));
    ctx.beginPath();
    ctx.arc(0, 0, rDisc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // AMB-06: NOCTURNE // RAIN GLASS (Lo-Fi Mood)
  // =========================================================================
  _renderNocturneRain(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt) {
    const speed = params.speed;
    const boost = 1 + audio.snarePulse * 1.4 + audio.sub * 0.5;

    ctx.save();

    // 1) Batched Falling Lo-Fi Rain Streaks across dark windowpane
    ctx.strokeStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.36 + audio.air * 0.35;
    ctx.lineWidth = Math.max(1.1, unit * 0.0015);
    ctx.beginPath();
    for (const d of this.drops) {
      d.y += d.spd * boost * dt * speed;
      if (d.y > 1.05) { d.y = -0.06; d.x = Math.random(); }
      const px = d.x * w, py = d.y * h;
      const len = d.len * h;
      ctx.moveTo(px, py);
      ctx.lineTo(px - len * 0.08, py + len);
    }
    ctx.stroke();

    // 2) Soft Rain-Ripple Rings on Snare / Rimshot taps
    if (audio.snarePulse > 0.2) {
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = audio.snarePulse * 0.55;
      ctx.lineWidth = Math.max(1.2, unit * 0.0018);
      ctx.beginPath();
      ctx.arc(cx, cy, unit * (0.08 + (1 - audio.snarePulse) * 0.24), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3) Minimalist Centered Lo-Fi Stereo Horizon Waveform & Soft Bar Reflection
    ctx.globalAlpha = 0.9;
    const x0 = w * 0.12, x1 = w * 0.88;
    const span = x1 - x0;
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(1.8, unit * 0.0024);
    ctx.beginPath();
    for (let i = 0; i < 140; i++) {
      const u = i / 139;
      const env = Math.sin(u * Math.PI);
      const px = x0 + u * span;
      const py = cy - audio.timeMono[i * 5] * unit * 0.14 * env;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Delicate symmetrical 48-bar lo-fi reflection below line
    const n = 48;
    const step = span / n;
    for (let i = 0; i < n; i++) {
      const v = audio.logBands[i * 2];
      const bh = v * unit * 0.085;
      ctx.fillStyle = palette.accentHex;
      ctx.globalAlpha = 0.18 + v * 0.45;
      ctx.fillRect(x0 + i * step + 2, cy + unit * 0.015, Math.max(2, step - 4), bh);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }
}
