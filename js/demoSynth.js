/**
 * High-Intensity Chaotic Industrial / Rage / Clipped-808 Demo Beat Synthesizer (144 BPM)
 * Modeled with massive clipped 808 pitch-sliding sub bass, crisp trap claps,
 * frantic hi-hat ratchets, and screeching bitcrushed/acid lead arpeggios so you can
 * stress-test brickwalled chaos & 6-stem recognition immediately!
 */
export async function generateIndustrialDemoBeat() {
  const sampleRate = 44100;
  const bpm = 144;
  const beatDur = 60 / bpm;
  const stepDur = beatDur / 4; // 16th note
  const bars = 8;
  const totalSteps = bars * 16;
  const duration = totalSteps * stepDur;

  const ctx = new OfflineAudioContext(2, Math.ceil(sampleRate * duration), sampleRate);

  // Brutal soft-clip master clipper (just like hot SoundCloud/rage/industrial masters!)
  function makeHardClipCurve(drive = 12) {
    const n = 4096;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * drive) * 0.96;
    }
    return curve;
  }

  const masterBus = ctx.createGain();
  masterBus.gain.value = 1.0;

  const masterClip = ctx.createWaveShaper();
  masterClip.curve = makeHardClipCurve(2.6);
  masterClip.oversample = '2x';

  masterBus.connect(masterClip);
  masterClip.connect(ctx.destination);

  const noiseBuf = ctx.createBuffer(2, sampleRate * 2, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = noiseBuf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const subDriveCurve = makeHardClipCurve(7.5);
  const leadDriveCurve = makeHardClipCurve(5.2);

  // Crushing clipped 808 sub-bass note with pitch bend + kick punch
  function triggerClipped808(t, freqStart, freqEnd, dur, accent = 1.0) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart * 2.4, t);
    osc.frequency.exponentialRampToValueAtTime(freqStart, t + 0.032);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur * 0.85);

    const shaper = ctx.createWaveShaper();
    shaper.curve = subDriveCurve;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(1.15 * accent, t + 0.004);
    gain.gain.setValueAtTime(0.95 * accent, t + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(shaper);
    shaper.connect(gain);
    gain.connect(masterBus);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Razor-sharp layered trap clap / metallic snare
  function triggerClap(t, vel = 1.0, panVal = 0) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = panVal;
    pan.connect(masterBus);

    // Triple micro-flam burst for realistic snapping clap
    const flamOffsets = [0, 0.011, 0.022];
    for (const off of flamOffsets) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 1.2;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.75 * vel, t + off);
      env.gain.exponentialRampToValueAtTime(0.001, t + off + (off === 0.022 ? 0.16 : 0.035));

      src.connect(bp);
      bp.connect(env);
      env.connect(pan);
      src.start(t + off);
      src.stop(t + off + 0.18);
    }
  }

  // Crisp rapid hi-hat ticks & 32nd-note trap rolls
  function triggerHat(t, vel = 0.55, panVal = 0, open = false) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = open ? 7200 : 9800;

    const env = ctx.createGain();
    const dur = open ? 0.16 : 0.032;
    env.gain.setValueAtTime(0.55 * vel, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const pan = ctx.createStereoPanner();
    pan.pan.value = panVal;

    src.connect(hp);
    hp.connect(env);
    env.connect(pan);
    pan.connect(masterBus);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  // Screaming high-pitched FM / chiptune acid lead (cuts right over clipped 808s!)
  function triggerChaosLead(t, freq, dur, panVal = 0) {
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    car.type = 'sawtooth';
    mod.type = 'square';

    car.frequency.setValueAtTime(freq, t);
    car.frequency.exponentialRampToValueAtTime(freq * 1.03, t + dur * 0.5);
    mod.frequency.setValueAtTime(freq * 2.01, t);
    modGain.gain.setValueAtTime(freq * 1.4, t);
    modGain.gain.exponentialRampToValueAtTime(freq * 0.15, t + dur);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(5200, freq * 2.2), t);
    bp.Q.value = 3.5;

    const shaper = ctx.createWaveShaper();
    shaper.curve = leadDriveCurve;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, t);
    env.gain.linearRampToValueAtTime(0.46, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, t + dur);

    const pan = ctx.createStereoPanner();
    pan.pan.value = panVal;

    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(bp);
    bp.connect(shaper);
    shaper.connect(env);
    env.connect(pan);
    pan.connect(masterBus);

    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.02);
    mod.stop(t + dur + 0.02);
  }

  // Bar 0: Crisp minimal clap + rapid hi-hat intro -> Bar 1-3: Crushing 808 + Acid -> Bar 4-7: Full Chaos + Chiptune Lead!
  const subNotes = [46.25, 46.25, 55.0, 46.25, 61.74, 46.25, 41.20, 51.91]; // F#1, A1, B1, E1, G#1
  const leadArp = [1108.7, 1480.0, 1661.2, 2217.5, 1975.5, 1480.0, 1318.5, 2960.0];

  for (let step = 0; step < totalSteps; step++) {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const t = step * stepDur;

    // Claps on 4 and 12 (plus snare roll buildup at end of bar 0!)
    if (s === 4 || s === 12) {
      triggerClap(t, 1.0, s === 4 ? -0.15 : 0.15);
    }
    if (bar === 0 && s >= 12) {
      triggerClap(t, 0.7 + (s - 12) * 0.1, (s % 2 === 0 ? -0.35 : 0.35));
      if (s === 15) triggerClap(t + stepDur * 0.5, 0.95, 0);
    }

    // Driving hi-hats with 32nd-note trap ratchets
    if (s % 2 === 0) {
      triggerHat(t, 0.65, s % 4 === 0 ? -0.5 : 0.5, s === 10);
    }
    if (s === 7 || s === 14 || s === 15) {
      triggerHat(t, 0.55, 0.65);
      triggerHat(t + stepDur * 0.5, 0.45, -0.65);
    }

    // Massive clipped 808s enter on Bar 1!
    if (bar >= 1) {
      const hitSteps = [0, 3, 6, 8, 10, 14];
      if (hitSteps.includes(s)) {
        const f0 = subNotes[(bar + (s >= 8 ? 2 : 0) + (s === 14 ? 3 : 0)) % subNotes.length];
        const f1 = s === 14 ? f0 * 1.35 : f0 * 0.96; // Pitch slide on step 14!
        const dur = (s === 0 || s === 8) ? stepDur * 2.8 : stepDur * 1.9;
        triggerClipped808(t, f0, f1, dur, s === 0 || s === 8 ? 1.15 : 0.95);
      }
    }

    // Screaming chiptune / FM acid lead arpeggio on bars 3..7
    if (bar >= 3 && (s % 2 === 0 || (bar >= 5 && s % 3 === 0))) {
      const noteIdx = (step + bar * 3) % leadArp.length;
      const pan = ((step % 4) - 1.5) * 0.48;
      triggerChaosLead(t, leadArp[noteIdx], stepDur * (bar >= 5 ? 1.3 : 1.7), pan);
    }
  }

  return await ctx.startRendering();
}
