/**
 * Zero-Editing Instagram Fragment Video Exporter
 * Muxes 60fps Master Canvas video stream + live Web Audio MediaStreamAudioDestination
 * automatically over the exact [inTime, outTime] beat fragment and downloads immediately.
 */
export class VideoExporter {
  constructor(canvas, audioEngine) {
    this.canvas = canvas;
    this.audio = audioEngine;
    this.recorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.aborted = false;
    this.startTimeMs = 0;
    this.targetDurationSec = 0;
    this.selectedMime = this.detectBestMimeType();
  }

  detectBestMimeType() {
    if (typeof MediaRecorder === 'undefined') {
      return { mime: '', ext: 'webm', label: 'UNSUPPORTED' };
    }
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4', label: 'MP4 (H.264)' },
      { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4', label: 'MP4 (H.264)' },
      { mime: 'video/mp4', ext: 'mp4', label: 'MP4' },
      { mime: 'video/webm;codecs=vp9,opus', ext: 'webm', label: 'WEBM (VP9)' },
      { mime: 'video/webm;codecs=vp8,opus', ext: 'webm', label: 'WEBM (VP8)' },
      { mime: 'video/webm', ext: 'webm', label: 'WEBM' }
    ];
    for (const c of candidates) {
      if (MediaRecorder.isTypeSupported(c.mime)) {
        return c;
      }
    }
    return { mime: '', ext: 'webm', label: 'WEBM' };
  }

  startExport({ filenameBase, is1080p = true, onProgress, onComplete, onError }) {
    if (this.isRecording || !this.audio.buffer) return;
    if (typeof MediaRecorder === 'undefined') {
      onError?.('MediaRecorder API is not supported in this browser.');
      return;
    }

    this.aborted = false;
    this.chunks = [];
    this.targetDurationSec = Math.max(0.5, this.audio.outTime - this.audio.inTime);

    try {
      const videoStream = this.canvas.captureStream(60);
      const audioStream = this.audio.getExportAudioStream();

      const combinedTracks = [
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks()
      ];
      const combinedStream = new MediaStream(combinedTracks);

      const options = {
        videoBitsPerSecond: is1080p ? 14_000_000 : 8_000_000,
        audioBitsPerSecond: 256_000
      };
      if (this.selectedMime.mime) {
        options.mimeType = this.selectedMime.mime;
      }

      this.recorder = new MediaRecorder(combinedStream, options);
      this.recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          this.chunks.push(e.data);
        }
      };

      this.recorder.onstop = () => {
        this.isRecording = false;
        this.audio.onFragmentEnd = null;
        videoStream.getTracks().forEach((t) => t.stop());

        if (this.aborted) {
          onComplete?.({ aborted: true });
          return;
        }

        const blobType = this.selectedMime.mime || 'video/webm';
        const blob = new Blob(this.chunks, { type: blobType });
        const safeName = (filenameBase || 'FERRO_BEAT').replace(/[^a-zA-Z0-9_-]/g, '_');
        const fullFilename = `${safeName}.${this.selectedMime.ext}`;

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fullFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 15_000);

        onComplete?.({
          aborted: false,
          filename: fullFilename,
          sizeMb: (blob.size / (1024 * 1024)).toFixed(2)
        });
      };

      this.recorder.onerror = (ev) => {
        this.isRecording = false;
        this.audio.onFragmentEnd = null;
        onError?.(ev?.error?.message || 'Video encoding error');
      };

      // Hook audio end to stop recording cleanly at exact OUT timestamp
      this.audio.stop();
      this.audio.onFragmentEnd = () => {
        if (this.recorder && this.recorder.state === 'recording') {
          this.recorder.stop();
        }
      };

      this.isRecording = true;
      this.startTimeMs = performance.now();
      this.recorder.start(250);
      this.audio.play(this.audio.inTime);

      // Progress ticker
      const tick = () => {
        if (!this.isRecording) return;
        const elapsed = Math.min(this.targetDurationSec, (performance.now() - this.startTimeMs) / 1000);
        const pct = Math.min(100, (elapsed / this.targetDurationSec) * 100);
        onProgress?.({ elapsed, total: this.targetDurationSec, pct });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch (err) {
      this.isRecording = false;
      this.audio.onFragmentEnd = null;
      onError?.(err.message || String(err));
    }
  }

  abort() {
    if (!this.isRecording) return;
    this.aborted = true;
    this.audio.stop();
    if (this.recorder && this.recorder.state === 'recording') {
      this.recorder.stop();
    }
  }
}
