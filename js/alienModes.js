/**
 * XENO // EXTRATERRESTRIAL VISUALIZER ENGINE (Modes 4..7)
 * Four experimental, never-seen-before alien acoustic instruments engineered for
 * loud, clipped, sub-heavy, chaotic beats:
 *
 * Mode 4 (X-05): TESSERACT // 4D   — Real 4D Hypercube + 16-Cell inside-out XW inversion,
 *                                    4D phase-echo ghosts, hyperplane snare slices & xeno vertex sigils
 * Mode 5 (X-06): MYCELIUM // BIO   — Living 22-vertebra alien spine, 16 articulated neural tendrils,
 *                                    synaptic action-potential pulses, fractal lead blooms & 7 compound eyes
 * Mode 6 (X-07): ATTRACTOR // GRAV — Live 3D chaotic strange attractor (ODE particle cloud + ribbons)
 *                                    suspended over a 3D warped Einstein spacetime gravity well & astrolabe
 * Mode 7 (X-08): CORTEX // GLYPH   — 3D twisting double-helix spectrogram monolith, Arrival-style
 *                                    procedural alien logogram oracle & vector xeno-ideogram columns
 */

// === Precomputed 4D Tesseract (16 vertices, 32 edges) ===
const TESS_VERTS = [];
for (let i = 0; i < 16; i++) {
  TESS_VERTS.push([
    (i & 1) ? 1 : -1,
    (i & 2) ? 1 : -1,
    (i & 4) ? 1 : -1,
    (i & 8) ? 1 : -1
  ]);
}
const TESS_EDGES = [];
for (let i = 0; i < 16; i++) {
  for (let j = i + 1; j < 16; j++) {
    const diff = i ^ j;
    // Connected if exactly 1 bit differs
    if (diff && (diff & (diff - 1)) === 0) TESS_EDGES.push([i, j]);
  }
}

// === Precomputed 4D 16-Cell Orthoplex (8 vertices, 24 edges) ===
const ORTHO_VERTS = [
  [1, 0, 0, 0], [-1, 0, 0, 0],
  [0, 1, 0, 0], [0, -1, 0, 0],
  [0, 0, 1, 0], [0, 0, -1, 0],
  [0, 0, 0, 1], [0, 0, 0, -1]
];
const ORTHO_EDGES = [];
for (let i = 0; i < 8; i++) {
  for (let j = i + 1; j < 8; j++) {
    // Connected to every vertex except its opposite pair
    if (Math.floor(i / 2) !== Math.floor(j / 2)) ORTHO_EDGES.push([i, j]);
  }
}

export class AlienModes {
  constructor() {
    // --- Mode 4 (4D Tesseract) State ---
    this.ang4D = { xy: 0.3, xz: 0.2, xw: 0.0, yz: 0.4, yw: 0.0, zw: 0.1 };
    this.tessEchoes = []; // Trailing 4D dimensional phase echoes on kicks
    this.edgeBeads = [];
    for (let i = 0; i < 48; i++) {
      this.edgeBeads.push({
        edge: i % TESS_EDGES.length,
        t: Math.random(),
        speed: 0.4 + Math.random() * 1.4,
        dir: Math.random() > 0.5 ? 1 : -1
      });
    }

    // --- Mode 5 (Mycelium Bio) State ---
    this.spineHistory = new Float32Array(24);
    this.spinePitchHistory = new Float32Array(24);
    this.spineTimer = 0;
    this.synapsePulses = []; // Glowing action potentials racing along tendrils
    for (let i = 0; i < 64; i++) {
      this.synapsePulses.push({ active: false, tendril: 0, pos: 0, speed: 1, hot: false });
    }
    this.spores = []; // Bioluminescent abyss spores
    for (let i = 0; i < 160; i++) {
      this.spores.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.06,
        vy: -0.02 - Math.random() * 0.06,
        r: 1.2 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2
      });
    }
    this.eyeOpen = 0.15;

    // --- Mode 6 (Strange Attractor + Gravity Well) State ---
    this.attractorPts = [];
    this.numAttractor = 680;
    for (let i = 0; i < this.numAttractor; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.2 + Math.random() * 0.9;
      this.attractorPts.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        z: (Math.random() - 0.5) * 0.8,
        px: 0, py: 0, pz: 0,
        energy: Math.random()
      });
    }
    // 10 continuous chaotic ribbon trails (each 22 points long)
    this.ribbons = [];
    for (let r = 0; r < 10; r++) {
      const pts = [];
      const x0 = (Math.random() - 0.5) * 1.2;
      const y0 = (Math.random() - 0.5) * 1.2;
      const z0 = (Math.random() - 0.5) * 0.9;
      for (let k = 0; k < 22; k++) pts.push({ x: x0, y: y0, z: z0 });
      this.ribbons.push(pts);
    }
    this.astroAngle = 0;
    this.gravWavePhase = 99;

    // --- Mode 7 (Cortex Xeno-Glyph + 3D Double-Helix Monolith) State ---
    this.helixSlices = [];
    this.maxHelixSlices = 34;
    for (let i = 0; i < this.maxHelixSlices; i++) {
      this.helixSlices.push({ sub: 0.1, mid: 0.1, high: 0.1, kick: 0, lead: 0, leadPitch: 0.5, chaos: 0 });
    }
    this.helixTimer = 0;
    this.glyphSeed = 1;
    this.glyphScroll = 0;
    this.glyphColumns = [];
    for (let c = 0; c < 4; c++) {
      const col = [];
      for (let r = 0; r < 18; r++) {
        col.push({ id: Math.floor(Math.random() * 24), flash: 0 });
      }
      this.glyphColumns.push(col);
    }
  }

  render(ctx, w, h, cx, cy, unit, audio, palette, mode, params, timeSec, dt, chaosAmt, helpers) {
    if (mode === 4) {
      this._renderTesseract4D(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers);
    } else if (mode === 5) {
      this._renderMyceliumBio(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers);
    } else if (mode === 6) {
      this._renderAttractorGrav(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers);
    } else {
      this._renderCortexGlyph(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers);
    }
  }

  // =========================================================================
  // MODE 4 (X-05): TESSERACT // 4D HYPER-ORACLE
  // =========================================================================
  _renderTesseract4D(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers) {
    const speed = params.speed;

    // 808 Sub Pitch literally controls 4D XW/YW inside-out hyperspace folding!
    const pitchDrive = (audio.subPitchNorm - 0.35) * 2.8;
    this.ang4D.xy += dt * (0.34 + audio.lowMid * 1.1) * speed;
    this.ang4D.xz += dt * (0.42 + audio.highMid * 1.2 + audio.leadPresence * 1.1) * speed;
    this.ang4D.xw += dt * (0.68 + Math.abs(pitchDrive) * 1.45 + audio.kickPulse * 2.6 + chaosAmt * 0.9) * speed;
    this.ang4D.yz += dt * (0.28 + audio.air * 0.9) * speed;
    this.ang4D.yw += dt * (0.52 + audio.leadPitchNorm * 1.4 + audio.snarePulse * 2.4) * speed;
    this.ang4D.zw += dt * (0.38 - audio.sub * 0.7) * speed;

    const project4D = (verts, scale, extraExplode = 0) => {
      const a = this.ang4D;
      const cXY = Math.cos(a.xy), sXY = Math.sin(a.xy);
      const cXZ = Math.cos(a.xz), sXZ = Math.sin(a.xz);
      const cXW = Math.cos(a.xw), sXW = Math.sin(a.xw);
      const cYZ = Math.cos(a.yz), sYZ = Math.sin(a.yz);
      const cYW = Math.cos(a.yw), sYW = Math.sin(a.yw);
      const cZW = Math.cos(a.zw), sZW = Math.sin(a.zw);

      const out = [];
      for (let i = 0; i < verts.length; i++) {
        const band = audio.logBands[(i * 5) % 90];
        const m = 1 + extraExplode + band * 0.14 * (0.5 + chaosAmt);
        let x = verts[i][0] * m;
        let y = verts[i][1] * m;
        let z = verts[i][2] * m;
        let ww = verts[i][3] * m;

        // 6-plane 4D rotation
        let t;
        t = x * cXY - y * sXY; y = x * sXY + y * cXY; x = t;
        t = x * cXZ - z * sXZ; z = x * sXZ + z * cXZ; x = t;
        t = x * cXW - ww * sXW; ww = x * sXW + ww * cXW; x = t;
        t = y * cYZ - z * sYZ; z = y * sYZ + z * cYZ; y = t;
        t = y * cYW - ww * sYW; ww = y * sYW + ww * cYW; y = t;
        t = z * cZW - ww * sZW; ww = z * sZW + ww * cZW; z = t;

        // Stereographic 4D -> 3D projection
        const wDist = 2.85 - audio.recoil * 0.25 * params.recoil;
        const p4 = 1.65 / (wDist - ww);
        const x3 = x * p4;
        const y3 = y * p4;
        const z3 = z * p4;

        // Perspective 3D -> 2D projection
        const zDist = 3.6;
        const p3 = 2.35 / (zDist - z3);
        out.push({
          x: cx + x3 * p3 * scale,
          y: cy + y3 * p3 * scale,
          w: ww,
          z: z3,
          depth: p4 * p3
        });
      }
      return out;
    };

    const baseScale = unit * (0.215 + audio.sub * 0.028 + audio.recoil * 0.025 * params.recoil);
    const projTess = project4D(TESS_VERTS, baseScale, 0);
    const projOrtho = project4D(ORTHO_VERTS, baseScale * (0.72 + audio.leadPresence * 0.35), audio.leadPulse * 0.2);

    // Spawn 4D Dimensional Phase Echo on kicks!
    if (audio.kickPulse > 0.68 && (this.tessEchoes.length === 0 || this.tessEchoes[this.tessEchoes.length - 1].age > 0.14)) {
      this.tessEchoes.push({
        pts: projTess.map(p => ({ x: p.x, y: p.y })),
        age: 0,
        scale: 1.0
      });
      if (this.tessEchoes.length > 5) this.tessEchoes.shift();
    }

    ctx.save();

    // 1) Render expanding 4D Dimensional Phase-Echo Ghosts
    for (let e = this.tessEchoes.length - 1; e >= 0; e--) {
      const echo = this.tessEchoes[e];
      echo.age += dt * (1.5 + chaosAmt * 0.8);
      echo.scale += dt * 0.72;
      const alpha = Math.max(0, 1 - echo.age * 1.45);
      if (alpha <= 0.01) { this.tessEchoes.splice(e, 1); continue; }

      ctx.strokeStyle = palette.accentHex;
      ctx.globalAlpha = alpha * 0.34;
      ctx.lineWidth = Math.max(1, unit * 0.0014);
      ctx.beginPath();
      for (const [i, j] of TESS_EDGES) {
        const a = echo.pts[i], b = echo.pts[j];
        const ax = cx + (a.x - cx) * echo.scale, ay = cy + (a.y - cy) * echo.scale;
        const bx = cx + (b.x - cx) * echo.scale, by = cy + (b.y - cy) * echo.scale;
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 2) Outer Alien Non-Euclidean Coordinate Compass & Waveform Ring
    const compR = unit * 0.39;
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = Math.max(1, unit * 0.0014);
    ctx.beginPath();
    ctx.arc(cx, cy, compR, 0, Math.PI * 2);
    ctx.stroke();

    // Warped circular polar waveform orbiting outside the 4D hypercube
    ctx.strokeStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1.3, unit * 0.0018);
    ctx.beginPath();
    const wPts = 128;
    for (let i = 0; i <= wPts; i++) {
      const a = (i / wPts) * Math.PI * 2;
      const sample = audio.timeMono[(i * 8) % audio.timeMono.length];
      const bVal = audio.logBands[(i % 64)];
      const r = compR + sample * unit * 0.045 + bVal * unit * 0.025;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 3) Snare / Clap 4D Hyperplane Cross-Section Slice!
    if (audio.snarePulse > 0.18) {
      ctx.save();
      ctx.fillStyle = palette.accentHex;
      ctx.globalAlpha = audio.snarePulse * 0.24;
      ctx.beginPath();
      const sliceIds = [0, 1, 3, 7, 15, 14, 12, 8];
      for (let k = 0; k < sliceIds.length; k++) {
        const pt = projTess[sliceIds[k]];
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = audio.snarePulse * 0.9;
      ctx.lineWidth = Math.max(2, unit * 0.003);
      ctx.stroke();
      ctx.restore();
    }

    // 4) Nested 4D 16-Cell Orthoplex (glows fiercely when Lead Synth plays!)
    ctx.strokeStyle = audio.leadPresence > 0.3 ? palette.hotHex : palette.secondaryHex;
    ctx.globalAlpha = 0.28 + audio.leadPresence * 0.65;
    ctx.lineWidth = Math.max(1.2, unit * (0.0014 + audio.leadPresence * 0.0018));
    ctx.beginPath();
    for (const [i, j] of ORTHO_EDGES) {
      ctx.moveTo(projOrtho[i].x, projOrtho[i].y);
      ctx.lineTo(projOrtho[j].x, projOrtho[j].y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 5) Main 4D Tesseract Edges — batched into 2 crisp passes (W-dimension bridges vs 3D cube edges) for locked 60fps!
    const drawEdgeBatch = (wOnly, color, width, alpha, glow) => {
      if (glow && params.bloom > 0.15) {
        ctx.shadowColor = palette.glowHex;
        ctx.shadowBlur = unit * 0.014 * params.bloom;
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let e = 0; e < TESS_EDGES.length; e++) {
        const [i, j] = TESS_EDGES[e];
        const isW = (i ^ j) === 8;
        if (isW !== wOnly) continue;
        ctx.moveTo(projTess[i].x, projTess[i].y);
        ctx.lineTo(projTess[j].x, projTess[j].y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    };
    drawEdgeBatch(false, palette.secondaryHex, Math.max(1.6, unit * 0.0022), 0.78, false);
    drawEdgeBatch(true, audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex, Math.max(2.2, unit * 0.0034), 0.94, true);
    ctx.globalAlpha = 1;

    // 6) Lead-Synth Non-Euclidean Electric Tethers arcing between opposite 4D diagonals!
    if (audio.leadPresence > 0.22 || chaosAmt > 0.42) {
      const count = Math.min(4, 1 + Math.floor((audio.leadPresence + chaosAmt) * 2.2));
      for (let k = 0; k < count; k++) {
        const idx = (k * 3 + Math.floor(timeSec * 8)) % 8;
        const pA = projTess[idx];
        const pB = projTess[15 - idx]; // Exact 4D antipodal opposite vertex!
        helpers.drawElectricArc(ctx, pA.x, pA.y, pB.x, pB.y, unit * 0.026, 4, palette.accentHex, palette.hotHex, unit);
      }
    }

    // 7) 16 Procedural Alien Vertex Sigils (each vertex carries a tiny alien rune!)
    for (let i = 0; i < 16; i++) {
      const pt = projTess[i];
      const rSig = unit * 0.011 * Math.max(0.65, pt.depth);
      const bVal = audio.logBands[(i * 6) % 90];
      this._drawMiniAlienGlyph(ctx, pt.x, pt.y, rSig, (i + Math.floor(audio.subPitchNorm * 12)) % 24,
        bVal > 0.5 ? palette.hotHex : palette.accentHex, unit * 0.0014);
    }

    // 8) Sub-atomic Hi-Hat Telemetry Beads zipping along the 32 4D edges!
    const beadBoost = 1 + audio.hatPulse * 4.5 + audio.hatDensity * 3.0 + chaosAmt * 2.0;
    ctx.fillStyle = palette.hotHex;
    for (const bd of this.edgeBeads) {
      bd.t += dt * bd.speed * beadBoost * bd.dir * speed;
      if (bd.t > 1 || bd.t < 0) {
        bd.t = bd.t > 1 ? 0 : 1;
        bd.edge = (bd.edge + 1 + Math.floor(Math.random() * 5)) % TESS_EDGES.length;
      }
      const [i, j] = TESS_EDGES[bd.edge];
      const a = projTess[i], b = projTess[j];
      const bx = a.x + (b.x - a.x) * bd.t;
      const by = a.y + (b.y - a.y) * bd.t;
      const rad = unit * (0.0022 + audio.hatPulse * 0.0024);
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 9) Live 4D Coordinates Callout + Sound Signature Dock
    ctx.font = `700 ${Math.round(unit * 0.011)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.secondaryHex;
    ctx.textAlign = 'center';
    ctx.fillText(
      `4D W-FOLD ${(Math.sin(this.ang4D.xw) * 180).toFixed(0)}° · ORTHOPLEX ${(audio.leadPresence * 100).toFixed(0)}% · 808 ${Math.round(audio.subPitchHz)}HZ`,
      cx,
      cy + compR + unit * 0.025
    );

    ctx.restore();
    helpers.drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // MODE 5 (X-06): MYCELIUM // XENO-SYNAPSE (Living Alien Organism)
  // =========================================================================
  _renderMyceliumBio(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers) {
    const speed = params.speed;
    const isTall = h / w > 1.4;
    const topY = isTall ? h * 0.17 : h * 0.13;
    const botY = isTall ? h * 0.69 : h * 0.78;
    const spineH = botY - topY;
    const numVerts = 22;

    // 1) Scroll audio pulse up the living alien spine (~32 Hz temporal memory!)
    this.spineTimer += dt * speed;
    if (this.spineTimer >= 0.03) {
      this.spineTimer = 0;
      for (let i = numVerts - 1; i > 0; i--) {
        this.spineHistory[i] = this.spineHistory[i - 1];
        this.spinePitchHistory[i] = this.spinePitchHistory[i - 1];
      }
      this.spineHistory[0] = Math.min(1, audio.sub * 0.6 + audio.kickPulse * 0.75 + audio.energy * 0.3);
      this.spinePitchHistory[0] = audio.subPitchNorm;
    }

    // Spawn synaptic action-potential pulses racing down tendrils on kicks, leads, claps!
    if (audio.kickPulse > 0.52 || audio.leadPulse > 0.45 || audio.snarePulse > 0.5) {
      const burst = audio.kickPulse > 0.52 ? 8 : 4;
      let spawned = 0;
      for (const sp of this.synapsePulses) {
        if (sp.active) continue;
        sp.active = true;
        sp.tendril = Math.floor(Math.random() * 16);
        sp.pos = 0;
        sp.speed = 1.6 + Math.random() * 1.4 + chaosAmt;
        sp.hot = audio.snarePulse > 0.45 || audio.leadPulse > 0.45;
        spawned++;
        if (spawned >= burst) break;
      }
    }

    // Step 7 compound alien eyes opening smoothly on snares/claps
    const targetEye = 0.14 + audio.snarePulse * 0.86 + audio.leadPresence * 0.35;
    this.eyeOpen = targetEye > this.eyeOpen
      ? this.eyeOpen * 0.25 + targetEye * 0.75
      : this.eyeOpen * 0.85 + targetEye * 0.15;

    ctx.save();

    // 2) Background Drifting Bioluminescent Spores — batched into a single path for 60fps!
    ctx.fillStyle = audio.hatPulse > 0.45 ? palette.hotHex : palette.secondaryHex;
    ctx.globalAlpha = 0.42 + audio.hatPulse * 0.48;
    ctx.beginPath();
    const sporeScale = (unit / 1080) * (1 + audio.hatPulse * 0.75);
    for (const sp of this.spores) {
      sp.x += (sp.vx + Math.sin(timeSec * 1.4 + sp.phase) * 0.025) * dt * speed;
      sp.y += sp.vy * (1 + audio.hatDensity * 2.5 + audio.sub) * dt * speed;
      if (sp.y < 0.05) { sp.y = 0.92; sp.x = Math.random(); }
      if (sp.x < 0.02) sp.x = 0.98;
      if (sp.x > 0.98) sp.x = 0.02;

      const px = sp.x * w, py = sp.y * h;
      const rad = sp.r * sporeScale;
      ctx.moveTo(px + rad, py);
      ctx.arc(px, py, rad, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // 3) Compute Living Alien Spine Vertebra Positions (sinusoidal leviathan undulation!)
    const vertPos = [];
    for (let i = 0; i < numVerts; i++) {
      const u = i / (numVerts - 1);
      const vy = topY + u * spineH;
      const sway = Math.sin(u * 5.2 - timeSec * (2.6 + audio.subPitchNorm * 2.2) * speed) * unit * (0.024 + audio.sub * 0.036 + chaosAmt * 0.02);
      const ribAmp = this.spineHistory[i];
      const bandVal = audio.logBands[Math.min(95, Math.floor(u * 80))];
      // Narrower at skull/tail, wider armored thorax in middle
      const env = Math.sin(u * Math.PI);
      const halfSpan = unit * (0.025 + env * 0.085 + ribAmp * 0.062 + bandVal * 0.045);
      vertPos.push({ x: cx + sway, y: vy, halfSpan, amp: ribAmp, band: bandVal, u });
    }

    // 4) Draw 16 Articulated Multi-Jointed Biomechanical Neural Tendrils (8 bilateral pairs!)
    const tendrilCoords = [];
    const pairIndices = [2, 4, 6, 8, 10, 12, 15, 18];
    for (let p = 0; p < pairIndices.length; p++) {
      const vIdx = pairIndices[p];
      const vp = vertPos[vIdx];
      const bVal = audio.logBands[(p * 10 + 4) % 90];

      for (const side of [-1, 1]) {
        const segs = 10;
        const segLen = unit * (0.028 + Math.sin(vp.u * Math.PI) * 0.022 + bVal * 0.014);
        const pts = [{ x: vp.x + side * vp.halfSpan * 0.72, y: vp.y }];

        let curX = pts[0].x;
        let curY = pts[0].y;
        let baseAng = side > 0 ? 0 : Math.PI;
        baseAng += (vp.u - 0.5) * side * 0.85;

        for (let s = 1; s <= segs; s++) {
          const su = s / segs;
          const wave = Math.sin(timeSec * (3.2 + audio.lowMid * 2.5) * speed - su * 4.4 + p * 0.9) * (0.34 + audio.sub * 0.42 + chaosAmt * 0.35);
          const whip = audio.kickPulse * 0.45 * side * su;
          const ang = baseAng + wave * side + whip;
          curX += Math.cos(ang) * segLen * (1 - su * 0.25);
          curY += Math.sin(ang) * segLen * (1 - su * 0.25);
          pts.push({ x: curX, y: curY });
        }
        tendrilCoords.push(pts);

        // Render segmented chitinous nerve tendril
        ctx.strokeStyle = bVal > 0.52 ? palette.accentHex : palette.secondaryHex;
        ctx.globalAlpha = 0.42 + bVal * 0.58;
        ctx.lineWidth = Math.max(1.5, unit * (0.0026 + bVal * 0.002));
        ctx.beginPath();
        for (let s = 0; s < pts.length; s++) {
          if (s === 0) ctx.moveTo(pts[s].x, pts[s].y);
          else ctx.lineTo(pts[s].x, pts[s].y);
        }
        ctx.stroke();

        // Joint chitin barbs & glowing nerve tips
        for (let s = 2; s < pts.length; s += 2) {
          const pt = pts[s];
          const prev = pts[s - 1];
          const dx = pt.x - prev.x, dy = pt.y - prev.y;
          const barbLen = unit * (0.008 + bVal * 0.009) * (1 - s / segs * 0.5);
          ctx.strokeStyle = palette.accentHex;
          ctx.lineWidth = Math.max(1, unit * 0.0012);
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - dy * 0.45 * side, pt.y + dx * 0.45 * side);
          ctx.stroke();

          if (s === pts.length - 1 || s === segs) {
            ctx.fillStyle = bVal > 0.55 ? palette.hotHex : palette.accentHex;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, unit * (0.0038 + bVal * 0.003), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.globalAlpha = 1;

    // 5) Step & Render Glowing Synaptic Action-Potential Pulses — batched without per-orb shadowBlur for 60fps!
    const activePulses = [];
    for (const sp of this.synapsePulses) {
      if (!sp.active) continue;
      sp.pos += dt * sp.speed * speed;
      if (sp.pos >= 1) { sp.active = false; continue; }
      const pts = tendrilCoords[sp.tendril % tendrilCoords.length];
      if (!pts) continue;
      const fIdx = sp.pos * (pts.length - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(pts.length - 1, i0 + 1);
      const frac = fIdx - i0;
      activePulses.push({
        x: pts[i0].x + (pts[i1].x - pts[i0].x) * frac,
        y: pts[i0].y + (pts[i1].y - pts[i0].y) * frac,
        r: unit * (0.0052 + (1 - sp.pos) * 0.0035),
        hot: sp.hot
      });
    }
    if (activePulses.length > 0) {
      // Soft outer halo batch
      ctx.fillStyle = palette.accentHex;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      for (const p of activePulses) {
        ctx.moveTo(p.x + p.r * 2.1, p.y);
        ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2);
      }
      ctx.fill();
      // Crisp bright core batch
      ctx.fillStyle = palette.hotHex;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      for (const p of activePulses) {
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 6) Lead-Synth Pitch-Locked Fractal Dendrite Blooms sprouting from the exact matching vertebra!
    if (audio.leadPresence > 0.16) {
      const pitchVertIdx = Math.max(1, Math.min(numVerts - 2, Math.round((1 - audio.leadPitchNorm) * (numVerts - 3)) + 1));
      const vp = vertPos[pitchVertIdx];
      const len = unit * (0.14 + audio.leadPresence * 0.22);
      for (const side of [-1, 1]) {
        const ex = vp.x + side * len;
        const ey = vp.y + (Math.sin(timeSec * 14) * unit * 0.04);
        helpers.drawElectricArc(ctx, vp.x, vp.y, ex, ey, unit * 0.032, 4, palette.secondaryHex, palette.hotHex, unit);
        // Secondary upper/lower synaptic fork
        helpers.drawElectricArc(ctx, (vp.x + ex) * 0.55, vp.y, ex + side * unit * 0.05, ey - unit * 0.06, unit * 0.02, 3, palette.accentHex, palette.hotHex, unit);
        helpers.drawElectricArc(ctx, (vp.x + ex) * 0.55, vp.y, ex + side * unit * 0.05, ey + unit * 0.06, unit * 0.02, 3, palette.accentHex, palette.hotHex, unit);
      }
      // Pitch lock tag next to blooming vertebra
      ctx.fillStyle = palette.hotHex;
      ctx.font = `700 ${Math.round(unit * 0.011)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`SYNAPSE // ${Math.round(audio.leadPitchHz)}HZ`, vp.x + unit * 0.14, vp.y - 6);
    }

    // 7) Render Articulated Alien Rib-Cage & Glowing Spinal Cord
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2, unit * 0.0032);
    ctx.beginPath();
    for (let i = 0; i < vertPos.length; i++) {
      if (i === 0) ctx.moveTo(vertPos[i].x, vertPos[i].y);
      else ctx.lineTo(vertPos[i].x, vertPos[i].y);
    }
    ctx.stroke();

    for (let i = 0; i < vertPos.length; i++) {
      const vp = vertPos[i];
      const hot = vp.amp > 0.55;
      // Bilateral curved alien rib arches
      ctx.strokeStyle = hot ? palette.hotHex : palette.secondaryHex;
      ctx.lineWidth = Math.max(1.4, unit * (0.0018 + vp.amp * 0.0022));
      ctx.beginPath();
      ctx.moveTo(vp.x - vp.halfSpan, vp.y + unit * 0.012);
      ctx.quadraticCurveTo(vp.x, vp.y - unit * 0.014, vp.x + vp.halfSpan, vp.y + unit * 0.012);
      ctx.stroke();

      // Central armored vertebra node
      ctx.fillStyle = '#090b10';
      ctx.strokeStyle = hot ? palette.hotHex : palette.accentHex;
      ctx.beginPath();
      ctx.ellipse(vp.x, vp.y, unit * (0.012 + vp.amp * 0.012), unit * 0.007, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 8) Central Translucent Alien Heart-Sac + 7 Compound Eyes (snap open on Snares/Claps!)
    const coreV = vertPos[Math.floor(numVerts * 0.42)];
    const sacR = unit * (0.088 + audio.sub * 0.025 + audio.recoil * 0.022 * params.recoil);
    ctx.fillStyle = 'rgba(6, 8, 12, 0.85)';
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2, unit * 0.003);
    ctx.beginPath();
    ctx.ellipse(coreV.x, coreV.y, sacR * 0.85, sacR * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 7 compound alien eyes arranged symmetrically inside heart-sac
    const eyeOffsets = [
      [0, -0.42, 1.15],
      [-0.36, -0.14, 0.82], [0.36, -0.14, 0.82],
      [0, 0.04, 1.35],
      [-0.34, 0.28, 0.78], [0.34, 0.28, 0.78],
      [0, 0.52, 0.9]
    ];
    for (const [ex, ey, es] of eyeOffsets) {
      const px = coreV.x + ex * sacR;
      const py = coreV.y + ey * sacR;
      const ew = unit * 0.018 * es;
      const eh = Math.max(2, ew * 0.72 * this.eyeOpen);

      ctx.fillStyle = this.eyeOpen > 0.5 ? palette.hotHex : palette.accentHex;
      ctx.beginPath();
      ctx.moveTo(px - ew, py);
      ctx.quadraticCurveTo(px, py - eh, px + ew, py);
      ctx.quadraticCurveTo(px, py + eh, px - ew, py);
      ctx.closePath();
      ctx.fill();

      // Slit alien pupil
      ctx.fillStyle = '#050608';
      ctx.fillRect(px - unit * 0.0022, py - eh * 0.58, unit * 0.0044, eh * 1.16);
    }

    ctx.restore();
  }

  // =========================================================================
  // MODE 6 (X-07): ATTRACTOR // STRANGE-SOLAR (Chaotic ODE + 3D Warped Gravity Well + Astrolabe)
  // =========================================================================
  _renderAttractorGrav(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers) {
    const speed = params.speed;
    const isTall = h / w > 1.4;
    const bhY = isTall ? h * 0.365 : h * 0.40;

    if (audio.kickPulse > 0.62 && this.gravWavePhase > 0.22) {
      this.gravWavePhase = 0;
    }
    this.gravWavePhase += dt * (2.4 + chaosAmt) * speed;
    this.astroAngle += dt * (0.42 + audio.lowMid * 1.2 + (audio.snarePulse > 0.45 ? -3.8 : 0)) * speed;

    ctx.save();

    // 1) 3D Perspective Warped Einstein Spacetime Gravity Well Mesh (below black hole!)
    const wellCenterY = isTall ? h * 0.525 : h * 0.59;
    const rings = 15;
    const spokes = 32;
    const maxW = w * 0.88;
    const maxH = unit * 0.21;
    const wellDepth = unit * (0.20 + audio.sub * 0.11 + audio.recoil * 0.08 * params.recoil);

    const meshX = [];
    const meshY = [];
    for (let r = 0; r < rings; r++) {
      const ru = (r + 1) / rings; // 0 = throat, 1 = outer rim
      const rx = ru * maxW * 0.5;
      const ry = ru * maxH * 0.5;
      const xs = new Float32Array(spokes);
      const ys = new Float32Array(spokes);

      // Exponential gravitational funnel plunge + expanding kick gravity ripple!
      const funnel = Math.pow(1 - ru, 2.6) * wellDepth;
      const ripple = Math.sin(ru * 14 - this.gravWavePhase * 6.5) * Math.exp(-Math.abs(ru - this.gravWavePhase * 0.65) * 4.5) * unit * 0.025 * (0.5 + audio.kickPulse);

      for (let s = 0; s < spokes; s++) {
        const ang = (s / spokes) * Math.PI * 2 + timeSec * 0.16 * speed;
        const band = audio.logBands[(s * 3) % 90];
        const waveElev = band * unit * 0.036 * ru;
        xs[s] = cx + Math.cos(ang) * rx;
        ys[s] = wellCenterY + Math.sin(ang) * ry + funnel - waveElev + ripple;
      }
      meshX.push(xs);
      meshY.push(ys);
    }

    // Draw radial spacetime meridians
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(0.9, unit * 0.0011);
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (let s = 0; s < spokes; s += 2) {
      for (let r = 0; r < rings; r++) {
        if (r === 0) ctx.moveTo(meshX[r][s], meshY[r][s]);
        else ctx.lineTo(meshX[r][s], meshY[r][s]);
      }
    }
    ctx.stroke();

    // Draw warped gravitational contour rings (brightening near singularity throat!)
    for (let r = 0; r < rings; r++) {
      const ru = (r + 1) / rings;
      ctx.strokeStyle = r < 4 ? palette.hotHex : (r < 9 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.22 + (1 - ru) * 0.72;
      ctx.lineWidth = Math.max(1, unit * (0.0012 + (1 - ru) * 0.0018));
      ctx.beginPath();
      for (let s = 0; s <= spokes; s++) {
        const si = s % spokes;
        if (s === 0) ctx.moveTo(meshX[r][si], meshY[r][si]);
        else ctx.lineTo(meshX[r][si], meshY[r][si]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 2) Alien Celestial Astrolabe Rings & Lead-Pitch Azimuth Sight around Black Hole!
    const astR = unit * (0.33 + audio.recoil * 0.018 * params.recoil);
    ctx.save();
    ctx.translate(cx, bhY);

    ctx.strokeStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = Math.max(1.2, unit * 0.0016);
    ctx.beginPath();
    ctx.arc(0, 0, astR, 0, Math.PI * 2);
    ctx.stroke();

    // Engraved alien vernier ticks + mini xeno glyphs around astrolabe
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + this.astroAngle * 0.4;
      const major = i % 6 === 0;
      const cos = Math.cos(a), sin = Math.sin(a);
      ctx.strokeStyle = major ? palette.accentHex : palette.dimHex;
      ctx.globalAlpha = major ? 0.85 : 0.4;
      ctx.beginPath();
      ctx.moveTo(cos * (astR - unit * 0.008), sin * (astR - unit * 0.008));
      ctx.lineTo(cos * (astR + (major ? unit * 0.02 : unit * 0.008)), sin * (astR + (major ? unit * 0.02 : unit * 0.008)));
      ctx.stroke();
      if (major) {
        this._drawMiniAlienGlyph(ctx, cos * (astR + unit * 0.036), sin * (astR + unit * 0.036), unit * 0.009, i % 24, palette.secondaryHex, unit * 0.0013);
      }
    }

    // Lead-Synth Azimuth Targeting Sight orbiting perimeter according to leadPitchNorm!
    const leadAng = -Math.PI * 0.5 + (audio.leadPitchNorm - 0.5) * Math.PI * 1.65;
    const lx = Math.cos(leadAng) * astR;
    const ly = Math.sin(leadAng) * astR;
    if (audio.leadPresence > 0.12) {
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = 0.35 + audio.leadPresence * 0.65;
      ctx.lineWidth = Math.max(1.5, unit * 0.002);
      ctx.beginPath();
      ctx.moveTo(Math.cos(leadAng) * unit * 0.11, Math.sin(leadAng) * unit * 0.11);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lx, ly, unit * (0.012 + audio.leadPulse * 0.01), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Snare Gravitational Lensing Ring Flash!
    if (audio.snarePulse > 0.18) {
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = audio.snarePulse * 0.9;
      ctx.lineWidth = Math.max(2.5, unit * 0.004 * audio.snarePulse);
      ctx.beginPath();
      ctx.arc(0, 0, unit * (0.14 + (1 - audio.snarePulse) * 0.28), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // 3) Integrate Real 3D Chaotic Aizawa Strange Attractor Differential Equation!
    // Bifurcation parameters warp dynamically with Chaos, 808 Sub Pitch, and Lead Energy!
    const aP = 0.95;
    const bP = 0.7 + audio.subPitchNorm * 0.18;
    const cP = 0.6;
    const dP = 3.5 + chaosAmt * 2.2;
    const eP = 0.25 + audio.leadPresence * 0.18;
    const fP = 0.1;
    const stepDt = dt * (1.25 + audio.energy * 1.6 + chaosAmt * 1.4) * speed;

    const rotY = timeSec * (0.55 + audio.lowMid * 0.8) * speed;
    const rotX = 0.55 + Math.sin(timeSec * 0.45) * 0.35 + audio.recoil * 0.22;
    const cY = Math.cos(rotY), sY = Math.sin(rotY);
    const cX = Math.cos(rotX), sX = Math.sin(rotX);
    const scaleA = unit * (0.175 + audio.sub * 0.032 + audio.recoil * 0.028 * params.recoil);

    const stepODE = (p, hStep) => {
      const x = p.x, y = p.y, z = p.z;
      const dx = (z - bP) * x - dP * y;
      const dy = dP * x + (z - bP) * y;
      const dz = cP + aP * z - (z * z * z) / 3 - (x * x + y * y) * (1 + eP * z) + fP * z * x * x * x;
      p.x += dx * hStep;
      p.y += dy * hStep;
      p.z += dz * hStep;
      // Keep trajectories bounded inside phase basin
      if (p.x * p.x + p.y * p.y + p.z * p.z > 9.0 || Number.isNaN(p.x)) {
        const ang = Math.random() * Math.PI * 2;
        p.x = Math.cos(ang) * 0.45;
        p.y = Math.sin(ang) * 0.45;
        p.z = (Math.random() - 0.5) * 0.5;
      }
    };

    const projA = (x, y, z) => {
      const x1 = x * cY + z * sY;
      const z1 = -x * sY + z * cY;
      const y2 = y * cX - z1 * sX;
      const z2 = y * sX + z1 * cX;
      const persp = 3.2 / (3.4 - z2);
      return { x: cx + x1 * persp * scaleA, y: bhY + y2 * persp * scaleA, p: persp };
    };

    // Render 10 continuous chaotic plasma ribbons
    for (let r = 0; r < this.ribbons.length; r++) {
      const rb = this.ribbons[r];
      const head = { x: rb[0].x, y: rb[0].y, z: rb[0].z };
      stepODE(head, stepDt * 0.6);
      rb.pop();
      rb.unshift(head);

      const bVal = audio.logBands[(r * 9) % 90];
      ctx.strokeStyle = r % 3 === 0 ? palette.hotHex : (bVal > 0.48 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.36 + bVal * 0.62;
      ctx.lineWidth = Math.max(1.3, unit * (0.0018 + bVal * 0.0018));
      ctx.beginPath();
      for (let k = 0; k < rb.length; k++) {
        const pt = projA(rb[k].x, rb[k].y, rb[k].z);
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // Render 680 ionized phase-space particles batched into just 3 draw calls (accent, secondary, hot) for locked 60fps!
    const accLines = [];
    const secLines = [];
    const hotLines = [];
    for (let i = 0; i < this.numAttractor; i++) {
      const pt = this.attractorPts[i];
      pt.px = pt.x; pt.py = pt.y; pt.pz = pt.z;
      stepODE(pt, stepDt * 0.45);
      if (audio.kickPulse > 0.72 && i % 5 === 0) {
        pt.x *= 1.04; pt.y *= 1.04;
      }

      const p0 = projA(pt.px, pt.py, pt.pz);
      const p1 = projA(pt.x, pt.y, pt.z);
      const isHot = (i % 7 === 0 && audio.leadPresence > 0.25) || (i % 11 === 0 && audio.hatPulse > 0.4);
      const bucket = isHot ? hotLines : (i % 2 === 0 ? accLines : secLines);
      bucket.push(p0.x, p0.y, p1.x, p1.y);
    }

    const flushBatch = (arr, color, width, alpha) => {
      if (arr.length === 0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let k = 0; k < arr.length; k += 4) {
        ctx.moveTo(arr[k], arr[k + 1]);
        ctx.lineTo(arr[k + 2], arr[k + 3]);
      }
      ctx.stroke();
    };
    flushBatch(secLines, palette.secondaryHex, Math.max(1.2, unit * 0.0017), 0.62);
    flushBatch(accLines, palette.accentHex, Math.max(1.5, unit * 0.0021), 0.80);
    flushBatch(hotLines, palette.hotHex, Math.max(1.9, unit * 0.0026), 0.95);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // =========================================================================
  // MODE 7 (X-08): CORTEX // XENO-GLYPH MATRIX (3D Double-Helix Totem + Arrival Logogram + Alien Script)
  // =========================================================================
  _renderCortexGlyph(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt, helpers) {
    const speed = params.speed;
    const isTall = h / w > 1.4;

    // 1) Push live 6-stem sound slice into 3D Double-Helix Waterfall (~32 Hz temporal scroll!)
    this.helixTimer += dt * speed;
    if (this.helixTimer >= 0.03) {
      this.helixTimer = 0;
      const recycled = this.helixSlices.pop();
      recycled.sub = audio.sub;
      recycled.mid = audio.lowMid * 0.5 + audio.highMid * 0.5;
      recycled.high = audio.air;
      recycled.kick = audio.kickPulse;
      recycled.lead = audio.leadPresence;
      recycled.leadPitch = audio.leadPitchNorm;
      recycled.chaos = audio.chaos;
      this.helixSlices.unshift(recycled);
    }

    // Mutate flanking alien ideogram columns faster on Hi-Hat Rolls & Claps!
    this.glyphScroll += dt * (4.0 + audio.hatDensity * 18.0 + audio.kickPulse * 14.0 + chaosAmt * 8.0) * speed;
    if (this.glyphScroll >= 1) {
      this.glyphScroll = 0;
      for (let c = 0; c < this.glyphColumns.length; c++) {
        const col = this.glyphColumns[c];
        col.pop();
        const glyphId = Math.floor((audio.subPitchNorm * 11 + audio.leadPitchNorm * 13 + Math.random() * 10)) % 24;
        col.unshift({ id: glyphId, flash: audio.snarePulse > 0.45 ? 1 : (audio.hatPulse > 0.4 ? 0.65 : 0) });
      }
    }

    ctx.save();

    // 2) Flanking Extraterrestrial Vector Ideogram Streams (Left & Right, inside IG safe zone!)
    const colTopY = isTall ? h * 0.175 : h * 0.135;
    const colBotY = isTall ? h * 0.68 : h * 0.78;
    const colSpanY = colBotY - colTopY;
    const colXs = isTall
      ? [w * 0.11, w * 0.17, w * 0.76, w * 0.82] // Right columns stay clear of IG Reels right icons!
      : [w * 0.10, w * 0.16, w * 0.84, w * 0.90];
    const gSize = unit * 0.0155;

    for (let c = 0; c < 4; c++) {
      const col = this.glyphColumns[c];
      const gx = colXs[c];
      for (let r = 0; r < col.length; r++) {
        const cell = col[r];
        cell.flash *= Math.pow(0.05, dt);
        const gy = colTopY + (r / (col.length - 1)) * colSpanY;
        const bVal = audio.logBands[(c * 18 + r * 3) % 90];

        if (cell.flash > 0.35 || (audio.snarePulse > 0.5 && r % 4 === 0)) {
          // Inverted stark alien decryption block flash on claps/snares!
          ctx.fillStyle = palette.accentHex;
          ctx.globalAlpha = 0.78;
          ctx.fillRect(gx - gSize * 0.9, gy - gSize * 0.9, gSize * 1.8, gSize * 1.8);
          ctx.globalAlpha = 1;
          this._drawMiniAlienGlyph(ctx, gx, gy, gSize * 0.72, cell.id, '#050608', unit * 0.0018);
        } else {
          ctx.globalAlpha = 0.18 + bVal * 0.75;
          this._drawMiniAlienGlyph(ctx, gx, gy, gSize * 0.72, cell.id, bVal > 0.55 ? palette.hotHex : palette.secondaryHex, unit * 0.0014);
        }
      }
    }
    ctx.globalAlpha = 1;

    // 3) 3D Twisting Double-Helix Spectrogram & Sound-Carved Obsidian Totem (Temporal Memory!)
    const totTopY = isTall ? h * 0.175 : h * 0.14;
    const totBotY = isTall ? h * 0.675 : h * 0.77;
    const totH = totBotY - totTopY;
    const twistRate = 4.6 + audio.subPitchNorm * 2.5;
    const spin = timeSec * (1.35 + audio.lowMid * 1.4 + chaosAmt) * speed;

    // Build bilateral obsidian totem silhouette & dual 3D helix strand coordinates
    const strandA = [];
    const strandB = [];
    for (let i = 0; i < this.maxHelixSlices; i++) {
      const u = i / (this.maxHelixSlices - 1);
      const sl = this.helixSlices[i];
      const y = totBotY - u * totH; // Newest beat energy rises from bottom -> top!
      const env = 0.45 + 0.55 * Math.sin(u * Math.PI);
      const radius = unit * (0.065 + sl.sub * 0.115 + sl.kick * 0.065) * env;
      const phase = u * twistRate - spin;

      const ax = cx + Math.cos(phase) * radius;
      const az = Math.sin(phase);
      const bx = cx + Math.cos(phase + Math.PI) * radius;
      const bz = Math.sin(phase + Math.PI);

      strandA.push({ x: ax, y, z: az, r: radius, sl });
      strandB.push({ x: bx, y, z: bz, r: radius, sl });
    }

    // Draw sound-carved obsidian totem core silhouette behind strands
    ctx.fillStyle = 'rgba(5, 6, 10, 0.82)';
    ctx.beginPath();
    for (let i = 0; i < strandA.length; i++) {
      const wSpan = unit * (0.025 + strandA[i].sl.sub * 0.075 + strandA[i].sl.mid * 0.045);
      if (i === 0) ctx.moveTo(cx - wSpan, strandA[i].y);
      else ctx.lineTo(cx - wSpan, strandA[i].y);
    }
    for (let i = strandA.length - 1; i >= 0; i--) {
      const wSpan = unit * (0.025 + strandA[i].sl.sub * 0.075 + strandA[i].sl.mid * 0.045);
      ctx.lineTo(cx + wSpan, strandA[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1, unit * 0.0013);
    ctx.stroke();

    // Draw glowing harmonic cross-rungs & bilateral acoustic spines!
    for (let i = 0; i < strandA.length; i++) {
      const a = strandA[i], b = strandB[i];
      const sl = a.sl;
      const hot = sl.kick > 0.45 || sl.lead > 0.45;
      ctx.strokeStyle = hot ? palette.hotHex : (sl.sub > 0.45 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.28 + sl.sub * 0.45 + sl.kick * 0.35;
      ctx.lineWidth = Math.max(1.2, unit * (0.0014 + sl.kick * 0.0028));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Lateral high-frequency acoustic spikes jutting out from totem ribs
      if (sl.high > 0.25 || sl.lead > 0.25) {
        const spike = unit * (sl.high * 0.045 + sl.lead * 0.065);
        ctx.strokeStyle = palette.secondaryHex;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (a.x >= cx ? spike : -spike), a.y);
        ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + (b.x >= cx ? spike : -spike), b.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Draw the two primary twisting helix rails with bloom
    if (params.bloom > 0.12) {
      ctx.shadowColor = palette.glowHex;
      ctx.shadowBlur = unit * 0.018 * params.bloom;
    }
    const drawRail = (pts, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2.2, unit * 0.003);
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
    };
    drawRail(strandA, palette.accentHex);
    drawRail(strandB, palette.secondaryHex);
    ctx.shadowBlur = 0;

    // 4) Central Procedural Alien Logogram Oracle Ring (Arrival-inspired sound-generated language!)
    const logoY = totTopY + totH * 0.44;
    const logoR = unit * (0.145 + audio.recoil * 0.022 * params.recoil);
    this._drawAlienLogogram(ctx, cx, logoY, logoR, audio, palette, timeSec, unit);

    // 5) Lead-Synth Horizontal Laser Decryption Scanner slicing across the totem!
    const scanY = totBotY - audio.leadPitchNorm * totH;
    if (audio.leadPresence > 0.12 || audio.snarePulse > 0.35) {
      const scanHalf = unit * 0.26;
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = Math.min(1, 0.35 + audio.leadPresence * 0.85 + audio.snarePulse * 0.6);
      ctx.lineWidth = Math.max(1.6, unit * 0.0022);
      ctx.beginPath();
      ctx.moveTo(cx - scanHalf, scanY);
      ctx.lineTo(cx + scanHalf, scanY);
      ctx.stroke();

      // Target bracket on left & right of scan laser
      ctx.fillStyle = palette.hotHex;
      ctx.fillRect(cx - scanHalf - 4, scanY - 6, 4, 12);
      ctx.fillRect(cx + scanHalf, scanY - 6, 4, 12);

      ctx.font = `700 ${Math.round(unit * 0.011)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`DECODE // ${Math.round(audio.leadPitchHz)}HZ`, cx - scanHalf + 6, scanY - 7);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /**
   * Arrival-inspired Circular Alien Logogram synthesized deterministically from
   * live 808 pitch, Lead synth pitch, FFT bands, and clipping chaos!
   */
  _drawAlienLogogram(ctx, cx, cy, radius, audio, palette, timeSec, unit) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 0.22 + audio.subPitchNorm * 1.4);

    // Harmonic lobes determined by 808 pitch & chaos
    const lobes = 3 + Math.round(audio.subPitchNorm * 5);
    const segs = 120;

    // Outer ink-tendril resonance ring — batched into 3 continuous paths (base ring, thick accent lobes, ink spikes) for 60fps!
    const ringPts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const bVal = audio.logBands[((i % segs) * 2) % 90];
      const mod = Math.sin(a * lobes + timeSec * 1.6) * unit * (0.014 + audio.sub * 0.022) + bVal * unit * 0.026;
      const rr = radius + mod;
      ringPts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, a, rr, bVal });
    }

    // Continuous outer halo ring
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2.5, unit * (0.004 + audio.sub * 0.008));
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      if (i === 0) ctx.moveTo(ringPts[i].x, ringPts[i].y);
      else ctx.lineTo(ringPts[i].x, ringPts[i].y);
    }
    ctx.stroke();

    // Hot calligraphic peaks batch
    ctx.strokeStyle = palette.hotHex;
    ctx.lineWidth = Math.max(3.5, unit * 0.011);
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    for (let i = 0; i < segs; i++) {
      if (ringPts[i].bVal > 0.52) {
        ctx.moveTo(ringPts[i].x, ringPts[i].y);
        ctx.lineTo(ringPts[i + 1].x, ringPts[i + 1].y);
      }
    }
    ctx.stroke();

    // Calligraphic alien ink-splatter spikes batch
    ctx.strokeStyle = palette.secondaryHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0019);
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    for (let i = 0; i < segs; i += 4) {
      const p = ringPts[i];
      if (p.bVal > 0.42 || audio.chaos > 0.45) {
        const spLen = unit * (0.014 + p.bVal * 0.044 + audio.kickPulse * 0.026);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(Math.cos(p.a) * (p.rr + spLen), Math.sin(p.a) * (p.rr + spLen));
      }
    }
    ctx.stroke();

    // Inner sacred alien sigil core reacting to Lead Pitch
    ctx.globalAlpha = 0.85;
    this._drawMiniAlienGlyph(
      ctx, 0, 0, radius * 0.42,
      Math.floor(audio.subPitchNorm * 12 + audio.leadPitchNorm * 12) % 24,
      palette.hotHex,
      Math.max(1.8, unit * 0.0026)
    );
    ctx.restore();
  }

  /**
   * Procedural Extraterrestrial Vector Glyph Drawer (24 distinct alien geometric symbols!)
   * Not Latin, not Katakana — bespoke geometric alien ideograms composed of arcs, splits, triangles & dots.
   */
  _drawMiniAlienGlyph(ctx, x, y, r, id, color, lineW) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineW;

    const kind = id % 8;
    const mod = Math.floor(id / 8); // 3 variations per base family = 24 unique glyphs

    ctx.beginPath();
    if (kind === 0) {
      // Split inverted delta with vertical antenna
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, r * 0.7); ctx.lineTo(-r * 0.85, r * 0.7); ctx.closePath();
      ctx.moveTo(0, -r); ctx.lineTo(0, r * 1.1);
    } else if (kind === 1) {
      // Alien crescent eye with cross-bar
      ctx.arc(0, 0, r * 0.85, -Math.PI * 0.8, Math.PI * 0.8);
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
    } else if (kind === 2) {
      // Forked tuning totem
      ctx.moveTo(-r * 0.65, -r); ctx.lineTo(-r * 0.65, 0); ctx.lineTo(r * 0.65, 0); ctx.lineTo(r * 0.65, -r);
      ctx.moveTo(0, 0); ctx.lineTo(0, r);
    } else if (kind === 3) {
      // Diamond portal with broken inner ring
      ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath();
    } else if (kind === 4) {
      // Parallel triple alien bars with diagonal slash
      ctx.moveTo(-r * 0.75, -r * 0.6); ctx.lineTo(r * 0.75, -r * 0.6);
      ctx.moveTo(-r * 0.75, 0); ctx.lineTo(r * 0.75, 0);
      ctx.moveTo(-r * 0.75, r * 0.6); ctx.lineTo(r * 0.75, r * 0.6);
      ctx.moveTo(-r * 0.5, r); ctx.lineTo(r * 0.5, -r);
    } else if (kind === 5) {
      // Heptapod half-halo + vertical spear
      ctx.arc(0, 0, r * 0.75, Math.PI, Math.PI * 2);
      ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r);
      ctx.moveTo(-r * 0.5, r * 0.5); ctx.lineTo(r * 0.5, r * 0.5);
    } else if (kind === 6) {
      // Hourglass Xeno-Gate
      ctx.moveTo(-r * 0.75, -r * 0.85); ctx.lineTo(r * 0.75, -r * 0.85);
      ctx.lineTo(-r * 0.75, r * 0.85); ctx.lineTo(r * 0.75, r * 0.85);
    } else {
      // Hexagonal split bracket
      ctx.moveTo(-r * 0.4, -r); ctx.lineTo(-r * 0.85, 0); ctx.lineTo(-r * 0.4, r);
      ctx.moveTo(r * 0.4, -r); ctx.lineTo(r * 0.85, 0); ctx.lineTo(r * 0.4, r);
      ctx.moveTo(-r * 0.35, 0); ctx.lineTo(r * 0.35, 0);
    }
    ctx.stroke();

    // Accent diacritic dot variations (creates 24 distinct symbols!)
    if (mod === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1.2, r * 0.2), 0, Math.PI * 2);
      ctx.fill();
    } else if (mod === 2) {
      ctx.beginPath();
      ctx.arc(-r * 0.45, -r * 0.45, Math.max(1, r * 0.16), 0, Math.PI * 2);
      ctx.arc(r * 0.45, r * 0.45, Math.max(1, r * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
