import { Muxer, ArrayBufferTarget } from './vendor/mp4-muxer.mjs';

/**
 * Deterministic 60.00 FPS Faster-Than-Realtime MP4 Exporter (WebCodecs + self-hosted mp4-muxer)
 * - Zero dropped frames even on slow laptops
 * - Guaranteed Instagram / TikTok / YouTube native H.264 (avc1) + AAC (mp4a.40.2) MP4 output
 * - Seamless loop micro-fade option (0.08s fade-in/out eliminates click on Reels / Spotify Canvas)
 */
export class OfflineMp4Exporter {
  constructor() {
    this.isExporting = false;
    this.aborted = false;
  }

  static isSupported() {
    return (
      typeof VideoEncoder !== 'undefined' &&
      typeof AudioEncoder !== 'undefined' &&
      typeof VideoFrame !== 'undefined' &&
      typeof AudioData !== 'undefined'
    );
  }

  async _pickVideoCodec(width, height, bitrate, fps) {
    const candidates = ['avc1.640032', 'avc1.4d0032', 'avc1.4d002a', 'avc1.42002a'];
    for (const codec of candidates) {
      try {
        const res = await VideoEncoder.isConfigSupported({
          codec,
          width,
          height,
          bitrate,
          framerate: fps,
          hardwareAcceleration: 'prefer-hardware'
        });
        if (res.supported) return codec;
      } catch (_) {}
    }
    return null;
  }

  async export({
    canvas,
    audioBuffer,
    inTime,
    outTime,
    fps = 60,
    is1080p = true,
    loopFade = true,
    filenameBase = 'FERRO_BEAT',
    renderFrameAt, // (absTimeSec, relTimeSec, dt) => void
    onProgress,
    onComplete,
    onError
  }) {
    if (this.isExporting || !audioBuffer) return;
    if (!OfflineMp4Exporter.isSupported()) {
      onError?.('WebCodecs API unavailable in this browser.');
      return;
    }

    this.isExporting = true;
    this.aborted = false;

    const width = canvas.width & ~1;
    const height = canvas.height & ~1;
    const duration = Math.max(0.5, outTime - inTime);
    const totalFrames = Math.ceil(duration * fps);
    const dt = 1 / fps;
    const bitrate = is1080p ? 14_000_000 : 8_000_000;
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = 2;

    try {
      const videoCodec = await this._pickVideoCodec(width, height, bitrate, fps);
      if (!videoCodec) {
        throw new Error('H.264 hardware/software WebCodecs encoding unavailable');
      }

      const audioSupport = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: numChannels,
        bitrate: 256_000
      });
      if (!audioSupport.supported) {
        throw new Error('AAC WebCodecs encoding unavailable');
      }

      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: { codec: 'avc', width, height },
        audio: { codec: 'aac', sampleRate, numberOfChannels: numChannels },
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset'
      });

      let encoderErr = null;
      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => { encoderErr = e; }
      });
      videoEncoder.configure({
        codec: videoCodec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware'
      });

      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (e) => { encoderErr = e; }
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: numChannels,
        bitrate: 256_000
      });

      // 1) Encode exact [inTime, outTime] stereo audio fragment (with optional 0.08s seamless loop micro-fade!)
      const startSample = Math.max(0, Math.floor(inTime * sampleRate));
      const totalSamples = Math.min(audioBuffer.length - startSample, Math.floor(duration * sampleRate));
      const ch0Src = audioBuffer.getChannelData(0);
      const ch1Src = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0Src;
      const fadeSamples = loopFade ? Math.min(Math.floor(sampleRate * 0.08), Math.floor(totalSamples * 0.2)) : 0;

      const chunkSize = 4096;
      for (let off = 0; off < totalSamples; off += chunkSize) {
        if (this.aborted || encoderErr) break;
        const count = Math.min(chunkSize, totalSamples - off);
        const planar = new Float32Array(count * 2);

        for (let i = 0; i < count; i++) {
          const gIdx = off + i;
          let env = 1.0;
          if (fadeSamples > 0) {
            if (gIdx < fadeSamples) env = gIdx / fadeSamples;
            else if (gIdx > totalSamples - fadeSamples) env = Math.max(0, (totalSamples - gIdx) / fadeSamples);
          }
          planar[i] = (ch0Src[startSample + gIdx] || 0) * env;
          planar[count + i] = (ch1Src[startSample + gIdx] || 0) * env;
        }

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: count,
          numberOfChannels: 2,
          timestamp: Math.round((off / sampleRate) * 1_000_000),
          data: planar
        });
        audioEncoder.encode(audioData);
        audioData.close();

        while (audioEncoder.encodeQueueSize > 16) {
          await new Promise(r => setTimeout(r, 4));
        }
      }

      // 2) Render & encode every single video frame deterministically at exact 60.00 FPS!
      const startWall = performance.now();
      for (let f = 0; f < totalFrames; f++) {
        if (this.aborted || encoderErr) break;
        const relTime = f * dt;
        const absTime = inTime + relTime;

        renderFrameAt(absTime, relTime, dt);

        const timestampUs = Math.round(relTime * 1_000_000);
        const durationUs = Math.round(dt * 1_000_000);
        const frame = new VideoFrame(canvas, { timestamp: timestampUs, duration: durationUs });
        videoEncoder.encode(frame, { keyFrame: f % 120 === 0 });
        frame.close();

        // Backpressure control & live progress update
        while (videoEncoder.encodeQueueSize > 6) {
          await new Promise(r => setTimeout(r, 4));
        }
        if (f % 3 === 0 || f === totalFrames - 1) {
          const pct = ((f + 1) / totalFrames) * 100;
          const speedX = ((relTime + dt) / Math.max(0.05, (performance.now() - startWall) / 1000)).toFixed(1);
          onProgress?.({
            elapsed: relTime,
            total: duration,
            pct,
            frame: f + 1,
            totalFrames,
            speedX
          });
          await new Promise(r => setTimeout(r, 0));
        }
      }

      if (encoderErr) throw encoderErr;

      if (this.aborted) {
        try { videoEncoder.close(); } catch (_) {}
        try { audioEncoder.close(); } catch (_) {}
        this.isExporting = false;
        onComplete?.({ aborted: true });
        return;
      }

      await videoEncoder.flush();
      await audioEncoder.flush();
      videoEncoder.close();
      audioEncoder.close();
      muxer.finalize();

      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      const safeName = (filenameBase || 'FERRO_BEAT').replace(/[^a-zA-Z0-9_-]/g, '_');
      const fullFilename = `${safeName}.mp4`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fullFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15_000);

      this.isExporting = false;
      onComplete?.({
        aborted: false,
        filename: fullFilename,
        sizeMb: (blob.size / (1024 * 1024)).toFixed(2),
        mode: 'FAST 60FPS MP4'
      });
    } catch (err) {
      this.isExporting = false;
      onError?.(err?.message || String(err));
    }
  }

  abort() {
    if (this.isExporting) this.aborted = true;
  }
}
