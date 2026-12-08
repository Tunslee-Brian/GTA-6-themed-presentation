import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Home, Volume2, VolumeX, Maximize2 } from 'lucide-react';
import { RockstarStyleBadge } from './RockstarStyleBadge';
import { soundEngine } from '../utils/soundEngine';
import { loadingAudio } from '../utils/loadingAudio';
import { mediaUrl } from '../utils/mediaUrl';

interface GTAIntroStageProps {
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
  onCompleteIntro?: () => void;
}

type StagePhase = 'playing' | 'handoff' | 'takeover';

/**
 * Timestamps calibrated against gta6-intro.mp4 (15.27s):
 * - ~12.25s: Rockstar R★ logo flashes onto screen in video
 * - ~14.35s: Vector R★ cross-fades cleanly over static frame
 * - ~15.25s: Exactly 3.00s after R★ appeared -> diagonal slash + R★ / F★ + FPT University
 */
const HANDOFF_TIME_SEC = 14.35;
const TAKEOVER_TIME_SEC = 15.22;

export function GTAIntroStage({
  muted,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
  onCompleteIntro,
}: GTAIntroStageProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<StagePhase>('playing');
  const [showHud, setShowHud] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const takeoverTriggeredRef = useRef(false);
  const hudTimerRef = useRef<number | null>(null);

  const triggerTakeover = useCallback(() => {
    if (takeoverTriggeredRef.current) return;
    takeoverTriggeredRef.current = true;
    setPhase('takeover');
    soundEngine.playSlashSFX();
    window.setTimeout(() => {
      soundEngine.playNeonRevealSFX();
    }, 260);
  }, []);

  // Sync mute state to <video>
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = muted;
    }
  }, [muted]);

  // Monitor video playback precision with rAF
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    takeoverTriggeredRef.current = false;
    setPhase('playing');
    video.currentTime = 0;
    video.muted = muted;

    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Fallback if browser blocked unmuted autoplay (should be unlocked by PS5 click)
        video.muted = true;
        void video.play();
      });
    }

    let rafId = 0;
    const tick = () => {
      const t = video.currentTime;
      if (t >= TAKEOVER_TIME_SEC || video.ended) {
        triggerTakeover();
        return;
      }
      if (t >= HANDOFF_TIME_SEC) {
        setPhase((prev) => (prev === 'playing' ? 'handoff' : prev));
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [runKey, triggerTakeover]);

  // Auto-hide presenter controls when mouse is idle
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

  const handleReplay = useCallback(() => {
    soundEngine.playNavTick();
    setRunKey((k) => k + 1);
  }, []);

  // Auto-crossfade into the GTA 6 Loading Screen after F★ FPT University reveal settles
  useEffect(() => {
    if (phase !== 'takeover' || !onCompleteIntro) return;
    const timer = window.setTimeout(() => {
      onCompleteIntro();
    }, 3100);
    return () => window.clearTimeout(timer);
  }, [phase, onCompleteIntro]);

  // Keyboard shortcut 'R' to replay, 'Enter' to skip straight to loading screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
      } else if (e.key === 'Enter' && onCompleteIntro) {
        e.preventDefault();
        soundEngine.unlock();
        loadingAudio.unlock();
        onCompleteIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReplay, onCompleteIntro]);

  const showVectorLayer = phase === 'handoff' || phase === 'takeover';
  const isTakeover = phase === 'takeover';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: 'easeInOut' } }}
      onMouseMove={revealHudTemporarily}
      onClick={revealHudTemporarily}
      className="relative w-full h-full bg-[#1e1e2a] flex items-center justify-center overflow-hidden"
    >
      {/* Subtle atmospheric glow behind final lockup */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isTakeover ? 1 : 0 }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(243, 111, 33, 0.08) 0%, rgba(255, 42, 133, 0.05) 32%, rgba(30, 30, 42, 0) 68%)',
        }}
      />

      {/* Locked 16:9 Stage matching the video geometry pixel-for-pixel */}
      <div className="relative w-full max-w-[177.78vh] aspect-video flex items-center justify-center overflow-hidden">
        {/* Source GTA 6 Intro Video */}
        <motion.video
          key={runKey}
          ref={videoRef}
          src={mediaUrl('media/gta6-intro.mp4')}
          playsInline
          preload="auto"
          onEnded={triggerTakeover}
          animate={{ opacity: isTakeover ? 0 : 1 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />

        {/* Vector Handoff & Slash Takeover Overlay */}
        {showVectorLayer && (
          <motion.div
            animate={
              isTakeover
                ? {
                    x: [0, -5, 5, -3, 2, 0],
                    y: [0, 3, -4, 2, -1, 0],
                  }
                : { x: 0, y: 0 }
            }
            transition={{ duration: 0.34, ease: 'easeOut' }}
            className="relative z-20 w-full h-full flex items-center justify-center"
          >
            {/* Dynamic Diagonal Slash Streak ("gạch chéo một phát") */}
            <AnimatePresence>
              {isTakeover && (
                <>
                  {/* High-velocity slash flash beam across R★ */}
                  <motion.div
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={{
                      scaleY: [0, 2.2, 0],
                      opacity: [0, 1, 0],
                    }}
                    transition={{ duration: 0.32, times: [0, 0.3, 1], ease: 'easeOut' }}
                    style={{ rotate: '48deg' }}
                    className="pointer-events-none absolute w-[6px] h-[54%] rounded-full bg-gradient-to-b from-transparent via-white to-transparent shadow-[0_0_28px_#fff,0_0_54px_#f36f21,0_0_84px_#ff2a85]"
                  />

                  {/* Secondary FPT-Orange diagonal energy flare */}
                  <motion.div
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={{
                      scaleY: [0, 1.5, 0],
                      opacity: [0, 0.85, 0],
                    }}
                    transition={{ duration: 0.45, delay: 0.04, ease: 'easeOut' }}
                    style={{ rotate: '48deg' }}
                    className="pointer-events-none absolute w-[15px] h-[46%] rounded-full blur-md bg-gradient-to-b from-transparent via-[#f36f21] to-[#ff2a85]"
                  />
                </>
              )}
            </AnimatePresence>

            {/* Centered Lockup Container: R★ (10.833% width of 16:9) -> splits into R★ / F★ + FPT University */}
            <div className="relative flex flex-col items-center justify-center w-full">
              <div className="relative flex items-center justify-center w-full">
                {/* Original R★ Badge: exact 10.833% of 16:9 width, slashed across & shifted left */}
                <motion.div
                  initial={{ x: 0, scale: 1, opacity: 0 }}
                  animate={{
                    x: isTakeover ? '-68%' : '0%',
                    scale: isTakeover ? 0.93 : 1,
                    opacity: 1,
                  }}
                  transition={{
                    x: {
                      type: 'spring',
                      stiffness: 210,
                      damping: 22,
                      delay: isTakeover ? 0.14 : 0,
                    },
                    scale: {
                      duration: 0.3,
                      delay: isTakeover ? 0.14 : 0,
                      ease: 'easeOut',
                    },
                    opacity: { duration: 0.2, ease: 'easeOut' },
                  }}
                  style={{ width: '10.833%' }}
                  className="shrink-0"
                >
                  <RockstarStyleBadge letter="R" crossedOut={isTakeover} />
                </motion.div>

                {/* New F★ Badge: revealed cleanly beside the crossed-out R★ */}
                {isTakeover && (
                  <motion.div
                    initial={{ x: '35%', scale: 0.72, opacity: 0, filter: 'brightness(2)' }}
                    animate={{
                      x: '68%',
                      scale: 1,
                      opacity: 1,
                      filter: 'brightness(1)',
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 230,
                      damping: 20,
                      delay: 0.16,
                    }}
                    style={{ width: '10.833%' }}
                    className="absolute shrink-0"
                  >
                    <RockstarStyleBadge letter="F" neonFlare />
                  </motion.div>
                )}
              </div>

              {/* FPT University Typography Underneath */}
              {isTakeover && (
                <div className="absolute top-[118%] flex flex-col items-center w-full pointer-events-none">
                  {/* Thin expanding accent line */}
                  <motion.div
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.55, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="w-[26%] h-[1.5px] mb-3.5 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />

                  <div className="overflow-hidden py-1">
                    <motion.div
                      initial={{ y: '115%', opacity: 0, letterSpacing: '0.46em' }}
                      animate={{ y: '0%', opacity: 1, letterSpacing: '0.32em' }}
                      transition={{
                        duration: 0.65,
                        delay: 0.38,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="font-display font-bold uppercase text-center whitespace-nowrap fpt-shimmer-text drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
                      style={{
                        fontSize: 'clamp(1rem, 2.35vw, 2.5rem)',
                        paddingLeft: '0.32em', // optical center compensation for letter-spacing
                      }}
                    >
                      FPT University
                    </motion.div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Auto-Hiding Presenter Utility Bar */}
      <motion.div
        initial={false}
        animate={{ opacity: showHud ? 1 : 0, y: showHud ? 0 : 10 }}
        transition={{ duration: 0.25 }}
        className={`fixed bottom-5 right-6 z-40 flex items-center gap-2 px-3 py-2 rounded-full bg-black/55 backdrop-blur-xl border border-white/12 shadow-2xl ${
          showHud ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleReplay}
          title="Replay Intro (R)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>
        <button
          type="button"
          onClick={onBackToPS5}
          title="Back to PS5 Home (Esc)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-white/15 text-xs font-medium text-white/90 transition cursor-pointer"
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
