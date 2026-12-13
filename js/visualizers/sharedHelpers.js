/**
 * Shared High-FPS Batched Rendering Primitives for all 36 Visualizers
 * Contains 3D projection math, electric arc generator, alien vector glyphs,
 * precision gear builder, vertical gauges, and the 3-panel Sound-Signature Dock.
 */

export const PHI = (1 + Math.sqrt(5)) / 2;

export const ICO_VERTS = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
].map(v => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
});

export const ICO_EDGES = [];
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

export function project3DPoints(verts, radius, rx, ry, rz, fov, explode = 0) {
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

export function draw3DRing(ctx, radius, rx, ry, rz, color, width, unit, segs, withNodes, nodeColor) {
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
    ctx.fillStyle = nodeColor;
    for (let i = 0; i < segs; i += step) {
      const pt = pts[i];
      nodes.push(pt);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, unit * 0.0046 * pt.p, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return nodes;
}

export function drawElectricArc(ctx, x1, y1, x2, y2, disp, depth, outerCol, coreCol, unit) {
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

export function drawGear(ctx, x, y, radius, teeth, angle, fill, stroke, lineW, withSpokes, accent) {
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

export function drawVerticalGauge(ctx, x, y, gw, gh, val, marker, label, palette, unit) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 9, 12, 0.72)';
  ctx.fillRect(x, y, gw, gh);
  ctx.strokeStyle = palette.dimHex;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, gw, gh);

  const segs = 22;
  const segH = (gh - 6) / segs;
  const activeSegs = Math.round(Math.min(1, val) * segs);
  for (let i = 0; i < segs; i++) {
    const sy = y + gh - 3 - (i + 1) * segH;
    const lit = i < activeSegs;
    ctx.fillStyle = lit ? (i > segs * 0.75 ? palette.hotHex : palette.accentHex) : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x + 2, sy + 1, gw - 4, Math.max(1.5, segH - 2));
  }

  const my = y + gh - Math.min(1, Math.max(0, marker)) * gh;
  ctx.fillStyle = palette.hotHex;
  ctx.fillRect(x - 3, my - 1.5, gw + 6, 3);

  ctx.fillStyle = palette.secondaryHex;
  ctx.font = `700 ${Math.round(unit * 0.01)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + gw * 0.5, y - 6);
  ctx.restore();
}

export function drawMiniAlienGlyph(ctx, x, y, r, id, color, lineW) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineW;

  const kind = Math.abs(id) % 8;
  const mod = Math.floor(Math.abs(id) / 8) % 3;

  ctx.beginPath();
  if (kind === 0) {
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.85, r * 0.7); ctx.lineTo(-r * 0.85, r * 0.7); ctx.closePath();
    ctx.moveTo(0, -r); ctx.lineTo(0, r * 1.1);
  } else if (kind === 1) {
    ctx.arc(0, 0, r * 0.85, -Math.PI * 0.8, Math.PI * 0.8);
    ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
  } else if (kind === 2) {
    ctx.moveTo(-r * 0.65, -r); ctx.lineTo(-r * 0.65, 0); ctx.lineTo(r * 0.65, 0); ctx.lineTo(r * 0.65, -r);
    ctx.moveTo(0, 0); ctx.lineTo(0, r);
  } else if (kind === 3) {
    ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath();
  } else if (kind === 4) {
    ctx.moveTo(-r * 0.75, -r * 0.6); ctx.lineTo(r * 0.75, -r * 0.6);
    ctx.moveTo(-r * 0.75, 0); ctx.lineTo(r * 0.75, 0);
    ctx.moveTo(-r * 0.75, r * 0.6); ctx.lineTo(r * 0.75, r * 0.6);
    ctx.moveTo(-r * 0.5, r); ctx.lineTo(r * 0.5, -r);
  } else if (kind === 5) {
    ctx.arc(0, 0, r * 0.75, Math.PI, Math.PI * 2);
    ctx.moveTo(0, -r * 1.1); ctx.lineTo(0, r);
    ctx.moveTo(-r * 0.5, r * 0.5); ctx.lineTo(r * 0.5, r * 0.5);
  } else if (kind === 6) {
    ctx.moveTo(-r * 0.75, -r * 0.85); ctx.lineTo(r * 0.75, -r * 0.85);
    ctx.lineTo(-r * 0.75, r * 0.85); ctx.lineTo(r * 0.75, r * 0.85);
  } else {
    ctx.moveTo(-r * 0.4, -r); ctx.lineTo(-r * 0.85, 0); ctx.lineTo(-r * 0.4, r);
    ctx.moveTo(r * 0.4, -r); ctx.lineTo(r * 0.85, 0); ctx.lineTo(r * 0.4, r);
    ctx.moveTo(-r * 0.35, 0); ctx.lineTo(r * 0.35, 0);
  }
  ctx.stroke();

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

export function drawLissajousBox(ctx, x, y, bw, bh, audio, palette, params, unit) {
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

  ctx.fillStyle = palette.secondaryHex;
  ctx.font = `700 ${Math.round(unit * 0.0098)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText('XY PHASE', x + 6, y + Math.round(unit * 0.014));
  ctx.restore();
}

export function drawSub808WaveBox(ctx, x, y, bw, bh, audio, palette, unit) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 10, 0.78)';
  ctx.fillRect(x, y, bw, bh);
  ctx.strokeStyle = audio.kickPulse > 0.45 ? palette.accentHex : palette.dimHex;
  ctx.lineWidth = Math.max(1, unit * 0.0015);
  ctx.strokeRect(x, y, bw, bh);

  const midY = y + bh * 0.54;
  ctx.strokeStyle = palette.gridHex;
  ctx.beginPath();
  ctx.moveTo(x, midY); ctx.lineTo(x + bw, midY);
  ctx.stroke();

  const sw = audio.subWave;
  let trig = 0;
  for (let i = 1; i < 80; i++) {
    if (sw[i - 1] < 0 && sw[i] >= 0) { trig = i; break; }
  }
  const drawLen = 140;
  const amp = bh * 0.36;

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

  ctx.font = `700 ${Math.round(unit * 0.0098)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = palette.secondaryHex;
  ctx.textAlign = 'left';
  ctx.fillText('808 SUB WAVE', x + 7, y + Math.round(unit * 0.014));
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accentHex;
  ctx.fillText(`${Math.round(audio.subPitchHz)} HZ`, x + bw - 7, y + Math.round(unit * 0.014));
  ctx.restore();
}

export function drawLeadPitchBox(ctx, x, y, bw, bh, audio, palette, unit) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 10, 0.78)';
  ctx.fillRect(x, y, bw, bh);
  ctx.strokeStyle = audio.leadPresence > 0.35 ? palette.accentHex : palette.dimHex;
  ctx.lineWidth = Math.max(1, unit * 0.0015);
  ctx.strokeRect(x, y, bw, bh);

  ctx.strokeStyle = palette.gridHex;
  for (let r = 1; r < 4; r++) {
    const gy = y + (bh * r) / 4;
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + bw, gy); ctx.stroke();
  }

  const hist = audio.leadPitchHistory;
  const pres = audio.leadPresenceHistory;
  const len = hist.length;
  const topPad = bh * 0.22;
  const spanH = bh * 0.68;

  ctx.strokeStyle = palette.accentHex;
  ctx.lineWidth = Math.max(1.8, unit * 0.0022);
  ctx.beginPath();
  let penDown = false;
  for (let i = 0; i < len; i++) {
    const idx = (audio.leadHistIdx + i) % len;
    if (pres[idx] < 0.1) { penDown = false; continue; }
    const px = x + (i / (len - 1)) * bw;
    const py = y + topPad + (1 - hist[idx]) * spanH;
    if (!penDown) { ctx.moveTo(px, py); penDown = true; }
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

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

export function drawSoundSignatureDock(ctx, w, h, audio, palette, params, unit) {
  const isTall = h / w > 1.4;
  if (!isTall) {
    const sz = unit * 0.135;
    drawLissajousBox(ctx, w * 0.06, h * 0.57, sz, sz, audio, palette, params, unit);
    return;
  }

  const bayY = h * 0.588;
  const boxH = unit * 0.118;
  const leftX = w * 0.076;
  const totalW = w * 0.764;
  const gap = w * 0.018;

  const xyW = boxH;
  const remW = totalW - xyW - gap * 2;
  const subW = remW * 0.50;
  const leadW = remW * 0.50;

  drawLissajousBox(ctx, leftX, bayY, xyW, boxH, audio, palette, params, unit);
  drawSub808WaveBox(ctx, leftX + xyW + gap, bayY, subW, boxH, audio, palette, unit);
  drawLeadPitchBox(ctx, leftX + xyW + gap * 2 + subW, bayY, leadW, boxH, audio, palette, unit);
}

export function drawDualBrutalistBarcode(ctx, x, y, bw, bh, audio, palette, unit) {
  ctx.save();
  const topH = bh * 0.62;
  const botY = y + topH + bh * 0.08;
  const botH = bh * 0.30;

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
