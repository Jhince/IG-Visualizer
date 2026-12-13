import { drawElectricArc, drawMiniAlienGlyph, drawSoundSignatureDock, project3DPoints, ICO_VERTS, ICO_EDGES } from './sharedHelpers.js';

/**
 * GROUP 2: XENO // RAGE & EXPERIMENTAL — New Rigs (XEN-05 & XEN-06)
 * XEN-01..XEN-04 delegate to the existing alienModes.js implementations.
 */
export class XenoExtras {
  constructor() {
    // XEN-05 PRISM // SHATTERED SHARD state
    this.shards = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const tier = (i % 3);
      this.shards.push({
        baseAngle: a,
        tier,
        dist: 0.12 + tier * 0.085,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 2.4,
        size: 0.032 + (2 - tier) * 0.014,
        sides: 3 + (i % 3)
      });
    }
    this.rot = { x: 0.2, y: 0.4, z: 0 };

    // XEN-06 ECLIPSE // TENDRIL RIFT state
    this.phase = 0;
    this.rifts = [];
  }

  render(id, ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    if (id === 'xeno_prism') {
      this._renderPrismShard(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    } else {
      this._renderEclipseRift(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt);
    }
  }

  // =========================================================================
  // XEN-05: PRISM // SHATTERED SHARD
  // Anti-gravity obsidian/crystal shards fracturing outward on clipped 808s + caustic laser webs
  // =========================================================================
  _renderPrismShard(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    this.rot.x += dt * (0.65 + audio.leadPresence * 2.2) * speed;
    this.rot.y += dt * (0.88 + audio.subPitchNorm * 2.0 + chaosAmt) * speed;
    this.rot.z -= dt * (0.45 + audio.snarePulse * 3.0) * speed;

    ctx.save();
    ctx.translate(cx, cy);

    // 1) Central Anti-Gravity Fractured Crystal Core (projected 3D polyhedron with exploded faces!)
    const coreScale = unit * (0.175 + audio.sub * 0.035 + audio.recoil * 0.03 * params.recoil);
    const pts = project3DPoints(ICO_VERTS, coreScale, this.rot.x, this.rot.y, this.rot.z, unit * 1.4, audio.kickPulse * 0.38 + chaosAmt * 0.18);

    // Translucent obsidian prism silhouette
    ctx.fillStyle = 'rgba(8, 10, 18, 0.72)';
    ctx.strokeStyle = audio.leadPresence > 0.35 ? palette.hotHex : palette.accentHex;
    ctx.lineWidth = Math.max(1.8, unit * 0.0024);
    ctx.beginPath();
    for (const [a, b] of ICO_EDGES) {
      ctx.moveTo(pts[a].x, pts[a].y);
      ctx.lineTo(pts[b].x, pts[b].y);
    }
    ctx.stroke();

    // 2) 18 Orbiting Shattered Crystal Shards exploding radially on 808 & kick recoil!
    const shardCenters = [];
    for (let i = 0; i < this.shards.length; i++) {
      const sh = this.shards[i];
      const bVal = audio.logBands[(i * 5) % 90];
      const ang = sh.baseAngle + timeSec * (0.35 + (sh.tier === 1 ? -0.55 : 0.42)) * speed + audio.subPitchNorm * 0.8;
      const rad = unit * (sh.dist + bVal * 0.075 + audio.kickPulse * 0.068 + audio.recoil * 0.04 * params.recoil);
      const sx = Math.cos(ang) * rad;
      const sy = Math.sin(ang) * rad;
      sh.rot += dt * (sh.rotSpeed + audio.highMid * 3.5 + chaosAmt * 2.0) * speed;
      shardCenters.push({ x: sx, y: sy, val: bVal });

      const sz = unit * sh.size * (0.8 + bVal * 0.55);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sh.rot);

      // Sharp faceted polygon crystal shard
      ctx.beginPath();
      for (let k = 0; k < sh.sides; k++) {
        const ka = (k / sh.sides) * Math.PI * 2;
        const stretch = k === 0 ? 1.65 : 0.88;
        const px = Math.cos(ka) * sz * stretch;
        const py = Math.sin(ka) * sz * 0.75;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      ctx.fillStyle = bVal > 0.62 ? palette.accentHex : 'rgba(12, 14, 22, 0.84)';
      ctx.globalAlpha = 0.82;
      ctx.fill();
      ctx.strokeStyle = bVal > 0.55 ? palette.hotHex : palette.secondaryHex;
      ctx.lineWidth = Math.max(1.3, unit * 0.0018);
      ctx.stroke();

      // Internal facet reflection line
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sz * 1.5, 0);
      ctx.strokeStyle = palette.hotHex;
      ctx.globalAlpha = 0.45 + bVal * 0.55;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 3) Caustic Refracted Laser Web connecting shards when Lead Synth screams!
    if (audio.leadPresence > 0.16 || audio.snarePulse > 0.4) {
      ctx.strokeStyle = palette.secondaryHex;
      ctx.globalAlpha = Math.min(0.9, 0.25 + audio.leadPresence * 0.75);
      ctx.lineWidth = Math.max(1.2, unit * 0.0016);
      ctx.beginPath();
      const stride = 2 + Math.floor(audio.leadPitchNorm * 5);
      for (let i = 0; i < shardCenters.length; i++) {
        const a = shardCenters[i];
        const b = shardCenters[(i + stride) % shardCenters.length];
        if (a.val > 0.28 || audio.snarePulse > 0.4) {
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 2 hot electric prism arcs
      const idx = Math.floor(timeSec * 10) % shardCenters.length;
      const pA = shardCenters[idx];
      const pB = shardCenters[(idx + 9) % shardCenters.length];
      drawElectricArc(ctx, pA.x, pA.y, pB.x, pB.y, unit * 0.025, 4, palette.accentHex, palette.hotHex, unit);
    }

    ctx.restore();
    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }

  // =========================================================================
  // XEN-06: ECLIPSE // TENDRIL RIFT
  // 24 writhing non-Euclidean void ribbons + polarity-inverting dimensional snare rifts
  // =========================================================================
  _renderEclipseRift(ctx, w, h, cx, cy, unit, audio, palette, params, timeSec, dt, chaosAmt) {
    const speed = params.speed;
    this.phase += dt * (1.8 + audio.lowMid * 2.0 + chaosAmt * 1.6) * speed;

    // Spawn angular dimensional rift tears on snare/clap hits
    if (audio.snarePulse > 0.55 && this.rifts.length < 6) {
      const a = Math.random() * Math.PI * 2;
      const dist = unit * (0.14 + Math.random() * 0.22);
      this.rifts.push({
        x: cx + Math.cos(a) * dist,
        y: cy + Math.sin(a) * dist,
        ang: a + Math.PI * 0.5,
        len: unit * (0.16 + Math.random() * 0.14),
        life: 1.0
      });
    }

    ctx.save();
    ctx.translate(cx, cy);

    const portalR = unit * (0.125 + audio.sub * 0.028 + audio.recoil * 0.024 * params.recoil);

    // 1) 24 Writhing Alien Void Tentacle-Ribbons spiraling out from the Eclipse!
    const numRibbons = 24;
    const segs = 18;
    for (let r = 0; r < numRibbons; r++) {
      const baseAng = (r / numRibbons) * Math.PI * 2 + timeSec * 0.22 * speed;
      const bVal = audio.logBands[(r * 4) % 90];
      const dir = r % 2 === 0 ? 1 : -1;

      ctx.strokeStyle = bVal > 0.58 ? palette.hotHex : (r % 2 === 0 ? palette.accentHex : palette.secondaryHex);
      ctx.globalAlpha = 0.35 + bVal * 0.65;
      ctx.lineWidth = Math.max(1.4, unit * (0.0018 + bVal * 0.0032));
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        const rad = portalR + u * unit * (0.24 + bVal * 0.12 + audio.sub * 0.05);
        const twist = dir * u * (1.1 + audio.subPitchNorm * 1.2) + Math.sin(u * 7.0 - this.phase + r * 0.6) * (0.22 + chaosAmt * 0.35) * u;
        const ang = baseAng + twist;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 2) Pitch-Black Alien Eclipse Core + Blazing Corona Halo (inverts white-hot on heavy claps!)
    const invert = audio.snarePulse > 0.58;
    ctx.fillStyle = invert ? palette.hotHex : '#030407';
    ctx.beginPath();
    ctx.arc(0, 0, portalR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = invert ? '#030407' : palette.hotHex;
    ctx.lineWidth = Math.max(2.5, unit * (0.004 + audio.kickPulse * 0.005));
    ctx.stroke();

    // Inner alien sigil pulsing inside the eclipse
    drawMiniAlienGlyph(
      ctx, 0, 0, portalR * 0.56,
      Math.floor(audio.subPitchNorm * 12 + audio.leadPitchNorm * 12) % 24,
      invert ? '#030407' : palette.accentHex,
      Math.max(2, unit * 0.0028)
    );

    ctx.restore();

    // 3) Render Dimensional Rift Slashes fading out
    for (let i = this.rifts.length - 1; i >= 0; i--) {
      const rf = this.rifts[i];
      rf.life -= dt * 3.2;
      if (rf.life <= 0) { this.rifts.splice(i, 1); continue; }
      const dx = Math.cos(rf.ang) * rf.len * 0.5;
      const dy = Math.sin(rf.ang) * rf.len * 0.5;
      ctx.save();
      ctx.globalAlpha = rf.life;
      drawElectricArc(ctx, rf.x - dx, rf.y - dy, rf.x + dx, rf.y + dy, unit * 0.022, 3, palette.accentHex, palette.hotHex, unit);
      ctx.restore();
    }

    drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit);
  }
}
