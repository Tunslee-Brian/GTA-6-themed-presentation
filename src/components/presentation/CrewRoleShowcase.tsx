import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LOADING_CHARACTERS } from '../../data/loadingCharacters';
import { GTACharacterCanvas } from '../GTACharacterCanvas';
import { soundEngine } from '../../utils/soundEngine';

interface CrewRoleShowcaseProps {
  /** Disables keyboard handling when an overlay (like FullIntelDrawer) is open */
  isActive: boolean;
  activeIndex: number;
  onChangeIndex: (index: number) => void;
}

/**
 * Streamlined Crew & Member Roles Showcase featuring 2.5D parallax artwork,
 * a frosted lower-third dossier, and a compact floating member pill dock.
 */
export function CrewRoleShowcase({
  isActive,
  activeIndex,
  onChangeIndex,
}: CrewRoleShowcaseProps) {
  const [direction, setDirection] = useState<1 | -1>(1);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const totalMembers = LOADING_CHARACTERS.length;
  const character = LOADING_CHARACTERS[activeIndex] ?? LOADING_CHARACTERS[0];
  const isMinhQuang = character.id === 'minh-quang';

  useEffect(() => {
    LOADING_CHARACTERS.forEach((item) => {
      const bg = new Image();
      bg.src = item.bgSrc;
      const fg = new Image();
      fg.src = item.fgSrc;
    });
  }, []);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      const normalized = (nextIdx + totalMembers) % totalMembers;
      if (normalized === activeIndex) return;

      const forwardDist = (normalized - activeIndex + totalMembers) % totalMembers;
      const dir: 1 | -1 = forwardDist <= totalMembers / 2 ? 1 : -1;

      soundEngine.playNavTick();
      setDirection(dir);
      onChangeIndex(normalized);
    },
    [activeIndex, onChangeIndex, totalMembers],
  );

  const goNext = useCallback(() => {
    soundEngine.playNavTick();
    setDirection(1);
    onChangeIndex((activeIndex + 1) % totalMembers);
  }, [activeIndex, onChangeIndex, totalMembers]);

  const goPrev = useCallback(() => {
    soundEngine.playNavTick();
    setDirection(-1);
    onChangeIndex((activeIndex - 1 + totalMembers) % totalMembers);
  }, [activeIndex, onChangeIndex, totalMembers]);

  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      } else {
        const num = Number(e.key);
        if (num >= 1 && num <= totalMembers) {
          e.preventDefault();
          selectIndex(num - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isActive, selectIndex, totalMembers]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pointerX.set(Math.max(-1, Math.min(1, nx)));
      pointerY.set(Math.max(-1, Math.min(1, ny)));
    },
    [pointerX, pointerY],
  );

  const handleMouseLeave = useCallback(() => {
    pointerX.set(0);
    pointerY.set(0);
  }, [pointerX, pointerY]);

  const memberCounter = useMemo(
    () => `${String(activeIndex + 1).padStart(2, '0')} / ${String(totalMembers).padStart(2, '0')}`,
    [activeIndex, totalMembers],
  );

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full bg-[#0b0812] flex items-center justify-center overflow-hidden [container-type:size]"
    >
      {/* Ambient Vice Sunset Edge Aura behind 16:9 Stage */}
      <div
        className="pointer-events-none absolute inset-0 transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${character.accentHex}18 0%, rgba(11,8,18,0.96) 72%)`,
        }}
      />

      {/* Exact 16:9 Stage */}
      <div className="crew-stage-frame relative overflow-hidden bg-[#0e0a16] shadow-[0_0_90px_rgba(0,0,0,0.9)]">
        <GTACharacterCanvas
          character={character}
          transitionKey={character.id}
          mode="showcase"
          direction={direction}
          pointerX={pointerX}
          pointerY={pointerY}
        />

        {/* Subtle 35mm Film Grain */}
        <div className="pointer-events-none absolute inset-0 z-25 opacity-25 mix-blend-overlay gta-loading-grain" />

        {/* LOWER-LEFT EDITORIAL ROLE DOSSIER */}
        <div
          className={`absolute left-[4%] right-4 md:right-auto bottom-[76px] md:bottom-[6%] z-30 ${
            isMinhQuang ? 'md:max-w-[33%]' : 'md:max-w-[37%]'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={character.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.2, ease: 'easeIn' } }}
              className="flex flex-col items-start text-left"
            >
              {/* Role Pill + Member Counter */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: 0.06 }}
                className="flex items-center gap-2 mb-1.5"
              >
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-[0.14em] uppercase text-[#120d1d]"
                  style={{ backgroundColor: character.accentHex }}
                >
                  {character.projectRoleBadge}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-[11px] font-medium text-white/80 tabular-nums">
                  {memberCounter}
                </span>
              </motion.div>

              {/* Member Full Name */}
              <div className="overflow-hidden">
                <motion.h2
                  initial={{ y: '115%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.48, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="font-gta font-extrabold uppercase text-[#f8f6f2] tracking-[0.02em] leading-[1.06] pt-[0.12em] pb-[0.04em] drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
                  style={{ fontSize: 'clamp(1.7rem, 3.25vw, 3.5rem)' }}
                >
                  {character.name}
                </motion.h2>
              </div>

              {/* Expanding Vice City Sunset Accent Line */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                style={{
                  transformOrigin: 'left',
                  background: `linear-gradient(90deg, ${character.accentHex} 0%, ${character.accentSecondaryHex} 100%)`,
                }}
                className="w-36 sm:w-52 h-[2.5px] rounded-full my-2"
              />

              {/* Project Role Title */}
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.34, delay: 0.24 }}
                className="font-display font-bold text-base sm:text-lg lg:text-xl text-[#f8f6f2] tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] mb-3"
              >
                {character.projectRole}
              </motion.div>

              {/* Frosted Glass Contribution Card */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.28 }}
                className="w-full hud-glass-strong rounded-3xl p-4 sm:p-5"
              >
                <p className="text-xs sm:text-[13px] text-white/86 leading-relaxed mb-3">
                  {character.projectSummary}
                </p>

                <ul className="space-y-1.5 border-t border-white/10 pt-2.5">
                  {character.contributions.map((item, idx) => (
                    <motion.li
                      key={item}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.34 + idx * 0.05 }}
                      className="flex items-start gap-2.5 text-[11px] sm:text-xs text-white/75 leading-snug"
                    >
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: character.accentHex }}
                      />
                      <span>{item}</span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>

              {/* Minimal Pill Stepper */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.44 }}
                className="mt-3 hud-glass-pill p-1 flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={goPrev}
                  className="flex items-center gap-1 px-3 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 transition cursor-pointer"
                  title="Previous Member (← / ↑)"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="w-px h-3.5 bg-white/15" />
                <button
                  type="button"
                  onClick={goNext}
                  className="flex items-center gap-1 px-3 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 transition cursor-pointer"
                  title="Next Member (→ / ↓)"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* COMPACT FLOATING RIGHT ROSTER PILL DOCK (Desktop/Projector) */}
        <aside className="hidden md:flex flex-col absolute right-[2.8%] top-1/2 -translate-y-1/2 z-30 w-[280px] lg:w-[308px] hud-glass-strong rounded-3xl p-2 space-y-1">
          {LOADING_CHARACTERS.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => selectIndex(idx)}
                whileHover={{ x: isSelected ? 0 : -2 }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.16 }}
                className={`relative w-full text-left px-2.5 py-2 rounded-2xl flex items-center gap-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-white/[0.12] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]'
                    : 'hover:bg-white/[0.06]'
                }`}
              >
                {/* Circular Headshot Avatar */}
                <div
                  className="relative w-10 h-10 rounded-full shrink-0 overflow-hidden bg-[#151122] border-2 transition-colors"
                  style={{
                    borderColor: isSelected ? item.accentHex : 'rgba(255,255,255,0.18)',
                  }}
                >
                  <img
                    src={item.fgSrc}
                    alt=""
                    aria-hidden="true"
                    style={{
                      objectPosition: item.avatarObjectPosition,
                      transformOrigin: item.avatarObjectPosition,
                    }}
                    className="w-full h-full object-cover scale-[1.85] select-none pointer-events-none"
                  />
                </div>

                {/* Member Name & Role */}
                <div className="min-w-0 flex-1">
                  <div
                    className={`font-gta font-bold text-[15px] uppercase tracking-wide leading-tight truncate ${
                      isSelected ? 'text-[#f8f6f2]' : 'text-white/75'
                    }`}
                  >
                    {item.name}
                  </div>
                  <div
                    className="text-[11px] font-medium leading-tight truncate mt-0.5"
                    style={{
                      color: isSelected ? item.accentHex : 'rgba(255,255,255,0.48)',
                    }}
                  >
                    {item.projectRole}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </aside>

        {/* MOBILE COMPACT ROSTER PILL STRIP (< md) */}
        <div className="flex md:hidden absolute inset-x-3 bottom-3 z-30 gap-1.5 hud-glass-strong rounded-2xl p-1.5 overflow-x-auto">
          {LOADING_CHARACTERS.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectIndex(idx)}
                className={`relative flex-1 min-w-[104px] px-3 py-1.5 rounded-xl text-left transition cursor-pointer ${
                  isSelected ? 'bg-[#f8f6f2] text-[#120d1d]' : 'text-white/70'
                }`}
              >
                <div className="text-[9px] font-semibold uppercase opacity-70">0{idx + 1}</div>
                <div className="font-gta font-bold text-xs uppercase truncate">{item.name}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
