import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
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
import { loadingAudio } from '../utils/loadingAudio';

interface GTALoadingStageProps {
  muted: boolean;
  audioBlocked?: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
  onCompleteLoading: () => void;
}

const SLIDE_DURATION_SEC = LOADING_SLIDE_DURATION_MS / 1000;

export function GTALoadingStage({
  muted,
  audioBlocked = false,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
  onCompleteLoading,
}: GTALoadingStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showHud, setShowHud] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [enteringLeonida, setEnteringLeonida] = useState(false);

  const hudTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const character = LOADING_CHARACTERS[activeIndex];
  const totalSlides = LOADING_CHARACTERS.length;

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteLoading();
  }, [onCompleteLoading]);

  // Preload all character foreground & background assets for zero-flicker crossfades
  useEffect(() => {
    LOADING_CHARACTERS.forEach((item) => {
      const bg = new Image();
      bg.src = item.bgSrc;
      const fg = new Image();
      fg.src = item.fgSrc;
    });
  }, []);

  // Auto-advance slides + trigger seamless auto-entry into Leonida Map at 100%
  useEffect(() => {
    if (paused || enteringLeonida) return;

    const slideTimer = window.setTimeout(() => {
      if (activeIndex === totalSlides - 1 && cycleCount === 0) {
        setProgressPct(100);
        setEnteringLeonida(true);
        return;
      }
      setActiveIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        if (next === 0) setCycleCount((c) => c + 1);
        return next;
      });
    }, LOADING_SLIDE_DURATION_MS);

    return () => window.clearTimeout(slideTimer);
  }, [activeIndex, cycleCount, enteringLeonida, paused, totalSlides]);

  // Brief celebratory 100% handoff before entering Leonida Map
  useEffect(() => {
    if (!enteringLeonida) return;
    const t = window.setTimeout(() => {
      triggerComplete();
    }, 650);
    return () => window.clearTimeout(t);
  }, [enteringLeonida, triggerComplete]);

  // Continuous loading progress counter (0 -> 100% across first loop)
  useEffect(() => {
    if (paused || enteringLeonida) return;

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
  }, [activeIndex, cycleCount, enteringLeonida, paused, totalSlides]);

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
    completedRef.current = false;
    setEnteringLeonida(false);
    setActiveIndex(0);
    setCycleCount(0);
    setProgressPct(0);
    setPaused(false);
    loadingAudio.restart();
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
      } else if (e.key === 'Enter') {
        e.preventDefault();
        soundEngine.playMapZoomIn();
        triggerComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, handleReplay, togglePause, triggerComplete]);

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
      className="relative w-full h-full bg-[#0a0b0e] flex items-center justify-center overflow-hidden"
    >
      {/* Locked 16:9 Stage matching GTA 6 Console Frame Geometry */}
      <div className="relative w-full max-w-[177.78vh] aspect-video overflow-hidden bg-[#0c0d11] shadow-[0_0_90px_rgba(0,0,0,0.9)]">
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

              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,11,14,0.14) 0%, rgba(10,11,14,0) 28%, rgba(10,11,14,0.22) 68%, rgba(10,11,14,0.75) 100%)',
                }}
              />
            </div>

            {/* LAYER 2: Pop-Out Foreground Character Cutout */}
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

            {/* Bottom readability scrim */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] z-20"
              style={{
                background:
                  'linear-gradient(to top, rgba(9,10,13,0.9) 0%, rgba(9,10,13,0.45) 48%, rgba(9,10,13,0) 100%)',
              }}
            />

            {/* LAYER 3: Clean Rockstar Editorial Character Credit */}
            <div
              className={`pointer-events-none absolute bottom-[8.2%] z-30 max-w-[46%] flex flex-col ${
                character.captionAlign === 'left'
                  ? 'left-[4.8%] items-start text-left'
                  : 'right-[4.8%] items-end text-right'
              }`}
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-center gap-3 mb-1.5 ${
                  character.captionAlign === 'right' ? 'flex-row-reverse' : ''
                }`}
              >
                <span
                  className="px-2 py-0.5 text-[11px] font-gta font-bold tracking-[0.2em] uppercase text-[#0a0b0d]"
                  style={{ backgroundColor: character.accentHex }}
                >
                  {character.role}
                </span>
                <span className="font-mono-tech text-[11px] tracking-[0.18em] text-white/60 uppercase">
                  {slideNumberLabel}
                </span>
              </motion.div>

              <div className="overflow-hidden">
                <motion.h2
                  initial={{ y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="font-gta font-extrabold uppercase text-[#f7f5f0] tracking-[0.02em] leading-[0.95] drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
                  style={{ fontSize: 'clamp(2rem, 4.3vw, 4.35rem)' }}
                >
                  {character.name}
                </motion.h2>
              </div>

              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.52, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  transformOrigin: character.captionAlign === 'left' ? 'left' : 'right',
                  backgroundColor: character.accentHex,
                }}
                className="w-36 sm:w-48 h-[2px] my-2.5"
              />

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.6, ease: 'easeOut' }}
                className="font-display text-xs sm:text-sm md:text-[15px] font-normal tracking-wide text-white/82 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
              >
                {character.tagline}
              </motion.p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Subtle Film Grain Overlay */}
        <div className="pointer-events-none absolute inset-0 z-25 opacity-30 mix-blend-overlay gta-loading-grain" />

        {/* Top-Left Subtle FPTU Watermark */}
        <div className="pointer-events-none absolute top-[5.8%] left-[4.8%] z-30 flex items-center gap-2.5 opacity-80">
          <span className="w-1.5 h-3.5 bg-[#f36f21]" />
          <span className="font-gta text-xs sm:text-sm font-bold tracking-[0.26em] text-white/85 uppercase">
            FPT University • Leonida Edition
          </span>
        </div>

        {/* Fallback prompt shown only if browser autoplay policy blocked audio */}
        {audioBlocked && !muted && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              loadingAudio.retryIfBlocked();
            }}
            className="absolute top-[5.2%] right-[4.8%] z-30 flex items-center gap-2 px-3.5 py-1.5 bg-[#111317]/95 border border-white/25 text-xs font-medium text-white shadow-lg transition cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#f5b82e]" />
            <span>Click to enable theme audio</span>
          </button>
        )}

        {/* Bottom-Right Authentic Minimal Loading Readout */}
        <div
          className={`absolute bottom-[6.5%] z-30 flex items-center gap-4 transition-all duration-500 ${
            character.captionAlign === 'right' ? 'left-[4.8%] flex-row-reverse' : 'right-[4.8%]'
          }`}
        >
          {/* Clickable Rectangular Segment Indicators */}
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
                  className={`h-1 transition-all duration-300 cursor-pointer ${
                    isActive ? 'w-7 bg-white' : 'w-2.5 bg-white/30 hover:bg-white/65'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 pointer-events-none">
            <motion.span
              animate={paused ? { rotate: 0 } : { rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.0, ease: 'linear' }}
              className="w-3.5 h-3.5 rounded-full border-[1.75px] border-white/20 border-t-white inline-block"
            />
            <span className="font-mono-tech text-[11px] font-medium tracking-[0.16em] text-white/85 uppercase tabular-nums">
              {enteringLeonida
                ? '100% // ENTERING LEONIDA'
                : paused
                  ? 'PAUSED'
                  : `LOADING ${progressPct}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Auto-Hiding Presenter Utility Bar */}
      <motion.div
        initial={false}
        animate={{ opacity: showHud ? 1 : 0, y: showHud ? 0 : 8 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className={`fixed bottom-5 right-6 z-40 flex items-center gap-1 px-2.5 py-1.5 bg-[#0e1014]/95 border border-white/20 shadow-2xl ${
          showHud ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={goPrev}
          title="Previous Character (←)"
          className="p-1.5 hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={togglePause}
          title={paused ? 'Resume (Space)' : 'Pause (Space)'}
          className="p-1.5 hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={goNext}
          title="Next Character (→)"
          className="p-1.5 hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-white/15 mx-1" />

        <button
          type="button"
          onClick={() => {
            soundEngine.playMapZoomIn();
            triggerComplete();
          }}
          title="Skip to Leonida Map (Enter)"
          className="flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#0a0b0d] text-xs font-gta font-bold tracking-wider uppercase hover:bg-[#f5b82e] transition cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>Enter Map</span>
        </button>

        <div className="w-px h-4 bg-white/15 mx-1" />

        <button
          type="button"
          onClick={handleReplay}
          title="Restart Loading Screen (R)"
          className="flex items-center gap-1.5 px-2 py-1 hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restart</span>
        </button>
        <button
          type="button"
          onClick={onBackToPS5}
          title="Back to PS5 Home (Esc)"
          className="flex items-center gap-1.5 px-2 py-1 hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span>PS5</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title="Toggle Audio (M)"
          className="p-1.5 hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Fullscreen (F)"
          className="p-1.5 hover:bg-white/15 text-white/85 transition cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </motion.div>
    </motion.div>
  );
}
