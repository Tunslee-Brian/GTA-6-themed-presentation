import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { ChartDatum } from '../../data/presentationData';
import { soundEngine } from '../../utils/soundEngine';

interface RockstarDonutPanelProps {
  data: ChartDatum[];
  totalRespondents: number;
  centerStat: string;
  centerLabel: string;
  zeroHighlightText?: string;
}

/**
 * Borderless Vice City editorial ring chart + frosted stat ledger (zero box-in-box clutter).
 */
export function RockstarDonutPanel({
  data,
  totalRespondents,
  centerStat,
  centerLabel,
  zeroHighlightText,
}: RockstarDonutPanelProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const activeIndex = hoveredIndex ?? pinnedIndex;

  const radius = 92;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    const positiveTotal = data.reduce((acc, item) => acc + item.percentage, 0) || 100;

    return data.reduce<
      {
        segments: {
          item: ChartDatum;
          index: number;
          arcLength: number;
          offset: number;
        }[];
        cumulative: number;
      }
    >(
      (acc, item, index) => {
        const fraction = item.percentage / positiveTotal;
        const gap = item.percentage > 0 ? 3 : 0;
        const arcLength = Math.max(0, fraction * circumference - gap);
        const offset = -acc.cumulative * circumference;

        return {
          segments: [...acc.segments, { item, index, arcLength, offset }],
          cumulative: acc.cumulative + fraction,
        };
      },
      { segments: [], cumulative: 0 },
    ).segments;
  }, [circumference, data]);

  const activeDatum = activeIndex !== null ? data[activeIndex] : null;
  const zeroDatum = data.find((d) => d.percentage === 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">
      {/* Left: Sleek Translucent Ring + Proportional Pill Strip */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center">
        <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
          <svg viewBox="0 0 240 240" className="w-full h-full -rotate-90 overflow-visible">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="22"
            />

            {segments.map(({ item, index, arcLength, offset }) => {
              if (item.percentage <= 0) return null;
              const isActive = activeIndex === index;
              const isDimmed = activeIndex !== null && !isActive;

              return (
                <motion.circle
                  key={item.id}
                  cx="120"
                  cy="120"
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeLinecap="butt"
                  strokeDasharray={`${arcLength} ${circumference}`}
                  strokeDashoffset={offset}
                  initial={{ opacity: 0, strokeDasharray: `0 ${circumference}` }}
                  animate={{
                    opacity: isDimmed ? 0.28 : 1,
                    strokeWidth: isActive ? 28 : 22,
                    strokeDasharray: `${arcLength} ${circumference}`,
                  }}
                  transition={{
                    strokeDasharray: {
                      duration: 0.72,
                      delay: index * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    strokeWidth: { duration: 0.16 },
                    opacity: { duration: 0.16 },
                  }}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() => {
                    soundEngine.playMapPing();
                    setPinnedIndex((prev) => (prev === index ? null : index));
                  }}
                />
              );
            })}
          </svg>

          {/* Center Dynamic Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-7">
            <span
              className="font-gta font-extrabold text-5xl sm:text-[54px] leading-none tracking-tight transition-colors"
              style={{ color: activeDatum ? activeDatum.color : '#f8f6f2' }}
            >
              {activeDatum ? `${activeDatum.percentage}%` : centerStat}
            </span>
            <span className="mt-2 text-[11px] font-medium tracking-[0.12em] uppercase text-white/60 max-w-[140px] leading-snug">
              {activeDatum
                ? `${activeDatum.count} of ${totalRespondents} students`
                : centerLabel}
            </span>
          </div>
        </div>

        {/* Minimal Rounded Proportional Bar */}
        <div className="w-full max-w-[272px] mt-5">
          <div className="flex h-2 w-full rounded-full bg-white/8 overflow-hidden gap-[2px]">
            {data
              .filter((d) => d.percentage > 0)
              .map((d) => {
                const idx = data.findIndex((item) => item.id === d.id);
                const isDimmed = activeIndex !== null && activeIndex !== idx;
                return (
                  <div
                    key={d.id}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    style={{
                      width: `${d.percentage}%`,
                      backgroundColor: d.color,
                      opacity: isDimmed ? 0.3 : 1,
                    }}
                    className="h-full transition-opacity cursor-pointer"
                    title={`${d.shortLabel}: ${d.percentage}%`}
                  />
                );
              })}
          </div>
        </div>

        {/* 0% Consensus Pill (Chart 2) */}
        {zeroDatum && zeroHighlightText && (
          <div
            onMouseEnter={() => setHoveredIndex(data.findIndex((d) => d.id === zeroDatum.id))}
            onMouseLeave={() => setHoveredIndex(null)}
            className="mt-4 hud-glass-pill px-4 py-1.5 flex items-center gap-2.5 cursor-pointer border-[#5eead4]/35"
          >
            <span className="font-gta font-extrabold text-base text-[#5eead4] shrink-0">0.0%</span>
            <span className="text-xs text-white/85">{zeroHighlightText}</span>
          </div>
        )}
      </div>

      {/* Right: Clean Frosted Editorial Rows (No outer square frame) */}
      <div className="lg:col-span-7 space-y-2">
        {data.map((item, index) => {
          const isActive = activeIndex === index;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              onClick={() => {
                soundEngine.playMapPing();
                setPinnedIndex((prev) => (prev === index ? null : index));
              }}
              className={`relative text-left w-full px-4 py-3 rounded-2xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-white/[0.09] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]'
                  : 'bg-white/[0.025] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-display font-semibold text-sm sm:text-[15px] text-[#f8f6f2] truncate">
                    {item.shortLabel}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5 shrink-0">
                  <span className="text-xs text-white/45 tabular-nums">
                    {item.count}/{totalRespondents}
                  </span>
                  <span
                    className="font-gta font-extrabold text-2xl tabular-nums leading-none"
                    style={{ color: item.color }}
                  >
                    {item.percentage.toFixed(1).replace('.0', '')}%
                  </span>
                </div>
              </div>

              {/* Smooth Rounded Progress Track */}
              <div className="mt-2 w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${Math.max(item.percentage, item.percentage === 0 ? 1.5 : 3)}%`,
                  }}
                  transition={{ duration: 0.65, delay: 0.1 + index * 0.06, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: item.color }}
                />
              </div>

              <p className="mt-1.5 text-xs text-white/62 leading-snug">
                {isActive ? item.insight : item.label}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface RockstarRiskBarChartProps {
  data: ChartDatum[];
  totalRespondents: number;
}

/**
 * Reference 1 inspired Vice Sunset horizontal color-band risk ranking chart.
 */
export function RockstarRiskBarChart({ data, totalRespondents }: RockstarRiskBarChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const maxAxisCount = 25;
  const activeItem = data[activeIndex] ?? data[0];

  return (
    <div className="hud-glass rounded-3xl p-5 sm:p-7 flex flex-col gap-4 w-full">
      {/* Subtle Scale Header */}
      <div className="flex items-center justify-between text-xs font-medium text-white/50">
        <span>Multi-Select Risk Ranking (Up to 2 choices • n = {totalRespondents})</span>
        <span className="hidden sm:inline tabular-nums">Top Risk: 22 / {totalRespondents} votes</span>
      </div>

      {/* 4 Vice Sunset Horizontal Band Rows */}
      <div className="space-y-2.5">
        {data.map((item, idx) => {
          const isActive = activeIndex === idx;
          const widthPct = Math.min(100, (item.count / maxAxisCount) * 100);

          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => {
                soundEngine.playMapPing();
                setActiveIndex(idx);
              }}
              className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all cursor-pointer ${
                isActive
                  ? 'bg-white/[0.09] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)]'
                  : 'bg-white/[0.025] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-display font-semibold text-sm sm:text-base text-[#f8f6f2] truncate">
                    {item.shortLabel}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5 shrink-0">
                  <span className="text-xs text-white/50 tabular-nums">{item.count} votes</span>
                  <span
                    className="font-gta font-extrabold text-2xl sm:text-[26px] tabular-nums leading-none"
                    style={{ color: item.color }}
                  >
                    {item.percentage.toFixed(1).replace('.0', '')}%
                  </span>
                </div>
              </div>

              {/* Clean Rounded Sunset Band Track */}
              <div className="relative w-full h-3 rounded-full bg-white/[0.06] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{
                    background: `linear-gradient(90deg, #7B208F 0%, ${item.color} 100%)`,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Risk Detail Line */}
      {activeItem && (
        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeItem.color }}
            />
            <span className="text-white/85">{activeItem.insight}</span>
          </div>
          <span className="text-xs text-white/45 shrink-0 hidden sm:inline tabular-nums">
            {activeItem.count} / {totalRespondents}
          </span>
        </div>
      )}
    </div>
  );
}
