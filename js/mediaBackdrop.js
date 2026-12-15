/**
 * Audio-Reactive Cover-Art & Looping Video Backdrop / 3D Slab Reactor
 * Supports Image (.png/.jpg/.webp) and Video (.mp4/.webm) uploads:
 * - Mode 'backdrop': Renders cover art/video behind the visualizer with 808 shock zoom,
 *   snare chromatic RGB split, dark vignette, and user-adjustable opacity & blend mode.
 * - Mode 'slab3d': Renders cover art/video as a floating beveled 3D tilted album slab
 *   reacting to stereo balance & kick recoil!
 * - extractPalette(): Samples dominant vibrant Accent + Secondary hex colors directly from the artwork!
 */
export class MediaBackdrop {
  constructor() {
    this.element = null;     // HTMLImageElement or HTMLVideoElement
    this.isVideo = false;
    this.mode = 'off';       // 'off' | 'backdrop' | 'slab3d'
    this.opacity = 0.65;
    this.blendMode = 'screen'; // 'normal' | 'screen' | 'lighter'
    this.objectUrl = null;
    this.tiltX = 0;
    this.tiltY = 0;
  }

  async loadFile(file) {
    this.clear();
    const url = URL.createObjectURL(file);
    this.objectUrl = url;

    if (file.type.startsWith('video/')) {
      const vid = document.createElement('video');
      vid.src = url;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        vid.onloadeddata = resolve;
        vid.onerror = reject;
      });
      await vid.play().catch(() => {});
      this.element = vid;
      this.isVideo = true;
    } else {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      img.src = url;
      this.element = img;
      this.isVideo = false;
    }

    if (this.mode === 'off') this.mode = 'backdrop';
    return { isVideo: this.isVideo, name: file.name };
  }

  clear() {
    if (this.element && this.isVideo) {
      try { this.element.pause(); } catch (_) {}
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.element = null;
    this.isVideo = false;
  }

  get hasMedia() {
    return !!this.element;
  }

  _getDimensions() {
    if (!this.element) return { mw: 0, mh: 0 };
    return this.isVideo
      ? { mw: this.element.videoWidth || 640, mh: this.element.videoHeight || 640 }
      : { mw: this.element.naturalWidth || 640, mh: this.element.naturalHeight || 640 };
  }

  /**
   * Renders warped cover-art/video behind the foreground visualizer
   */
  renderBackdrop(ctx, w, h, audio, palette, params, timeSec) {
    if (!this.element || this.mode !== 'backdrop') return;
    const { mw, mh } = this._getDimensions();
    if (!mw || !mh) return;

    // Cover-fit crop calculation
    const scale = Math.max(w / mw, h / mh) * (1.06 + audio.sub * 0.055 + audio.recoil * 0.045 * params.recoil);
    const dw = mw * scale;
    const dh = mh * scale;
    const dx = (w - dw) * 0.5;
    const dy = (h - dh) * 0.5;

    ctx.save();
    ctx.globalAlpha = this.opacity;
    ctx.drawImage(this.element, dx, dy, dw, dh);

    // Chromatic RGB split ghost on snare/kick transients!
    const split = params.glitch * (audio.snarePulse * 24 + audio.kickPulse * 14);
    if (split > 2) {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = this.opacity * 0.42;
      ctx.drawImage(this.element, dx - split, dy, dw, dh);
      ctx.drawImage(this.element, dx + split, dy, dw, dh);
    }

    // Dark moody contrast grade so foreground industrial visuals pop razor-sharp!
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = palette.bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  /**
   * Renders cover art/video as a floating, stereo-tilting 3D beveled center monolith slab!
   */
  renderSlab3D(ctx, w, h, audio, palette, params, timeSec, dt) {
    if (!this.element || this.mode !== 'slab3d') return;
    const { mw, mh } = this._getDimensions();
    if (!mw || !mh) return;

    const unit = Math.min(w, h);
    const isTall = h / w > 1.4;
    const cx = w * 0.5;
    const cy = isTall ? h * 0.39 : h * 0.45;

    // Smooth stereo-driven 3D tilt
    const targetTilt = (audio.rmsR - audio.rmsL) * 0.45 + Math.sin(timeSec * 1.1) * 0.08;
    this.tiltX += (targetTilt - this.tiltX) * Math.min(1, dt * 8);

    const slabSize = unit * (0.44 + audio.sub * 0.035 + audio.recoil * 0.03 * params.recoil);
    const skewY = this.tiltX * 0.18;
    const scaleX = 1 - Math.abs(this.tiltX) * 0.16;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(scaleX, skewY, 0, 1, 0, 0);

    const half = slabSize * 0.5;
    const cut = slabSize * 0.08;

    // Drop shadow behind 3D slab
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(-half + unit * 0.018, -half + unit * 0.022, slabSize, slabSize);

    // Chamfered industrial frame clip
    const pathSlab = () => {
      ctx.beginPath();
      ctx.moveTo(-half + cut, -half);
      ctx.lineTo(half, -half);
      ctx.lineTo(half, half - cut);
      ctx.lineTo(half - cut, half);
      ctx.lineTo(-half, half);
      ctx.lineTo(-half, -half + cut);
      ctx.closePath();
    };

    ctx.save();
    pathSlab();
    ctx.clip();

    // Square cover-crop inside slab
    const sqScale = Math.max(slabSize / mw, slabSize / mh);
    const dw = mw * sqScale, dh = mh * sqScale;
    ctx.globalAlpha = Math.max(0.45, this.opacity);
    ctx.drawImage(this.element, -dw * 0.5, -dh * 0.5, dw, dh);

    // Subtle specular sheen sweep across slab surface
    const sheenX = ((timeSec * 0.35) % 2 - 1) * slabSize;
    const sheen = ctx.createLinearGradient(sheenX - slabSize * 0.3, -half, sheenX + slabSize * 0.3, half);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-half, -half, slabSize, slabSize);
    ctx.restore();

    // Glowing metallic bevel frame
    pathSlab();
    ctx.strokeStyle = audio.kickPulse > 0.5 ? palette.hotHex : palette.accentHex;
    ctx.lineWidth = Math.max(2.4, unit * 0.004);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Samples uploaded cover art / video frame to extract dominant vibrant Accent & Secondary hex colors!
   */
  extractPalette() {
    if (!this.element) return null;
    try {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.element, 0, 0, 48, 48);
      const data = ctx.getImageData(0, 0, 48, 48).data;

      // Bucket hues & pick most vibrant high-saturation accent + contrasting secondary!
      let bestAccent = [255, 72, 0], bestAccScore = -1;
      let bestSec = [210, 220, 235], bestSecScore = -1;
      let avgR = 0, avgG = 0, avgB = 0, count = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        avgR += r; avgG += g; avgB += b; count++;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const sat = max > 0 ? (max - min) / max : 0;
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const score = sat * 1.4 + (lum > 0.25 && lum < 0.85 ? 0.6 : 0.1);
        if (score > bestAccScore) {
          bestAccScore = score;
          bestAccent = [r, g, b];
        }
      }

      // Find contrasting secondary color far in RGB space from bestAccent
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const dist = Math.hypot(r - bestAccent[0], g - bestAccent[1], b - bestAccent[2]);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const score = dist * 0.008 + (lum > 0.45 ? 0.55 : 0);
        if (score > bestSecScore) {
          bestSecScore = score;
          bestSec = [r, g, b];
        }
      }

      const toHex = ([r, g, b]) =>
        '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

      const bg = [
        Math.round((avgR / count) * 0.08),
        Math.round((avgG / count) * 0.08),
        Math.round((avgB / count) * 0.10)
      ];

      return {
        accentHex: toHex(bestAccent),
        secondaryHex: toHex(bestSec),
        bgHex: toHex(bg)
      };
    } catch (_) {
      return null;
    }
  }
}
