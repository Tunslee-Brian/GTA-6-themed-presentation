import type { ReactNode } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from 'framer-motion';
import type { LoadingCharacter } from '../data/loadingCharacters';

export type CharacterCanvasMode = 'loading' | 'showcase';

interface GTACharacterCanvasProps {
  character: LoadingCharacter;
  transitionKey: string | number;
  mode: CharacterCanvasMode;
  /** Directional inertia when switching members in showcase mode (1 = next, -1 = prev) */
  direction?: 1 | -1;
  /** Pause linear Ken Burns motion in loading mode */
  paused?: boolean;
  /** Duration of the loading slide Ken Burns sweep in seconds */
  slideDurationSec?: number;
  /** Normalized pointer offset (-1..1) driving interactive 2.5D parallax in showcase mode */
  pointerX?: MotionValue<number>;
  pointerY?: MotionValue<number>;
  /** Optional slide-synchronized overlay (e.g. loading credits) */
  children?: ReactNode;
}

const PASS_THROUGH_VARIANTS: Variants = {
  enter: {},
  center: {},
  exit: {},
};

const SHOWCASE_SLIDE_VARIANTS: Variants = {
  enter: { opacity: 0 },
  center: {
    opacity: 1,
    transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.38, ease: 'easeInOut' },
  },
};

const SHOWCASE_BG_VARIANTS: Variants = {
  enter: (dir: number) => ({
    opacity: 0.25,
    x: `${dir * 2.2}%`,
    scale: 1.09,
  }),
  center: {
    opacity: 1,
    x: '0%',
    scale: 1.065,
    transition: { duration: 0.68, ease: [0.16, 1, 0.3, 1] },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: `${dir * -1.8}%`,
    scale: 1.05,
    transition: { duration: 0.42, ease: 'easeInOut' },
  }),
};

const SHOWCASE_FG_VARIANTS: Variants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: `${dir * 4.5}%`,
    y: '0.8%',
    scale: 1.045,
  }),
  center: {
    opacity: 1,
    x: '0%',
    y: '0%',
    scale: 1.01,
    transition: { duration: 0.72, delay: 0.04, ease: [0.16, 1, 0.3, 1] },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: `${dir * -3.2}%`,
    scale: 0.99,
    transition: { duration: 0.36, ease: 'easeInOut' },
  }),
};

/**
 * Shared 2.5D parallax character renderer supporting both the timed GTA loading
 * sequence (`loading`) and the interactive Crew Role showcase (`showcase`).
 */
export function GTACharacterCanvas({
  character,
  transitionKey,
  mode,
  direction = 1,
  paused = false,
  slideDurationSec = 7.8,
  pointerX,
  pointerY,
  children,
}: GTACharacterCanvasProps) {
  const fallbackX = useMotionValue(0);
  const fallbackY = useMotionValue(0);
  const activeX = pointerX ?? fallbackX;
  const activeY = pointerY ?? fallbackY;

  const smoothX = useSpring(activeX, { stiffness: 105, damping: 24, mass: 0.65 });
  const smoothY = useSpring(activeY, { stiffness: 105, damping: 24, mass: 0.65 });

  // Opposing depth planes create tactile 2.5D separation when hovering/moving pointer
  const bgParallaxX = useTransform(smoothX, [-1, 1], [12, -12]);
  const bgParallaxY = useTransform(smoothY, [-1, 1], [7, -7]);
  const fgParallaxX = useTransform(smoothX, [-1, 1], [-18, 18]);
  const fgParallaxY = useTransform(smoothY, [-1, 1], [-10, 10]);

  const isShowcase = mode === 'showcase';

  return (
    <AnimatePresence mode="sync" custom={direction}>
      <motion.div
        key={transitionKey}
        custom={direction}
        variants={isShowcase ? SHOWCASE_SLIDE_VARIANTS : undefined}
        initial={isShowcase ? 'enter' : { opacity: 0 }}
        animate={
          isShowcase
            ? 'center'
            : {
                opacity: 1,
                transition: { duration: 0.78, delay: 0.08, ease: 'easeOut' },
              }
        }
        exit={
          isShowcase
            ? 'exit'
            : {
                opacity: 0,
                transition: { duration: 0.65, ease: 'easeInOut' },
              }
        }
        className="absolute inset-0"
      >
        {/* LAYER 1: Tilted Matte Frame + Moving Background Plate */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: character.frameClipPath }}
        >
          {isShowcase ? (
            <motion.div
              style={{ x: bgParallaxX, y: bgParallaxY }}
              variants={PASS_THROUGH_VARIANTS}
              className="w-full h-full will-change-transform"
            >
              <div className="w-full h-full crew-ambient-bg will-change-transform">
                <motion.img
                  src={character.bgSrc}
                  alt=""
                  aria-hidden="true"
                  custom={direction}
                  variants={SHOWCASE_BG_VARIANTS}
                  className="w-full h-full object-cover will-change-transform select-none pointer-events-none"
                />
              </div>
            </motion.div>
          ) : (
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
                duration: slideDurationSec + 0.85,
                ease: 'linear',
              }}
              className="w-full h-full object-cover will-change-transform select-none pointer-events-none"
            />
          )}

          {/* Atmospheric Vertical Scrim */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isShowcase
                ? 'linear-gradient(180deg, rgba(10,11,14,0.22) 0%, rgba(10,11,14,0.04) 28%, rgba(10,11,14,0.26) 66%, rgba(10,11,14,0.82) 100%)'
                : 'linear-gradient(180deg, rgba(10,11,14,0.14) 0%, rgba(10,11,14,0) 28%, rgba(10,11,14,0.22) 68%, rgba(10,11,14,0.75) 100%)',
            }}
          />

          {/* Vice City Rim Backlight & Transition Sweep (Showcase Mode) */}
          {isShowcase && (
            <>
              <motion.div
                variants={PASS_THROUGH_VARIANTS}
                className="pointer-events-none absolute inset-0 crew-ambient-glow"
                style={{
                  background: `radial-gradient(circle at 52% 42%, ${character.accentHex}36 0%, ${character.accentSecondaryHex}1c 34%, transparent 68%)`,
                }}
              />
              <motion.div
                initial={{ x: '-120%', opacity: 0.45 }}
                animate={{ x: '140%', opacity: 0 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${character.accentHex}28 50%, transparent 100%)`,
                }}
              />
            </>
          )}
        </div>

        {/* LAYER 2: Pop-Out Foreground Character Cutout */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {isShowcase ? (
            <motion.div
              style={{ x: fgParallaxX, y: fgParallaxY }}
              variants={PASS_THROUGH_VARIANTS}
              className="w-full h-full will-change-transform"
            >
              <div className="w-full h-full crew-ambient-fg will-change-transform">
                <motion.img
                  src={character.fgSrc}
                  alt={character.name}
                  custom={direction}
                  variants={SHOWCASE_FG_VARIANTS}
                  style={{
                    filter: `drop-shadow(0 16px 38px rgba(0, 0, 0, 0.65)) drop-shadow(0 0 24px ${character.accentHex}22)`,
                  }}
                  className="w-full h-full object-cover will-change-transform select-none"
                />
              </div>
            </motion.div>
          ) : (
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
                duration: slideDurationSec + 0.85,
                ease: 'linear',
              }}
              style={{
                filter: 'drop-shadow(0 14px 36px rgba(0, 0, 0, 0.58))',
              }}
              className="w-full h-full object-cover will-change-transform select-none"
            />
          )}
        </div>

        {/* Bottom Readability Scrim */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] z-20"
          style={{
            background:
              'linear-gradient(to top, rgba(9,10,13,0.92) 0%, rgba(9,10,13,0.48) 50%, rgba(9,10,13,0) 100%)',
          }}
        />

        {/* Showcase Edge Scrims protecting Left Role Dossier & Right Roster Rail */}
        {isShowcase && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-[44%] z-20"
              style={{
                background:
                  'linear-gradient(90deg, rgba(9,10,13,0.74) 0%, rgba(9,10,13,0.34) 50%, rgba(9,10,13,0) 100%)',
              }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-[29%] z-20"
              style={{
                background:
                  'linear-gradient(270deg, rgba(9,10,13,0.7) 0%, rgba(9,10,13,0.22) 55%, rgba(9,10,13,0) 100%)',
              }}
            />
          </>
        )}

        {children}
      </motion.div>
    </AnimatePresence>
  );
}
