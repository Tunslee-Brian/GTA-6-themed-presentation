import { mediaUrl } from './mediaUrl';

const TARGET_VOLUME = 0.85;
const FADE_DURATION_MS = 1500;

/**
 * Manages the GTA 6 loading screen theme audio with preloading, user-gesture
 * unlocking, StrictMode-safe cancellation, smooth volume ducking, and autoplay recovery.
 */
class LoadingAudioController {
  private audio: HTMLAudioElement | null = null;
  private active = false;
  private muted = false;
  private musicPaused = false;
  private targetVolume = TARGET_VOLUME;
  private unlocked = false;
  private unlocking = false;
  private playToken = 0;
  private fadeRafId: number | null = null;
  private fadeSafetyTimerId: number | null = null;
  private preDuckVolume: number | null = null;
  private duckRestoreTimerId: number | null = null;
  private blocked = false;
  private onBlockedChange: ((blocked: boolean) => void) | null = null;
  private unlockListenersAttached = false;
  private loadRetried = false;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const audio = new Audio(mediaUrl('media/gta6-loading-theme.m4a'));
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.targetVolume;

      audio.addEventListener('error', () => {
        if (!this.active || this.loadRetried) return;
        this.loadRetried = true;
        audio.load();
        this.attemptPlay(this.playToken, false);
      });

      audio.addEventListener('canplay', () => {
        if (this.active && !this.muted && !this.musicPaused && audio.paused && !this.blocked) {
          this.attemptPlay(this.playToken, false);
        }
      });

      this.audio = audio;
    }
    return this.audio;
  }

  /** Begin fetching and buffering the loading theme early. */
  public preload(): void {
    const audio = this.ensureAudio();
    if (audio && audio.readyState === 0) {
      audio.load();
    }
  }

  /**
   * Prime the persistent audio element inside a user gesture (e.g. PS5 launch)
   * so unmuted playback remains permitted after the ~20s intro completes.
   */
  public unlock(): void {
    const audio = this.ensureAudio();
    if (!audio || this.unlocked || this.unlocking || this.active) return;

    if (this.muted) {
      if (audio.readyState === 0) audio.load();
      return;
    }

    this.unlocking = true;
    const token = this.playToken;
    audio.muted = false;
    audio.volume = 0;

    const playPromise = audio.play();
    if (!playPromise) {
      this.unlocking = false;
      this.unlocked = true;
      if (!this.active && token === this.playToken) {
        audio.pause();
        if (audio.readyState > 0) {
          try {
            audio.currentTime = 0;
          } catch {
            // Ignore if media is not seekable yet
          }
        }
        audio.volume = this.targetVolume;
      }
      return;
    }

    playPromise
      .then(() => {
        this.unlocking = false;
        this.unlocked = true;
        if (!this.active && token === this.playToken) {
          audio.pause();
          if (audio.readyState > 0) {
            try {
              audio.currentTime = 0;
            } catch {
              // Ignore if media is not seekable yet
            }
          }
          audio.volume = this.targetVolume;
        }
      })
      .catch(() => {
        this.unlocking = false;
        if (!this.active) {
          audio.volume = this.targetVolume;
        }
      });
  }

  public start(
    muted: boolean,
    onBlockedChange?: (blocked: boolean) => void,
    initialTargetVolume = TARGET_VOLUME,
  ): void {
    const audio = this.ensureAudio();
    if (!audio) return;

    const clampedTarget = Math.max(0, Math.min(1, initialTargetVolume));
    const wasAlreadyPlaying = this.active && !audio.paused;

    this.active = true;
    this.muted = muted;
    this.targetVolume = clampedTarget;
    this.onBlockedChange = onBlockedChange ?? null;
    this.loadRetried = false;
    audio.muted = muted || this.musicPaused;

    if (wasAlreadyPlaying) {
      // Smoothly transition volume without resetting playback position
      this.setBlocked(false);
      if (!muted && !this.musicPaused) {
        this.setTargetVolume(clampedTarget, 900);
      } else {
        audio.volume = clampedTarget;
      }
      return;
    }

    const token = ++this.playToken;
    this.cancelFade();
    this.setBlocked(false);

    if (audio.readyState > 0) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is ready
      }
    }

    if (!this.musicPaused) {
      this.attemptPlay(token, true);
    }
  }

  public setTargetVolume(volume: number, durationMs = 1100): void {
    this.clearDuckRestore();
    const clamped = Math.max(0, Math.min(1, volume));
    this.targetVolume = clamped;
    const audio = this.audio;
    if (!audio) return;

    if (!this.active || this.muted || this.musicPaused) {
      audio.volume = clamped;
      return;
    }

    this.startVolumeRamp(this.playToken, audio.volume, clamped, durationMs);
  }

  /**
   * Smoothly duck ambient music during a GTA 6 aerial switch and restore afterward.
   */
  public duckTemporarily(holdMs: number, duckVolume = 0.045): void {
    const audio = this.audio;
    if (!audio || !this.active || this.muted || this.musicPaused) return;

    if (this.preDuckVolume === null) {
      this.preDuckVolume = this.targetVolume;
    }
    const restoreTo = this.preDuckVolume;

    if (this.duckRestoreTimerId !== null) {
      window.clearTimeout(this.duckRestoreTimerId);
      this.duckRestoreTimerId = null;
    }

    const clampedDuck = Math.max(0, Math.min(restoreTo, duckVolume));
    this.targetVolume = clampedDuck;
    this.startVolumeRamp(this.playToken, audio.volume, clampedDuck, 180);

    this.duckRestoreTimerId = window.setTimeout(() => {
      this.duckRestoreTimerId = null;
      this.preDuckVolume = null;
      if (!this.active || this.muted || this.musicPaused || !this.audio) return;
      this.targetVolume = restoreTo;
      this.startVolumeRamp(this.playToken, this.audio.volume, restoreTo, 460);
    }, holdMs);
  }

  private clearDuckRestore(): void {
    this.preDuckVolume = null;
    if (this.duckRestoreTimerId !== null) {
      window.clearTimeout(this.duckRestoreTimerId);
      this.duckRestoreTimerId = null;
    }
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    const audio = this.audio;
    if (!audio) return;

    audio.muted = this.muted || paused;
    if (!this.active) return;

    if (paused) {
      this.setBlocked(false);
      return;
    }

    if (!this.muted) {
      if (audio.paused) {
        this.attemptPlay(this.playToken, true);
      } else {
        this.setTargetVolume(this.targetVolume, 500);
      }
    }
  }

  public isMusicPaused(): boolean {
    return this.musicPaused;
  }

  public isPlaying(): boolean {
    return Boolean(this.active && this.audio && !this.audio.paused && !this.muted && !this.musicPaused);
  }

  public stop(): void {
    this.active = false;
    this.musicPaused = false;
    this.targetVolume = TARGET_VOLUME;
    ++this.playToken;
    this.clearDuckRestore();
    this.cancelFade();
    this.detachUnlockListeners();
    this.setBlocked(false);
    this.onBlockedChange = null;

    if (this.audio) {
      this.audio.pause();
      if (this.audio.readyState > 0) {
        try {
          this.audio.currentTime = 0;
        } catch {
          // Ignore
        }
      }
      this.audio.volume = TARGET_VOLUME;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const audio = this.audio;
    if (!audio) return;

    audio.muted = muted || this.musicPaused;

    if (!this.active) return;

    if (muted || this.musicPaused) {
      this.setBlocked(false);
      return;
    }

    if (audio.paused) {
      this.attemptPlay(this.playToken, false);
    } else if (this.fadeRafId === null && Math.abs(audio.volume - this.targetVolume) > 0.01) {
      audio.volume = this.targetVolume;
    }
  }

  public restart(): void {
    if (!this.audio || !this.active) return;
    const token = ++this.playToken;
    this.cancelFade();
    if (this.audio.readyState > 0) {
      try {
        this.audio.currentTime = 0;
      } catch {
        // Ignore
      }
    }
    if (!this.musicPaused) {
      this.attemptPlay(token, true);
    }
  }

  public retryIfBlocked(): void {
    if (!this.active || this.muted || this.musicPaused) return;
    const audio = this.audio;
    if (audio && audio.paused) {
      this.attemptPlay(this.playToken, true);
    }
  }

  private attemptPlay(token: number, fadeIn: boolean): void {
    const audio = this.audio;
    if (!audio || !this.active || token !== this.playToken) return;

    const effectiveMuted = this.muted || this.musicPaused;
    audio.muted = effectiveMuted;
    audio.volume = fadeIn && !effectiveMuted ? 0 : this.targetVolume;

    const playPromise = audio.play();
    if (!playPromise) {
      this.unlocked = true;
      this.setBlocked(false);
      this.detachUnlockListeners();
      if (fadeIn && !effectiveMuted) {
        this.startFadeIn(token);
      }
      return;
    }

    playPromise
      .then(() => {
        if (!this.active || token !== this.playToken) return;
        this.unlocked = true;
        this.setBlocked(false);
        this.detachUnlockListeners();
        if (fadeIn && !this.muted && !this.musicPaused) {
          this.startFadeIn(token);
        } else {
          audio.volume = this.targetVolume;
        }
      })
      .catch((err: unknown) => {
        if (!this.active || token !== this.playToken) return;
        // Never leave volume stuck at 0 if play() failed or was blocked
        audio.volume = this.targetVolume;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'AbortError') return;

        this.setBlocked(!this.muted && !this.musicPaused);
        this.attachUnlockListeners();
      });
  }

  private startFadeIn(token: number): void {
    this.startVolumeRamp(token, 0, this.targetVolume, FADE_DURATION_MS);
  }

  private startVolumeRamp(
    token: number,
    fromVol: number,
    toVol: number,
    durationMs: number,
  ): void {
    this.cancelFade();
    const audio = this.audio;
    if (!audio || !this.active || token !== this.playToken) return;

    if (durationMs <= 0) {
      audio.volume = toVol;
      return;
    }

    const start = performance.now();
    const step = (now: number) => {
      if (!this.active || token !== this.playToken || !this.audio) {
        this.fadeRafId = null;
        return;
      }
      const elapsed = Math.max(0, now - start);
      const ratio = Math.min(1, elapsed / durationMs);
      this.audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * ratio));
      if (ratio < 1) {
        this.fadeRafId = requestAnimationFrame(step);
      } else {
        this.fadeRafId = null;
      }
    };

    this.fadeRafId = requestAnimationFrame(step);

    // Guarantee target volume even if rAF is throttled (e.g. background tab)
    this.fadeSafetyTimerId = window.setTimeout(() => {
      this.fadeSafetyTimerId = null;
      if (this.active && token === this.playToken && this.audio) {
        if (this.fadeRafId !== null) {
          cancelAnimationFrame(this.fadeRafId);
          this.fadeRafId = null;
        }
        this.audio.volume = toVol;
      }
    }, durationMs + 120);
  }

  private cancelFade(): void {
    if (this.fadeRafId !== null) {
      cancelAnimationFrame(this.fadeRafId);
      this.fadeRafId = null;
    }
    if (this.fadeSafetyTimerId !== null) {
      window.clearTimeout(this.fadeSafetyTimerId);
      this.fadeSafetyTimerId = null;
    }
  }

  private setBlocked(next: boolean): void {
    if (this.blocked === next) return;
    this.blocked = next;
    this.onBlockedChange?.(next);
  }

  private handleGestureUnlock = () => {
    if (!this.active || this.muted || this.musicPaused) return;
    if (this.audio && this.audio.paused) {
      this.attemptPlay(this.playToken, true);
    } else {
      this.detachUnlockListeners();
    }
  };

  private attachUnlockListeners(): void {
    if (this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = true;
    window.addEventListener('pointerdown', this.handleGestureUnlock, true);
    window.addEventListener('keydown', this.handleGestureUnlock, true);
    window.addEventListener('touchstart', this.handleGestureUnlock, true);
  }

  private detachUnlockListeners(): void {
    if (!this.unlockListenersAttached || typeof window === 'undefined') return;
    this.unlockListenersAttached = false;
    window.removeEventListener('pointerdown', this.handleGestureUnlock, true);
    window.removeEventListener('keydown', this.handleGestureUnlock, true);
    window.removeEventListener('touchstart', this.handleGestureUnlock, true);
  }
}

export const loadingAudio = new LoadingAudioController();
