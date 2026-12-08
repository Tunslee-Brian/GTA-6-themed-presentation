import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, MapPin, X } from 'lucide-react';
import { MISSIONS, getMissionCharacter } from '../../data/presentationData';
import { LOADING_CHARACTERS } from '../../data/loadingCharacters';
import { soundEngine } from '../../utils/soundEngine';

interface GTA6QuickSwitchHUDProps {
  currentIndex: number;
  currentCrewIndex: number;
  viewMode: 'map' | 'mission' | 'crew';
  completedMissions: string[];
  onSelectMission: (index: number) => void;
  onSelectCrew: (index: number) => void;
  onReturnToMap: () => void;
  onClose: () => void;
}

type WheelTab = 'missions' | 'crew';

const SVG_SIZE = 472;
const CENTER = SVG_SIZE / 2;
const OUTER_R = 224;
const INNER_R = 118;
const GAP_DEG = 2.6;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const p1 = polarToCartesian(cx, cy, r, startDeg);
  const p2 = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? '0' : '1';
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

const CREW_PROFILES: Record<string, [number, number, number, number]> = {
  'minh-tuan': [8, 6, 8, 7],
  'bao-lam': [6, 8, 5, 7],
  'chi-thanh': [7, 8, 6, 7],
  'minh-quang': [6, 5, 8, 8],
};

/**
 * Tactile GTA VI Frosted-Glass Radial Wheel HUD (Reference 2 inspired):
 * Top [MISSIONS | CREW] white-active pill toggle, radial wedge sectors with
 * bright inner active highlight, and center segmented stat bars.
 */
export function GTA6QuickSwitchHUD({
  currentIndex,
  currentCrewIndex,
  viewMode,
  completedMissions,
  onSelectMission,
  onSelectCrew,
  onReturnToMap,
  onClose,
}: GTA6QuickSwitchHUDProps) {
  const [activeTab, setActiveTab] = useState<WheelTab>(
    viewMode === 'crew' ? 'crew' : 'missions',
  );
  const [missionIdx, setMissionIdx] = useState<number>(
    viewMode === 'mission' ? (currentIndex + 1) % MISSIONS.length : currentIndex,
  );
  const [crewIdx, setCrewIdx] = useState<number>(currentCrewIndex);

  const itemCount = activeTab === 'missions' ? MISSIONS.length : LOADING_CHARACTERS.length;
  const selectedSlot = activeTab === 'missions' ? missionIdx : crewIdx;

  const setSelectedSlot = useCallback(
    (updater: number | ((prev: number) => number)) => {
      if (activeTab === 'missions') {
        setMissionIdx((prev) =>
          typeof updater === 'function' ? updater(prev) : updater,
        );
      } else {
        setCrewIdx((prev) =>
          typeof updater === 'function' ? updater(prev) : updater,
        );
      }
    },
    [activeTab],
  );

  const isMissionUnlocked = useCallback(
    (idx: number) => idx === 0 || completedMissions.includes(MISSIONS[idx - 1]?.id ?? ''),
    [completedMissions],
  );

  const confirmSelection = useCallback(() => {
    if (activeTab === 'missions') {
      if (!isMissionUnlocked(missionIdx)) {
        soundEngine.playNavTick();
        return;
      }
      if (viewMode === 'mission' && missionIdx === currentIndex) {
        soundEngine.playNavTick();
        onClose();
      } else {
        onSelectMission(missionIdx);
      }
    } else {
      onSelectCrew(crewIdx);
      onClose();
    }
  }, [
    activeTab,
    crewIdx,
    currentIndex,
    isMissionUnlocked,
    missionIdx,
    onClose,
    onSelectCrew,
    onSelectMission,
    viewMode,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playNavTick();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playSwitchHudMove();
        setActiveTab((prev) => (prev === 'missions' ? 'crew' : 'missions'));
        return;
      }

      if (e.key === 'g' || e.key === 'G' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playSwitchHudMove();
        setSelectedSlot((prev) => (prev + 1) % itemCount);
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playSwitchHudMove();
        setSelectedSlot((prev) => (prev - 1 + itemCount) % itemCount);
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= itemCount) {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playSwitchHudMove();
        setSelectedSlot(num - 1);
        return;
      }

      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        onReturnToMap();
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        confirmSelection();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [confirmSelection, itemCount, onClose, onReturnToMap, setSelectedSlot]);

  const sectors = useMemo(() => {
    const stepDeg = 360 / itemCount;
    return Array.from({ length: itemCount }, (_, idx) => {
      const centerAngle = -90 + idx * stepDeg;
      const startDeg = centerAngle - stepDeg / 2 + GAP_DEG / 2;
      const endDeg = centerAngle + stepDeg / 2 - GAP_DEG / 2;
      const midPoint = polarToCartesian(CENTER, CENTER, (OUTER_R + INNER_R) / 2, centerAngle);
      return {
        idx,
        path: describeAnnularSector(CENTER, CENTER, INNER_R, OUTER_R, startDeg, endDeg),
        innerHighlightArc: describeArc(CENTER, CENTER, INNER_R + 2, startDeg + 1, endDeg - 1),
        outerAccentArc: describeArc(CENTER, CENTER, OUTER_R - 1.5, startDeg + 1, endDeg - 1),
        midXPct: (midPoint.x / SVG_SIZE) * 100,
        midYPct: (midPoint.y / SVG_SIZE) * 100,
      };
    });
  }, [itemCount]);

  const selectedMission = MISSIONS[missionIdx];
  const selectedMissionChar = getMissionCharacter(selectedMission);
  const selectedCrew = LOADING_CHARACTERS[crewIdx];

  const centerStats = useMemo(() => {
    if (activeTab === 'missions') {
      const m = selectedMission;
      const passed = completedMissions.includes(m.id);
      const slideFill = Math.min(8, m.slides.length * 2);
      const heatFill = Math.min(8, Math.max(2, Number(m.number) + 2));
      return [
        { label: 'DEPTH', value: slideFill, color: '#5EEAD4' },
        { label: 'SAMPLE', value: m.id === 'heat-ethics' ? 7 : 8, color: '#C4B5FD' },
        { label: 'HEAT', value: heatFill, color: '#F36A78' },
        { label: 'STATUS', value: passed ? 8 : 3, color: '#FFB458' },
      ];
    }

    const prof = CREW_PROFILES[selectedCrew.id] ?? [7, 7, 7, 7];
    return [
      { label: 'LEADERSHIP', value: prof[0], color: '#FFB458' },
      { label: 'RESEARCH', value: prof[1], color: '#5EEAD4' },
      { label: 'CRAFT', value: prof[2], color: '#C4B5FD' },
      { label: 'DELIVERY', value: prof[3], color: '#F36A78' },
    ];
  }, [activeTab, completedMissions, selectedCrew.id, selectedMission]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      onClick={() => {
        soundEngine.playNavTick();
        onClose();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between py-6 sm:py-8 px-4 overflow-hidden select-none"
    >
      {/* Reference 2 Shallow-DOF Obsidian-Plum Atmospheric Blur */}
      <div className="absolute inset-0 backdrop-blur-[18px] bg-[#090612]/66" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(123, 32, 143, 0.12) 0%, rgba(9, 6, 18, 0.72) 72%, rgba(5, 3, 10, 0.92) 100%)',
        }}
      />

      {/* TOP PILL SWITCHER (Reference 2: R1 + MISSIONS | CREW) */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center gap-2"
      >
        <span className="px-2.5 py-0.5 rounded-full bg-[#151122]/90 border border-white/15 text-[10px] font-bold tracking-[0.16em] text-white/80 uppercase">
          R1 / Tab
        </span>

        <div className="hud-glass-pill p-1 flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchHudMove();
              setActiveTab('missions');
            }}
            className={`px-5 py-1.5 rounded-full font-gta font-bold text-sm tracking-[0.14em] uppercase transition cursor-pointer ${
              activeTab === 'missions'
                ? 'bg-[#f8f6f2] text-[#120d1d] shadow-md'
                : 'text-white/70 hover:text-white'
            }`}
          >
            Missions
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSwitchHudMove();
              setActiveTab('crew');
            }}
            className={`flex items-center gap-2 px-5 py-1.5 rounded-full font-gta font-bold text-sm tracking-[0.14em] uppercase transition cursor-pointer ${
              activeTab === 'crew'
                ? 'bg-[#f8f6f2] text-[#120d1d] shadow-md'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <span>Crew</span>
            <span
              className={`w-1.5 h-3.5 rounded-full ${
                activeTab === 'crew' ? 'bg-[#c9349b]' : 'bg-[#f36a78]'
              }`}
            />
          </button>
        </div>
      </motion.div>

      {/* CENTER RADIAL WHEEL */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-[min(88vw,464px)] h-[min(88vw,464px)] flex items-center justify-center"
      >
        <svg viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`} className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
              <stop offset="48%" stopColor="rgba(248, 246, 242, 0.22)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.05)" />
            </radialGradient>
          </defs>

          {sectors.map((sec) => {
            const isSelected = sec.idx === selectedSlot;
            const isLocked = activeTab === 'missions' && !isMissionUnlocked(sec.idx);
            const accent =
              activeTab === 'missions'
                ? MISSIONS[sec.idx].accentHex
                : LOADING_CHARACTERS[sec.idx].accentHex;

            return (
              <g
                key={`${activeTab}-${sec.idx}`}
                onMouseEnter={() => {
                  if (selectedSlot !== sec.idx) {
                    soundEngine.playSwitchHudMove();
                    setSelectedSlot(sec.idx);
                  }
                }}
                onClick={() => {
                  if (activeTab === 'missions') {
                    if (isLocked) {
                      soundEngine.playNavTick();
                      return;
                    }
                    if (viewMode === 'mission' && sec.idx === currentIndex) {
                      soundEngine.playNavTick();
                      onClose();
                    } else {
                      onSelectMission(sec.idx);
                    }
                  } else {
                    onSelectCrew(sec.idx);
                    onClose();
                  }
                }}
                className={isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}
              >
                <path
                  d={sec.path}
                  fill={isSelected ? 'url(#wheelGlow)' : 'rgba(20, 15, 32, 0.56)'}
                  stroke={isSelected ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.08)'}
                  strokeWidth={isSelected ? 1.5 : 1}
                  className="transition-all duration-150"
                />

                {isSelected && (
                  <>
                    <path
                      d={sec.innerHighlightArc}
                      fill="none"
                      stroke="#f8f6f2"
                      strokeWidth="4"
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 10px ${accent})` }}
                    />
                    <path
                      d={sec.outerAccentArc}
                      fill="none"
                      stroke={accent}
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Wedge Content Labels Positioned Radially (interactive buttons so label clicks always work) */}
        <div className="pointer-events-none absolute inset-0">
          {sectors.map((sec) => {
            const isSelected = sec.idx === selectedSlot;

            const handleHover = () => {
              if (selectedSlot !== sec.idx) {
                soundEngine.playSwitchHudMove();
                setSelectedSlot(sec.idx);
              }
            };

            const handlePick = () => {
              if (activeTab === 'missions') {
                if (!isMissionUnlocked(sec.idx)) {
                  soundEngine.playNavTick();
                  return;
                }
                if (viewMode === 'mission' && sec.idx === currentIndex) {
                  soundEngine.playNavTick();
                  onClose();
                } else {
                  onSelectMission(sec.idx);
                }
              } else {
                onSelectCrew(sec.idx);
                onClose();
              }
            };

            if (activeTab === 'missions') {
              const m = MISSIONS[sec.idx];
              const char = getMissionCharacter(m);
              const passed = completedMissions.includes(m.id);
              const unlocked = isMissionUnlocked(sec.idx);
              const isCurrent = viewMode === 'mission' && sec.idx === currentIndex;

              return (
                <button
                  key={m.id}
                  type="button"
                  onMouseEnter={handleHover}
                  onClick={handlePick}
                  style={{ left: `${sec.midXPct}%`, top: `${sec.midYPct}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center w-20 focus:outline-none ${
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'
                  }`}
                >
                  <div
                    className={`relative w-10 h-10 rounded-full overflow-hidden border-2 transition-transform ${
                      isSelected
                        ? 'border-[#f8f6f2] scale-110 shadow-lg'
                        : 'border-white/30 opacity-85'
                    }`}
                  >
                    <img
                      src={char.fgSrc}
                      alt=""
                      style={{ objectPosition: char.avatarObjectPosition }}
                      className={`w-full h-full object-cover scale-[1.8] ${
                        unlocked ? '' : 'grayscale'
                      }`}
                    />
                    {passed ? (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#5eead4] text-[#120d1d] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    ) : !unlocked ? (
                      <span className="absolute inset-0 bg-[#0b0812]/65 flex items-center justify-center text-white/85">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    ) : null}
                  </div>

                  <span
                    className={`mt-1 font-gta font-bold text-[11px] uppercase tracking-wider leading-tight ${
                      isSelected ? 'text-[#f8f6f2]' : 'text-white/70'
                    }`}
                  >
                    {m.number} {m.blipLetter}
                  </span>
                  <span className="text-[9px] font-medium text-white/55 truncate max-w-full">
                    {isCurrent ? 'ACTIVE' : m.previewStat}
                  </span>
                </button>
              );
            }

            const member = LOADING_CHARACTERS[sec.idx];
            return (
              <button
                key={member.id}
                type="button"
                onMouseEnter={handleHover}
                onClick={handlePick}
                style={{ left: `${sec.midXPct}%`, top: `${sec.midYPct}%` }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center w-24 cursor-pointer focus:outline-none"
              >
                <div
                  className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-transform ${
                    isSelected
                      ? 'border-[#f8f6f2] scale-110 shadow-lg'
                      : 'border-white/30 opacity-85'
                  }`}
                >
                  <img
                    src={member.fgSrc}
                    alt=""
                    style={{ objectPosition: member.avatarObjectPosition }}
                    className="w-full h-full object-cover scale-[1.85]"
                  />
                </div>
                <span
                  className={`mt-1 font-gta font-bold text-xs uppercase tracking-wide leading-tight ${
                    isSelected ? 'text-[#f8f6f2]' : 'text-white/75'
                  }`}
                >
                  {member.name.split(' ').slice(-1)[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* CENTER HUD INFO + SEGMENTED STAT BARS (Reference 2 Core) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[214px] flex flex-col items-center text-center px-3">
            <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#ffb458]">
              {activeTab === 'missions'
                ? `${selectedMission.code} • ${selectedMissionChar.name.split(' ').slice(-1)[0]}`
                : selectedCrew.projectRoleBadge}
            </div>

            <h3 className="mt-0.5 font-gta font-extrabold text-xl sm:text-2xl uppercase tracking-wide text-[#f8f6f2] leading-none">
              {activeTab === 'missions' ? selectedMission.title : selectedCrew.name}
            </h3>

            <p className="mt-1 text-[10.5px] text-white/65 leading-snug max-w-full">
              {activeTab === 'missions' ? selectedMission.district : selectedCrew.projectRole}
            </p>

            {/* Segmented Pill Stat Bars */}
            <div className="mt-3 w-full space-y-1.5">
              {centerStats.map((stat) => (
                <div key={stat.label} className="flex items-center justify-between gap-2">
                  <span className="text-[9px] font-semibold tracking-wider uppercase text-white/65 w-16 text-left truncate">
                    {stat.label}
                  </span>
                  <div className="flex items-center gap-[3px]">
                    {Array.from({ length: 8 }, (_, i) => {
                      const filled = i < stat.value;
                      return (
                        <span
                          key={i}
                          className="w-2.5 h-1.5 rounded-full transition-colors duration-200"
                          style={{
                            backgroundColor: filled ? stat.color : 'rgba(255, 255, 255, 0.14)',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* BOTTOM CONTROL PILL (Reference 2: ✕ EXIT style) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 hud-glass-pill p-1.5 flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playNavTick();
            onClose();
          }}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Close</span>
        </button>

        {viewMode !== 'map' && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onReturnToMap();
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 transition cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#ffb458]" />
            <span>Map</span>
          </button>
        )}

        <button
          type="button"
          disabled={activeTab === 'missions' && !isMissionUnlocked(missionIdx)}
          onClick={confirmSelection}
          className={`px-5 py-1.5 rounded-full font-gta font-bold text-sm tracking-wider uppercase transition ${
            activeTab === 'missions' && !isMissionUnlocked(missionIdx)
              ? 'bg-white/12 text-white/45 cursor-not-allowed'
              : 'bg-[#f8f6f2] hover:bg-[#ffb458] text-[#120d1d] cursor-pointer'
          }`}
        >
          {activeTab === 'missions'
            ? !isMissionUnlocked(missionIdx)
              ? 'Locked'
              : viewMode === 'mission' && missionIdx === currentIndex
                ? 'Resume'
                : selectedMission.switchTag
            : 'View Member'}
        </button>
      </motion.div>
    </motion.div>
  );
}
