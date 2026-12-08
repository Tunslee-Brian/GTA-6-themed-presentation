interface GTAVILogoProps {
  className?: string;
}

/**
 * Crisp vector Vice City "VI" emblem — renders identically offline without external web fonts.
 */
export function GTAVILogo({ className = '' }: GTAVILogoProps) {
  return (
    <svg
      viewBox="0 0 180 112"
      className={`block overflow-visible ${className}`}
      aria-label="VI"
    >
      <defs>
        <linearGradient id="gta-vi-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffe1a8" />
          <stop offset="32%" stopColor="#ff8fb1" />
          <stop offset="68%" stopColor="#ff4fa3" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="gta-vi-stroke" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ff4fa3" stopOpacity="0.25" />
        </linearGradient>
        <filter id="gta-vi-glow" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="#ff4fa3" floodOpacity="0.48" />
        </filter>
      </defs>

      <g filter="url(#gta-vi-glow)">
        {/* Bold stylized "V" */}
        <path
          d="M 10 8 H 43 L 66 78 L 89 8 H 121 L 81 104 H 50 Z"
          fill="url(#gta-vi-grad)"
          stroke="url(#gta-vi-stroke)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Bold stylized "I" with subtle Vice City serif caps */}
        <path
          d="M 131 8 H 168 V 24 H 160 V 88 H 168 V 104 H 131 V 88 H 139 V 24 H 131 Z"
          fill="url(#gta-vi-grad)"
          stroke="url(#gta-vi-stroke)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
