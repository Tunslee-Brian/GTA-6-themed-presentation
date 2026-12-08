import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import type { MissionConfig } from '../../data/presentationData';
import type { WantedLevel } from '../../data/wantedSystem';
import { soundEngine } from '../../utils/soundEngine';
import { loadingAudio } from '../../utils/loadingAudio';

export type MissionPassedPhase = 'idle' | 'frame1' | 'frame2' | 'fading';

export interface MissionPassedSession {
  id: number;
  mission: MissionConfig;
  missionIndex: number;
  completedCountAfter: number;
  totalMissions: number;
  wantedStarsAfter: WantedLevel;
  alreadyCompletedBefore: boolean;
}

interface MissionPassedOverlayProps {
  session: MissionPassedSession | null;
  onPhaseChange: (phase: MissionPassedPhase) => void;
  onPrepareMapBehindFade: () => void;
  onComplete: () => void;
}

interface GoldEmber {
  left: string;
  bottom: string;
  size: number;
  dx: string;
  dur: string;
  delay: string;
}

const GOLD_EMBERS: GoldEmber[] = [
  { left: '14%', bottom: '28%', size: 3, dx: '18px', dur: '4.1s', delay: '0.1s' },
  { left: '22%', bottom: '22%', size: 4, dx: '-14px', dur: '4.7s', delay: '0.6s' },
  { left: '31%', bottom: '32%', size: 2.5, dx: '22px', dur: '3.9s', delay: '0.3s' },
  { left: '39%', bottom: '20%', size: 3.5, dx: '-10px', dur: '4.4s', delay: '1.1s' },
  { left: '48%', bottom: '25%', size: 4, dx: '14px', dur: '4.8s', delay: '0.4s' },
  { left: '56%', bottom: '18%', size: 3, dx: '-18px', dur: '4.2s', delay: '0.9s' },
  { left: '65%', bottom: '30%', size: 3.5, dx: '20px', dur: '3.8s', delay: '0.2s' },
  { left: '74%', bottom: '24%', size: 2.5, dx: '-16px', dur: '4.5s', delay: '0.7s' },
  { left: '83%', bottom: '29%', size: 4, dx: '12px', dur: '4.3s', delay: '1.2s' },
  { left: '27%', bottom: '40%', size: 2.5, dx: '16px', dur: '4.0s', delay: '1.5s' },
  { left: '61%', bottom: '38%', size: 3, dx: '-20px', dur: '4.6s', delay: '1.3s' },
  { left: '79%', bottom: '36%', size: 2.5, dx: '10px', dur: '3.7s', delay: '1.7s' },
];

const PRICEDOWN_GLYPHS = (
  <>
    {/* m */}
    <path d="M 43 35 H 135 Q 148 35 148 48 V 135 H 117 V 61 H 105 V 135 H 73 V 61 H 61 V 135 H 30 V 48 Q 30 35 43 35 Z" />
    {/* i */}
    <rect x="162" y="35" width="32" height="19" rx="1.5" />
    <rect x="162" y="63" width="32" height="72" rx="1.5" />
    {/* s */}
    <path d="M 221 35 H 269 Q 282 35 282 48 V 65 H 251 V 57 H 239 V 73 H 269 Q 282 73 282 86 V 122 Q 282 135 269 135 H 221 Q 208 135 208 122 V 105 H 239 V 113 H 251 V 96 H 221 Q 208 96 208 83 V 48 Q 208 35 221 35 Z" />
    {/* s */}
    <path d="M 308 35 H 356 Q 369 35 369 48 V 65 H 338 V 57 H 326 V 73 H 356 Q 369 73 369 86 V 122 Q 369 135 356 135 H 308 Q 295 135 295 122 V 105 H 326 V 113 H 338 V 96 H 308 Q 295 96 295 83 V 48 Q 295 35 308 35 Z" />
    {/* i */}
    <rect x="383" y="35" width="32" height="19" rx="1.5" />
    <rect x="383" y="63" width="32" height="72" rx="1.5" />
    {/* o */}
    <path
      fillRule="evenodd"
      d="M 442 35 H 490 Q 503 35 503 48 V 122 Q 503 135 490 135 H 442 Q 429 135 429 122 V 48 Q 429 35 442 35 Z M 459 57 V 113 H 473 V 57 Z"
    />
    {/* n */}
    <path d="M 517 35 H 579 Q 592 35 592 48 V 135 H 560 V 61 H 548 V 135 H 517 Z" />
    {/* P */}
    <path
      fillRule="evenodd"
      d="M 640 35 H 701 Q 714 35 714 48 V 87 Q 714 100 701 100 H 672 V 135 H 640 Z M 670 57 V 79 H 684 V 57 Z"
    />
    {/* a */}
    <path
      fillRule="evenodd"
      d="M 741 35 H 789 Q 802 35 802 48 V 135 H 741 Q 728 135 728 122 V 89 Q 728 76 741 76 H 770 V 57 H 758 V 64 H 728 V 48 Q 728 35 741 35 Z M 758 96 V 115 H 771 V 96 Z"
    />
    {/* s */}
    <path d="M 829 35 H 877 Q 890 35 890 48 V 65 H 859 V 57 H 847 V 73 H 877 Q 890 73 890 86 V 122 Q 890 135 877 135 H 829 Q 816 135 816 122 V 105 H 847 V 113 H 859 V 96 H 829 Q 816 96 816 83 V 48 Q 816 35 829 35 Z" />
    {/* s */}
    <path d="M 916 35 H 964 Q 977 35 977 48 V 65 H 946 V 57 H 934 V 73 H 964 Q 977 73 977 86 V 122 Q 977 135 964 135 H 916 Q 903 135 903 122 V 105 H 934 V 113 H 946 V 96 H 916 Q 903 96 903 83 V 48 Q 903 35 916 35 Z" />
    {/* e */}
    <path
      fillRule="evenodd"
      d="M 1004 35 H 1052 Q 1065 35 1065 48 V 91 H 1022 V 113 H 1035 V 103 H 1065 V 122 Q 1065 135 1052 135 H 1004 Q 991 135 991 122 V 48 Q 991 35 1004 35 Z M 1022 57 V 73 H 1035 V 57 Z"
    />
    {/* d */}
    <path
      fillRule="evenodd"
      d="M 1122 10 H 1154 V 135 H 1092 Q 1079 135 1079 122 V 48 Q 1079 35 1092 35 H 1122 Z M 1110 57 V 113 H 1123 V 57 Z"
    />
  </>
);

/**
 * Hand-crafted authentic GTA Pricedown "mission Passed" vector wordmark
 * with unified metallic gold gradient, subtle inner highlight, and masked sheen sweep.
 */
function PricedownMissionPassedWordmark({ sheenPass }: { sheenPass: number }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `mp-gold-${uid}`;
  const clipId = `mp-clip-${uid}`;

  return (
    <div className="relative w-full max-w-[min(86vw,780px)] mx-auto select-none">
      <svg
        viewBox="0 0 1185 160"
        className="w-full h-auto overflow-visible drop-shadow-[0_10px_28px_rgba(0,0,0,0.88)]"
        role="img"
        aria-label="Mission Passed"
      >
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="10"
            x2="0"
            y2="138"
          >
            <stop offset="0%" stopColor="#fbf0a8" />
            <stop offset="28%" stopColor="#ebc259" />
            <stop offset="68%" stopColor="#cf9f34" />
            <stop offset="100%" stopColor="#9f7219" />
          </linearGradient>

          <clipPath id={clipId}>{PRICEDOWN_GLYPHS}</clipPath>
        </defs>

        {/* Subtle dark Rockstar outline shadow for crisp separation over luminous bloom */}
        <g
          fill="#070a05"
          fillOpacity="0.68"
          transform="translate(0, 5)"
        >
          {PRICEDOWN_GLYPHS}
        </g>

        {/* Primary metallic GTA gold wordmark */}
        <g
          fill={`url(#${gradId})`}
          stroke="#fff6c7"
          strokeOpacity="0.22"
          strokeWidth="1.4"
          strokeLinejoin="round"
        >
          {PRICEDOWN_GLYPHS}
        </g>

        {/* Animated diagonal metallic light sweep clipped cleanly to the exact letterforms */}
        {sheenPass > 0 && (
          <g clipPath={`url(#${clipId})`}>
            <g key={`sheen-${sheenPass}`}>
              <rect
                x="-220"
                y="-20"
                width="170"
                height="200"
                fill="rgba(255, 250, 224, 0.55)"
                className="mission-gold-sheen"
              />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Authentic 3-stage GTA Mission Passed Overlay:
 * 1. Frame 1 (Ảnh 1): Crisp unblurred mission viewport hold
 * 2. Frame 2 (Ảnh 2): Golden-olive blur bloom + slanted dark translucent ribbon +
 *    "mission Passed" Pricedown lettering + GTA San Andreas SFX + beat-synced rewards
 * 3. Fade Out (mờ dần): Graceful dissolve into the Leonida Map with completed pin lit
 */
export function MissionPassedOverlay({
  session,
  onPhaseChange,
  onPrepareMapBehindFade,
  onComplete,
}: MissionPassedOverlayProps) {
  if (!session) return null;
  return (
    <MissionPassedSequence
      key={session.id}
      session={session}
      onPhaseChange={onPhaseChange}
      onPrepareMapBehindFade={onPrepareMapBehindFade}
      onComplete={onComplete}
    />
  );
}

interface MissionPassedSequenceProps extends Omit<MissionPassedOverlayProps, 'session'> {
  session: MissionPassedSession;
}

function MissionPassedSequence({
  session,
  onPhaseChange,
  onPrepareMapBehindFade,
  onComplete,
}: MissionPassedSequenceProps) {
  const [visualPhase, setVisualPhase] = useState<'frame1' | 'frame2' | 'veil' | 'reveal-map'>('frame1');
  const [beatStage, setBeatStage] = useState<0 | 1 | 2 | 3>(0);
  const [sheenPass, setSheenPass] = useState(0);
  const [canSkip, setCanSkip] = useState(false);

  const timersRef = useRef<number[]>([]);
  const cancelAudioRef = useRef<((fadeMs?: number) => void) | null>(null);
  const completedRef = useRef(false);
  const mapPreparedRef = useRef(false);
  const skippingRef = useRef(false);

  const onPhaseRef = useRef(onPhaseChange);
  const onPrepareMapRef = useRef(onPrepareMapBehindFade);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onPhaseRef.current = onPhaseChange;
    onPrepareMapRef.current = onPrepareMapBehindFade;
    onCompleteRef.current = onComplete;
  }, [onComplete, onPhaseChange, onPrepareMapBehindFade]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const triggerGracefulFadeOut = useCallback(
    (fastSkip: boolean) => {
      if (completedRef.current || skippingRef.current) return;
      skippingRef.current = true;
      clearTimers();

      if (fastSkip) {
        cancelAudioRef.current?.(480);
      }

      onPhaseRef.current('fading');
      setVisualPhase('veil');

      const swapDelayMs = fastSkip ? 220 : 920;
      const doneDelayMs = fastSkip ? 520 : 1780;

      const tSwap = window.setTimeout(() => {
        if (!mapPreparedRef.current) {
          mapPreparedRef.current = true;
          onPhaseRef.current('idle');
          onPrepareMapRef.current();
        }
        setVisualPhase('reveal-map');
      }, swapDelayMs);

      const tDone = window.setTimeout(() => {
        if (!completedRef.current) {
          completedRef.current = true;
          onPhaseRef.current('idle');
          onCompleteRef.current();
        }
      }, doneDelayMs);

      timersRef.current.push(tSwap, tDone);
    },
    [clearTimers],
  );

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    clearTimers();
    completedRef.current = false;
    mapPreparedRef.current = false;
    skippingRef.current = false;

    // Phase 1 (Ảnh 1): Brief crisp unblurred live frame before impact
    onPhaseRef.current('frame1');

    const frame1Ms = reducedMotion ? 110 : 220;
    const holdEndMs = reducedMotion ? 2400 : 5150;

    // Phase 2 (Ảnh 2): Golden-olive blur + dark ribbon + GTA SA Mission Passed SFX
    const tFrame2 = window.setTimeout(() => {
      setVisualPhase('frame2');
      onPhaseRef.current('frame2');
      setBeatStage(1);
      setSheenPass(1);

      loadingAudio.duckTemporarily(6800, 0.015);
      cancelAudioRef.current = soundEngine.playGTASAMissionPassed();
    }, frame1Ms);

    // Enable click/Space skip safely after initial reveal so click on "Complete Mission" can't double-skip
    const tSkipReady = window.setTimeout(() => {
      setCanSkip(true);
    }, frame1Ms + 680);

    // Beat 2 (~1.25s into GTA SA chord progression): Mission Header & +RESPECT reveal
    const tBeat2 = window.setTimeout(() => {
      setBeatStage(2);
    }, frame1Ms + (reducedMotion ? 220 : 1180));

    // Beat 3 (~2.5s into GTA SA chord progression): Survey stat & progress chips + second gold glint
    const tBeat3 = window.setTimeout(() => {
      setBeatStage(3);
      setSheenPass(2);
    }, frame1Ms + (reducedMotion ? 450 : 2420));

    // Phase 3 (Mờ dần): Smooth dissolve into Leonida Map while reverb tail finishes naturally
    const tFadeOut = window.setTimeout(() => {
      triggerGracefulFadeOut(false);
    }, holdEndMs);

    timersRef.current.push(tFrame2, tSkipReady, tBeat2, tBeat3, tFadeOut);

    return () => {
      clearTimers();
      cancelAudioRef.current?.(280);
      cancelAudioRef.current = null;
    };
  }, [clearTimers, session.id, triggerGracefulFadeOut]);

  // Allow presenter to skip cleanly with Space / Enter / Escape once skip guard clears
  useEffect(() => {
    if (!canSkip) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        triggerGracefulFadeOut(true);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [canSkip, triggerGracefulFadeOut]);

  const isFrame2 = visualPhase === 'frame2';
  const isVeil = visualPhase === 'veil';
  const isRevealMap = visualPhase === 'reveal-map';
  const showBanner = isFrame2 || isVeil;
  const isAllComplete = session.completedCountAfter >= session.totalMissions;

  return (
    <div
      onClick={() => {
        if (canSkip) triggerGracefulFadeOut(true);
      }}
      title={canSkip ? 'Click or press Space to continue' : undefined}
      className={`fixed inset-0 z-50 overflow-hidden select-none ${
        canSkip ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {/* 1. Impact Camera Shutter Pulse on Frame 1 -> Frame 2 Snap */}
      <AnimatePresence>
        {isFrame2 && (
          <motion.div
            key={`shutter-${session.id}`}
            initial={{ opacity: 0.34 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.38, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 bg-[#fff5c4]"
          />
        )}
      </AnimatePresence>

      {/* 2. Golden-Olive Atmospheric Flash ("nháy lên sau đó mờ dần") */}
      <AnimatePresence>
        {(isFrame2 || isVeil) && (
          <motion.div
            key={`gold-flash-${session.id}`}
            initial={{ opacity: 0 }}
            animate={
              isVeil
                ? { opacity: 0 }
                : { opacity: [0, 1, 0.78, 0] }
            }
            transition={
              isVeil
                ? { duration: 0.35, ease: 'easeOut' }
                : {
                    duration: 2.5,
                    times: [0, 0.09, 0.26, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className="pointer-events-none absolute inset-0"
          >
            {/* Warm luminous cream-gold highlight wash */}
            <div
              className="absolute inset-0 mix-blend-screen"
              style={{
                background:
                  'radial-gradient(ellipse 88% 62% at 50% 24%, rgba(244, 234, 174, 0.4) 0%, rgba(168, 182, 86, 0.18) 52%, transparent 84%)',
              }}
            />

            {/* Olive-amber color grade midtone layer */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(212, 206, 126, 0.18) 0%, rgba(134, 152, 64, 0.24) 48%, rgba(56, 68, 26, 0.32) 100%)',
              }}
            />

            {/* Soft anamorphic diagonal sun-bloom flare */}
            <div
              className="absolute inset-0 opacity-65"
              style={{
                background:
                  'radial-gradient(ellipse 120% 26% at 50% 47%, rgba(246, 224, 132, 0.18) 0%, transparent 72%)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Dark Vignette & Floating Embers while Banner is Active */}
      <motion.div
        initial={false}
        animate={{
          opacity: isFrame2 ? 1 : 0,
        }}
        transition={{
          duration: isVeil ? 0.85 : 0.34,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 92% 84% at 50% 48%, transparent 32%, rgba(5, 8, 6, 0.72) 100%)',
          }}
        />

        {/* Subtle 35mm film grain */}
        <div className="absolute inset-0 opacity-16 mix-blend-overlay gta-loading-grain" />

        {/* Subtle floating golden dust motes */}
        <div className="absolute inset-0 overflow-hidden">
          {GOLD_EMBERS.map((ember, idx) => (
            <span
              key={idx}
              style={
                {
                  left: ember.left,
                  bottom: ember.bottom,
                  width: `${ember.size}px`,
                  height: `${ember.size}px`,
                  '--ember-dx': ember.dx,
                  '--ember-dur': ember.dur,
                  '--ember-delay': ember.delay,
                } as React.CSSProperties
              }
              className="absolute rounded-full bg-[#fde68a]/80 shadow-[0_0_8px_rgba(245,198,75,0.85)] mission-ember-particle"
            />
          ))}
        </div>
      </motion.div>

      {/* 3. Full-Width Slanted Dark Translucent Cinema Band + Horizontally Level Wordmark */}
      <motion.div
        initial={false}
        animate={{
          opacity: isFrame2 ? 1 : 0,
          scale: isVeil ? 0.985 : 1,
        }}
        transition={{
          duration: isVeil ? 0.82 : 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6"
      >
        {/* Top Mission Eyebrow (Beat 2) */}
        <motion.div
          initial={false}
          animate={{
            opacity: showBanner && beatStage >= 2 && isFrame2 ? 1 : 0,
            y: beatStage >= 2 ? 0 : 10,
          }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 mb-4 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#070b06]/82 border border-[#f5c84b]/35 backdrop-blur-md shadow-lg"
        >
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#f5c84b]">
            {session.mission.code}
          </span>
          <span className="w-1 h-1 rounded-full bg-[#f5c84b]/60" />
          <span className="font-gta font-bold text-xs sm:text-sm tracking-[0.18em] uppercase text-[#f4efe6]">
            {session.mission.title}
          </span>
          <span className="hidden sm:inline text-white/30">•</span>
          <span className="hidden sm:inline text-[11px] font-semibold tracking-[0.14em] uppercase text-[#5eead4]">
            Objective Complete
          </span>
        </motion.div>

        {/* Center Band Anchor */}
        <div className="relative w-full flex items-center justify-center py-6 sm:py-9">
          {/* Authentic -1.35deg Tilted Dark Translucent Ribbon */}
          <motion.div
            initial={false}
            animate={{
              scaleY: isFrame2 ? 1 : isVeil ? 0.92 : 0.08,
              opacity: isFrame2 ? 1 : 0,
            }}
            transition={{
              duration: isVeil ? 0.5 : 0.32,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[118vw] h-[112px] sm:h-[148px] md:h-[172px] -rotate-[1.35deg] origin-center"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,10,5,0) 0%, rgba(7,11,6,0.72) 5%, rgba(8,12,7,0.78) 50%, rgba(7,11,6,0.72) 95%, rgba(6,10,5,0) 100%)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            {/* Subtle warm gold border hairlines matching Rockstar ribbon sheen */}
            <div
              className="absolute top-[5%] inset-x-0 h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(247, 220, 132, 0.22) 30%, rgba(247, 220, 132, 0.42) 50%, rgba(247, 220, 132, 0.22) 70%, transparent 95%)',
              }}
            />
            <div
              className="absolute bottom-[5%] inset-x-0 h-[1px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 5%, rgba(247, 220, 132, 0.18) 30%, rgba(247, 220, 132, 0.35) 50%, rgba(247, 220, 132, 0.18) 70%, transparent 95%)',
              }}
            />
          </motion.div>

          {/* Horizontally Level Pricedown "mission Passed" Wordmark */}
          <motion.div
            initial={false}
            animate={{
              scale: isFrame2 ? 1 : isVeil ? 0.96 : 1.24,
              opacity: isFrame2 ? 1 : 0,
            }}
            transition={{
              duration: isVeil ? 0.46 : 0.36,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative z-10 w-full flex items-center justify-center"
          >
            <PricedownMissionPassedWordmark sheenPass={sheenPass} />
          </motion.div>
        </div>

        {/* Bottom Reward & Campaign Telemetry Strip (Beats 2 & 3) */}
        <div className="relative z-20 mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {/* + RESPECT Emblem (Beat 2) */}
          <motion.div
            initial={false}
            animate={{
              opacity: showBanner && beatStage >= 2 && isFrame2 ? 1 : 0,
              y: beatStage >= 2 ? 0 : 12,
              scale: beatStage >= 2 ? 1 : 0.94,
            }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#070b06]/85 border border-[#5eead4]/55 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          >
            <Sparkles className="w-4 h-4 text-[#f5c84b]" />
            <span className="font-gta font-extrabold text-base sm:text-lg tracking-[0.18em] uppercase text-[#5eead4]">
              + RESPECT
            </span>
          </motion.div>

          {/* Key Mission Metric Badge (Beat 3) */}
          <motion.div
            initial={false}
            animate={{
              opacity: showBanner && beatStage >= 3 && isFrame2 ? 1 : 0,
              y: beatStage >= 3 ? 0 : 12,
            }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#070b06]/85 border border-white/18 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          >
            <span className="font-gta font-extrabold text-base sm:text-lg tracking-wider text-[#f5c84b] tabular-nums">
              {session.mission.previewStat}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-white/75">
              {session.mission.previewLabel}
            </span>
          </motion.div>

          {/* Campaign Completion Progress & Wanted Heat Status (Beat 3) */}
          <motion.div
            initial={false}
            animate={{
              opacity: showBanner && beatStage >= 3 && isFrame2 ? 1 : 0,
              y: beatStage >= 3 ? 0 : 12,
            }}
            transition={{ duration: 0.34, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full border backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.65)] ${
              isAllComplete
                ? 'bg-[#1a1405]/92 border-[#f5c84b]/75'
                : 'bg-[#070b06]/85 border-white/18'
            }`}
          >
            {isAllComplete ? (
              <ShieldCheck className="w-4 h-4 text-[#f5c84b]" />
            ) : (
              <Check className="w-4 h-4 text-[#5eead4]" />
            )}
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#f4efe6] tabular-nums">
              {isAllComplete
                ? `ALL ${session.totalMissions} MISSIONS PASSED`
                : `${session.completedCountAfter} / ${session.totalMissions} PASSED`}
            </span>
            <span className="text-white/30">•</span>
            <span className="text-[11px] font-bold text-[#f5c84b] tabular-nums">
              {session.wantedStarsAfter}★
            </span>
          </motion.div>
        </div>
      </motion.div>

      {/* Subtle Presenter Skip Hint */}
      <motion.div
        initial={false}
        animate={{
          opacity: isFrame2 && canSkip ? 0.5 : 0,
        }}
        transition={{ duration: 0.3 }}
        className="pointer-events-none absolute bottom-5 right-6 z-30 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#f4efe6]"
      >
        Click or [Space] to continue
      </motion.div>

      {/* 4. Soft Golden-Dark Dissolve Veil for Zero-Pop Fade Out ("mờ dần") into Leonida Map */}
      <motion.div
        initial={false}
        animate={{
          opacity: isVeil ? 0.96 : isRevealMap ? 0 : 0,
        }}
        transition={{
          duration: isVeil ? 0.86 : 0.82,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="pointer-events-none absolute inset-0 z-40 bg-[#080b07]"
      />
    </div>
  );
}
