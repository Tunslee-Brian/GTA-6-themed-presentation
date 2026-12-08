import { useCallback, useEffect, useRef, useState } from 'react';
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
import { RESEARCH_META } from '../data/presentationData';
import { soundEngine } from '../utils/soundEngine';

interface GTAOpeningTitlesStageProps {
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
  onComplete: () => void;
}

interface OpeningTitleCard {
  id: string;
  eyebrow?: string;
  lines: string[];
  footnote?: string;
  durationMs: number;
}

const TITLE_CARDS: OpeningTitleCard[] = [
  {
    id: 'group-presents',
    lines: ['FPT UNIVERSITY,', 'GROUP 6 PRESENTS'],
    durationMs: 2800,
  },
  {
    id: 'research-topic',
    eyebrow: 'RESEARCH REPORT',
    lines: ["STUDENTS' PERCEPTIONS OF", 'ETHICAL AI USE IN', 'ACADEMIC ASSIGNMENTS'],
    footnote: RESEARCH_META.researchQuestion,
    durationMs: 4800,
  },
];

/**
 * GTA 6 opening-title card sequence ("VICE CITY, TWO YEARS AGO" style)
 * introducing Group 6 and the research topic before entering the Main Menu.
 */
export function GTAOpeningTitlesStage({
  muted,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
  onComplete,
}: GTAOpeningTitlesStageProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showHud, setShowHud] = useState(false);
  const [exitingToMenu, setExitingToMenu] = useState(false);

  const hudTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const card = TITLE_CARDS[cardIndex];
  const totalCards = TITLE_CARDS.length;

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setExitingToMenu(true);
    window.setTimeout(() => {
      onComplete();
    }, 520);
  }, [onComplete]);

  // Auto-advance through opening title cards
  useEffect(() => {
    if (paused || exitingToMenu) return;

    const timer = window.setTimeout(() => {
      if (cardIndex < totalCards - 1) {
        setCardIndex((prev) => prev + 1);
      } else {
        soundEngine.playMapZoomIn();
        triggerComplete();
      }
    }, card.durationMs);

    return () => window.clearTimeout(timer);
  }, [card.durationMs, cardIndex, exitingToMenu, paused, totalCards, triggerComplete]);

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
    if (cardIndex < totalCards - 1) {
      setCardIndex((prev) => prev + 1);
    } else {
      soundEngine.playMapZoomIn();
      triggerComplete();
    }
  }, [cardIndex, totalCards, triggerComplete]);

  const goPrev = useCallback(() => {
    soundEngine.playNavTick();
    setCardIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleReplay = useCallback(() => {
    soundEngine.playNavTick();
    completedRef.current = false;
    setExitingToMenu(false);
    setPaused(false);
    setCardIndex(0);
  }, []);

  const togglePause = useCallback(() => {
    soundEngine.playNavTick();
    setPaused((p) => !p);
  }, []);

  // Presenter keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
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

  const isTopicCard = card.id === 'research-topic';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: exitingToMenu ? 0 : 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6, ease: 'easeInOut' } }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      onMouseMove={revealHudTemporarily}
      onClick={revealHudTemporarily}
      className="relative w-full h-full bg-[#1e1e2a] flex items-center justify-center overflow-hidden"
    >
      {/* Whisper-subtle atmospheric radial vignette matching GTA 6 opening cards */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.015) 0%, rgba(16, 17, 25, 0.35) 100%)',
        }}
      />

      {/* Locked 16:9 Stage */}
      <div className="relative w-full max-w-[177.78vh] aspect-video flex items-center justify-center px-[7%] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={card.id}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.008 }}
            transition={{
              opacity: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
            }}
            className="flex flex-col items-center text-center select-none max-w-[88%]"
          >
            {card.eyebrow && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className="font-gta font-semibold uppercase tracking-[0.28em] text-[#f2f2f4]/55 mb-4"
                style={{
                  fontSize: 'clamp(0.85rem, 1.35vw, 1.25rem)',
                  paddingLeft: '0.28em',
                }}
              >
                {card.eyebrow}
              </motion.div>
            )}

            <h1
              className="font-gta font-bold uppercase text-[#f2f2f4] tracking-[0.045em] leading-[1.05]"
              style={{
                fontSize: isTopicCard
                  ? 'clamp(2rem, 4.7vw, 4.4rem)'
                  : 'clamp(2.6rem, 6.1vw, 5.75rem)',
                textShadow: '0 4px 28px rgba(0, 0, 0, 0.32)',
              }}
            >
              {card.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>

            {card.footnote && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.28, ease: 'easeOut' }}
                className="mt-7 max-w-[44ch] font-display italic font-normal text-[#f2f2f4]/62 leading-relaxed tracking-[0.01em]"
                style={{
                  fontSize: 'clamp(0.92rem, 1.35vw, 1.25rem)',
                }}
              >
                {card.footnote}
              </motion.p>
            )}
          </motion.div>
        </AnimatePresence>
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
          disabled={cardIndex === 0}
          title="Previous Card (←)"
          className="p-1.5 hover:bg-white/15 disabled:opacity-35 text-white/85 transition cursor-pointer disabled:cursor-default"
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
          title="Next Card (→)"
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
          title="Enter Main Menu (Enter)"
          className="flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#0a0b0d] text-xs font-gta font-bold tracking-wider uppercase hover:bg-[#f5b82e] transition cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>Enter Menu</span>
        </button>

        <div className="w-px h-4 bg-white/15 mx-1" />

        <button
          type="button"
          onClick={handleReplay}
          title="Replay Titles (R)"
          className="flex items-center gap-1.5 px-2 py-1 hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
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
