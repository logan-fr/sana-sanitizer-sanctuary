import { MUSIC_TRACKS, type AudioMix, type TrackId } from '../data/catalog';

/**
 * Studio-quality AudioEngine:
 * - Plays 3 genuine royalty-free looping ambient MP3 tracks hosted in /public/audio/
 *   (Floating Cities, Clean Soul, Meditation Impromptu 01 — Kevin MacLeod, CC BY 4.0).
 * - Smooth volume fade-in / fade-out transitions with zero clicks.
 * - Optional layered Web Audio soft filtered indoor rain + tactile pump foley.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private rainGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainStarted = false;

  private audioEl: HTMLAudioElement;
  private fadeTimer: number | null = null;
  private isPlaying = false;
  private trackId: TrackId = 'warm-sanctuary';
  private mix: AudioMix = { pad: 0.68, rain: 0.22, chimes: 0.0, foley: 0.65 };

  constructor() {
    this.audioEl = new Audio();
    this.audioEl.loop = true;
    this.audioEl.preload = 'metadata';
    this.audioEl.volume = 0;
    const spec = MUSIC_TRACKS.find((t) => t.id === this.trackId) ?? MUSIC_TRACKS[0];
    this.audioEl.src = spec.src;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.reverbNode = this.createReverb(2.8, 2.6);
      const revSend = this.ctx.createGain();
      revSend.gain.value = 0.35;
      this.reverbNode.connect(revSend);
      revSend.connect(this.ctx.destination);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0001;
      this.rainGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createPinkNoiseBuffer(5);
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
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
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
        const env = Math.pow(1 - t, decay) * Math.min(1, i / (rate * 0.03));
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private ensureRainLayer() {
    if (this.rainStarted || !this.ctx || !this.noiseBuffer || !this.rainGain) return;
    this.rainStarted = true;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;

    const low = this.ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1400;

    const high = this.ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 280;

    source.connect(high);
    high.connect(low);
    low.connect(this.rainGain);
    source.start();
  }

  private clearFade() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeVolume(target: number, durationMs: number, onDone?: () => void) {
    this.clearFade();
    const clampedTarget = Math.max(0, Math.min(1, target));
    const startVol = this.audioEl.volume;
    const steps = Math.max(1, Math.round(durationMs / 25));
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      const t = step / steps;
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.audioEl.volume = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * eased));
      if (step >= steps) {
        this.clearFade();
        onDone?.();
      }
    }, 25);
  }

  public setTrack(nextTrack: TrackId) {
    if (this.trackId === nextTrack) return;
    this.trackId = nextTrack;
    const spec = MUSIC_TRACKS.find((t) => t.id === nextTrack) ?? MUSIC_TRACKS[0];

    const switchSrc = () => {
      this.audioEl.src = spec.src;
      this.audioEl.load();
      if (this.isPlaying) {
        this.audioEl.volume = 0;
        void this.audioEl.play().catch(() => {});
        this.fadeVolume(this.mix.pad, 900);
      }
    };

    if (this.isPlaying && !this.audioEl.paused) {
      this.fadeVolume(0, 320, switchSrc);
    } else {
      this.audioEl.src = spec.src;
      this.audioEl.load();
    }
  }

  public start() {
    const ctx = this.ensureContext();
    this.ensureRainLayer();
    this.isPlaying = true;

    void this.audioEl.play().catch(() => {
      // Browser may block autoplay without direct user gesture
    });
    this.fadeVolume(this.mix.pad, 950);

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.rain * 0.2), ctx.currentTime, 0.35);
    }
  }

  public stop() {
    this.isPlaying = false;
    this.fadeVolume(0, 450, () => {
      if (!this.isPlaying) this.audioEl.pause();
    });
    if (this.ctx && this.rainGain) {
      this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.22);
    }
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
    if (this.isPlaying && this.fadeTimer === null) {
      this.audioEl.volume = Math.max(0, Math.min(1, this.mix.pad));
    }
    if (this.ctx && this.rainGain && this.isPlaying) {
      this.rainGain.gain.setTargetAtTime(Math.max(0.0001, this.mix.rain * 0.2), this.ctx.currentTime, 0.14);
    }
  }

  /** Tactile pitchless sanitizer ASMR foley — blends seamlessly with any music track or YouTube playlist */
  public playPump(_chimeScale = 1.0, _comboStep = 0) {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const vol = this.mix.foley;

    // 1. Soft cushioned pump spring press
    const thump = ctx.createOscillator();
    const thumpEnv = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145, now);
    thump.frequency.exponentialRampToValueAtTime(54, now + 0.085);
    thumpEnv.gain.setValueAtTime(0.0001, now);
    thumpEnv.gain.linearRampToValueAtTime(0.14 * vol, now + 0.01);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thump.connect(thumpEnv);
    thumpEnv.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.14);

    // 2. Silky pressurized gel/mist spray burst (pitchless filtered noise)
    if (this.noiseBuffer) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now + 0.028);
      bp.frequency.exponentialRampToValueAtTime(860, now + 0.24);
      bp.Q.value = 1.25;

      const hissEnv = ctx.createGain();
      hissEnv.gain.setValueAtTime(0.0001, now + 0.022);
      hissEnv.gain.linearRampToValueAtTime(0.28 * vol, now + 0.055);
      hissEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

      hiss.connect(bp);
      bp.connect(hissEnv);
      hissEnv.connect(ctx.destination);
      if (this.reverbNode) hissEnv.connect(this.reverbNode);
      hiss.start(now + 0.02);
      hiss.stop(now + 0.3);

      // 3. Tiny quiet spring recoil breath as the pump rises back up
      const recoil = ctx.createBufferSource();
      recoil.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(950, now + 0.19);
      hp.frequency.exponentialRampToValueAtTime(1400, now + 0.34);
      hp.Q.value = 2.0;

      const recoilEnv = ctx.createGain();
      recoilEnv.gain.setValueAtTime(0.0001, now + 0.19);
      recoilEnv.gain.linearRampToValueAtTime(0.06 * vol, now + 0.23);
      recoilEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      recoil.connect(hp);
      hp.connect(recoilEnv);
      recoilEnv.connect(ctx.destination);
      recoil.start(now + 0.18);
      recoil.stop(now + 0.38);
    }
  }

  /** Subtle pitchless ceramic tap (no harmonic clash with background music) */
  public playSelect() {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    if (!this.noiseBuffer) return;

    const tick = ctx.createBufferSource();
    tick.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 3.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14 * this.mix.foley, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    tick.connect(bp);
    bp.connect(env);
    env.connect(ctx.destination);
    tick.start(now);
    tick.stop(now + 0.06);
  }

  public playUnlock() {
    if (this.mix.foley <= 0.01) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.07 * this.mix.foley, start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);
      osc.connect(env);
      env.connect(ctx.destination);
      if (this.reverbNode) env.connect(this.reverbNode);
      osc.start(start);
      osc.stop(start + 1.6);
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
    env.gain.linearRampToValueAtTime(0.06 * this.mix.foley, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    osc.connect(env);
    env.connect(ctx.destination);
    if (this.reverbNode) env.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  public dispose() {
    this.clearFade();
    this.audioEl.pause();
    this.audioEl.src = '';
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
