/**
 * Hyper-Detailed, Sound-Recognizable Kinetic Industrial 2D/3D Visual Engine
 * Every distinct sound in loud, clipped, sub-heavy chaotic beats drives its OWN dedicated machinery:
 * - 808 Sub Pitch & Wall -> Core geometry, sub-pitch oscillator trace, hydraulic chamber scale
 * - Kick Transients (Flux) -> Corner hydraulic rams, shockwave blast rings, heavy recoil punch
 * - Lead Synth (Tonal Pitch) -> Jagged high-voltage electric arcs, 3D wireframe polyhedron, pitch reticle
 * - Snare / Trap Clap -> Blinding white-hot mechanical shutter crosshairs, overhead strobe flares, RGB shear
 * - Hi-Hat Rolls -> 128-tick perimeter staccato ring, micro-sparks, rapid matrix chatter
 * - Clipping / Chaos -> Structural fracturing, plasma welding arcs, violent glitch tearing
 */

import { AlienModes } from './alienModes.js';
import { IndustrialExtras } from './visualizers/industrial.js';
import { XenoExtras } from './visualizers/xenoRage.js';
import { TrapDrillPack } from './visualizers/trapDrill.js';
import { TechnoRavePack } from './visualizers/technoRave.js';
import { DnbBreaksPack } from './visualizers/dnbBreaks.js';
import { AmbientLofiPack } from './visualizers/ambientLofi.js';

// Precomputed 3D Icosahedron vertices & edges for Mode 0 / Mode 3 wireframe cages
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(v => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
});

const ICO_EDGES = [];
for (let i = 0; i < ICO_VERTS.length; i++) {
  for (let j = i + 1; j < ICO_VERTS.length; j++) {
    const d = Math.hypot(
      ICO_VERTS[i][0] - ICO_VERTS[j][0],
      ICO_VERTS[i][1] - ICO_VERTS[j][1],
      ICO_VERTS[i][2] - ICO_VERTS[j][2]
    );
    if (d < 1.15) ICO_EDGES.push([i, j]);
  }
}

export class VisualModes {
  constructor() {
    this.turbineAngle = 0;
    this.outerGearAngle = 0;
    this.innerRatchetAngle = 0;
    this.gyroRot = { x: 0.45, y: 0.2, z: 0 };
    this.icoRot = { x: 0, y: 0, z: 0 };

    // Dual-class physics particle pool (360 particles: heavy molten slag + razor white-hot sparks)
    this.sparks = [];
    for (let i = 0; i < 360; i++) {
      this.sparks.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, kind: 0 });
    }

    // Expanding concentric shockwave rings (shared across modes on kick hits!)
    this.shockRings = [];
    for (let i = 0; i < 10; i++) {
      this.shockRings.push({ active: false, r: 0, maxR: 1, alpha: 0, speed: 1, width: 2, hot: false });
    }
    this.shockCooldown = 0;

    // 3D Topological Waterfall history slices (Mode 2)
    this.waterfallSlices = [];
    this.waterfallTimer = 0;
    this.waterfallCols = 56;
    this.maxSlices = 38;
    for (let i = 0; i < this.maxSlices; i++) {
      this.waterfallSlices.push(new Float32Array(this.waterfallCols));
    }

    // Mode 3 10x10 Monolith heights + laser target coordinates
    this.monolithGrid = new Float32Array(10 * 10);
    this.shockwavePhase = 99;

    // Perimeter hi-hat LED flash buffer (128 ticks)
    this.hatTicks = new Float32Array(128);
    this.hatCursor = 0;

    // Extraterrestrial & Multi-Genre Visualizer Packs (36 Visualizers Total!)
    this.alien = new AlienModes();
    this.industrialExtras = new IndustrialExtras();
    this.xenoExtras = new XenoExtras();
    this.trapDrill = new TrapDrillPack();
    this.technoRave = new TechnoRavePack();
    this.dnbBreaks = new DnbBreaksPack();
    this.ambientLofi = new AmbientLofiPack();
  }

  _dispatchViz(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt) {
    if (vizId === 'ind_ferro') {
      this._renderFerroReactor(ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId === 'ind_turbine') {
      this._renderTurbineForge(ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId === 'ind_sonar') {
      this._renderSonarTerrain(ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId === 'ind_monolith') {
      this._renderMonolithCrush(ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId === 'ind_press' || vizId === 'ind_bunker') {
      this.industrialExtras.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId === 'xeno_tesseract' || vizId === 'xeno_mycelium' || vizId === 'xeno_attractor' || vizId === 'xeno_cortex') {
      const mMap = { xeno_tesseract: 4, xeno_mycelium: 5, xeno_attractor: 6, xeno_cortex: 7 };
      this.alien.render(ctx, w, h, cx, cy, scaleUnit, audio, palette, mMap[vizId], params, timeSec, safeDt, chaosAmt, {
        drawElectricArc: this._drawElectricArc.bind(this),
        drawSoundSignatureDock: this._drawSoundSignatureDock.bind(this)
      });
    } else if (vizId === 'xeno_prism' || vizId === 'xeno_eclipse') {
      this.xenoExtras.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId.startsWith('trap_')) {
      this.trapDrill.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId.startsWith('rave_')) {
      this.technoRave.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId.startsWith('dnb_')) {
      this.dnbBreaks.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    } else if (vizId.startsWith('amb_')) {
      this.ambientLofi.render(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt);
    } else {
      this._renderFerroReactor(ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
    }
  }

  render(ctx, w, h, audio, palette, vizId, params, timeSec, dt, mixer = null, mediaBackdrop = null) {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.05);
    const speed = params.speed;
    const scaleUnit = Math.min(w, h);
    const chaosAmt = audio.chaos * params.chaosDrive;

    // Spawn shockwave rings on kick transients & sub pitch jumps
    this.shockCooldown = Math.max(0, this.shockCooldown - safeDt);
    if ((audio.kickPulse > 0.62 || audio.subDelta > 0.7) && this.shockCooldown <= 0) {
      this.shockCooldown = 0.14;
      this.shockwavePhase = 0;
      const ring = this.shockRings.find(r => !r.active);
      if (ring) {
        ring.active = true;
        ring.r = scaleUnit * 0.14;
        ring.maxR = scaleUnit * (0.56 + audio.kickPulse * 0.18);
        ring.alpha = 0.95;
        ring.speed = scaleUnit * (0.95 + chaosAmt * 0.6) * speed;
        ring.width = Math.max(2, scaleUnit * (0.004 + audio.kickPulse * 0.004));
        ring.hot = audio.kickPulse > 0.78;
      }
    }
    this.shockwavePhase += safeDt * (2.8 + audio.lowMid * 1.4 + chaosAmt) * speed;

    // Update perimeter hi-hat staccato ticks
    for (let i = 0; i < 128; i++) {
      this.hatTicks[i] *= Math.pow(0.015, safeDt);
    }
    if (audio.hatPulse > 0.25) {
      const bursts = Math.floor(3 + audio.hatPulse * 12 + audio.hatDensity * 8);
      for (let b = 0; b < bursts; b++) {
        const idx = (this.hatCursor + Math.floor(Math.random() * 128)) % 128;
        this.hatTicks[idx] = Math.min(1, audio.hatPulse * (0.7 + Math.random() * 0.5));
      }
      this.hatCursor = (this.hatCursor + 7) % 128;
    }

    // Camera impact transform: heavy hydraulic zoom + snare rotational jolt + chaos shake
    const shakeAmt = params.shake * (audio.kickPulse * 16 + audio.snarePulse * 10 + chaosAmt * 5) * (scaleUnit / 1080);
    const sx = (Math.sin(timeSec * 79.3) * 0.55 + (Math.random() - 0.5) * 0.9) * shakeAmt;
    const sy = (Math.cos(timeSec * 61.7) * 0.55 + (Math.random() - 0.5) * 0.9) * shakeAmt;
    const zoom = 1 + audio.recoil * 0.036 * params.recoil;
    const tilt = (audio.snapRecoil * 0.014 * (Math.sin(timeSec * 41) >= 0 ? 1 : -1)) * params.shake;

    const isTall = h / w > 1.4;
    const cx = w * 0.5;
    const cy = isTall ? h * 0.39 : h * 0.45;

    ctx.save();
    ctx.translate(cx + sx, cy + sy);
    ctx.rotate(tilt);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);

    // Primary Rig (Layer A)
    this._dispatchViz(vizId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);

    // Optional Dual-Rig DNA Mixer (Layer B Overlay!)
    if (mixer && mixer.layerBId && mixer.layerBId !== 'none' && mixer.layerBId !== vizId && mixer.layerBOpacity > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = mixer.layerBBlend || 'screen';
      ctx.globalAlpha = mixer.layerBOpacity;
      this._dispatchViz(mixer.layerBId, ctx, w, h, cx, cy, scaleUnit, audio, palette, params, timeSec, safeDt, chaosAmt);
      ctx.restore();
    }

    // Optional 3D Floating Cover-Art / Video Monolith Slab
    if (mediaBackdrop && mediaBackdrop.mode === 'slab3d') {
      mediaBackdrop.renderSlab3D(ctx, w, h, audio, palette, params, timeSec, safeDt);
    }

    ctx.restore();

    // Post-layer chaotic glitch tearing + true RGB shift + snare shutter flash
    const glitchPower = params.glitch * (audio.kickPulse * 0.55 + audio.snarePulse * 0.95 + chaosAmt * 0.65);
    if (glitchPower > 0.22) {
      this._renderChaoticGlitch(ctx, w, h, audio, palette, params, glitchPower);
    }
  }

  // =====================================================================
  // MODE 0: FERRO // REACTOR (Hyper-Detailed Magnetic Core + 3D Ico + Electric Arcs)
  // =====================================================================
  _renderFerroReactor(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    const rCore = unit * (0.195 + audio.sub * 0.028 + audio.recoil * 0.026 * params.recoil);

    // Update 3D rotations (accelerates sharply on lead melodies & chaos!)
    this.gyroRot.x += dt * (0.48 + audio.lowMid * 1.5 + audio.kickPulse * 2.2) * speed;
    this.gyroRot.y += dt * (0.68 + audio.highMid * 1.6 + audio.leadPresence * 1.8) * speed;
    this.gyroRot.z += dt * (0.28 - audio.subPitchNorm * 0.9) * speed;

    this.icoRot.x -= dt * (0.75 + audio.leadPresence * 2.4 + chaosAmt * 1.4) * speed;
    this.icoRot.y += dt * (0.95 + audio.subPitchNorm * 1.8) * speed;
    this.icoRot.z += dt * (0.45 + audio.snarePulse * 3.0) * speed;

    ctx.save();
    ctx.translate(cx, cy);

    // 1) Expanding Concentric Kick Shockwave Fracture Rings
    for (const ring of this.shockRings) {
      if (!ring.active) continue;
      ring.r += ring.speed * dt;
      ring.alpha = Math.max(0, 1 - ring.r / ring.maxR);
      if (ring.alpha <= 0.02) { ring.active = false; continue; }

      ctx.strokeStyle = ring.hot ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = ring.alpha * 0.72;
      ctx.lineWidth = ring.width * ring.alpha;
      ctx.setLineDash(ring.hot ? [] : [unit * 0.02, unit * 0.012]);
      ctx.beginPath();
      ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // 2) Outer Precision 128-Tick Hi-Hat Staccato Compass Ring
    const outerR = unit * 0.395;
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0014);
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2 + timeSec * 0.04 * speed;
      const major = i % 16 === 0;
      const hatVal = this.hatTicks[i];
      const cos = Math.cos(a), sin = Math.sin(a);
      const r0 = outerR - (major ? unit * 0.014 : 0);
      const r1 = outerR + (major ? unit * 0.020 : unit * 0.007) + hatVal * unit * 0.026;

      ctx.strokeStyle = hatVal > 0.35 ? palette.hotHex : (major ? palette.secondaryHex : palette.dimHex);
      ctx.globalAlpha = major ? 0.85 : (0.35 + hatVal * 0.65);
      ctx.lineWidth = hatVal > 0.4 ? unit * 0.0028 : (major ? unit * 0.0022 : unit * 0.0011);
      ctx.beginPath();
      ctx.moveTo(cos * r0, sin * r0);
      ctx.lineTo(cos * r1, sin * r1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 3) Armored Stress Arcs (react to 808 Sub Pitch & Clipping Chaos)
    const arcR = unit * 0.362;
    const subSpan = 0.25 + audio.sub * 0.55;
    const subAngleOff = audio.subPitchNorm * Math.PI * 1.5 + timeSec * 0.25;
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = unit * 0.0045;
    for (let k = 0; k < 4; k++) {
      const a0 = subAngleOff + k * (Math.PI * 0.5);
      ctx.globalAlpha = 0.35 + audio.sub * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, a0, a0 + subSpan);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4) 96-Band Dual-Layer Radial Hydraulic Piston & High-Contrast Needle Spectrum
    const bands = audio.logBands;
    const contrast = audio.logBandsContrast;
    const peaks = audio.peakHolds;
    const nBars = 96;
    const barBaseR = rCore * 1.04;
    const barMaxLen = unit * 0.142;

    for (let i = 0; i < nBars; i++) {
      // Mirrored high-res spectrum with low-end at bottom/top and shimmering highs on flanks
      const half = i < 48 ? i * 2 : (95 - i) * 2;
      const bIdx = Math.min(95, half);
      const val = bands[bIdx];
      const delta = contrast[bIdx];
      const pk = peaks[bIdx];

      const ang = (i / nBars) * Math.PI * 2 - Math.PI / 2;
      const cos = Math.cos(ang), sin = Math.sin(ang);

      const len = val * barMaxLen + delta * unit * 0.025 + unit * 0.005;
      const rEnd = barBaseR + len;

      // Primary piston bar
      ctx.strokeStyle = delta > 0.45 ? palette.hotHex : (val > 0.55 ? palette.accentHex : palette.secondaryHex);
      ctx.lineWidth = i % 2 === 0 ? Math.max(2, unit * 0.0036) : Math.max(1.2, unit * 0.0018);
      ctx.globalAlpha = 0.35 + val * 0.65;
      ctx.beginPath();
      ctx.moveTo(cos * barBaseR, sin * barBaseR);
      ctx.lineTo(cos * rEnd, sin * rEnd);
      ctx.stroke();

      // Floating peak-hold mechanical bracket every 2nd bar
      if (i % 2 === 0) {
        const rPeak = barBaseR + pk * barMaxLen + unit * 0.011;
        const tx = -sin * unit * 0.0038;
        const ty = cos * unit * 0.0038;
        ctx.strokeStyle = palette.accentHex;
        ctx.lineWidth = Math.max(1.3, unit * 0.0017);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(cos * rPeak - tx, sin * rPeak - ty);
        ctx.lineTo(cos * rPeak + tx, sin * rPeak + ty);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 5) 3D Projected Wireframe Containment Polyhedron (Reacts sharply to Lead Synth Pitch & Chaos!)
    const icoScale = unit * (0.245 + audio.leadPresence * 0.048 + audio.recoil * 0.024 * params.recoil);
    const projIco = this._project3DPoints(ICO_VERTS, icoScale, this.icoRot.x, this.icoRot.y, this.icoRot.z, unit * 1.45, audio.leadPulse * 0.16);
    ctx.strokeStyle = audio.leadPresence > 0.35 ? palette.hotHex : palette.secondaryHex;
    ctx.lineWidth = Math.max(1.1, unit * (0.0013 + audio.leadPresence * 0.0014));
    ctx.globalAlpha = 0.25 + audio.leadPresence * 0.62 + chaosAmt * 0.25;
    ctx.beginPath();
    for (const [a, b] of ICO_EDGES) {
      ctx.moveTo(projIco[a].x, projIco[a].y);
      ctx.lineTo(projIco[b].x, projIco[b].y);
    }
    ctx.stroke();

    // Crosshairs on front-facing polyhedron vertices
    ctx.globalAlpha = 0.75;
    for (let i = 0; i < projIco.length; i += 2) {
      const pt = projIco[i];
      if (pt.z < 0.2) {
        const cs = unit * 0.006 * pt.p;
        ctx.strokeStyle = palette.accentHex;
        ctx.beginPath();
        ctx.moveTo(pt.x - cs, pt.y); ctx.lineTo(pt.x + cs, pt.y);
        ctx.moveTo(pt.x, pt.y - cs); ctx.lineTo(pt.x, pt.y + cs);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 6) 3 Nested 3D Gyroscopic Steel Containment Rings + High-Voltage Lead/Snare Lightning Arcs!
    if (params.bloom > 0.12) {
      ctx.shadowColor = palette.glowHex;
      ctx.shadowBlur = unit * 0.02 * params.bloom;
    }

    const rGyro1 = unit * (0.312 + audio.recoil * 0.028 * params.recoil);
    const rGyro2 = unit * (0.274 + audio.kickPulse * 0.024 * params.recoil);
    const rGyro3 = unit * (0.344 + audio.sub * 0.018);

    const nodes1 = this._draw3DRing(ctx, rGyro1, this.gyroRot.x, this.gyroRot.y, this.gyroRot.z, palette.accentHex, unit * 0.0032, unit, 72, true, palette.hotHex);
    const nodes2 = this._draw3DRing(ctx, rGyro2, -this.gyroRot.y * 0.85 + 1.1, this.gyroRot.x * 1.25, -this.gyroRot.z, palette.secondaryHex, unit * 0.0022, unit, 64, true, palette.accentHex);
    this._draw3DRing(ctx, rGyro3, 1.2 + audio.subPitchNorm * 0.5, this.gyroRot.z * 0.9, this.gyroRot.y * 0.45, palette.dimHex, unit * 0.0016, unit, 56, false, palette.secondaryHex);

    // High-Voltage Jagged Electric Lightning Arcs firing between gyro nodes on Lead Synth / Snare / Chaos!
    const arcChance = audio.leadPresence * 0.9 + audio.snarePulse * 0.85 + chaosAmt * 0.55;
    if (arcChance > 0.28 && nodes1.length >= 4 && nodes2.length >= 4) {
      const numArcs = Math.min(4, Math.floor(1 + arcChance * 2.4));
      for (let k = 0; k < numArcs; k++) {
        const pA = nodes1[(k + Math.floor(timeSec * 12)) % nodes1.length];
        const pB = nodes2[(k * 2 + Math.floor(timeSec * 16)) % nodes2.length];
        this._drawElectricArc(ctx, pA.x, pA.y, pB.x, pB.y, unit * (0.022 + chaosAmt * 0.024), 4, palette.accentHex, palette.hotHex, unit);
      }
    }
    ctx.shadowBlur = 0;

    // 7) Snare / Clap Mechanical Shutter Flash Crosshairs
    if (audio.snarePulse > 0.15) {
      const shR = unit * (0.42 - audio.snarePulse * 0.07);
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = audio.snarePulse * 0.85;
      ctx.lineWidth = Math.max(1.8, unit * 0.0028);
      for (let k = 0; k < 4; k++) {
        const a = k * (Math.PI * 0.5) + Math.PI * 0.25;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * shR, Math.sin(a) * shR);
        ctx.lineTo(Math.cos(a) * (shR + unit * 0.055), Math.sin(a) * (shR + unit * 0.055));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 8) 3 Dynamic Sound-Recognition Orbital Callouts attached to 3D gyro nodes
    const callouts = [
      { pt: nodes1[0], label: `808 // ${Math.round(audio.subPitchHz)} HZ`, hot: audio.sub > 0.5 },
      { pt: nodes2[1], label: `LEAD // ${audio.leadPresence > 0.18 ? Math.round(audio.leadPitchHz) + ' HZ' : 'SCAN'}`, hot: audio.leadPresence > 0.35 },
      { pt: nodes1[2], label: `CLIP // ${Math.round(audio.chaos * 100)}%`, hot: audio.chaos > 0.5 }
    ];
    for (const c of callouts) {
      if (!c.pt) continue;
      const side = c.pt.x >= 0 ? 1 : -1;
      const lx = c.pt.x + side * unit * 0.052;
      const ly = c.pt.y + (c.pt.y >= 0 ? unit * 0.036 : -unit * 0.036);
      ctx.strokeStyle = c.hot ? palette.accentHex : palette.dimHex;
      ctx.lineWidth = Math.max(1, unit * 0.0013);
      ctx.beginPath();
      ctx.moveTo(c.pt.x, c.pt.y);
      ctx.lineTo(lx, ly);
      ctx.lineTo(lx + side * unit * 0.058, ly);
      ctx.stroke();

      ctx.fillStyle = c.hot ? palette.hotHex : palette.secondaryHex;
      ctx.font = `700 ${Math.round(unit * 0.0112)}px "JetBrains Mono", monospace`;
      ctx.textAlign = side > 0 ? 'left' : 'right';
      ctx.fillText(c.label, lx + side * 4, ly - 5);
    }

    ctx.restore();

    // 9) Live 3-Panel Sound-Signature Telemetry Dock (XY Phase + Clipped 808 Sub Wave + Lead Pitch Contour!)
    this._drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =====================================================================
  // MODE 1: TURBINE // FORGE (Hydraulic Corner Rams + Triple Gear Train + 360 Dual-Class Sparks)
  // =====================================================================
  _renderTurbineForge(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    const rpmBoost = 1 + audio.sub * 2.4 + audio.kickPulse * 4.5 + audio.lowMid * 1.6 + chaosAmt * 2.2;
    this.turbineAngle += dt * 1.55 * rpmBoost * speed;
    this.outerGearAngle -= dt * 0.58 * rpmBoost * speed;
    this.innerRatchetAngle += dt * 2.6 * (1 + audio.hatDensity * 3.0) * speed;

    const rOuter = unit * (0.345 + audio.recoil * 0.022 * params.recoil);
    const rMid = unit * (0.242 + audio.sub * 0.016);
    const rHub = unit * (0.092 + audio.kickPulse * 0.022 * params.recoil);

    // Emit dual-class physics particles:
    // Class 0 = Heavy glowing molten slag chunks on KICK
    if (audio.kickPulse > 0.55) {
      this._spawnSparks(cx, cy, rMid * 0.9, 14, unit, 0, audio.energy);
    }
    // Class 1 = Ultra-fast white-hot razor sparks on SNARE / CLAP / HI-HAT / LEAD
    const fastSparks =
      (audio.snarePulse > 0.45 ? 24 : 0) +
      (audio.hatPulse > 0.35 ? 10 : 0) +
      (audio.leadPulse > 0.45 ? 10 : 0);
    if (fastSparks > 0) {
      this._spawnSparks(cx, cy, rOuter * 0.92, fastSparks, unit, 1, audio.energy + chaosAmt);
    }

    // 1) 4 Heavy Diagonal Hydraulic Piston Rams slamming inward on every Kick Transient!
    const ramAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    const ramStroke = (audio.kickPulse * 0.068 + audio.recoil * 0.042 * params.recoil) * unit;
    for (let i = 0; i < 4; i++) {
      const a = ramAngles[i];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);

      const baseDist = unit * 0.465;
      const headDist = unit * 0.365 - ramStroke;
      const cylW = unit * 0.044;
      const rodW = unit * 0.018;

      // Outer armored housing cylinder
      ctx.fillStyle = '#111419';
      ctx.strokeStyle = palette.secondaryHex;
      ctx.lineWidth = Math.max(1.5, unit * 0.002);
      ctx.fillRect(baseDist - unit * 0.06, -cylW * 0.5, unit * 0.12, cylW);
      ctx.strokeRect(baseDist - unit * 0.06, -cylW * 0.5, unit * 0.12, cylW);

      // Glowing internal pressure conduit
      ctx.fillStyle = audio.kickPulse > 0.45 ? palette.hotHex : palette.accentHex;
      ctx.fillRect(headDist, -rodW * 0.5, baseDist - headDist - unit * 0.04, rodW);

      // Steel impact ram anvil head
      ctx.fillStyle = '#252a33';
      ctx.strokeStyle = audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex;
      ctx.fillRect(headDist - unit * 0.016, -cylW * 0.42, unit * 0.022, cylW * 0.84);
      ctx.strokeRect(headDist - unit * 0.016, -cylW * 0.42, unit * 0.022, cylW * 0.84);

      ctx.restore();
    }

    // 2) 4 Satellite Meshed Pinion Gears with spoked cutouts
    const satDist = rOuter * 1.07;
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI * 0.5);
      const sx = cx + Math.cos(a) * satDist;
      const sy = cy + Math.sin(a) * satDist;
      this._drawGear(ctx, sx, sy, unit * 0.068, 14, this.outerGearAngle * -2.6 + i, 'rgba(14,16,20,0.85)', palette.secondaryHex, unit * 0.0018, true, palette.accentHex);
    }

    // 3) Outer 60-Tooth Forged Steel Ring Gear
    this._drawGear(ctx, cx, cy, rOuter, 60, this.outerGearAngle, 'rgba(15, 17, 22, 0.78)', palette.secondaryHex, unit * 0.0024, false, palette.accentHex);

    // 4) 96-Segment Radial Pressure Array inside outer ring
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 64; i++) {
      const val = audio.logBands[Math.floor((i / 64) * 80)];
      const delta = audio.logBandsContrast[Math.floor((i / 64) * 80)];
      const a0 = (i / 64) * Math.PI * 2;
      const a1 = ((i + 0.72) / 64) * Math.PI * 2;
      const r0 = rOuter * 0.74;
      const r1 = r0 + val * unit * 0.072;

      ctx.strokeStyle = delta > 0.45 ? palette.hotHex : (val > 0.55 ? palette.accentHex : palette.dimHex);
      ctx.lineWidth = unit * 0.0058;
      ctx.beginPath();
      ctx.arc(0, 0, r1, a0, a1);
      ctx.stroke();
    }

    // 5) 16-Blade Counter-Rotating Beveled Jet Turbine Rotor
    ctx.save();
    ctx.rotate(this.turbineAngle);
    const bladeCount = 16;
    for (let i = 0; i < bladeCount; i++) {
      const a = (i / bladeCount) * Math.PI * 2;
      const bVal = audio.logBands[(i * 5) % 88];
      ctx.save();
      ctx.rotate(a);

      const grad = ctx.createLinearGradient(rHub, -unit * 0.025, rMid, unit * 0.032);
      grad.addColorStop(0, '#101318');
      grad.addColorStop(0.5, '#2b313d');
      grad.addColorStop(1, bVal > 0.52 ? palette.accentHex : palette.secondaryHex);

      ctx.fillStyle = grad;
      ctx.strokeStyle = bVal > 0.65 ? palette.hotHex : palette.secondaryHex;
      ctx.lineWidth = unit * 0.0016;

      ctx.beginPath();
      ctx.moveTo(rHub * 0.92, -unit * 0.009);
      ctx.lineTo(rMid * (0.93 + bVal * 0.13), -unit * 0.032);
      ctx.lineTo(rMid * (0.98 + bVal * 0.13), unit * 0.012);
      ctx.lineTo(rHub * 0.92, unit * 0.013);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing heat vent slot along blade spine
      ctx.strokeStyle = palette.accentHex;
      ctx.globalAlpha = 0.4 + bVal * 0.6;
      ctx.beginPath();
      ctx.moveTo(rHub * 1.15, 0);
      ctx.lineTo(rMid * 0.84, -unit * 0.008);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.restore();
    }
    ctx.restore();

    // 6) Inner High-Speed Hi-Hat Ratchet Gear
    this._drawGear(ctx, 0, 0, rHub * 1.32, 24, this.innerRatchetAngle, 'rgba(10,12,15,0.6)', palette.accentHex, unit * 0.0016, false, palette.hotHex);

    // 7) High-Voltage Welding Arcs jumping across turbine blades on Lead Synth / Chaos!
    if (audio.leadPresence > 0.22 || audio.snarePulse > 0.45) {
      const arcCount = Math.min(4, 1 + Math.floor((audio.leadPresence + audio.snarePulse) * 2));
      for (let k = 0; k < arcCount; k++) {
        const a1 = Math.random() * Math.PI * 2;
        const a2 = a1 + (0.4 + Math.random() * 1.1);
        this._drawElectricArc(
          ctx,
          Math.cos(a1) * rMid, Math.sin(a1) * rMid,
          Math.cos(a2) * rOuter * 0.95, Math.sin(a2) * rOuter * 0.95,
          unit * 0.025, 4, palette.accentHex, palette.hotHex, unit
        );
      }
    }

    // 8) Central Molten Furnace Hub + 808 Pitch Reticle
    if (params.bloom > 0.1) {
      ctx.shadowColor = palette.glowHex;
      ctx.shadowBlur = unit * 0.032 * params.bloom * (0.6 + audio.kickPulse);
    }
    ctx.fillStyle = '#090b0f';
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = unit * 0.0042;
    ctx.beginPath();
    ctx.arc(0, 0, rHub, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Molten aperture iris tracks sub pressure + pitch angle
    const irisR = rHub * (0.32 + audio.sub * 0.36 + audio.kickPulse * 0.24);
    ctx.fillStyle = audio.kickPulse > 0.58 ? palette.hotHex : palette.accentHex;
    ctx.beginPath();
    ctx.arc(0, 0, irisR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 8 hex rivets around hub collar
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - this.turbineAngle * 0.5;
      ctx.fillStyle = palette.secondaryHex;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rHub * 0.74, Math.sin(a) * rHub * 0.74, unit * 0.0045, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 9) Step & Render 360 Dual-Class Molten Slag & Spark Particles
    ctx.save();
    ctx.lineCap = 'round';
    for (const sp of this.sparks) {
      if (!sp.active) continue;
      const px = sp.x, py = sp.y;
      sp.vy += unit * (sp.kind === 0 ? 1.15 : 0.72) * dt;
      sp.vx *= Math.pow(sp.kind === 0 ? 0.55 : 0.36, dt);
      sp.vy *= Math.pow(sp.kind === 0 ? 0.65 : 0.46, dt);
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life += dt;

      if (sp.life >= sp.maxLife || sp.y > h + 40) {
        sp.active = false;
        continue;
      }

      const t = 1 - sp.life / sp.maxLife;
      ctx.strokeStyle = sp.kind === 1 || t > 0.62 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = t;
      ctx.lineWidth = sp.size * (0.45 + t * 0.85);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
    }
    ctx.restore();

    // 10) Dual Side Vertical Pressure Gauges (SUB PSI + CLIP KV) on tall formats
    if (h / w > 1.4) {
      this._drawVerticalGauge(ctx, w * 0.072, h * 0.24, unit * 0.018, h * 0.28, audio.sub, audio.subPitchNorm, '808', palette, unit);
      this._drawVerticalGauge(ctx, w * 0.905, h * 0.24, unit * 0.018, h * 0.28, audio.chaos, audio.leadPresence, 'KV', palette, unit);
    }

    // 11) Bottom Sound-Signature Dock
    this._drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  _spawnSparks(cx, cy, radius, count, unit, kind, energyBoost) {
    let spawned = 0;
    for (const sp of this.sparks) {
      if (sp.active) continue;
      const ang = Math.random() * Math.PI * 2;
      const rad = radius * (0.82 + Math.random() * 0.26);
      const tangent = ang + Math.PI * 0.5;
      const speedMul = kind === 1 ? 1.35 : 0.85;
      const vel = (unit * 0.34 + Math.random() * unit * 0.82) * speedMul * (0.7 + energyBoost * 0.65);

      sp.active = true;
      sp.kind = kind;
      sp.x = cx + Math.cos(ang) * rad;
      sp.y = cy + Math.sin(ang) * rad;
      sp.vx = Math.cos(tangent) * vel + Math.cos(ang) * vel * 0.5;
      sp.vy = Math.sin(tangent) * vel + Math.sin(ang) * vel * 0.5;
      sp.life = 0;
      sp.maxLife = kind === 0 ? (0.45 + Math.random() * 0.55) : (0.24 + Math.random() * 0.36);
      sp.size = Math.max(1.5, unit * (kind === 0 ? 0.0042 : 0.0022));
      spawned++;
      if (spawned >= count) break;
    }
  }

  _drawGear(ctx, x, y, radius, teeth, angle, fill, stroke, lineW, withSpokes, accent) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const innerR = radius * 0.88;
    const toothDepth = radius * 0.082;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.18;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.66;
      const rOut = radius + toothDepth;
      if (i === 0) ctx.moveTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      else ctx.lineTo(Math.cos(a0) * radius, Math.sin(a0) * radius);
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
      ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.globalAlpha = 0.48;
    ctx.stroke();

    if (withSpokes) {
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = accent;
      for (let s = 0; s < 4; s++) {
        const sa = (s / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sa) * innerR, Math.sin(sa) * innerR);
        ctx.stroke();
      }
      ctx.fillStyle = stroke;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawVerticalGauge(ctx, x, y, gw, gh, val, marker, label, palette, unit) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 12, 0.72)';
    ctx.fillRect(x, y, gw, gh);
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, gw, gh);

    const segs = 22;
    const segH = (gh - 6) / segs;
    const activeSegs = Math.round(val * segs);
    for (let i = 0; i < segs; i++) {
      const sy = y + gh - 3 - (i + 1) * segH;
      const lit = i < activeSegs;
      ctx.fillStyle = lit ? (i > segs * 0.75 ? palette.hotHex : palette.accentHex) : 'rgba(255,255,255,0.07)';
      ctx.fillRect(x + 2, sy + 1, gw - 4, Math.max(1.5, segH - 2));
    }

    // Moving pitch/lead notch cursor
    const my = y + gh - marker * gh;
    ctx.fillStyle = palette.hotHex;
    ctx.fillRect(x - 3, my - 1.5, gw + 6, 3);

    ctx.fillStyle = palette.secondaryHex;
    ctx.font = `700 ${Math.round(unit * 0.01)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + gw * 0.5, y - 6);
    ctx.restore();
  }

  // =====================================================================
  // MODE 2: SONAR // TERRAIN (3D Topological Wireframe Mesh + Auto-Locking Peak Reticle + Dual Scope)
  // =====================================================================
  _renderSonarTerrain(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    // Push high-resolution slice into 3D waterfall at ~36 Hz
    this.waterfallTimer += dt * params.speed;
    if (this.waterfallTimer >= 0.028) {
      this.waterfallTimer = 0;
      const recycled = this.waterfallSlices.pop();
      for (let c = 0; c < this.waterfallCols; c++) {
        // Left-to-right log frequency layout with subtle stereo mirror weight so bass & screeching highs are BOTH distinct!
        const u = c / (this.waterfallCols - 1);
        const bandIdx = Math.min(95, Math.floor(u * 92));
        const val = audio.logBands[bandIdx] * 0.78 + audio.logBandsContrast[bandIdx] * 0.36;
        // Inject sharp kick surge in bass columns & lead spike at leadPitch column!
        const subBoost = u < 0.25 ? audio.kickPulse * 0.28 : 0;
        const leadDist = Math.abs(u - (0.38 + audio.leadPitchNorm * 0.45));
        const leadSpike = Math.exp(-leadDist * leadDist * 140) * audio.leadPresence * 0.42;
        recycled[c] = Math.min(1.25, val + subBoost + leadSpike);
      }
      this.waterfallSlices.unshift(recycled);
    }

    const isTall = h / w > 1.4;

    // 1) Top High-Voltage Dual-Trace Clipped Waveform + 808 Sub Overlay + 6-Stem Trigger Strip
    const scopeX = w * 0.078;
    const scopeW = w * 0.844;
    const scopeY = isTall ? h * 0.158 : h * 0.135;
    const scopeH = isTall ? h * 0.138 : h * 0.175;
    this._drawTripleDiagnosticScope(ctx, scopeX, scopeY, scopeW, scopeH, audio, palette, params, unit);

    // 2) 3D Perspective Topological Wireframe Waterfall (Transverse ridges + Longitudinal mesh lines!)
    const terrainTopY = isTall ? h * 0.335 : h * 0.35;
    const terrainBotY = isTall ? h * 0.655 : h * 0.72;
    const baseWidthTop = w * 0.44;
    const baseWidthBot = w * 0.94;
    const maxRidgeH = unit * (0.20 + audio.recoil * 0.045 * params.recoil);

    // Precompute screen coordinates for all slices so we can draw longitudinal 3D wireframe struts!
    const gridX = [];
    const gridY = [];
    for (let s = 0; s < this.maxSlices; s++) {
      const depth = 1 - s / (this.maxSlices - 1);
      const persp = Math.pow(depth, 1.45);
      const yBase = terrainTopY + persp * (terrainBotY - terrainTopY);
      const rowW = baseWidthTop + persp * (baseWidthBot - baseWidthTop);
      const xStart = cx - rowW * 0.5;
      const slice = this.waterfallSlices[s];

      const xs = new Float32Array(this.waterfallCols);
      const ys = new Float32Array(this.waterfallCols);
      for (let c = 0; c < this.waterfallCols; c++) {
        const u = c / (this.waterfallCols - 1);
        xs[c] = xStart + u * rowW;
        ys[c] = yBase - slice[c] * maxRidgeH * (0.36 + persp * 0.78);
      }
      gridX.push(xs);
      gridY.push(ys);
    }

    ctx.save();
    let frontPeakX = cx, frontPeakY = terrainBotY, frontPeakCol = 0, frontPeakVal = 0;

    // Back-to-front painter's algorithm with occluding dark valleys + longitudinal CAD grid struts
    for (let s = this.maxSlices - 1; s >= 0; s--) {
      const depth = 1 - s / (this.maxSlices - 1);
      const persp = Math.pow(depth, 1.45);
      const xs = gridX[s];
      const ys = gridY[s];
      const slice = this.waterfallSlices[s];

      // Occluding dark mountain silhouette
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0] + unit * 0.07);
      let rowMax = 0;
      for (let c = 0; c < this.waterfallCols; c++) {
        ctx.lineTo(xs[c], ys[c]);
        if (slice[c] > rowMax) rowMax = slice[c];
        if (s === 0 && slice[c] > frontPeakVal) {
          frontPeakVal = slice[c];
          frontPeakX = xs[c];
          frontPeakY = ys[c];
          frontPeakCol = c;
        }
      }
      ctx.lineTo(xs[this.waterfallCols - 1], ys[this.waterfallCols - 1] + unit * 0.07);
      ctx.closePath();
      ctx.fillStyle = palette.bgHex;
      ctx.globalAlpha = 0.86;
      ctx.fill();

      // Longitudinal 3D mesh lines connecting to slice s+1 (every 4th column for crisp topological grid!)
      if (s < this.maxSlices - 1) {
        const nxs = gridX[s + 1];
        const nys = gridY[s + 1];
        ctx.strokeStyle = palette.accentHex;
        ctx.globalAlpha = (0.06 + persp * 0.24);
        ctx.lineWidth = Math.max(0.8, unit * 0.001);
        ctx.beginPath();
        for (let c = 0; c < this.waterfallCols; c += 4) {
          ctx.moveTo(xs[c], ys[c]);
          ctx.lineTo(nxs[c], nys[c]);
        }
        ctx.stroke();
      }

      // Main glowing transverse frequency ridge
      ctx.beginPath();
      for (let c = 0; c < this.waterfallCols; c++) {
        if (c === 0) ctx.moveTo(xs[c], ys[c]);
        else ctx.lineTo(xs[c], ys[c]);
      }

      const isFront = s < 3;
      ctx.strokeStyle = isFront ? palette.hotHex : (rowMax > 0.62 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.18 + persp * 0.82;
      ctx.lineWidth = Math.max(1.1, unit * (0.0012 + persp * 0.0028));
      if (isFront && params.bloom > 0.12) {
        ctx.shadowColor = palette.glowHex;
        ctx.shadowBlur = unit * 0.018 * params.bloom;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    // 3) Live Auto-Locking Tactical Target Reticle chasing the loudest active frequency spike!
    if (frontPeakVal > 0.22) {
      const box = unit * (0.026 + audio.leadPulse * 0.01);
      ctx.strokeStyle = palette.hotHex;
      ctx.lineWidth = Math.max(1.5, unit * 0.0022);
      // 4 tactical corner ticks around peak
      const tick = box * 0.45;
      const drawC = (bx, by, sx, sy) => {
        ctx.beginPath();
        ctx.moveTo(bx + sx * tick, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + sy * tick);
        ctx.stroke();
      };
      drawC(frontPeakX - box, frontPeakY - box, 1, 1);
      drawC(frontPeakX + box, frontPeakY - box, -1, 1);
      drawC(frontPeakX - box, frontPeakY + box, 1, -1);
      drawC(frontPeakX + box, frontPeakY + box, -1, -1);

      // Vertical drop laser to terrain baseline
      ctx.strokeStyle = palette.accentHex;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(frontPeakX, frontPeakY + box);
      ctx.lineTo(frontPeakX, terrainBotY);
      ctx.stroke();
      ctx.setLineDash([]);

      const freqEst = Math.round(28 * Math.pow(16000 / 28, frontPeakCol / (this.waterfallCols - 1)));
      ctx.fillStyle = palette.hotHex;
      ctx.font = `700 ${Math.round(unit * 0.0115)}px "JetBrains Mono", monospace`;
      ctx.textAlign = frontPeakX > cx ? 'right' : 'left';
      ctx.fillText(`LOCK // ${freqEst} HZ`, frontPeakX + (frontPeakX > cx ? -box - 6 : box + 6), frontPeakY - box + 8);
    }

    ctx.restore();
  }

  // =====================================================================
  // MODE 3: MONOLITH // CRUSH (10x10 Isometric Brutalist Matrix + Overhead Strobe Truss + Pitch Lasers)
  // =====================================================================
  _renderMonolithCrush(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const N = 10;
    const half = (N - 1) / 2;
    const tileW = unit * 0.044;
    const tileH = tileW * 0.52;
    const maxPillarH = unit * (0.265 + audio.recoil * 0.048 * params.recoil);
    const originY = cy + unit * 0.01;

    // 1) Overhead 3D Structural Industrial Strobe Light Truss!
    const isTall = h / w > 1.4;
    const trussY = isTall ? h * 0.178 : h * 0.13;
    const trussW = w * 0.78;
    const trussX = (w - trussW) * 0.5;
    const trussH = unit * 0.022;

    ctx.save();
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0015);
    ctx.strokeRect(trussX, trussY, trussW, trussH);
    // Diagonal steel truss cross-bracing
    const bays = 12;
    const bayW = trussW / bays;
    ctx.beginPath();
    for (let i = 0; i < bays; i++) {
      const bx = trussX + i * bayW;
      ctx.moveTo(bx, trussY); ctx.lineTo(bx + bayW, trussY + trussH);
      ctx.moveTo(bx + bayW, trussY); ctx.lineTo(bx, trussY + trussH);
    }
    ctx.stroke();

    // 6 Mounted Strobe Floodlights firing downward cones on Snare / Clap / Hi-Hat hits!
    for (let i = 0; i < 6; i++) {
      const lx = trussX + (i + 0.5) * (trussW / 6);
      const ly = trussY + trussH;
      const fire = (i % 2 === 0 ? audio.snarePulse : audio.hatPulse) * 0.85 + audio.kickPulse * 0.35;
      if (fire > 0.18) {
        const coneGrad = ctx.createLinearGradient(lx, ly, lx, cy + unit * 0.15);
        coneGrad.addColorStop(0, palette.hotHex);
        coneGrad.addColorStop(0.25, palette.accentHex);
        coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = coneGrad;
        ctx.globalAlpha = Math.min(0.42, fire * 0.42);
        ctx.beginPath();
        ctx.moveTo(lx - unit * 0.008, ly);
        ctx.lineTo(lx + unit * 0.008, ly);
        ctx.lineTo(lx + unit * 0.085, cy + unit * 0.16);
        ctx.lineTo(lx - unit * 0.085, cy + unit * 0.16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = fire > 0.35 ? palette.hotHex : palette.dimHex;
      ctx.fillRect(lx - unit * 0.008, ly - 2, unit * 0.016, unit * 0.007);
    }
    ctx.restore();

    // 2) Update 10x10 Isometric Monolith Matrix (sub shockwave + pitch wave + FFT contrast + lead spike!)
    const peakNodes = [];
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const idx = gy * N + gx;
        const dx = gx - half;
        const dy = gy - half;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const bandIdx = Math.min(92, Math.floor((dist / 6.8) * 58 + ((gx * 3 + gy * 2) % 12) * 2));
        const freqVal = audio.logBands[bandIdx] * 0.72 + audio.logBandsContrast[bandIdx] * 0.42;

        // Radial kick shockwave + pitch-tuned standing wave
        const ringWave = Math.exp(-Math.pow(dist - this.shockwavePhase * 3.5, 2) * 0.78) * (0.55 + audio.kickPulse * 0.9);
        const pitchWave = Math.sin((gx + gy) * (0.5 + audio.subPitchNorm * 0.8) - timeSec * 4.5) * audio.sub * 0.22;
        const target = Math.min(1.3, Math.max(0.05, freqVal + ringWave * 0.58 + pitchWave));

        this.monolithGrid[idx] = target > this.monolithGrid[idx]
          ? this.monolithGrid[idx] * 0.22 + target * 0.78
          : this.monolithGrid[idx] * Math.pow(0.04, dt) + target * (1 - Math.pow(0.04, dt));
      }
    }

    // 3) Render 10x10 High-Detail Brutalist Pillars (Locked 60fps — zero per-pillar shadowBlur!)
    ctx.save();
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const val = this.monolithGrid[gy * N + gx];
        const isoX = cx + (gx - gy) * tileW;
        const isoY = originY + (gx + gy - (N - 1)) * tileH;
        const pH = Math.max(unit * 0.015, val * maxPillarH);

        const gap = 0.84;
        const tw = tileW * gap;
        const th = tileH * gap;
        const topY = isoY - pH;

        // Left shaded brutalist concrete face
        ctx.fillStyle = '#0b0d11';
        ctx.beginPath();
        ctx.moveTo(isoX - tw, topY);
        ctx.lineTo(isoX, topY + th);
        ctx.lineTo(isoX, isoY + th);
        ctx.lineTo(isoX - tw, isoY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = Math.max(1, unit * 0.0011);
        ctx.stroke();

        // Right brushed metallic face + vertical glowing energy vent slit!
        const hot = val > 0.54;
        ctx.fillStyle = hot ? '#262d38' : '#161a21';
        ctx.beginPath();
        ctx.moveTo(isoX + tw, topY);
        ctx.lineTo(isoX, topY + th);
        ctx.lineTo(isoX, isoY + th);
        ctx.lineTo(isoX + tw, isoY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hot ? palette.accentHex : 'rgba(255,255,255,0.12)';
        ctx.stroke();

        // Vertical internal glowing vent slit on active pillars
        if (val > 0.36 && pH > unit * 0.04) {
          ctx.strokeStyle = val > 0.72 ? palette.hotHex : palette.accentHex;
          ctx.lineWidth = Math.max(1.2, unit * 0.0018);
          ctx.beginPath();
          ctx.moveTo(isoX + tw * 0.5, topY + th * 0.65);
          ctx.lineTo(isoX + tw * 0.5, isoY - th * 0.1);
          ctx.stroke();
        }

        // Top chrome / molten cap
        ctx.beginPath();
        ctx.moveTo(isoX, topY - th);
        ctx.lineTo(isoX + tw, topY);
        ctx.lineTo(isoX, topY + th);
        ctx.lineTo(isoX - tw, topY);
        ctx.closePath();
        ctx.fillStyle = val > 0.74 ? palette.hotHex : (val > 0.42 ? palette.accentHex : '#2a303a');
        ctx.fill();
        ctx.strokeStyle = val > 0.42 ? palette.hotHex : palette.dimHex;
        ctx.lineWidth = Math.max(1, unit * 0.0013);
        ctx.stroke();

        // Floating Wireframe Crown Halo above highest peaks!
        if (val > 0.76) {
          const hY = topY - unit * (0.014 + audio.leadPulse * 0.012);
          ctx.strokeStyle = palette.hotHex;
          ctx.lineWidth = Math.max(1.2, unit * 0.0015);
          ctx.beginPath();
          ctx.moveTo(isoX, hY - th * 0.85);
          ctx.lineTo(isoX + tw * 0.85, hY);
          ctx.lineTo(isoX, hY + th * 0.85);
          ctx.lineTo(isoX - tw * 0.85, hY);
          ctx.closePath();
          ctx.stroke();
          if (peakNodes.length < 6) peakNodes.push({ x: isoX, y: hY });
        }
      }
    }

    // 4) High-Voltage Lead Synth Electric Arcs jumping between peaked monolith crowns!
    if (peakNodes.length >= 2 && (audio.leadPresence > 0.2 || chaosAmt > 0.32)) {
      for (let i = 0; i < peakNodes.length - 1; i++) {
        this._drawElectricArc(
          ctx,
          peakNodes[i].x, peakNodes[i].y,
          peakNodes[i + 1].x, peakNodes[i + 1].y,
          unit * 0.018, 3, palette.accentHex, palette.hotHex, unit
        );
      }
    }
    ctx.restore();

    // 5) Dual-Track Brutalist Kinetic Barcode + Raw Clipped Waveform Strip (safely inside IG zone)
    const barY = isTall ? h * 0.592 : h * 0.65;
    const barW = isTall ? w * 0.76 : w * 0.84;
    const barX = isTall ? w * 0.078 : w * 0.08;
    const barH = isTall ? unit * 0.095 : unit * 0.082;
    this._drawDualBrutalistBarcode(ctx, barX, barY, barW, barH, audio, palette, unit);
  }

  // =====================================================================
  // SHARED 3D / ELECTRIC / PRODUCER INSTRUMENT HELPERS
  // =====================================================================
  _project3DPoints(verts, radius, rx, ry, rz, fov, explode = 0) {
    const crx = Math.cos(rx), srx = Math.sin(rx);
    const cry = Math.cos(ry), sry = Math.sin(ry);
    const crz = Math.cos(rz), srz = Math.sin(rz);
    const out = [];
    for (let i = 0; i < verts.length; i++) {
      const r = radius * (1 + explode * ((i % 3) * 0.35));
      const x = verts[i][0] * r;
      const y = verts[i][1] * r;
      const z = verts[i][2] * r;

      const y1 = y * crx - z * srx;
      const z1 = y * srx + z * crx;
      const x2 = x * cry + z1 * sry;
      const z2 = -x * sry + z1 * cry;
      const x3 = x2 * crz - y1 * srz;
      const y3 = x2 * srz + y1 * crz;

      const persp = fov / (fov + z2 + radius * 1.1);
      out.push({ x: x3 * persp, y: y3 * persp, z: z2 / radius, p: persp });
    }
    return out;
  }

  _draw3DRing(ctx, radius, rx, ry, rz, color, width, unit, segs, withNodes, nodeColor) {
    const fov = unit * 1.42;
    const crx = Math.cos(rx), srx = Math.sin(rx);
    const cry = Math.cos(ry), sry = Math.sin(ry);
    const crz = Math.cos(rz), srz = Math.sin(rz);
    const pts = [];

    for (let i = 0; i <= segs; i++) {
      const theta = (i / segs) * Math.PI * 2;
      const x = Math.cos(theta) * radius;
      const y = Math.sin(theta) * radius;
      const y1 = y * crx;
      const z1 = y * srx;
      const x2 = x * cry + z1 * sry;
      const z2 = -x * sry + z1 * cry;
      const x3 = x2 * crz - y1 * srz;
      const y3 = x2 * srz + y1 * crz;
      const persp = fov / (fov + z2 + unit * 0.3);
      pts.push({ x: x3 * persp, y: y3 * persp, z: z2, p: persp });
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    const nodes = [];
    if (withNodes) {
      const step = Math.floor(segs / 4);
      for (let i = 0; i < segs; i += step) {
        const pt = pts[i];
        nodes.push(pt);
        ctx.fillStyle = nodeColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, unit * 0.0046 * pt.p, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return nodes;
  }

  _drawElectricArc(ctx, x1, y1, x2, y2, disp, depth, outerCol, coreCol, unit) {
    const pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    let curDisp = disp;
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const off = (Math.random() - 0.5) * curDisp;
        next.push({ x: mx + nx * off, y: my + ny * off });
        next.push(b);
      }
      pts.length = 0;
      for (const p of next) pts.push(p);
      curDisp *= 0.54;
    }

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = Math.max(2.4, unit * 0.0042);
    ctx.globalAlpha = 0.65;
    ctx.stroke();

    ctx.strokeStyle = coreCol;
    ctx.lineWidth = Math.max(1.1, unit * 0.0017);
    ctx.globalAlpha = 0.95;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 3-Panel Sound-Signature Dock cleanly positioned above IG safe zone:
   * [XY Stereo Phase] | [808 Clipped Sub Wave + Hz] | [Lead Melody Pitch Contour + Chaos %]
   */
  _drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit) {
    const isTall = h / w > 1.4;
    if (!isTall) {
      // Compact XY Phase in corner for 4:5 / 1:1
      const sz = unit * 0.135;
      this._drawLissajousBox(ctx, w * 0.06, h * 0.57, sz, sz, audio, palette, params, unit);
      return;
    }

    const bayY = h * 0.588;
    const boxH = unit * 0.118;
    const leftX = w * 0.076;
    const totalW = w * 0.764; // Keeps IG right-side icons 100% clear!
    const gap = w * 0.018;

    const xyW = boxH; // Square XY goniometer
    const remW = totalW - xyW - gap * 2;
    const subW = remW * 0.50;
    const leadW = remW * 0.50;

    this._drawLissajousBox(ctx, leftX, bayY, xyW, boxH, audio, palette, params, unit);
    this._drawSub808WaveBox(ctx, leftX + xyW + gap, bayY, subW, boxH, audio, palette, unit);
    this._drawLeadPitchBox(ctx, leftX + xyW + gap * 2 + subW, bayY, leadW, boxH, audio, palette, unit);
  }

  _drawLissajousBox(ctx, x, y, bw, bh, audio, palette, params, unit) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.78)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = audio.clipRatio > 0.25 ? palette.accentHex : palette.dimHex;
    ctx.lineWidth = Math.max(1, unit * 0.0015);
    ctx.strokeRect(x, y, bw, bh);

    const mx = x + bw * 0.5, my = y + bh * 0.5;
    ctx.strokeStyle = palette.gridHex;
    ctx.beginPath();
    ctx.moveTo(x, my); ctx.lineTo(x + bw, my);
    ctx.moveTo(mx, y); ctx.lineTo(mx, y + bh);
    ctx.moveTo(x, y); ctx.lineTo(x + bw, y + bh);
    ctx.moveTo(x + bw, y); ctx.lineTo(x, y + bh);
    ctx.stroke();

    const timeL = audio.timeL, timeR = audio.timeR;
    const radius = bw * 0.44;
    if (params.bloom > 0.15) {
      ctx.shadowColor = palette.glowHex;
      ctx.shadowBlur = unit * 0.01 * params.bloom;
    }
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(1.3, unit * 0.0017);
    ctx.beginPath();
    for (let i = 0; i < timeL.length; i += 4) {
      const l = timeL[i], r = timeR[i];
      const side = (l - r) * 0.7071;
      const mid = (l + r) * 0.7071;
      const px = mx + Math.max(-1, Math.min(1, side * 1.35)) * radius;
      const py = my - Math.max(-1, Math.min(1, mid * 1.35)) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = palette.secondaryHex;
    ctx.font = `700 ${Math.round(unit * 0.0098)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('XY PHASE', x + 6, y + Math.round(unit * 0.014));
    ctx.restore();
  }

  _drawSub808WaveBox(ctx, x, y, bw, bh, audio, palette, unit) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.78)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = audio.kickPulse > 0.45 ? palette.accentHex : palette.dimHex;
    ctx.lineWidth = Math.max(1, unit * 0.0015);
    ctx.strokeRect(x, y, bw, bh);

    // Zero line + clipping rails
    const midY = y + bh * 0.54;
    ctx.strokeStyle = palette.gridHex;
    ctx.beginPath();
    ctx.moveTo(x, midY); ctx.lineTo(x + bw, midY);
    ctx.stroke();

    // Draw actual low-passed 808 sub waveform (zero-cross stabilized!)
    const sw = audio.subWave;
    let trig = 0;
    for (let i = 1; i < 80; i++) {
      if (sw[i - 1] < 0 && sw[i] >= 0) { trig = i; break; }
    }
    const drawLen = 140;
    const amp = bh * 0.36;

    // Raw clipped mono ghost behind 808 trace so you see high-freq grit riding on the sub!
    ctx.strokeStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = Math.max(1, unit * 0.0011);
    ctx.beginPath();
    for (let i = 0; i < drawLen; i++) {
      const px = x + (i / (drawLen - 1)) * bw;
      const py = midY - Math.max(-1, Math.min(1, audio.timeMono[i * 4])) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Thick glowing 808 sub-bass wave
    ctx.globalAlpha = 1;
    ctx.strokeStyle = audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex;
    ctx.lineWidth = Math.max(2, unit * 0.0026);
    ctx.beginPath();
    for (let i = 0; i < drawLen; i++) {
      const px = x + (i / (drawLen - 1)) * bw;
      const py = midY - sw[trig + i] * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Labels: 808 fundamental pitch Hz
    ctx.font = `700 ${Math.round(unit * 0.0098)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.secondaryHex;
    ctx.textAlign = 'left';
    ctx.fillText('808 SUB WAVE', x + 7, y + Math.round(unit * 0.014));
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accentHex;
    ctx.fillText(`${Math.round(audio.subPitchHz)} HZ`, x + bw - 7, y + Math.round(unit * 0.014));
    ctx.restore();
  }

  _drawLeadPitchBox(ctx, x, y, bw, bh, audio, palette, unit) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 10, 0.78)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = audio.leadPresence > 0.35 ? palette.accentHex : palette.dimHex;
    ctx.lineWidth = Math.max(1, unit * 0.0015);
    ctx.strokeRect(x, y, bw, bh);

    // Subtle pitch grid lines
    ctx.strokeStyle = palette.gridHex;
    for (let r = 1; r < 4; r++) {
      const gy = y + (bh * r) / 4;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + bw, gy); ctx.stroke();
    }

    // Scrolling Lead Synth Melody Pitch Contour!
    const hist = audio.leadPitchHistory;
    const pres = audio.leadPresenceHistory;
    const len = hist.length;
    const topPad = bh * 0.22;
    const spanH = bh * 0.68;

    ctx.lineWidth = Math.max(1.8, unit * 0.0022);
    for (let i = 1; i < len; i++) {
      const i0 = (audio.leadHistIdx + i - 1) % len;
      const i1 = (audio.leadHistIdx + i) % len;
      const pr = pres[i1];
      if (pr < 0.08) continue;

      const x0 = x + ((i - 1) / (len - 1)) * bw;
      const x1 = x + (i / (len - 1)) * bw;
      const y0 = y + topPad + (1 - hist[i0]) * spanH;
      const y1 = y + topPad + (1 - hist[i1]) * spanH;

      ctx.strokeStyle = pr > 0.45 ? palette.hotHex : palette.accentHex;
      ctx.globalAlpha = Math.min(1, 0.25 + pr * 0.9);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Live Chaos / Clipping bar along bottom 4px
    ctx.fillStyle = palette.accentHex;
    ctx.fillRect(x + 2, y + bh - 5, (bw - 4) * audio.chaos, 3);

    ctx.font = `700 ${Math.round(unit * 0.0098)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.secondaryHex;
    ctx.textAlign = 'left';
    ctx.fillText('LEAD MELODY', x + 7, y + Math.round(unit * 0.014));
    ctx.textAlign = 'right';
    ctx.fillStyle = audio.chaos > 0.5 ? palette.hotHex : palette.accentHex;
    ctx.fillText(`CHAOS ${Math.round(audio.chaos * 100)}%`, x + bw - 7, y + Math.round(unit * 0.014));
    ctx.restore();
  }

  _drawTripleDiagnosticScope(ctx, x, y, bw, bh, audio, palette, params, unit) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 9, 0.78)';
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeStyle = audio.snarePulse > 0.45 ? palette.hotHex : palette.dimHex;
    ctx.lineWidth = Math.max(1.2, unit * 0.0016);
    ctx.strokeRect(x, y, bw, bh);

    // Reserve right 22% for 6-Stem Live Trigger Matrix
    const scopeW = bw * 0.76;
    const matX = x + scopeW;
    const matW = bw - scopeW;

    // Oscilloscope graticule
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = 1;
    for (let i = 1; i < 8; i++) {
      const gx = x + (scopeW * i) / 8;
      ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + bh); ctx.stroke();
    }
    for (let i = 1; i < 4; i++) {
      const gy = y + (bh * i) / 4;
      ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + scopeW, gy); ctx.stroke();
    }

    // Rising-edge zero-cross trigger
    const timeL = audio.timeL;
    let trigger = 0;
    for (let i = 1; i < 512; i++) {
      if (timeL[i - 1] < 0 && timeL[i] >= 0) { trigger = i; break; }
    }

    const midY = y + bh * 0.54;
    const amp = bh * 0.39;
    const samples = 512;

    // Raw clipped mono trace (sharp high-freq grit)
    ctx.strokeStyle = palette.secondaryHex;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = Math.max(1.2, unit * 0.0016);
    ctx.beginPath();
    for (let i = 0; i < samples; i += 2) {
      const px = x + (i / (samples - 1)) * scopeW;
      const py = midY - Math.max(-1, Math.min(1, timeL[trigger + i] * 1.15)) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Thick low-passed 808 sub fundamental trace overlaid in accent color!
    ctx.globalAlpha = 1;
    if (params.bloom > 0.1) {
      ctx.shadowColor = palette.glowHex;
      ctx.shadowBlur = unit * 0.015 * params.bloom;
    }
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = Math.max(2.4, unit * 0.003);
    ctx.beginPath();
    for (let i = 0; i < 180; i++) {
      const px = x + (i / 179) * scopeW;
      const py = midY - audio.subWave[i] * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = palette.secondaryHex;
    ctx.font = `700 ${Math.round(unit * 0.0102)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(`RAW + 808 SUB [${Math.round(audio.subPitchHz)}HZ]`, x + 8, y + Math.round(unit * 0.016));

    // Right 6-Stem Live Trigger Matrix
    ctx.strokeStyle = palette.dimHex;
    ctx.beginPath(); ctx.moveTo(matX, y); ctx.lineTo(matX, y + bh); ctx.stroke();

    const stems = [
      { k: '808', v: audio.sub },
      { k: 'KCK', v: audio.kickPulse },
      { k: 'CLP', v: audio.snarePulse },
      { k: 'LED', v: audio.leadPresence },
      { k: 'HAT', v: audio.hatPulse },
      { k: 'CHS', v: audio.chaos }
    ];
    const rowH = bh / stems.length;
    ctx.font = `700 ${Math.round(unit * 0.0095)}px "JetBrains Mono", monospace`;
    for (let i = 0; i < stems.length; i++) {
      const st = stems[i];
      const ry = y + i * rowH;
      ctx.fillStyle = st.v > 0.45 ? palette.hotHex : palette.secondaryHex;
      ctx.textAlign = 'left';
      ctx.fillText(st.k, matX + 7, ry + rowH * 0.72);

      const barX = matX + unit * 0.038;
      const barW = matW - unit * 0.046;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(barX, ry + rowH * 0.28, barW, rowH * 0.45);
      ctx.fillStyle = st.v > 0.65 ? palette.hotHex : palette.accentHex;
      ctx.fillRect(barX, ry + rowH * 0.28, barW * Math.min(1, st.v), rowH * 0.45);
    }
    ctx.restore();
  }

  _drawDualBrutalistBarcode(ctx, x, y, bw, bh, audio, palette, unit) {
    ctx.save();
    const topH = bh * 0.62;
    const botY = y + topH + bh * 0.08;
    const botH = bh * 0.30;

    // Top Track: 96-Band Variable-Width Kinetic Barcode
    const n = 96;
    const step = bw / n;
    const midY = y + topH * 0.5;
    ctx.strokeStyle = palette.dimHex;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + bw, y);
    ctx.moveTo(x, y + topH); ctx.lineTo(x + bw, y + topH);
    ctx.stroke();

    for (let i = 0; i < n; i++) {
      const val = audio.logBands[i];
      const delta = audio.logBandsContrast[i];
      const pk = audio.peakHolds[i];
      const bx = x + i * step;
      const wBar = Math.max(1.2, step * (0.28 + val * 0.6));
      const halfH = Math.max(2.5, val * topH * 0.46);

      ctx.fillStyle = delta > 0.48 ? palette.hotHex : (val > 0.56 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.32 + val * 0.68;
      ctx.fillRect(bx, midY - halfH, wBar, halfH * 2);

      const pkH = pk * topH * 0.47;
      ctx.fillStyle = palette.hotHex;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx, midY - pkH - 2, wBar, 1.8);
      ctx.fillRect(bx, midY + pkH, wBar, 1.8);
    }
    ctx.globalAlpha = 1;

    // Bottom Track: Raw Clipped Oscillogram Strip
    ctx.fillStyle = 'rgba(6, 8, 11, 0.72)';
    ctx.fillRect(x, botY, bw, botH);
    ctx.strokeStyle = palette.dimHex;
    ctx.strokeRect(x, botY, bw, botH);

    const wMid = botY + botH * 0.5;
    ctx.strokeStyle = audio.clipRatio > 0.25 ? palette.hotHex : palette.accentHex;
    ctx.lineWidth = Math.max(1.4, unit * 0.0018);
    ctx.beginPath();
    const pts = 180;
    for (let i = 0; i < pts; i++) {
      const px = x + (i / (pts - 1)) * bw;
      const py = wMid - Math.max(-1, Math.min(1, audio.timeMono[i * 4])) * (botH * 0.44);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  _renderChaoticGlitch(ctx, w, h, audio, palette, params, power) {
    const slices = Math.floor(2 + power * 7);
    ctx.save();
    for (let i = 0; i < slices; i++) {
      const sy = Math.random() * h;
      const sh = (4 + Math.random() * 34) * (h / 1920);
      const dx = (Math.random() - 0.5) * 48 * power * (w / 1080);
      try {
        ctx.drawImage(ctx.canvas, 0, sy, w, sh, dx, sy, w, sh);
      } catch (_) {}

      if (Math.random() > 0.35) {
        ctx.fillStyle = Math.random() > 0.5 ? palette.accentHex : palette.hotHex;
        ctx.globalAlpha = 0.24 * Math.min(1, power);
        ctx.fillRect(0, sy, w, Math.max(2, sh * 0.16));
      }
    }
    ctx.restore();
  }
}
