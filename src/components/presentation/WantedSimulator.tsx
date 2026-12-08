import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { WANTED_SCENARIOS, type WantedScenario } from '../../data/presentationData';
import { WANTED_TIERS, type WantedLevel } from '../../data/wantedSystem';
import { soundEngine } from '../../utils/soundEngine';

interface WantedSimulatorProps {
  onTriggerWantedSpike?: (stars: WantedLevel | null) => void;
}

const SIM_STAR_INDICES = [1, 2, 3, 4, 5, 6] as const;

interface TelemetryRating {
  control: number;
  transparency: number;
  privacy: number;
  risk: number;
}

const SCENARIO_TELEMETRY: Record<string, TelemetryRating> = {
  'outline-partner': { control: 10, transparency: 9, privacy: 10, risk: 1 },
  'audit-and-cite': { control: 9, transparency: 10, privacy: 9, risk: 2 },
  'one-click-submit': { control: 1, transparency: 1, privacy: 6, risk: 9 },
  'sensitive-data-drop': { control: 3, transparency: 3, privacy: 1, risk: 10 },
  'speed-over-ethics': { control: 2, transparency: 4, privacy: 4, risk: 9 },
  'ghost-authorship': { control: 3, transparency: 1, privacy: 7, risk: 10 },
};

/**
 * Interactive 6-Star Wanted Level Ethics Console (Reference 2 inspired):
 * Sleek frosted scenario cards on left + segmented stat console & 6★ indicator on right.
 */
export function WantedSimulator({ onTriggerWantedSpike }: WantedSimulatorProps) {
  const [selected, setSelected] = useState<WantedScenario | null>(null);
  const [evaluatedIds, setEvaluatedIds] = useState<string[]>([]);
  const [pulseKey, setPulseKey] = useState(0);

  const triggerScenario = useCallback(
    (scenario: WantedScenario) => {
      setSelected(scenario);
      setPulseKey((k) => k + 1);
      setEvaluatedIds((prev) => (prev.includes(scenario.id) ? prev : [...prev, scenario.id]));

      if (scenario.verdict === 'acceptable') {
        onTriggerWantedSpike?.(null);
        soundEngine.playMissionPassed();
      } else {
        const spikeStars = scenario.wantedStars as WantedLevel;
        onTriggerWantedSpike?.(spikeStars);
        soundEngine.playBustedAlert();
        if (spikeStars >= 6) {
          window.setTimeout(() => soundEngine.playPoliceRadioChirp(), 160);
        }
      }
    },
    [onTriggerWantedSpike],
  );

  useEffect(() => {
    return () => {
      onTriggerWantedSpike?.(null);
    };
  }, [onTriggerWantedSpike]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const num = Number(e.key);
      if (num >= 1 && num <= WANTED_SCENARIOS.length) {
        const match = WANTED_SCENARIOS[num - 1];
        if (match) {
          e.preventDefault();
          e.stopPropagation();
          triggerScenario(match);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerScenario]);

  const isBusted = selected?.verdict === 'unacceptable';
  const isPassed = selected?.verdict === 'acceptable';
  const activeStars: WantedLevel = selected ? (selected.wantedStars as WantedLevel) : 0;
  const activeTier = WANTED_TIERS[activeStars];
  const strobeStyle = {
    '--strobe-ms': `${Math.max(250, activeTier.strobeMs || 520)}ms`,
  } as React.CSSProperties;

  const telemetry = selected
    ? SCENARIO_TELEMETRY[selected.id] ?? { control: 5, transparency: 5, privacy: 5, risk: 5 }
    : null;

  return (
    <div style={strobeStyle} className="relative w-full flex flex-col justify-center gap-3.5">
      {/* Soft Atmospheric Coral/Violet Pulse Vignette on BUSTED */}
      <AnimatePresence>
        {isBusted && (
          <motion.div
            key={`aura-${pulseKey}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              background:
                'radial-gradient(circle at 82% 20%, rgba(243, 106, 120, 0.14), transparent 45%), radial-gradient(circle at 15% 85%, rgba(123, 32, 143, 0.16), transparent 45%)',
            }}
          />
        )}
      </AnimatePresence>

      {/* Clean Editorial Header */}
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-3 border-b border-white/14 pb-2.5">
        <div>
          <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] uppercase text-[#ffb458] mb-0.5">
            <span>Interactive 6★ Case Scanner • Press 1–6 or Click</span>
            <span className="text-white/35">•</span>
            <span className="text-white/65 tabular-nums">
              {evaluatedIds.length}/{WANTED_SCENARIOS.length} Tested
            </span>
          </div>
          <h2 className="font-gta font-extrabold text-3xl sm:text-[42px] uppercase tracking-wide text-[#f8f6f2] leading-none">
            Vice City Wanted Level <span className="text-[#f36a78]">Ethics Check</span>
          </h2>
        </div>

        {evaluatedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playNavTick();
              setSelected(null);
              setEvaluatedIds([]);
              onTriggerWantedSpike?.(null);
            }}
            className="hud-glass-pill flex items-center gap-1.5 px-4 py-1.5 hover:bg-white/14 text-xs font-medium text-white/85 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* 2-Column Frosted Tactical Layout */}
      <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: 6 Selectable Frosted Case Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WANTED_SCENARIOS.map((item) => {
            const isActive = selected?.id === item.id;
            const tested = evaluatedIds.includes(item.id);
            const isItemPass = item.verdict === 'acceptable';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => triggerScenario(item)}
                className={`relative text-left p-3.5 rounded-2xl transition-all cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? isItemPass
                      ? 'bg-[#0e2321]/90 shadow-[inset_0_0_0_1.5px_#5eead4,0_12px_30px_rgba(0,0,0,0.4)]'
                      : 'bg-[#260e18]/90 shadow-[inset_0_0_0_1.5px_#f36a78,0_12px_30px_rgba(0,0,0,0.4)]'
                    : 'hud-glass hover:bg-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                          isActive
                            ? 'bg-[#f8f6f2] text-[#120d1d]'
                            : 'bg-white/12 text-white/90'
                        }`}
                      >
                        {item.hotkey}
                      </span>
                      <span className="font-gta font-bold text-[17px] tracking-wide uppercase text-[#f8f6f2]">
                        {item.codename}
                      </span>
                    </div>

                    {tested && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isItemPass
                            ? 'bg-[#5eead4]/20 text-[#5eead4]'
                            : item.wantedStars === 6
                              ? 'bg-[#ffb458]/20 text-[#ffb458]'
                              : 'bg-[#f36a78]/20 text-[#f36a78]'
                        }`}
                      >
                        {isItemPass ? '0★ Clear' : `${item.wantedStars}★`}
                      </span>
                    )}
                  </div>

                  <p className="text-[11.5px] text-white/74 leading-snug">{item.studentAction}</p>
                </div>

                <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10.5px] font-medium text-white/45">
                  <span>{item.category}</span>
                  <span className={tested ? 'text-white/80 font-semibold' : ''}>
                    {tested ? (isItemPass ? 'Passed' : 'Busted') : 'Evaluate →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Reference 2 Frosted Tactical Telemetry Console */}
        <div
          className={`relative overflow-hidden lg:col-span-6 rounded-3xl p-5 sm:p-6 flex flex-col justify-between transition-colors ${
            isBusted
              ? 'hud-glass-strong border-[#f36a78]/55'
              : isPassed
                ? 'hud-glass-strong border-[#5eead4]/55'
                : 'hud-glass-strong'
          }`}
        >
          {/* Top Bar: Dispatch Pill + 6 Crisp Stars */}
          <div className="relative z-10 flex items-center justify-between gap-3 pb-4 border-b border-white/12">
            <div className="flex items-center gap-2.5">
              {isBusted && <span className="w-2 h-2 rounded-full gta-cop-beacon" />}
              <span className="text-xs font-semibold tracking-[0.16em] uppercase text-white/75">
                {isBusted
                  ? activeStars === 6
                    ? 'Lockdown • 6★ Critical'
                    : 'Alert • 5★ Violation'
                  : isPassed
                    ? 'Status • Integrity Verified'
                    : 'Dispatch • Awaiting Case'}
              </span>
            </div>

            <div
              className="flex items-center gap-1"
              aria-label={isBusted ? `${activeStars} Wanted Stars` : '0 Wanted Stars'}
            >
              {SIM_STAR_INDICES.map((starNum) => {
                const lit = isBusted && starNum <= activeStars;
                const isSixthMax = starNum === 6 && activeStars === 6;

                return (
                  <motion.svg
                    key={`${starNum}-${pulseKey}`}
                    viewBox="0 0 28 28"
                    className={`w-5 h-5 overflow-visible ${lit ? 'gta-star-pursuit' : ''}`}
                    initial={lit ? { scale: 0.35, opacity: 0 } : false}
                    animate={
                      lit
                        ? { scale: [0.45, 1.32, 1], opacity: 1 }
                        : { scale: 1, opacity: 0.25 }
                    }
                    transition={{ delay: lit ? (starNum - 1) * 0.055 : 0, duration: 0.24 }}
                  >
                    <polygon
                      points="14,2.2 17.5,9.4 25.4,10.5 19.7,16.1 21.1,24 14,20.2 6.9,24 8.3,16.1 2.6,10.5 10.5,9.4"
                      fill={isSixthMax ? '#FFB458' : lit ? '#FFE8A3' : 'none'}
                      stroke={lit ? '#120d1d' : '#ffffff'}
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </motion.svg>
                );
              })}
            </div>
          </div>

          {/* Center Verdict + Segmented Stat Bars */}
          <AnimatePresence mode="wait">
            {selected && telemetry ? (
              <motion.div
                key={`${selected.id}-${pulseKey}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="relative z-10 my-auto py-3 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase ${
                      isPassed
                        ? 'bg-[#5eead4] text-[#120d1d]'
                        : activeStars === 6
                          ? 'bg-[#ffb458] text-[#120d1d]'
                          : 'bg-[#f36a78] text-[#120d1d]'
                    }`}
                  >
                    {isPassed ? '0★ Acceptable' : `${activeStars}★ Unacceptable`}
                  </span>
                  <span className="text-xs font-medium tracking-wider uppercase text-white/60">
                    {selected.ethicalRule}
                  </span>
                </div>

                <motion.div
                  initial={{ scale: 1.12, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className={`font-impact text-5xl sm:text-6xl uppercase tracking-wide leading-none ${
                    isPassed ? 'text-[#5eead4]' : 'text-[#f36a78]'
                  }`}
                >
                  {selected.stampTitle}
                </motion.div>

                <p className="text-sm text-white/88 leading-relaxed">{selected.explanation}</p>

                {/* Reference 2 Style Segmented Stat Bars */}
                <div className="pt-2 space-y-2">
                  {[
                    { label: 'HUMAN CONTROL', val: telemetry.control, color: '#5EEAD4' },
                    { label: 'TRANSPARENCY', val: telemetry.transparency, color: '#C4B5FD' },
                    { label: 'PRIVACY SAFETY', val: telemetry.privacy, color: '#FFB458' },
                    { label: 'ACADEMIC RISK', val: telemetry.risk, color: '#F36A78' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4">
                      <span className="text-[11px] font-semibold tracking-wider uppercase text-white/65 w-32 shrink-0">
                        {row.label}
                      </span>
                      <div className="flex-1 flex items-center gap-1">
                        {Array.from({ length: 10 }, (_, idx) => (
                          <span
                            key={idx}
                            className="h-2 flex-1 rounded-full transition-colors duration-200"
                            style={{
                              backgroundColor:
                                idx < row.val ? row.color : 'rgba(255, 255, 255, 0.1)',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative z-10 my-auto py-10 flex flex-col items-start gap-3"
              >
                <div className="font-gta font-extrabold text-3xl tracking-wide uppercase text-white/92">
                  Awaiting Case Selection
                </div>
                <p className="text-sm text-white/62 max-w-md leading-relaxed">
                  Poll the room on whether each student action stays ethical or crosses the red
                  line, then click a case or press{' '}
                  <kbd className="px-2 py-0.5 rounded-full bg-white/14 text-xs text-white font-semibold">
                    1–6
                  </kbd>{' '}
                  to inspect live telemetry.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Survey Proof Line */}
          <div className="relative z-10 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-white/45 uppercase tracking-wider text-[11px]">
              {selected ? 'Survey Evidence' : 'FPTU Integrity Standard'}
            </span>
            <span
              className={`font-medium ${
                selected ? (isPassed ? 'text-[#5eead4]' : 'text-[#f87572]') : 'text-white/60'
              }`}
            >
              {selected ? selected.statCitation : 'Autonomy • Verification • Citation'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
