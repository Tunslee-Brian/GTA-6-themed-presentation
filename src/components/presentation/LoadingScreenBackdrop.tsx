import { useEffect, useState } from 'react';
import {
  LOADING_CHARACTERS,
  LOADING_SLIDE_DURATION_MS,
} from '../../data/loadingCharacters';
import { GTACharacterCanvas } from '../GTACharacterCanvas';

const SLIDE_DURATION_SEC = LOADING_SLIDE_DURATION_MS / 1000;

/**
 * Atmospheric Vice City Dusk backdrop behind mission slides:
 * Softly blurred 2.5D character motion bathed in obsidian-plum and sunset coral washes
 * so borderless editorial typography and frosted HUD surfaces maintain razor contrast.
 */
export function LoadingScreenBackdrop() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleCount, setCycleCount] = useState(0);

  const totalSlides = LOADING_CHARACTERS.length;
  const character = LOADING_CHARACTERS[activeIndex];

  useEffect(() => {
    LOADING_CHARACTERS.forEach((item) => {
      const bg = new Image();
      bg.src = item.bgSrc;
      const fg = new Image();
      fg.src = item.fgSrc;
    });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % totalSlides;
        if (next === 0) setCycleCount((c) => c + 1);
        return next;
      });
    }, LOADING_SLIDE_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, totalSlides]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-[#0b0812]"
    >
      {/* Softly blurred 2.5D character artwork */}
      <div className="absolute inset-0 scale-[1.09] blur-[22px] opacity-42 brightness-[0.82] saturate-115 will-change-transform">
        <GTACharacterCanvas
          character={character}
          transitionKey={`${character.id}-${cycleCount}`}
          mode="loading"
          slideDurationSec={SLIDE_DURATION_SEC}
        />
      </div>

      {/* Vice City obsidian-plum dusk radial wash */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            'radial-gradient(circle at 82% 14%, rgba(201, 52, 155, 0.16) 0%, transparent 48%)',
            'radial-gradient(circle at 16% 86%, rgba(243, 106, 120, 0.12) 0%, transparent 46%)',
            'radial-gradient(circle at 50% 48%, rgba(11, 8, 18, 0.46) 0%, rgba(10, 7, 17, 0.78) 65%, rgba(7, 5, 12, 0.92) 100%)',
          ].join(', '),
        }}
      />

      {/* Subtle 35mm film grain */}
      <div className="absolute inset-0 opacity-18 mix-blend-overlay gta-loading-grain" />
    </div>
  );
}
