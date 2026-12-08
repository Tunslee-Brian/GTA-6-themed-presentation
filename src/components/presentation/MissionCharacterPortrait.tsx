import { Check, Users } from 'lucide-react';
import { getMissionCharacter, type MissionConfig } from '../../data/presentationData';

const HEADSHOT_CROPS: Record<MissionConfig['characterId'], { x: number; y: number }> = {
  'minh-tuan': { x: 57.5, y: 20.0 },
  'bao-lam': { x: 54.0, y: 21.0 },
  'chi-thanh': { x: 49.5, y: 20.0 },
  'minh-quang': { x: 41.5, y: 20.0 },
};

interface MissionCharacterPortraitProps {
  mission: MissionConfig;
  selected?: boolean;
  isCurrent?: boolean;
  isPassed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showNumberBadge?: boolean;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-11 h-11 rounded-xl',
  md: 'w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-2xl',
  lg: 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl',
};

/**
 * Tactile squircle GTA VI character portrait tile with exact headshot framing,
 * soft frosted rim, mission number badge, and completion state.
 */
export function MissionCharacterPortrait({
  mission,
  selected = false,
  isCurrent = false,
  isPassed = false,
  size = 'md',
  showNumberBadge = true,
}: MissionCharacterPortraitProps) {
  const character = getMissionCharacter(mission);
  const crop = HEADSHOT_CROPS[mission.characterId] ?? { x: 50, y: 20 };

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#141020] transition-transform duration-150 ${SIZE_CLASSES[size]} ${
        selected
          ? 'ring-2 ring-[#f8f6f2] scale-[1.06] shadow-[0_0_24px_rgba(255,255,255,0.28)]'
          : isCurrent
            ? 'ring-1 ring-white/50 opacity-95'
            : 'ring-1 ring-white/20 opacity-85 hover:opacity-100'
      }`}
    >
      {/* Stylized Leonida character backdrop */}
      <img
        src={character.bgSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover scale-125 brightness-75 saturate-125 select-none pointer-events-none"
      />

      {/* Subtle Vice Sunset tint wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `linear-gradient(160deg, ${mission.accentHex}38 0%, rgba(11,8,18,0.48) 100%)`,
        }}
      />

      {/* Headshot-cropped character foreground cutout */}
      <img
        src={character.fgSrc}
        alt={character.name}
        draggable={false}
        style={{
          position: 'absolute',
          height: '255%',
          width: 'auto',
          maxWidth: 'none',
          left: '50%',
          top: '50%',
          transform: `translate(-${crop.x}%, -${crop.y}%)`,
        }}
        className="select-none pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
      />

      {/* Bottom readability gradient */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b0812]/90 via-[#0b0812]/28 to-transparent" />

      {/* Top-Left Mission Number Pill */}
      {showNumberBadge && (
        <span
          className={`absolute top-1 left-1 px-1.5 py-[1px] rounded-full font-gta font-bold leading-none tracking-wider ${
            size === 'sm' ? 'text-[9px]' : 'text-[10px]'
          } ${selected ? 'bg-[#f8f6f2] text-[#120d1d]' : 'bg-[#0b0812]/80 text-white/90'}`}
        >
          {mission.number}
        </span>
      )}

      {/* Top-Right Crew Ensemble / Passed Marker */}
      {isPassed ? (
        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#5eead4] text-[#120d1d] flex items-center justify-center ring-1 ring-[#0b0812]">
          <Check className="w-2.5 h-2.5 stroke-[3.5]" />
        </span>
      ) : mission.isCrewEnsemble && size !== 'sm' ? (
        <span
          title="Group 6 Crew Finale"
          className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#c4b5fd]/90 text-[#120d1d] flex items-center justify-center ring-1 ring-white/50"
        >
          <Users className="w-2.5 h-2.5" />
        </span>
      ) : null}

      {/* Bottom Accent Dot + Name */}
      <div className="absolute inset-x-0 bottom-0 px-1.5 pb-1 flex items-center justify-between pointer-events-none">
        <span
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center font-gta font-extrabold text-[9px] text-[#120d1d]"
          style={{ backgroundColor: mission.accentHex }}
        >
          {mission.blipLetter}
        </span>
        {size !== 'sm' && (
          <span className="text-[9px] font-medium tracking-wide text-white/90 truncate max-w-[70%]">
            {character.name.split(' ').slice(-1)[0]}
          </span>
        )}
      </div>
    </div>
  );
}
