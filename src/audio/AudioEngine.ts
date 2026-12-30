import type { AudioMix, TrackId } from '../data/catalog';

const TRACK_SCALES: Record<TrackId, number[]> = {
  // Warm major pentatonic (Cmaj9 calm spa)
  'warm-sanctuary': [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  // Deep meditative F-minor / Dorian temple bowl tones
  'tibetan-stillness': [174.61, 207.65, 233.08, 261.63, 311.13, 349.23, 392.0, 466.16],
  // Soft nostalgic D-major / B-minor felt piano
  'midnight-piano': [220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
};

const TRACK_CHORDS: Record<TrackId, number[][]> = {
  'warm-sanctuary': [
    [130.81, 196.0, 246.94, 293.66], // Cmaj9
    [110.0, 164.81, 196.0, 261.63],  // Am7
    [116.54, 174.61, 220.0, 261.63], // Bbmaj9
    [146.83, 220.0, 261.63, 329.63], // Dm9
  ],
  'tibetan-stillness': [
    [87.31, 130.81, 174.61, 233.08], // F5/add4 temple drone
    [77.78, 116.54, 155.56, 233.08], // Eb5 deep stillness
    [98.0, 146.83, 196.0, 261.63],   // Gsus4
    [87.31, 130.81, 196.0, 261.63],  // Fadd9
  ],
  'midnight-piano': [
    [146.83, 220.0, 277.18, 329.63], // Dmaj7
    [123.47, 185.0, 220.0, 293.66],  // Bm7
    [98.0, 146.83, 196.0, 246.94],   // Gmaj7
    [110.0, 164.81, 220.0, 277.18],  // A
  ],
};

/**
 * Fully procedural Web Audio stress-relief engine featuring 3 distinct soothing tracks:
 * 1. Warm Sanctuary — breathing ambient pad, soft rain, and crystalline bowls
 * 2. Tibetan Stillness — deep temple drone and resonant harmonic singing bowls
 * 3. Midnight Piano — soft felt-piano pentatonic notes drifting over steady rain
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private chimesGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private chimeTimer: number | null = null;
  private chordTimer: number | null = null;
  private padOscs: OscillatorNode[] = [];
  private isPlaying = false;
  private trackId: TrackId = 'warm-sanctuary';
  private mix: AudioMix = { pad: 0.65, rain: 0.32, chimes: 0.48, foley: 0.72 };
  private noiseBuffer: AudioBuffer | null = null;
  private chordIndex = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 24;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.02;
      compressor.release.value = 0.35;

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);

      this.reverbNode = this.createReverb(4.6, 2.5);
      const reverbSend = this.ctx.createGain();
      reverbSend.gain.value = 0.58;
      this.reverbNode.connect(reverbSend);
      reverbSend.connect(this.masterGain);

      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = this.mix.pad * 0.22;
      this.padGain.connect(this.masterGain);
      this.padGain.connect(this.reverbNode);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = this.mix.rain * 0.24;
      this.rainGain.connect(this.masterGain);

      this.chimesGain = this.ctx.createGain();
      this.chimesGain.gain.value = this.mix.chimes * 0.3;
      this.chimesGain.connect(this.reverbNode);
      this.chimesGain.connect(this.masterGain);

      this.noiseBuffer = this.createPinkNoiseBuffer(6);
      this.buildPadLayer();
      this.buildRainLayer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private createReverb(duration: number, decay: number): ConvolverNode {
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (rate * 0.04));
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private buildPadLayer() {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.7;
    filter.connect(this.padGain!);
    this.padFilter = filter;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.075;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const chord = TRACK_CHORDS[this.trackId][0];
    this.padOscs = [];
    chord.forEach((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      const panner = ctx.createStereoPanner();

      oscA.type = idx === 0 ? 'sine' : 'triangle';
      oscB.type = 'sine';
      oscA.frequency.value = freq;
      oscB.frequency.value = freq * 1.0025;

      voiceGain.gain.value = idx === 0 ? 0.34 : 0.16;
      panner.pan.value = (idx - 1.5) * 0.32;

      oscA.connect(voiceGain);
      oscB.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(filter);

      oscA.start();
      oscB.start();
      this.padOscs.push(oscA, oscB);
    });
  }

  private buildRainLayer() {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer!;
    source.loop = true;

    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1650;

    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 260;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 380;
    lfo.connect(lfoGain);
    lfoGain.connect(low.frequency);
    lfo.start();

    source.connect(high);
    high.connect(low);
    low.connect(this.rainGain!);
    source.start();
  }

  public setTrack(nextTrack: TrackId) {
    this.trackId = nextTrack;
    this.chordIndex = 0;

    if (this.ctx && this.padOscs.length >= 8) {
      const now = this.ctx.currentTime;
      const chord = TRACK_CHORDS[this.trackId][0];
      chord.forEach((freq, idx) => {
        const oscA = this.padOscs[idx * 2];
        const oscB = this.padOscs[idx * 2 + 1];
        if (oscA && oscB) {
          oscA.frequency.exponentialRampToValueAtTime(freq, now + 2.2);
          oscB.frequency.exponentialRampToValueAtTime(freq * 1.003, now + 2.2);
        }
      });

      if (this.padFilter) {
        const targetCutoff =
          nextTrack === 'tibetan-stillness' ? 320 : nextTrack === 'midnight-piano' ? 420 : 540;
        this.padFilter.frequency.setTargetAtTime(targetCutoff, now, 0.8);
      }
    }

    if (this.isPlaying) {
      this.scheduleLoops();
      window.setTimeout(() => this.triggerTrackVoice(), 350);
    }
  }

  private shiftChord() {
    if (!this.ctx || !this.isPlaying) return;
    const chords = TRACK_CHORDS[this.trackId];
    this.chordIndex = (this.chordIndex + 1) % chords.length;
    const chord = chords[this.chordIndex];
    const now = this.ctx.currentTime;
    const glide = this.trackId === 'tibetan-stillness' ? 6.5 : 4.2;
    chord.forEach((freq, idx) => {
      const oscA = this.padOscs[idx * 2];
      const oscB = this.padOscs[idx * 2 + 1];
      if (oscA && oscB) {
        oscA.frequency.exponentialRampToValueAtTime(freq, now + glide);
        oscB.frequency.exponentialRampToValueAtTime(freq * 1.0025, now + glide);
      }
    });
  }

  /** Plays the signature melodic voice for the selected soothing track */
  private triggerTrackVoice() {
    if (!this.ctx || !this.chimesGain || !this.isPlaying) return;
    if (this.mix.chimes <= 0.01) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const scale = TRACK_SCALES[this.trackId];
    const freq = scale[Math.floor(Math.random() * scale.length)];

    if (this.trackId === 'midnight-piano') {
      // Warm felt-piano double-note gentle arpeggio
      const playPianoNote = (f: number, delay: number, peak: number) => {
        const t = now + delay;
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const env = ctx.createGain();
        const pan = ctx.createStereoPanner();

        osc.type = 'triangle';
        osc.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1400, t);
        lp.frequency.exponentialRampToValueAtTime(340, t + 2.4);

        pan.pan.value = (Math.random() - 0.5) * 0.55;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);

        osc.connect(lp);
        lp.connect(env);
        env.connect(pan);
        pan.connect(this.chimesGain!);

        osc.start(t);
        osc.stop(t + 3.6);
      };

      playPianoNote(freq, 0, 0.34);
      if (Math.random() > 0.38) {
        const secondFreq = scale[Math.min(scale.length - 1, Math.floor(Math.random() * scale.length))];
        playPianoNote(secondFreq, 0.65 + Math.random() * 0.35, 0.22);
      }
      return;
    }

    if (this.trackId === 'tibetan-stillness') {
      // Long resonant singing bowl with beating dual-sine overtones
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const ovGain = ctx.createGain();
      const env = ctx.createGain();
      const pan = ctx.createStereoPanner();

      osc1.type = 'sine';
      osc2.type = 'sine';
      overtone.type = 'sine';
      osc1.frequency.value = freq;
      osc2.frequency.value = freq + 1.4; // slow soothing binaural shimmer
      overtone.frequency.value = freq * 2.71;
      ovGain.gain.value = 0.24;

      pan.pan.value = (Math.random() - 0.5) * 0.6;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.28, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 7.2);

      osc1.connect(env);
      osc2.connect(env);
      overtone.connect(ovGain);
      ovGain.connect(env);
      env.connect(pan);
      pan.connect(this.chimesGain);

      osc1.start(now);
      osc2.start(now);
      overtone.start(now);
      osc1.stop(now + 7.5);
      osc2.stop(now + 7.5);
      overtone.stop(now + 7.5);
      return;
    }

    // Default: Warm Sanctuary crystalline chime
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const env = ctx.createGain();
    const pan = ctx.createStereoPanner();

    osc.type = 'sine';
    osc.frequency.value = freq;
    harmonic.type = 'sine';
    harmonic.frequency.value = freq * 2.756;

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.18;

    pan.pan.value = (Math.random() - 0.5) * 0.7;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

    osc.connect(env);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(env);
    env.connect(pan);
    pan.connect(this.chimesGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 5.0);
    harmonic.stop(now + 5.0);
  }

  private scheduleLoops() {
    this.clearLoops();
    const scheduleNext = () => {
      const delay =
        this.trackId === 'midnight-piano'
          ? 2400 + Math.random() * 2400
          : this.trackId === 'tibetan-stillness'
            ? 5600 + Math.random() * 4400
            : 4000 + Math.random() * 4600;
      this.chimeTimer = window.setTimeout(() => {
        this.triggerTrackVoice();
        scheduleNext();
      }, delay);
    };
    scheduleNext();

    const chordPeriod = this.trackId === 'tibetan-stillness' ? 14000 : 10500;
    this.chordTimer = window.setInterval(() => {
      this.shiftChord();
    }, chordPeriod);
  }

  private clearLoops() {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
  }

  public start() {
    const ctx = this.ensureContext();
    this.isPlaying = true;
    const now = ctx.currentTime;
    this.masterGain!.gain.cancelScheduledValues(now);
    this.masterGain!.gain.setValueAtTime(Math.max(0.0001, this.masterGain!.gain.value), now);
    this.masterGain!.gain.linearRampToValueAtTime(0.85, now + 1.4);
    this.scheduleLoops();
    window.setTimeout(() => this.triggerTrackVoice(), 550);
  }

  public stop() {
    this.isPlaying = false;
    this.clearLoops();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
  }

  public toggle(): boolean {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start();
    }
    return this.isPlaying;
  }

  public setMix(next: AudioMix) {
    this.mix = { ...next };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.padGain?.gain.setTargetAtTime(this.mix.pad * 0.22, now, 0.12);
    this.rainGain?.gain.setTargetAtTime(this.mix.rain * 0.24, now, 0.12);
    this.chimesGain?.gain.setTargetAtTime(this.mix.chimes * 0.3, now, 0.12);
  }

  /** Tactile soft sanitizer pump foley + delicate harmonic chime */
  public playPump(chimeScale = 1.0, comboStep = 0) {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const vol = this.mix.foley;
    const scale = TRACK_SCALES[this.trackId];

    const thump = ctx.createOscillator();
    const thumpEnv = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, now);
    thump.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    thumpEnv.gain.setValueAtTime(0.0001, now);
    thumpEnv.gain.linearRampToValueAtTime(0.14 * vol, now + 0.012);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    thump.connect(thumpEnv);
    thumpEnv.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.15);

    if (this.noiseBuffer) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, now + 0.03);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.24);
      bp.Q.value = 1.4;

      const hissEnv = ctx.createGain();
      hissEnv.gain.setValueAtTime(0.0001, now + 0.025);
      hissEnv.gain.linearRampToValueAtTime(0.28 * vol, now + 0.065);
      hissEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      hiss.connect(bp);
      bp.connect(hissEnv);
      hissEnv.connect(ctx.destination);
      if (this.reverbNode) hissEnv.connect(this.reverbNode);
      hiss.start(now + 0.02);
      hiss.stop(now + 0.3);
    }

    const noteFreq = scale[comboStep % scale.length] * chimeScale;
    const drop = ctx.createOscillator();
    const dropEnv = ctx.createGain();
    drop.type = 'sine';
    drop.frequency.setValueAtTime(noteFreq, now + 0.05);
    drop.frequency.exponentialRampToValueAtTime(noteFreq * 1.015, now + 0.18);
    dropEnv.gain.setValueAtTime(0.0001, now + 0.05);
    dropEnv.gain.linearRampToValueAtTime(0.095 * vol, now + 0.07);
    dropEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    drop.connect(dropEnv);
    dropEnv.connect(ctx.destination);
    if (this.reverbNode) dropEnv.connect(this.reverbNode);
    drop.start(now + 0.05);
    drop.stop(now + 1.9);
  }

  public playSelect() {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.08);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.07 * this.mix.foley, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playUnlock() {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.11 * this.mix.foley, start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.9);
      osc.connect(env);
      env.connect(ctx.destination);
      if (this.reverbNode) env.connect(this.reverbNode);
      osc.start(start);
      osc.stop(start + 2.0);
    });
  }

  public playBreathComplete() {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 523.25;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085 * this.mix.foley, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    osc.connect(env);
    env.connect(ctx.destination);
    if (this.reverbNode) env.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 2.9);
  }

  public dispose() {
    this.clearLoops();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
