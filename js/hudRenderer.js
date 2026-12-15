/**
 * Industrial Producer Telemetry HUD & Baked Instagram Typography Renderer
 * - Automatically positioned inside Instagram's Reels/Feed safe zones
 * - Displays live 808 pitch, Lead Synth freq, Clipping Chaos, 6-stem mini meters,
 *   corner registration marks, 96-band side micro-rulers, and kick-reactive title split.
 */

const FONT_FAMILIES = {
  chakra: '"Chakra Petch", "Space Grotesk", sans-serif',
  syne: '"Syne", "Space Grotesk", sans-serif',
  space: '"Space Grotesk", sans-serif',
  mono: '"JetBrains Mono", monospace'
};

export class HudRenderer {
  formatTimecode(sec) {
    const s = Math.max(0, sec);
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    const cs = Math.floor((s - Math.floor(s)) * 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(cs).padStart(2, '0')}`;
  }

  render(ctx, w, h, audio, palette, state, timeSec, overrideCurTime = null) {
    if (state.hudDensity === 'raw') return;

    const unit = Math.min(w, h);
    const isTall = h / w > 1.4;
    const isWide = w / h > 1.35; // 16:9 YouTube Type Beat widescreen framing!
    const isFull = state.hudDensity === 'full';
    const marginX = isWide ? w * 0.045 : w * 0.068;

    const topSafeY = isTall ? h * 0.112 : h * 0.055;
    const botSafeY = isTall ? h * 0.795 : h * 0.935;

    ctx.save();

    // 1) Precision Corner Registration Brackets (kick-reactive + snare flash!)
    this._drawCornerBrackets(ctx, marginX, topSafeY, w - marginX * 2, botSafeY - topSafeY, unit, palette, audio);

    if (isFull) {
      this._drawSideMicroRulers(ctx, w, topSafeY + unit * 0.08, botSafeY - unit * 0.08, unit, palette, audio);
      this._drawTopTelemetryBar(ctx, marginX, topSafeY, w - marginX * 2, unit, audio, palette, state, timeSec, overrideCurTime);
    }

    // 2) Main Baked Artist / Beat Typography Block + 6-Stem Mini Meters (100% clear of platform UI!)
    const blockBottomY = botSafeY - unit * 0.016;
    const blockLeft = marginX + unit * 0.012;
    const blockW = isTall ? w * 0.764 : (w - blockLeft * 2);
    this._drawBeatIdentityBlock(ctx, blockLeft, blockBottomY, blockW, unit, audio, palette, state, isFull, overrideCurTime);

    ctx.restore();
  }

  _drawCornerBrackets(ctx, x, y, bw, bh, unit, palette, audio) {
    const len = unit * 0.034;
    const pulse = (audio.kickPulse * 0.008 + audio.snarePulse * 0.005) * unit;
    ctx.strokeStyle = audio.snarePulse > 0.5 ? palette.hotHex : (audio.kickPulse > 0.55 ? palette.accentHex : palette.secondaryHex);
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = Math.max(1.5, unit * 0.0024);

    const drawCorner = (cx, cy, sx, sy) => {
      ctx.beginPath();
      ctx.moveTo(cx + sx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * len);
      ctx.stroke();
    };

    drawCorner(x - pulse, y - pulse, 1, 1);
    drawCorner(x + bw + pulse, y - pulse, -1, 1);
    drawCorner(x - pulse, y + bh + pulse, 1, -1);
    drawCorner(x + bw + pulse, y + bh + pulse, -1, -1);
    ctx.globalAlpha = 1;
  }

  _drawSideMicroRulers(ctx, w, y0, y1, unit, palette, audio) {
    const ticks = 48;
    const hSpan = y1 - y0;
    const leftX = w * 0.024;
    const rightX = w - w * 0.024;

    ctx.save();
    for (let i = 0; i <= ticks; i++) {
      const ty = y0 + (i / ticks) * hSpan;
      const major = i % 8 === 0;
      const bIdx = Math.min(95, Math.floor((i / ticks) * 90));
      const bVal = audio.logBands[bIdx];
      const delta = audio.logBandsContrast[bIdx];
      const tickLen = unit * (major ? 0.015 : 0.006) + bVal * unit * 0.014 + delta * unit * 0.008;

      ctx.strokeStyle = delta > 0.5 || (i % 4 === 0 && audio.hatPulse > 0.5)
        ? palette.hotHex
        : (bVal > 0.58 ? palette.accentHex : palette.dimHex);
      ctx.lineWidth = major ? unit * 0.0018 : unit * 0.0011;
      ctx.globalAlpha = 0.35 + bVal * 0.65;

      ctx.beginPath();
      ctx.moveTo(leftX, ty);
      ctx.lineTo(leftX + tickLen, ty);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rightX, ty);
      ctx.lineTo(rightX - tickLen, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawTopTelemetryBar(ctx, x, y, bw, unit, audio, palette, state, timeSec, overrideCurTime = null) {
    const padX = unit * 0.018;
    const rowY = y + unit * 0.025;

    // Live pulsing hazard indicator (turns white-hot on overdrive clipping!)
    const overdrive = audio.clipRatio > 0.3;
    const blink = Math.sin(timeSec * 7.5) > -0.2 || audio.kickPulse > 0.4;
    ctx.fillStyle = overdrive ? palette.hotHex : (blink ? palette.accentHex : palette.dimHex);
    ctx.fillRect(x + padX, rowY - unit * 0.011, unit * 0.011, unit * 0.011);

    ctx.font = `700 ${Math.round(unit * 0.0145)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.hotHex;
    ctx.textAlign = 'left';
    const prefix = audio.isLiveInput ? 'LIVE.DAW' : (overdrive ? 'OVR.CLIP' : 'SYS.REC');
    ctx.fillText(
      `${prefix} // ${state.modeCode} // ${state.bpm} BPM`,
      x + padX + unit * 0.019,
      rowY
    );

    const curT = overrideCurTime !== null ? overrideCurTime : audio.getCurrentTime();
    const relTime = Math.max(0, curT - audio.inTime);
    const fragDur = Math.max(0.1, audio.outTime - audio.inTime);
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accentHex;
    ctx.fillText(
      audio.isLiveInput ? `LIVE // ${this.formatTimecode(timeSec)}` : `TC ${this.formatTimecode(relTime)} / ${this.formatTimecode(fragDur)}`,
      x + bw - padX,
      rowY
    );

    const lineY = rowY + unit * 0.013;
    ctx.strokeStyle = palette.gridHex;
    ctx.lineWidth = Math.max(1, unit * 0.0014);
    ctx.beginPath();
    ctx.moveTo(x + padX, lineY);
    ctx.lineTo(x + bw - padX, lineY);
    ctx.stroke();

    // Row 2: Live 808 Pitch + Lead Synth Pitch + Clipping Chaos + dBFS!
    const subY = lineY + unit * 0.019;
    ctx.font = `700 ${Math.round(unit * 0.011)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = palette.secondaryHex;
    ctx.textAlign = 'left';
    const leadStr = audio.leadPresence > 0.16 ? `${Math.round(audio.leadPitchHz)}HZ` : '---';
    ctx.fillText(
      `808: ${Math.round(audio.subPitchHz)}HZ · LEAD: ${leadStr} · CHAOS: ${Math.round(audio.chaos * 100)}%`,
      x + padX,
      subY
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = audio.dbPeak > -1.0 ? palette.hotHex : palette.secondaryHex;
    const dbStr = audio.dbPeak > -59 ? `${audio.dbPeak.toFixed(1)} dBFS` : '-INF dBFS';
    ctx.fillText(
      `${state.keyTag || 'RAW'} · ${dbStr}`,
      x + bw - padX,
      subY
    );
  }

  _drawBeatIdentityBlock(ctx, x, bottomY, bw, unit, audio, palette, state, isFull, overrideCurTime = null) {
    // Dark translucent plate for razor-sharp contrast over chaotic visuals
    const plateH = isFull ? unit * 0.132 : unit * 0.102;
    const plateY = bottomY - plateH;
    const plateGrad = ctx.createLinearGradient(x, plateY, x, bottomY);
    plateGrad.addColorStop(0, 'rgba(5, 6, 9, 0.0)');
    plateGrad.addColorStop(0.26, 'rgba(5, 6, 9, 0.72)');
    plateGrad.addColorStop(1, 'rgba(5, 6, 9, 0.88)');
    ctx.fillStyle = plateGrad;
    ctx.fillRect(x - unit * 0.012, plateY, bw + unit * 0.024, plateH + unit * 0.01);

    // Fragment Progress Rail
    const railH = Math.max(4, unit * 0.0052);
    const railY = bottomY - railH;
    const curT = overrideCurTime !== null ? overrideCurTime : audio.getCurrentTime();
    const fragDur = Math.max(0.1, audio.outTime - audio.inTime);
    const progress = audio.isLiveInput ? 1 : Math.max(0, Math.min(1, (curT - audio.inTime) / fragDur));

    if (isFull) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x, railY, bw, railH);
      ctx.fillStyle = palette.accentHex;
      ctx.fillRect(x, railY, bw * progress, railH);

      // 6-Stem Mini Sound-Recognition Bar Array (808, KCK, CLP, LED, HAT, CHS)
      const mNames = ['808', 'KCK', 'CLP', 'LED', 'HAT', 'CHS'];
      const mVals = [audio.sub, audio.kickPulse, audio.snarePulse, audio.leadPresence, audio.hatPulse, audio.chaos];
      const mW = unit * 0.020;
      const mGap = unit * 0.007;
      const totalMW = mNames.length * (mW + mGap) - mGap;
      const startMX = x + bw - totalMW;
      const mBaseY = railY - unit * 0.022;
      const mMaxH = unit * 0.048;

      ctx.font = `700 ${Math.round(unit * 0.0078)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';

      for (let i = 0; i < mNames.length; i++) {
        const mx = startMX + i * (mW + mGap);
        const v = Math.min(1, mVals[i]);
        const mh = Math.max(3, v * mMaxH);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(mx, mBaseY - mMaxH, mW, mMaxH);
        ctx.fillStyle = v > 0.65 ? palette.hotHex : (v > 0.28 ? palette.accentHex : palette.secondaryHex);
        ctx.fillRect(mx, mBaseY - mh, mW, mh);

        ctx.fillStyle = v > 0.45 ? palette.hotHex : palette.dimHex;
        ctx.fillText(mNames[i], mx + mW * 0.5, mBaseY + unit * 0.012);
      }
    }

    // Optional uploaded artwork / logo badge
    let textX = x;
    const badgeSize = unit * 0.086;
    const titleBaseY = railY - (isFull ? unit * 0.036 : unit * 0.016);

    if (state.logoImage) {
      const bx = x;
      const by = titleBaseY - badgeSize + unit * 0.012;
      ctx.save();
      const cut = badgeSize * 0.16;
      ctx.beginPath();
      ctx.moveTo(bx + cut, by);
      ctx.lineTo(bx + badgeSize, by);
      ctx.lineTo(bx + badgeSize, by + badgeSize - cut);
      ctx.lineTo(bx + badgeSize - cut, by + badgeSize);
      ctx.lineTo(bx, by + badgeSize);
      ctx.lineTo(bx, by + cut);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(state.logoImage, bx, by, badgeSize, badgeSize);
      ctx.restore();

      ctx.strokeStyle = palette.accentHex;
      ctx.lineWidth = Math.max(1.5, unit * 0.0022);
      ctx.beginPath();
      ctx.moveTo(bx + cut, by);
      ctx.lineTo(bx + badgeSize, by);
      ctx.lineTo(bx + badgeSize, by + badgeSize - cut);
      ctx.lineTo(bx + badgeSize - cut, by + badgeSize);
      ctx.lineTo(bx, by + badgeSize);
      ctx.lineTo(bx, by + cut);
      ctx.closePath();
      ctx.stroke();

      textX = bx + badgeSize + unit * 0.022;
    }

    // Bold Industrial Track Title with switchable Typography Pack & Kick RGB Split!
    const title = (state.title || 'UNTITLED_BEAT').toUpperCase();
    const artist = (state.artist || '').toUpperCase();
    const titleSize = Math.round(unit * (0.046 + audio.kickPulse * 0.002));
    const fontFamily = FONT_FAMILIES[state.fontPreset || 'chakra'] || FONT_FAMILIES.chakra;

    ctx.font = `700 ${titleSize}px ${fontFamily}`;
    ctx.textAlign = 'left';

    const splitAmt = state.params.glitch * (audio.kickPulse * 0.75 + audio.snarePulse * 0.9 + audio.chaos * 0.35) * unit * 0.0085;
    if (splitAmt > 0.6) {
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = palette.accentHex;
      ctx.fillText(title, textX - splitAmt, titleBaseY - unit * 0.026);
      ctx.fillStyle = '#00f0ff';
      ctx.fillText(title, textX + splitAmt, titleBaseY - unit * 0.026);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = palette.hotHex;
    ctx.fillText(title, textX, titleBaseY - unit * 0.026);

    if (artist) {
      ctx.font = `700 ${Math.round(unit * 0.017)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.accentHex;
      ctx.fillText(artist, textX, titleBaseY + unit * 0.004);
    }

    if (isFull) {
      const tagY = titleBaseY - unit * 0.078;
      ctx.fillStyle = palette.accentHex;
      ctx.fillRect(textX, tagY, unit * 0.034, unit * 0.005);
      ctx.font = `700 ${Math.round(unit * 0.0108)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.secondaryHex;
      ctx.fillText(`FRAGMENT // ${state.aspectLabel}`, textX + unit * 0.044, tagY + unit * 0.0052);
    }
  }
}
