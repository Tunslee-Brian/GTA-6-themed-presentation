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
 * High-contrast Rockstar editorial ring chart + pause-menu stat rows (zero neon blur).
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
        const gap = item.percentage > 0 ? 2.5 : 0;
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center w-full">
      {/* Left: Crisp Flat Ring Chart + 100% Proportional Stacked Bar */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-white/12 pb-5 lg:pb-0 lg:pr-6">
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center">
          <svg viewBox="0 0 240 240" className="w-full h-full -rotate-90 overflow-visible">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="26"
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
                    opacity: isDimmed ? 0.32 : 1,
                    strokeWidth: isActive ? 32 : 26,
                    strokeDasharray: `${arcLength} ${circumference}`,
                  }}
                  transition={{
                    strokeDasharray: { duration: 0.75, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] },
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

          {/* Center Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span
              className="font-gta font-extrabold text-4xl sm:text-5xl leading-none tracking-tight transition-colors"
              style={{ color: activeDatum ? activeDatum.color : '#f4efe6' }}
            >
              {activeDatum ? `${activeDatum.percentage}%` : centerStat}
            </span>
            <span className="mt-1.5 font-mono-tech text-[10px] font-semibold tracking-[0.16em] uppercase text-white/60 max-w-[135px] leading-tight">
              {activeDatum ? `${activeDatum.count} / ${totalRespondents} students` : centerLabel}
            </span>
          </div>
        </div>

        {/* 100% Proportional Stacked Distribution Bar */}
        <div className="w-full max-w-xs mt-4">
          <div className="flex h-2 w-full bg-white/8 gap-[2px]">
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
                      opacity: isDimmed ? 0.35 : 1,
                    }}
                    className="h-full transition-opacity cursor-pointer"
                    title={`${d.shortLabel}: ${d.percentage}%`}
                  />
                );
              })}
          </div>
          <div className="mt-1.5 flex justify-between font-mono-tech text-[10px] text-white/40 uppercase">
            <span>0%</span>
            <span>Distribution (n={totalRespondents})</span>
            <span>100%</span>
          </div>
        </div>

        {/* 0% Consensus Callout (Chart 2) */}
        {zeroDatum && zeroHighlightText && (
          <div
            onMouseEnter={() => setHoveredIndex(data.findIndex((d) => d.id === zeroDatum.id))}
            onMouseLeave={() => setHoveredIndex(null)}
            className="mt-3 w-full max-w-xs px-3 py-2 bg-[#0d1914] border-l-3 border-[#34d399] border-y border-r border-white/10 flex items-center gap-2.5 cursor-pointer"
          >
            <span className="font-gta font-extrabold text-sm text-[#34d399] shrink-0">0.0%</span>
            <span className="text-[11px] text-[#f4efe6]/85 leading-snug">{zeroHighlightText}</span>
          </div>
        )}
      </div>

      {/* Right: GTA Pause-Menu Stat Ledger */}
      <div className="lg:col-span-7 flex flex-col border border-white/14 bg-[#0f1116] divide-y divide-white/10">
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
              className={`relative text-left w-full px-4 py-3 transition-colors cursor-pointer ${
                isActive ? 'bg-white/[0.08]' : 'bg-transparent hover:bg-white/[0.04]'
              }`}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ backgroundColor: item.color }}
                />
              )}

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-display font-semibold text-xs sm:text-sm text-[#f4efe6] truncate">
                    {item.shortLabel}
                  </span>
                  {item.tag && (
                    <span
                      className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono-tech font-bold tracking-wider uppercase shrink-0 border"
                      style={{
                        color: item.color,
                        borderColor: `${item.color}55`,
                        backgroundColor: `${item.color}12`,
                      }}
                    >
                      {item.tag}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2.5 shrink-0">
                  <span className="font-mono-tech text-[11px] text-white/45 tabular-nums">
                    {item.count}/{totalRespondents}
                  </span>
                  <span
                    className="font-gta font-extrabold text-xl sm:text-2xl tabular-nums leading-none"
                    style={{ color: item.color }}
                  >
                    {item.percentage.toFixed(1).replace('.0', '')}%
                  </span>
                </div>
              </div>

              {/* Crisp GTA Flat Stat Meter */}
              <div className="mt-2 w-full h-1.5 bg-white/[0.07] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(item.percentage, item.percentage === 0 ? 1 : 3)}%` }}
                  transition={{ duration: 0.65, delay: 0.1 + index * 0.06, ease: 'easeOut' }}
                  className="h-full"
                  style={{ backgroundColor: item.color }}
                />
              </div>

              <p className="mt-1.5 text-[11px] sm:text-xs text-white/65 leading-snug">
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
 * Multi-select risk ranking chart styled as a crisp Rockstar telemetry matrix.
 */
export function RockstarRiskBarChart({ data, totalRespondents }: RockstarRiskBarChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const maxAxisCount = 25;
  const activeItem = data[activeIndex] ?? data[0];

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Axis Header */}
      <div className="flex items-center justify-between font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/45 px-1">
        <span>Multi-Select Risk Ranking (Max 2 • n = {totalRespondents})</span>
        <span className="hidden sm:inline">Axis: 0 — 25 Votes (62.5%)</span>
      </div>

      <div className="border border-white/14 bg-[#0f1116] divide-y divide-white/10">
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
              className={`relative text-left w-full px-4 py-3 transition-colors cursor-pointer ${
                isActive ? 'bg-white/[0.07]' : 'bg-transparent hover:bg-white/[0.035]'
              }`}
            >
              {isActive && (
                <span
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ backgroundColor: item.color }}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.tag && (
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-mono-tech font-bold tracking-wider uppercase shrink-0 border"
                      style={{
                        color: item.color,
                        borderColor: `${item.color}55`,
                        backgroundColor: `${item.color}14`,
                      }}
                    >
                      {item.tag}
                    </span>
                  )}
                  <span className="font-display font-bold text-sm sm:text-base text-[#f4efe6] truncate">
                    {item.shortLabel}
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5 shrink-0">
                  <span className="font-mono-tech text-xs text-white/50 tabular-nums">
                    {item.count} votes
                  </span>
                  <span
                    className="font-gta font-extrabold text-xl sm:text-2xl tabular-nums leading-none"
                    style={{ color: item.color }}
                  >
                    {item.percentage.toFixed(1).replace('.0', '')}%
                  </span>
                </div>
              </div>

              {/* Ruled Track + Sharp Fill */}
              <div className="relative w-full h-3 bg-[#090b0f] border border-white/10 overflow-hidden">
                {[20, 40, 60, 80].map((tick) => (
                  <span
                    key={tick}
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/10"
                    style={{ left: `${tick}%` }}
                  />
                ))}

                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${widthPct}%` }}
                  transition={{ duration: 0.7, delay: 0.1 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="relative h-full"
                  style={{ backgroundColor: item.color }}
                >
                  <span className="absolute right-0 top-0 bottom-0 w-[3px] bg-white" />
                </motion.div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Risk Detail Strip */}
      {activeItem && (
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#12141a] border border-white/12 text-xs">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 shrink-0"
              style={{ backgroundColor: activeItem.color }}
            />
            <span className="text-white/85">{activeItem.insight}</span>
          </div>
          <span className="font-mono-tech text-[10px] text-white/45 uppercase shrink-0 hidden sm:inline">
            {activeItem.count} / {totalRespondents} Respondents
          </span>
        </div>
      )}
    </div>
  );
}
