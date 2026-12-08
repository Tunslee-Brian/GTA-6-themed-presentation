import { motion } from 'framer-motion';

interface RockstarStyleBadgeProps {
  letter: 'R' | 'F';
  /** Show the FPT Orange + Vice City neon reveal flare before settling to white */
  neonFlare?: boolean;
  /** Render an animated diagonal strikethrough slash across the emblem */
  crossedOut?: boolean;
  className?: string;
}

/**
 * Exact 208x190 Rockstar-proportioned emblem with either 'R' or 'F'
 * and the signature bottom-right hollow 5-point star.
 */
export function RockstarStyleBadge({
  letter,
  neonFlare = false,
  crossedOut = false,
  className = '',
}: RockstarStyleBadgeProps) {
  // 5-point star centered at (140, 126), outer radius 31, inner radius 12.5, tilted slightly (-3deg)
  const starPoints = (() => {
    const cx = 140;
    const cy = 126;
    const outerR = 31;
    const innerR = 12.2;
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const angle = ((-90 - 4 + i * 36) * Math.PI) / 180;
      const r = i % 2 === 0 ? outerR : innerR;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  return (
    <div className={`relative block ${className}`}>
      {/* Animated Vice City + FPT Orange neon aura on reveal */}
      {neonFlare && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{
            opacity: [0, 1, 0.85, 0.14],
            scale: [0.9, 1.08, 1.02, 1],
          }}
          transition={{ duration: 1.15, times: [0, 0.18, 0.45, 1], ease: 'easeOut' }}
          className="pointer-events-none absolute -inset-4 rounded-[26%] blur-xl"
          style={{
            background:
              'linear-gradient(135deg, rgba(243, 111, 33, 0.92) 0%, rgba(255, 42, 133, 0.82) 55%, rgba(168, 85, 247, 0.78) 100%)',
          }}
        />
      )}

      {/* Secondary tight rim glow that gently stays alive */}
      {neonFlare && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.9, 0.18] }}
          transition={{ duration: 1.25, times: [0, 0.2, 1], ease: 'easeOut' }}
          className="pointer-events-none absolute -inset-1 rounded-[20%] blur-[6px]"
          style={{
            background:
              'linear-gradient(135deg, rgba(243, 111, 33, 0.85), rgba(255, 65, 160, 0.75))',
          }}
        />
      )}

      <svg
        viewBox="0 0 208 190"
        className="relative z-10 block w-full h-auto overflow-visible"
        aria-label={letter === 'R' ? 'Rockstar Style Emblem' : 'FPT Emblem'}
      >
        <defs>
          <linearGradient id={`neon-stroke-${letter}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff9a44" />
            <stop offset="50%" stopColor="#ff3b9a" />
            <stop offset="100%" stopColor="#b94dff" />
          </linearGradient>
        </defs>

        {/* Rounded square + letter + star dim slightly when crossed out */}
        <motion.g
          animate={{ opacity: crossedOut ? 0.38 : 1 }}
          transition={{ duration: 0.35, delay: crossedOut ? 0.08 : 0, ease: 'easeOut' }}
        >
          {/* Rounded square base */}
          <rect
            x="2"
            y="2"
            width="204"
            height="186"
            rx="33"
            fill="#1e1e2a"
            stroke="#ffffff"
            strokeWidth="4.2"
          />

          {/* Brief neon stroke overlay that fades out to pure crisp white */}
          {neonFlare && (
            <motion.rect
              x="2"
              y="2"
              width="204"
              height="186"
              rx="33"
              fill="none"
              stroke={`url(#neon-stroke-${letter})`}
              strokeWidth="4.5"
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1.1, delay: 0.1, ease: 'easeOut' }}
            />
          )}

          {/* Geometric -12deg italic letterform matched to the video's R★ */}
          <g transform="translate(104, 72) skewX(-12) translate(-104, -72)">
            {letter === 'R' ? (
              <path
                d="
                  M 66 34
                  H 108
                  C 125 34 135 42 135 55.5
                  C 135 66 128 73.5 117 76.5
                  L 134 110
                  H 111.5
                  L 96.5 79
                  H 87
                  V 110
                  H 66
                  Z
                  M 87 49.5
                  V 64.5
                  H 104.5
                  C 110.5 64.5 114.2 61.5 114.2 57
                  C 114.2 52.5 110.5 49.5 104.5 49.5
                  Z
                "
                fill="#ffffff"
                fillRule="evenodd"
              />
            ) : (
              <path
                d="
                  M 67 34
                  H 133
                  V 50.5
                  H 88.5
                  V 65.5
                  H 125.5
                  V 81.5
                  H 88.5
                  V 110
                  H 67
                  Z
                "
                fill="#ffffff"
              />
            )}
          </g>

          {/* Hollow 5-point Rockstar star */}
          <polygon
            points={starPoints}
            fill="#1e1e2a"
            stroke="#ffffff"
            strokeWidth="3.8"
            strokeLinejoin="miter"
          />

          {/* Subtle neon star rim flash on F★ entry */}
          {neonFlare && (
            <motion.polygon
              points={starPoints}
              fill="none"
              stroke="#f36f21"
              strokeWidth="3.8"
              strokeLinejoin="miter"
              initial={{ opacity: 0.95 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.95, delay: 0.12, ease: 'easeOut' }}
            />
          )}
        </motion.g>

        {/* Bold diagonal strikethrough slash across the emblem ("gạch bỏ logo Rockstar") */}
        {crossedOut && (
          <g>
            {/* Dark cutout halo so the slash visibly severs the logo underneath */}
            <motion.line
              x1="226"
              y1="-14"
              x2="-18"
              y2="204"
              stroke="#1e1e2a"
              strokeWidth="16"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            />
            {/* Sharp glowing slash blade */}
            <motion.line
              x1="226"
              y1="-14"
              x2="-18"
              y2="204"
              stroke="#ff4b3e"
              strokeWidth="7.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              style={{
                filter: 'drop-shadow(0 0 10px rgba(243, 111, 33, 0.75))',
              }}
            />
            {/* Crisp white-hot core highlight along the slash */}
            <motion.line
              x1="226"
              y1="-14"
              x2="-18"
              y2="204"
              stroke="#ffffff"
              strokeWidth="2.6"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.9 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
