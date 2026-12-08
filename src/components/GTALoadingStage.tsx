import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Home,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  LOADING_CHARACTERS,
  LOADING_SLIDE_DURATION_MS,
} from '../data/loadingCharacters';
import { soundEngine } from '../utils/soundEngine';
import { mediaUrl } from '../utils/mediaUrl';

interface GTALoadingStageProps {
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
}

const SLIDE_DURATION_SEC = LOADING_SLIDE_DURATION_MS / 1000;

export function GTALoadingStage({
  muted,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
}: GTALoadingStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showHud, setShowHud] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(muted);
  const hudTimerRef = useRef<number | null>(null);
  const fadeRafRef = useRef<number | null>(null);

  const character = LOADING_CHARACTERS[activeIndex];
  const totalSlides = LOADING_CHARACTERS.length;

  // Preload all character foreground & background assets for zero-flicker crossfades
  useEffect(() => {
    LOADING_CHARACTERS.forEach((item) => {
      const bg = new Image();
      bg.src = item.bgSrc;
      const fg = new Image();
      fg.src = item.fgSrc;
    });
  }, []);

  // Start reference GTA 6 loading theme audio with smooth fade-in
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.muted = mutedRef.current;
    audio.volume = 0;

    const startAudio = () => {
      const targetVol = 0.85;
      const start = performance.now();
      const fadeMs = 1500;

      const step = (now: number) => {
        const elapsed = now - start;
        const ratio = Math.min(1, elapsed / fadeMs);
        if (audioRef.current) {
          audioRef.current.volume = targetVol * ratio;
        }
        if (ratio < 1) {
          fadeRafRef.current = requestAnimationFrame(step);
        }
      };
      fadeRafRef.current = requestAnimationFrame(step);
    };

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.then(startAudio).catch(() => {
        // Fallback if browser blocked autoplay
      });
    }

    return () => {
      if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
      audio.pause();
    };
  }, []);

  // Sync mute state immediately
  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) {
      audioRef.current.muted = muted;
      if (!muted && audioRef.current.paused) {
        void audioRef.current.play().catch(() => {});
      }
    }
  }, [muted]);

  // Auto-advance slides + smooth overall loading percentage progress
  useEffect(() => {
    if (paused) return;

    const slideTimer = window.setTimeout(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        if (next === 0) setCycleCount((c) => c + 1);
        return next;
      });
    }, LOADING_SLIDE_DURATION_MS);

    return () => window.clearTimeout(slideTimer);
  }, [activeIndex, paused, totalSlides]);

  // Continuous loading progress counter (0 -> 100% across first loop, then stays synced)
  useEffect(() => {
    if (paused) return;

    const totalCycleMs = LOADING_SLIDE_DURATION_MS * totalSlides;
    const baseMs = activeIndex * LOADING_SLIDE_DURATION_MS;
    const startTs = performance.now();

    let rafId = 0;
    const tick = (now: number) => {
      const elapsedInSlide = Math.min(LOADING_SLIDE_DURATION_MS, now - startTs);
      const rawPct = Math.min(100, ((baseMs + elapsedInSlide) / totalCycleMs) * 100);
      setProgressPct(cycleCount > 0 ? 100 : Math.floor(rawPct));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeIndex, cycleCount, paused, totalSlides]);

  const revealHudTemporarily = useCallback(() => {
    setShowHud(true);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => {
      setShowHud(false);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    };
  }, []);

  const goNext = useCallback(() => {
    soundEngine.playNavTick();
    setActiveIndex((prev) => {
      const next = (prev + 1) % totalSlides;
      if (next === 0) setCycleCount((c) => c + 1);
      return next;
    });
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    soundEngine.playNavTick();
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const handleReplay = useCallback(() => {
    soundEngine.playNavTick();
    setActiveIndex(0);
    setCycleCount(0);
    setProgressPct(0);
    setPaused(false);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play().catch(() => {});
    }
  }, []);

  const togglePause = useCallback(() => {
    soundEngine.playNavTick();
    setPaused((p) => !p);
  }, []);

  // Presenter keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, handleReplay, togglePause]);

  const slideNumberLabel = useMemo(
    () => `${String(activeIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
    [activeIndex, totalSlides],
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.55, ease: 'easeInOut' } }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      onMouseMove={revealHudTemporarily}
      onClick={revealHudTemporarily}
      className="relative w-full h-full bg-[#0d0e14] flex items-center justify-center overflow-hidden"
    >
      {/* GTA 6 Loading Screen Official Theme Music */}
      <audio
        ref={audioRef}
        src={mediaUrl('media/gta6-loading-theme.m4a')}
        loop
        preload="auto"
      />

      {/* Ambient background glow matching active slide palette */}
      <motion.div
        key={`aura-${character.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.45 }}
        transition={{ duration: 1.2 }}
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at ${
            character.captionAlign === 'left' ? '72% 45%' : '28% 45%'
          }, ${character.accentHex}24 0%, ${character.accentSecondaryHex}12 38%, rgba(13, 14, 20, 0) 72%)`,
        }}
      />

      {/* Locked 16:9 Stage matching GTA 6 Console Frame Geometry */}
      <div className="relative w-full max-w-[177.78vh] aspect-video overflow-hidden bg-[#0e1017] shadow-[0_0_90px_rgba(0,0,0,0.9)]">
        {/* 2.5D Parallax Character Slide Sequence */}
        <AnimatePresence mode="sync">
          <motion.div
            key={`${character.id}-${cycleCount}`}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: 0.78, delay: 0.08, ease: 'easeOut' },
            }}
            exit={{
              opacity: 0,
              transition: { duration: 0.65, ease: 'easeInOut' },
            }}
            className="absolute inset-0"
          >
            {/* LAYER 1: Tilted Matte Frame + Moving Background Plate */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: character.frameClipPath }}
            >
              <motion.img
                src={character.bgSrc}
                alt=""
                aria-hidden="true"
                initial={{
                  x: character.motion.bgFrom.x,
                  y: character.motion.bgFrom.y,
                  scale: character.motion.bgFrom.scale,
                }}
                animate={
                  paused
                    ? undefined
                    : {
                        x: character.motion.bgTo.x,
                        y: character.motion.bgTo.y,
                        scale: character.motion.bgTo.scale,
                      }
                }
                transition={{
                  duration: SLIDE_DURATION_SEC + 0.85,
                  ease: 'linear',
                }}
                className="w-full h-full object-cover will-change-transform select-none pointer-events-none"
              />

              {/* Subtle atmospheric contrast & Vice City edge grading inside tilted frame */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,12,18,0.16) 0%, rgba(10,12,18,0) 28%, rgba(10,12,18,0.18) 68%, rgba(10,12,18,0.72) 100%)',
                }}
              />
            </div>

            {/* LAYER 2: Pop-Out Foreground Character Cutout (overlaps tilted matte borders!) */}
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              <motion.img
                src={character.fgSrc}
                alt={character.name}
                initial={{
                  x: character.motion.fgFrom.x,
                  y: character.motion.fgFrom.y,
                  scale: character.motion.fgFrom.scale,
                }}
                animate={
                  paused
                    ? undefined
                    : {
                        x: character.motion.fgTo.x,
                        y: character.motion.fgTo.y,
                        scale: character.motion.fgTo.scale,
                      }
                }
                transition={{
                  duration: SLIDE_DURATION_SEC + 0.85,
                  ease: 'linear',
                }}
                style={{
                  filter: 'drop-shadow(0 14px 36px rgba(0, 0, 0, 0.58))',
                }}
                className="w-full h-full object-cover will-change-transform select-none"
              />
            </div>

            {/* Bottom readability gradient across full stage so text pops cleanly */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] z-20"
              style={{
                background:
                  'linear-gradient(to top, rgba(9,10,15,0.88) 0%, rgba(9,10,15,0.45) 45%, rgba(9,10,15,0) 100%)',
              }}
            />

            {/* LAYER 3: Character & Role Introduction HUD */}
            <div
              className={`pointer-events-none absolute bottom-[8.2%] z-30 max-w-[46%] flex flex-col ${
                character.captionAlign === 'left'
                  ? 'left-[4.8%] items-start text-left'
                  : 'right-[4.8%] items-end text-right'
              }`}
            >
              {/* Role Badge + Cast Index */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-center gap-2.5 mb-2 ${
                  character.captionAlign === 'right' ? 'flex-row-reverse' : ''
                }`}
              >
                <span
                  className="px-3 py-1 rounded-[4px] text-[11px] sm:text-xs font-extrabold tracking-[0.22em] uppercase text-[#090b10] shadow-lg"
                  style={{
                    background: `linear-gradient(120deg, ${character.accentHex} 0%, ${character.accentSecondaryHex} 100%)`,
                  }}
                >
                  {character.role}
                </span>
                <span className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.26em] text-white/65 uppercase">
                  CAST {slideNumberLabel}
                </span>
              </motion.div>

              {/* Character Full Name */}
              <div className="overflow-hidden">
                <motion.h2
                  initial={{ y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.58, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="font-gta font-extrabold uppercase text-white tracking-[0.03em] leading-[0.96] drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]"
                  style={{
                    fontSize: 'clamp(2rem, 4.3vw, 4.4rem)',
                  }}
                >
                  {character.name}
                </motion.h2>
              </div>

              {/* Expanding Neon Accent Divider */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: character.captionAlign === 'left' ? 'left' : 'right',
                  background: `linear-gradient(90deg, ${character.accentHex}, ${character.accentSecondaryHex})`,
                }}
                className="w-40 sm:w-52 h-[2.5px] my-2.5 rounded-full shadow-[0_0_16px_rgba(255,79,163,0.45)]"
              />

              {/* Tagline */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.62, ease: 'easeOut' }}
                className="font-display text-xs sm:text-sm md:text-[15px] font-medium tracking-wide text-white/82 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
              >
                {character.tagline}
              </motion.p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Subtle Film Grain Overlay */}
        <div className="pointer-events-none absolute inset-0 z-25 opacity-35 mix-blend-overlay gta-loading-grain" />

        {/* Top-Left Subtle FPTU / Leonida Watermark */}
        <div className="pointer-events-none absolute top-[5.8%] left-[4.8%] z-30 flex items-center gap-2.5 opacity-75">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f36f21] shadow-[0_0_10px_#f36f21]" />
          <span className="font-display text-[10px] sm:text-xs font-bold tracking-[0.28em] text-white/80 uppercase">
            FPT University • Leonida Edition
          </span>
        </div>

        {/* Bottom-Right Authentic GTA 6 Loading Spinner + Progress Dots */}
        <div
          className={`absolute bottom-[6.2%] z-30 flex items-center gap-4 transition-all duration-500 ${
            character.captionAlign === 'right' ? 'left-[4.8%] flex-row-reverse' : 'right-[4.8%]'
          }`}
        >
          {/* Clickable Slide Selector Pills */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {LOADING_CHARACTERS.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playNavTick();
                    setActiveIndex(idx);
                  }}
                  title={`${item.name} — ${item.role}`}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'w-7 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                      : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 pointer-events-none">
            {/* Rotating Vice City Ring */}
            <motion.span
              animate={paused ? { rotate: 0 } : { rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.15, ease: 'linear' }}
              className="w-4 h-4 rounded-full border-2 border-white/20 border-t-[#ff8a3d] border-r-[#ff4fa3] inline-block"
            />
            <span className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.2em] text-white/85 uppercase tabular-nums">
              {paused ? 'Paused' : `Loading ${progressPct}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Auto-Hiding Presenter Utility Bar */}
      <motion.div
        initial={false}
        animate={{ opacity: showHud ? 1 : 0, y: showHud ? 0 : 10 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
        className={`fixed bottom-5 right-6 z-40 flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/60 backdrop-blur-xl border border-white/12 shadow-2xl ${
          showHud ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={goPrev}
          title="Previous Character (←)"
          className="p-1.5 rounded-full hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={togglePause}
          title={paused ? 'Resume (Space)' : 'Pause (Space)'}
          className="p-1.5 rounded-full hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={goNext}
          title="Next Character (→)"
          className="p-1.5 rounded-full hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-white/15 mx-0.5" />

        <button
          type="button"
          onClick={handleReplay}
          title="Restart Loading Screen (R)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restart</span>
        </button>
        <button
          type="button"
          onClick={onBackToPS5}
          title="Back to PS5 Home (Esc)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span>PS5 Home</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title="Toggle Audio (M)"
          className="p-1.5 rounded-full hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Fullscreen (F)"
          className="p-1.5 rounded-full hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </motion.div>
    </motion.div>
  );
}
