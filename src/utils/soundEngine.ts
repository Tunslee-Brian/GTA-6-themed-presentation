import { mediaUrl } from './mediaUrl';

/**
 * Procedural Web Audio synthesizer for PS5 Home UI & GTA 6 Slash Takeover SFX.
 * Zero external audio files required; unlocks smoothly on user interaction.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private missionPassedAudio: HTMLAudioElement | null = null;
  private missionPassedUnlocked = false;
  private missionPassedUnlocking = false;
  private missionPassedPlayToken = 0;
  private missionPassedFadeRaf: number | null = null;

  private ensureMissionPassedAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.missionPassedAudio) {
      const audio = new Audio(mediaUrl('media/gta-sa-mission-passed.m4a'));
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = 0.9;
      this.missionPassedAudio = audio;
    }
    return this.missionPassedAudio;
  }

  private cancelMissionPassedFade() {
    if (this.missionPassedFadeRaf !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.missionPassedFadeRaf);
      this.missionPassedFadeRaf = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.missionPassedAudio) {
      this.missionPassedAudio.muted = muted;
    }
  }

  public preloadMissionPassedSFX() {
    const audio = this.ensureMissionPassedAudio();
    if (audio && audio.readyState === 0) {
      audio.load();
    }
  }

  public unlock() {
    this.ensureContext();
    const audio = this.ensureMissionPassedAudio();
    if (!audio || this.missionPassedUnlocked || this.missionPassedUnlocking) return;

    if (audio.readyState === 0) {
      audio.load();
    }

    if (this.muted || !audio.paused) return;

    this.missionPassedUnlocking = true;
    const token = this.missionPassedPlayToken;
    audio.volume = 0;
    const p = audio.play();
    if (!p) {
      this.missionPassedUnlocking = false;
      this.missionPassedUnlocked = true;
      if (token === this.missionPassedPlayToken) {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek before metadata
        }
        audio.volume = 0.9;
      }
      return;
    }

    p.then(() => {
      this.missionPassedUnlocking = false;
      this.missionPassedUnlocked = true;
      if (token === this.missionPassedPlayToken) {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek before metadata
        }
        audio.volume = 0.9;
      }
    }).catch(() => {
      this.missionPassedUnlocking = false;
      audio.volume = 0.9;
    });
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Soft crystalline PS5 UI navigation click */
  public playNavTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.045);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(2.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Deep resonant PS5 game launch boom + shimmering chord */
  public playLaunchWhoosh() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Sub-bass impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.85);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 1.1);

    // 2. Ethereal PS5 crystal pad (C# minor9/maj7 shimmer)
    const freqs = [277.18, 415.3, 554.37, 659.25];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 1.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.035 / (idx * 0.4 + 1), now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  /** Crisp katana-synth diagonal slash + low impact thump */
  public playSlashSFX() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Filtered noise sweep (the razor slash)
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.065));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3800, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.22);
    filter.Q.setValueAtTime(3.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.32, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // Metallic high ping
    const ping = ctx.createOscillator();
    const pingGain = ctx.createGain();
    ping.type = 'sawtooth';
    ping.frequency.setValueAtTime(1680, now);
    ping.frequency.exponentialRampToValueAtTime(320, now + 0.19);
    pingGain.gain.setValueAtTime(0.09, now);
    pingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    ping.connect(pingGain);
    pingGain.connect(ctx.destination);
    ping.start(now);
    ping.stop(now + 0.21);

    // Punchy sub-thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(145, now + 0.02);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.32);
    thudGain.gain.setValueAtTime(0.28, now + 0.02);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    thud.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now + 0.02);
    thud.stop(now + 0.36);
  }

  /** Warm Vice-City synth swell for F★ & FPT University reveal */
  public playNeonRevealSFX() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [220, 329.63, 440, 554.37];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 1.4);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032 / (i * 0.35 + 1), now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  /** Crisp tactical radar blip when highlighting Leonida Map markers */
  public playMapPing() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** GTA satellite camera zoom-in drop + digital target lock */
  public playMapZoomIn() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(44, now + 0.38);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.44);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(660, now + 0.06);
    chime.frequency.exponentialRampToValueAtTime(1320, now + 0.24);
    chimeGain.gain.setValueAtTime(0.0001, now + 0.06);
    chimeGain.gain.linearRampToValueAtTime(0.05, now + 0.09);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.06);
    chime.stop(now + 0.36);
  }

  /** Airy telemetry pull-back when returning to Leonida Map */
  public playMapZoomOut() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  /** Authentic GTA San Andreas Mission Passed sound effect with clean fade handle */
  public playGTASAMissionPassed(): (fadeMs?: number) => void {
    const audio = this.ensureMissionPassedAudio();
    if (!audio) {
      this.playMissionPassed();
      return () => {};
    }

    this.cancelMissionPassedFade();
    const token = ++this.missionPassedPlayToken;
    this.missionPassedUnlocking = false;

    audio.muted = this.muted;
    audio.volume = 0.9;
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata hasn't settled yet
    }

    const playPromise = audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          if (token === this.missionPassedPlayToken) {
            this.missionPassedUnlocked = true;
          }
        })
        .catch(() => {
          if (token === this.missionPassedPlayToken && !this.muted) {
            this.playMissionPassed();
          }
        });
    }

    let fadedOut = false;
    return (fadeMs = 420) => {
      if (fadedOut || token !== this.missionPassedPlayToken) return;
      fadedOut = true;
      this.cancelMissionPassedFade();

      if (audio.paused || fadeMs <= 0) {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore
        }
        audio.volume = 0.9;
        return;
      }

      const startVol = audio.volume;
      const startTime = performance.now();
      const step = (now: number) => {
        if (token !== this.missionPassedPlayToken) {
          this.missionPassedFadeRaf = null;
          return;
        }
        const ratio = Math.min(1, Math.max(0, (now - startTime) / fadeMs));
        audio.volume = Math.max(0, startVol * (1 - ratio));
        if (ratio < 1) {
          this.missionPassedFadeRaf = window.requestAnimationFrame(step);
        } else {
          this.missionPassedFadeRaf = null;
          audio.pause();
          try {
            audio.currentTime = 0;
          } catch {
            // Ignore
          }
          audio.volume = 0.9;
        }
      };
      this.missionPassedFadeRaf = window.requestAnimationFrame(step);
    };
  }

  /** Warm Vice City synth fanfare for MISSION PASSED */
  public playMissionPassed() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33]; // Cmaj9
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const offset = i * 0.045;

      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now + offset);
      filter.frequency.exponentialRampToValueAtTime(900, now + offset + 1.0);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.042 / (i * 0.22 + 1), now + offset + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 1.1);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 1.15);
    });
  }

  /** Punchy sub-drop + stylized Vice City dual-tone alert for 5★ BUSTED */
  public playBustedAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.5);

    [680, 510].forEach((freq, idx) => {
      const start = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.14);
    });
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  /** Crisp GTA 6 Quick-Switch HUD activation pulse (R1 lock + warm sub-thump) */
  public playSwitchHudOpen() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.17);

    const tick = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(1480, now);
    tick.frequency.exponentialRampToValueAtTime(720, now + 0.04);
    tickGain.gain.setValueAtTime(0.001, now);
    tickGain.gain.linearRampToValueAtTime(0.07, now + 0.004);
    tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    tick.connect(tickGain);
    tickGain.connect(ctx.destination);
    tick.start(now);
    tick.stop(now + 0.06);
  }

  /** Sleek cursor switch click inside the GTA 6 bottom-right Quick-Switch HUD */
  public playSwitchHudMove() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.038);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  /**
   * 2-Step GTA 6 Character-Switch Soundscape:
   * - Optional Zoom Out Step 1 + Mid-Hold + Whip-Pan (when switching mission-to-mission)
   * - Zoom In Beat 1 + Hold Target Lock Ping + Zoom In Beat 2 Final Ground-Slam Boom
   * Returns a cancellation handle that cleanly fades out if the user skips early.
   */
  public playGTA6CharacterSwitch(durationSec = 2.25, isFromMap = false): () => void {
    const ctx = this.ensureContext();
    if (!ctx) return () => {};

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, now);
    master.connect(ctx.destination);

    const tOut1 = now + durationSec * 0.08;
    const tOut1End = now + durationSec * 0.19;
    const tWhipStart = now + durationSec * (isFromMap ? 0.06 : 0.27);
    const tWhipPeak = now + durationSec * (isFromMap ? 0.22 : 0.41);
    const tWhipEnd = now + durationSec * (isFromMap ? 0.37 : 0.54);
    const tIn1Start = now + durationSec * (isFromMap ? 0.38 : 0.54);
    const tIn1End = now + durationSec * (isFromMap ? 0.56 : 0.69);
    const tHoldLock = now + durationSec * (isFromMap ? 0.57 : 0.70);
    const tDiveStart = now + durationSec * (isFromMap ? 0.76 : 0.84);
    const tLand = now + durationSec * (isFromMap ? 0.94 : 0.95);

    // BEAT 1: Lock snap + subtle sub-bass anchor
    const lockSub = ctx.createOscillator();
    const lockSubGain = ctx.createGain();
    lockSub.type = 'sine';
    lockSub.frequency.setValueAtTime(124, now);
    lockSub.frequency.exponentialRampToValueAtTime(46, now + 0.22);
    lockSubGain.gain.setValueAtTime(0.001, now);
    lockSubGain.gain.linearRampToValueAtTime(0.2, now + 0.014);
    lockSubGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    lockSub.connect(lockSubGain);
    lockSubGain.connect(master);
    lockSub.start(now);
    lockSub.stop(now + 0.25);

    const lockSnap = ctx.createOscillator();
    const lockSnapGain = ctx.createGain();
    lockSnap.type = 'triangle';
    lockSnap.frequency.setValueAtTime(1560, now);
    lockSnap.frequency.exponentialRampToValueAtTime(520, now + 0.05);
    lockSnapGain.gain.setValueAtTime(0.001, now);
    lockSnapGain.gain.linearRampToValueAtTime(0.075, now + 0.005);
    lockSnapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    lockSnap.connect(lockSnapGain);
    lockSnapGain.connect(master);
    lockSnap.start(now);
    lockSnap.stop(now + 0.075);

    // Step-1 Pull-out whoosh (only when zooming out from an active mission slide)
    if (!isFromMap) {
      const out1Dur = Math.max(0.18, tOut1End - tOut1 + 0.04);
      const out1Noise = ctx.createBufferSource();
      out1Noise.buffer = this.createPinkNoiseBuffer(ctx, out1Dur);
      const out1Filter = ctx.createBiquadFilter();
      out1Filter.type = 'bandpass';
      out1Filter.Q.setValueAtTime(2.0, tOut1);
      out1Filter.frequency.setValueAtTime(260, tOut1);
      out1Filter.frequency.exponentialRampToValueAtTime(1280, tOut1End);
      const out1Gain = ctx.createGain();
      out1Gain.gain.setValueAtTime(0.0001, tOut1);
      out1Gain.gain.linearRampToValueAtTime(0.16, tOut1 + out1Dur * 0.45);
      out1Gain.gain.exponentialRampToValueAtTime(0.0001, tOut1End);
      out1Noise.connect(out1Filter);
      out1Filter.connect(out1Gain);
      out1Gain.connect(master);
      out1Noise.start(tOut1);
      out1Noise.stop(tOut1End + 0.02);
    }

    // Aerial Pan / Whip-Pan wind rush + turbine swell
    const whipDur = Math.max(0.32, tWhipEnd - tWhipStart + 0.06);
    const whipNoise = ctx.createBufferSource();
    whipNoise.buffer = this.createPinkNoiseBuffer(ctx, whipDur);
    const whipFilter = ctx.createBiquadFilter();
    whipFilter.type = 'bandpass';
    whipFilter.Q.setValueAtTime(1.8, tWhipStart);
    whipFilter.frequency.setValueAtTime(340, tWhipStart);
    whipFilter.frequency.exponentialRampToValueAtTime(isFromMap ? 1680 : 2450, tWhipPeak);
    whipFilter.frequency.exponentialRampToValueAtTime(520, tWhipEnd);
    const whipGain = ctx.createGain();
    whipGain.gain.setValueAtTime(0.0001, tWhipStart);
    whipGain.gain.linearRampToValueAtTime(isFromMap ? 0.18 : 0.28, tWhipPeak);
    whipGain.gain.exponentialRampToValueAtTime(0.0001, tWhipEnd);
    whipNoise.connect(whipFilter);
    whipFilter.connect(whipGain);
    whipGain.connect(master);
    whipNoise.start(tWhipStart);
    whipNoise.stop(tWhipEnd + 0.04);

    const turbine = ctx.createOscillator();
    const turbineGain = ctx.createGain();
    const turbineFilter = ctx.createBiquadFilter();
    turbine.type = 'sawtooth';
    turbineFilter.type = 'lowpass';
    turbineFilter.frequency.setValueAtTime(240, tWhipStart);
    turbineFilter.frequency.exponentialRampToValueAtTime(600, tWhipPeak);
    turbineFilter.frequency.exponentialRampToValueAtTime(180, tWhipEnd);
    turbine.frequency.setValueAtTime(48, tWhipStart);
    turbine.frequency.exponentialRampToValueAtTime(92, tWhipPeak);
    turbine.frequency.exponentialRampToValueAtTime(54, tWhipEnd);
    turbineGain.gain.setValueAtTime(0.0001, tWhipStart);
    turbineGain.gain.linearRampToValueAtTime(0.055, tWhipPeak);
    turbineGain.gain.exponentialRampToValueAtTime(0.0001, tWhipEnd);
    turbine.connect(turbineFilter);
    turbineFilter.connect(turbineGain);
    turbineGain.connect(master);
    turbine.start(tWhipStart);
    turbine.stop(tWhipEnd + 0.03);

    // Zoom-In Step 1 drop into mid-altitude hold
    const in1Dur = Math.max(0.18, tIn1End - tIn1Start + 0.04);
    const in1Noise = ctx.createBufferSource();
    in1Noise.buffer = this.createPinkNoiseBuffer(ctx, in1Dur);
    const in1Filter = ctx.createBiquadFilter();
    in1Filter.type = 'bandpass';
    in1Filter.Q.setValueAtTime(2.1, tIn1Start);
    in1Filter.frequency.setValueAtTime(1650, tIn1Start);
    in1Filter.frequency.exponentialRampToValueAtTime(340, tIn1End);
    const in1Gain = ctx.createGain();
    in1Gain.gain.setValueAtTime(0.0001, tIn1Start);
    in1Gain.gain.linearRampToValueAtTime(0.19, tIn1Start + in1Dur * 0.45);
    in1Gain.gain.exponentialRampToValueAtTime(0.0001, tIn1End);
    in1Noise.connect(in1Filter);
    in1Filter.connect(in1Gain);
    in1Gain.connect(master);
    in1Noise.start(tIn1Start);
    in1Noise.stop(tIn1End + 0.02);

    // Crisp Target Lock Ping right as camera pauses on Mid-Altitude Hold 2
    [987.77, 1479.98].forEach((freq, idx) => {
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      const tStart = tHoldLock + idx * 0.035;
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(freq, tStart);
      pingGain.gain.setValueAtTime(0.0001, tStart);
      pingGain.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.038, tStart + 0.012);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, tStart + 0.2);
      ping.connect(pingGain);
      pingGain.connect(master);
      ping.start(tStart);
      ping.stop(tStart + 0.22);
    });

    // Zoom-In Step 2: Final plunge + ground slam boom
    const diveDur = Math.max(0.18, tLand - tDiveStart + 0.05);
    const diveNoise = ctx.createBufferSource();
    diveNoise.buffer = this.createPinkNoiseBuffer(ctx, diveDur);
    const diveFilter = ctx.createBiquadFilter();
    diveFilter.type = 'bandpass';
    diveFilter.Q.setValueAtTime(2.4, tDiveStart);
    diveFilter.frequency.setValueAtTime(2350, tDiveStart);
    diveFilter.frequency.exponentialRampToValueAtTime(140, tLand);
    const diveGain = ctx.createGain();
    diveGain.gain.setValueAtTime(0.0001, tDiveStart);
    diveGain.gain.linearRampToValueAtTime(0.32, tLand - 0.025);
    diveGain.gain.exponentialRampToValueAtTime(0.0001, tLand + 0.05);
    diveNoise.connect(diveFilter);
    diveFilter.connect(diveGain);
    diveGain.connect(master);
    diveNoise.start(tDiveStart);
    diveNoise.stop(tLand + 0.06);

    const impact = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impact.type = 'sine';
    impact.frequency.setValueAtTime(142, tLand);
    impact.frequency.exponentialRampToValueAtTime(34, tLand + 0.34);
    impactGain.gain.setValueAtTime(0.0001, tLand);
    impactGain.gain.linearRampToValueAtTime(0.32, tLand + 0.014);
    impactGain.gain.exponentialRampToValueAtTime(0.0001, tLand + 0.36);
    impact.connect(impactGain);
    impactGain.connect(master);
    impact.start(tLand);
    impact.stop(tLand + 0.38);

    const shutter = ctx.createOscillator();
    const shutterGain = ctx.createGain();
    shutter.type = 'triangle';
    shutter.frequency.setValueAtTime(880, tLand);
    shutter.frequency.exponentialRampToValueAtTime(260, tLand + 0.045);
    shutterGain.gain.setValueAtTime(0.0001, tLand);
    shutterGain.gain.linearRampToValueAtTime(0.075, tLand + 0.004);
    shutterGain.gain.exponentialRampToValueAtTime(0.0001, tLand + 0.06);
    shutter.connect(shutterGain);
    shutterGain.connect(master);
    shutter.start(tLand);
    shutter.stop(tLand + 0.07);

    let cancelled = false;
    return () => {
      if (cancelled) return;
      cancelled = true;
      const tCancel = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(tCancel);
        master.gain.setValueAtTime(master.gain.value, tCancel);
        master.gain.exponentialRampToValueAtTime(0.0001, tCancel + 0.06);
      } catch {
        // Ignore if context already closed
      }
    };
  }

  /**
   * 2-Step Reverse Satellite Ascent soundscape when returning to Leonida Map:
   * Step 1 pull-out whoosh -> Mid-altitude hold tick -> Step 2 full ascent whoosh.
   */
  public playGTA6MapAscent(durationSec = 1.35): () => void {
    const ctx = this.ensureContext();
    if (!ctx) return () => {};

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, now);
    master.connect(ctx.destination);

    const tS1Start = now + durationSec * 0.06;
    const tS1End = now + durationSec * 0.34;
    const tMidTick = now + durationSec * 0.36;
    const tS2Start = now + durationSec * 0.52;
    const tS2End = now + durationSec * 0.88;

    const steps: [number, number, number, number, number][] = [
      [tS1Start, tS1End, 220, 1280, 0.18],
      [tS2Start, tS2End, 420, 2100, 0.22],
    ];
    steps.forEach(([s, e, fFrom, fTo, amp]) => {
      const dur = Math.max(0.18, e - s + 0.03);
      const noise = ctx.createBufferSource();
      noise.buffer = this.createPinkNoiseBuffer(ctx, dur);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.9, s);
      filter.frequency.setValueAtTime(fFrom, s);
      filter.frequency.exponentialRampToValueAtTime(fTo, e);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, s);
      gain.gain.linearRampToValueAtTime(amp, s + dur * 0.42);
      gain.gain.exponentialRampToValueAtTime(0.0001, e);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      noise.start(s);
      noise.stop(e + 0.02);
    });

    // Subtle mid-hold radar tick
    const midOsc = ctx.createOscillator();
    const midGain = ctx.createGain();
    midOsc.type = 'triangle';
    midOsc.frequency.setValueAtTime(760, tMidTick);
    midGain.gain.setValueAtTime(0.0001, tMidTick);
    midGain.gain.linearRampToValueAtTime(0.045, tMidTick + 0.01);
    midGain.gain.exponentialRampToValueAtTime(0.0001, tMidTick + 0.12);
    midOsc.connect(midGain);
    midGain.connect(master);
    midOsc.start(tMidTick);
    midOsc.stop(tMidTick + 0.14);

    // Airy telemetry lift chord
    [329.63, 493.88].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.85, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + durationSec * 0.88);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.046 : 0.03, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec * 0.94);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + durationSec);
    });

    let cancelled = false;
    return () => {
      if (cancelled) return;
      cancelled = true;
      const tCancel = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(tCancel);
        master.gain.setValueAtTime(master.gain.value, tCancel);
        master.gain.exponentialRampToValueAtTime(0.0001, tCancel + 0.06);
      } catch {
        // Ignore
      }
    };
  }

  /** Crisp GTA Wanted star escalation chime + sub-bass impact scaled to 1★–6★ */
  public playWantedStarGain(stars: number) {
    const ctx = this.ensureContext();
    if (!ctx || stars <= 0) return;

    const clamped = Math.max(1, Math.min(6, stars));
    const now = ctx.currentTime;

    // Low impact punch
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115 + clamped * 10, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.16 + clamped * 0.015, now + 0.014);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.34);

    // Rising tactical lock ping
    const baseFreq = 520 + clamped * 78;
    [baseFreq, baseFreq * 1.498].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.055;
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.065 : 0.05, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });

    // Extra dramatic brassy resonance for 6★ MAX LOCKDOWN
    if (clamped >= 6) {
      const lockChord = [146.83, 220.0, 293.66];
      lockChord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + 0.04);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(980, now + 0.04);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.68);
        gain.gain.setValueAtTime(0.0001, now + 0.04);
        gain.gain.linearRampToValueAtTime(0.036, now + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + 0.04);
        osc.stop(now + 0.72);
      });
    }
  }

  /** Authentic short LCPD radio squelch + dual-tone dispatch chirp */
  public playPoliceRadioChirp() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const squelch = ctx.createBufferSource();
    squelch.buffer = this.createPinkNoiseBuffer(ctx, 0.065);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, now);
    bp.Q.setValueAtTime(3.0, now);
    const sqGain = ctx.createGain();
    sqGain.gain.setValueAtTime(0.001, now);
    sqGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    sqGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    squelch.connect(bp);
    bp.connect(sqGain);
    sqGain.connect(ctx.destination);
    squelch.start(now);
    squelch.stop(now + 0.065);

    [1340, 960].forEach((freq, idx) => {
      const t = now + 0.055 + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.042, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    });
  }

  /** Brief stylized Vice City police siren sweep for high-heat milestones (3★+) */
  public playSirenWailBurst(intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(610, now);
    osc.frequency.exponentialRampToValueAtTime(910, now + 0.24);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.52);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1450, now);

    const peak = Math.min(0.055, 0.032 + intensity * 0.006);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.05);
    gain.gain.setValueAtTime(peak * 0.9, now + 0.36);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.56);
  }
}

export const soundEngine = new SoundEngine();
