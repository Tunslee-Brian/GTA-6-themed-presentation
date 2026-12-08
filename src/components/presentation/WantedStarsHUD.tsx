import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { WANTED_TIERS, type WantedLevel } from '../../data/wantedSystem';
import { soundEngine } from '../../utils/soundEngine';

interface WantedStarsHUDProps {
  stars: WantedLevel;
  autoStars: WantedLevel;
  isManualOverride: boolean;
  isSimulatorSpike?: boolean;
  hideChrome?: boolean;
  viewMode: 'map' | 'mission' | 'crew';
  onSelectStars: (stars: WantedLevel | null) => void;
}

const STAR_INDICES: WantedLevel[] = [1, 2, 3, 4, 5, 6];

/**
 * Tactile GTA VI Top-Right 6-Star Wanted Pill HUD (Reference 2 inspired).
 * Keeps a single sleek frosted pill height so it never collides with slides,
 * with inline escalation toast and optional map dispatch telemetry.
 */
export function WantedStarsHUD({
  stars,
  autoStars,
  isManualOverride,
  isSimulatorSpike = false,
  hideChrome = false,
  viewMode,
  onSelectStars,
}: WantedStarsHUDProps) {
  const [hoveredStar, setHoveredStar] = useState<WantedLevel | null>(null);
  const [surgeRange, setSurgeRange] = useState<{ from: number; to: number; key: number } | null>(
    null,
  );
  const [escalationBanner, setEscalationBanner] = useState<{
    key: number;
    stars: WantedLevel;
    codename: string;
  } | null>(null);

  const prevStarsRef = useRef<WantedLevel>(stars);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevStarsRef.current;
    prevStarsRef.current = stars;

    if (stars > prev) {
      const nextKey = Date.now();
      setSurgeRange({ from: prev, to: stars, key: nextKey });
      setEscalationBanner({
        key: nextKey,
        stars,
        codename: WANTED_TIERS[stars].codename,
      });

      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => {
        setEscalationBanner(null);
        setSurgeRange(null);
      }, 2400);
    } else if (stars === 0) {
      setEscalationBanner(null);
      setSurgeRange(null);
    }
  }, [stars]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const tier = WANTED_TIERS[stars];
  const isActive = stars > 0;
  const isMaxLockdown = stars >= 6;
  const strobeStyle = {
    '--strobe-ms': `${Math.max(240, tier.strobeMs || 560)}ms`,
  } as React.CSSProperties;

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{
        opacity: hideChrome ? 0 : 1,
        y: hideChrome ? -8 : 0,
      }}
      transition={{
        duration: hideChrome ? 0.2 : 0.28,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={strobeStyle}
      className={`flex flex-col items-end gap-1.5 will-change-transform ${
        hideChrome ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      <div className="flex items-center gap-2">
        {/* Inline Escalation Toast (never pushes slide layout downward) */}
        <AnimatePresence>
          {escalationBanner && !isManualOverride && (
            <motion.div
              key={escalationBanner.key}
              initial={{ opacity: 0, x: 10, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none hidden md:flex hud-glass-pill px-3 py-1.5 items-center gap-2 whitespace-nowrap border-[#f36a78]/45"
            >
              <span className="w-2 h-2 rounded-full gta-cop-beacon" />
              <span className="font-gta font-bold text-xs tracking-[0.14em] uppercase text-[#f8f6f2]">
                {escalationBanner.stars === 6
                  ? 'MAX 6★ LOCKDOWN'
                  : viewMode === 'mission'
                    ? 'HEAT +1★'
                    : `${escalationBanner.stars}★ ${escalationBanner.codename}`}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Sleek 6-Star Frosted Pill */}
        <div
          onMouseLeave={() => setHoveredStar(null)}
          className={`hud-glass-pill flex items-center gap-2 px-3 py-1.5 transition-colors ${
            isMaxLockdown
              ? 'border-[#ffb458]/65 bg-[#1b0c16]/80'
              : isActive
                ? 'border-white/22'
                : 'border-white/12'
          }`}
        >
          {/* Minimal Red/Blue Strobe Dot at 2★+ */}
          {stars >= 2 && (
            <span className="w-2 h-2 rounded-full gta-cop-beacon shrink-0" aria-hidden="true" />
          )}

          {/* 6 Clickable GTA Wanted Stars */}
          <div
            className="relative flex items-center gap-1"
            role="group"
            aria-label={`Wanted Level: ${stars} of 6 stars`}
          >
            {STAR_INDICES.map((starNum) => {
              const lit = starNum <= stars;
              const previewLit = hoveredStar !== null && starNum <= hoveredStar;
              const isNewlyEarned =
                surgeRange !== null && starNum > surgeRange.from && starNum <= surgeRange.to;
              const isSixthMax = starNum === 6 && stars === 6;

              return (
                <button
                  key={starNum}
                  type="button"
                  onMouseEnter={() => setHoveredStar(starNum)}
                  onClick={() => {
                    soundEngine.playNavTick();
                    if (isManualOverride && stars === starNum) {
                      onSelectStars(null);
                    } else {
                      onSelectStars(starNum);
                    }
                  }}
                  title={
                    isManualOverride && stars === starNum
                      ? `Reset to Auto (${autoStars}★)`
                      : `Preview ${starNum}★ (${WANTED_TIERS[starNum].codename})`
                  }
                  className="relative p-0.5 focus:outline-none cursor-pointer"
                >
                  {isNewlyEarned && surgeRange && (
                    <motion.span
                      key={`ring-${starNum}-${surgeRange.key}`}
                      initial={{ scale: 0.4, opacity: 0.9 }}
                      animate={{ scale: 2.1, opacity: 0 }}
                      transition={{
                        duration: 0.6,
                        delay: Math.max(0, starNum - surgeRange.from - 1) * 0.08,
                        ease: 'easeOut',
                      }}
                      className={`pointer-events-none absolute inset-0 rounded-full border-2 ${
                        starNum >= 5 ? 'border-[#f36a78]' : 'border-[#ffb458]'
                      }`}
                    />
                  )}

                  <motion.svg
                    key={
                      isNewlyEarned && surgeRange
                        ? `star-${starNum}-${surgeRange.key}`
                        : `star-${starNum}`
                    }
                    viewBox="0 0 28 28"
                    initial={isNewlyEarned ? { scale: 0.3, rotate: -18, opacity: 0 } : false}
                    animate={
                      isNewlyEarned
                        ? { scale: [0.4, 1.4, 0.96, 1], rotate: 0, opacity: 1 }
                        : {
                            scale: hoveredStar === starNum ? 1.16 : lit ? 1.03 : 0.94,
                            opacity: lit ? 1 : previewLit ? 0.65 : 0.3,
                          }
                    }
                    transition={
                      isNewlyEarned
                        ? {
                            duration: 0.44,
                            delay: Math.max(0, starNum - (surgeRange?.from ?? 0) - 1) * 0.075,
                            ease: [0.22, 1, 0.36, 1],
                          }
                        : { duration: 0.15 }
                    }
                    className={`w-[18px] h-[18px] sm:w-5 sm:h-5 overflow-visible ${
                      lit && stars >= 2 ? 'gta-star-pursuit' : ''
                    }`}
                  >
                    <polygon
                      points="14,2.2 17.5,9.4 25.4,10.5 19.7,16.1 21.1,24 14,20.2 6.9,24 8.3,16.1 2.6,10.5 10.5,9.4"
                      fill={
                        isSixthMax
                          ? '#FFB458'
                          : lit
                            ? stars >= 5
                              ? '#FFE8A3'
                              : '#F8F6F2'
                            : previewLit
                              ? 'rgba(255, 180, 88, 0.45)'
                              : 'rgba(20, 14, 30, 0.55)'
                      }
                      stroke={lit ? '#120d1d' : 'rgba(255, 255, 255, 0.42)'}
                      strokeWidth={lit ? '1.8' : '1.3'}
                      strokeLinejoin="round"
                    />
                  </motion.svg>
                </button>
              );
            })}
          </div>

          {/* Compact Auto-Reset Pill if Overridden */}
          {isManualOverride && !isSimulatorSpike && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playNavTick();
                onSelectStars(null);
              }}
              title={`Return to automatic heat (${autoStars}★)`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ffb458] hover:bg-white text-[#120d1d] font-gta font-bold text-[10px] tracking-wider uppercase transition cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>AUTO</span>
            </button>
          )}
        </div>
      </div>

      {/* Whisper-subtle Map-Only Active Dispatch Tag when heat >= 1 */}
      {viewMode === 'map' && (isActive || hoveredStar !== null) && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="hud-glass-pill px-3 py-1 flex items-center gap-2 text-[11px] font-medium"
        >
          <span
            className="font-gta font-bold tracking-[0.14em] uppercase"
            style={{ color: tier.accentHex }}
          >
            {tier.codename}
          </span>
          {isActive && (
            <span className="text-white/60 text-[10px] tabular-nums">
              • {tier.policeCount} units
              {tier.chopperCount > 0 ? ` • ${tier.chopperCount} air` : ''}
            </span>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
