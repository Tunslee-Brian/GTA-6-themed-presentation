import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import { WANTED_SCENARIOS, type WantedScenario } from '../../data/presentationData';
import { soundEngine } from '../../utils/soundEngine';

/**
 * Interactive GTA Wanted Level Ethics Scanner (Mission 05 — Screen 2/4).
 * Styled as a stark LCPD/Vice Dispatch terminal with 0★ CLEAR vs 5★ BUSTED verdicts.
 */
export function WantedSimulator() {
  const [selected, setSelected] = useState<WantedScenario | null>(null);
  const [evaluatedIds, setEvaluatedIds] = useState<string[]>([]);
  const [pulseKey, setPulseKey] = useState(0);

  const triggerScenario = useCallback((scenario: WantedScenario) => {
    setSelected(scenario);
    setPulseKey((k) => k + 1);
    setEvaluatedIds((prev) => (prev.includes(scenario.id) ? prev : [...prev, scenario.id]));

    if (scenario.verdict === 'acceptable') {
      soundEngine.playMissionPassed();
    } else {
      soundEngine.playBustedAlert();
    }
  }, []);

  // Support number hotkeys 1-6 for live classroom polling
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

  return (
    <div className="relative w-full flex flex-col justify-center gap-4">
      {/* Edge Red/Blue Dispatch Flashbars when 5★ BUSTED triggers */}
      <AnimatePresence>
        {isBusted && (
          <motion.div
            key={`lightbar-${pulseKey}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none fixed inset-0 z-10"
          >
            <div className="absolute inset-0 busted-lightbar-left" />
            <div className="absolute inset-0 busted-lightbar-right" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simulator Header */}
      <div className="relative z-20 flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-3">
        <div>
          <div className="flex items-center gap-3 font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#f5b82e] mb-1">
            <span>Interactive Case Scanner // Press 1–6 or Click</span>
            <span className="text-white/45">•</span>
            <span className="text-white/65 tabular-nums">
              {evaluatedIds.length}/{WANTED_SCENARIOS.length} Evaluated
            </span>
          </div>
          <h2 className="font-gta font-extrabold text-3xl sm:text-4xl uppercase tracking-wide text-[#f4efe6] leading-none">
            Vice City Wanted Level <span className="text-[#ff6b4a]">Ethics Check</span>
          </h2>
        </div>

        {evaluatedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playNavTick();
              setSelected(null);
              setEvaluatedIds([]);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#14171d] hover:bg-white/15 border border-white/20 font-mono-tech text-[11px] uppercase tracking-wider text-white/80 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* 2-Column Dispatch Grid */}
      <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: 6 Selectable Case Dossiers */}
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
                className={`relative text-left p-3.5 border transition-colors cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? isItemPass
                      ? 'bg-[#0f1d17] border-[#34d399] border-l-4'
                      : 'bg-[#1f0e13] border-[#ef4444] border-l-4'
                    : 'bg-[#101217] border-white/14 hover:bg-white/[0.05] hover:border-white/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-white/12 font-mono-tech font-bold text-[11px] flex items-center justify-center text-[#f4efe6]">
                        {item.hotkey}
                      </span>
                      <span className="font-gta font-bold text-base tracking-wider uppercase text-[#f4efe6]">
                        {item.codename}
                      </span>
                    </div>

                    {tested && (
                      <span
                        className={`px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase ${
                          isItemPass
                            ? 'bg-[#34d399] text-[#0a0b0d]'
                            : 'bg-[#ef4444] text-white'
                        }`}
                      >
                        {isItemPass ? '0★' : '5★'}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-white/75 leading-snug">
                    {item.studentAction}
                  </p>
                </div>

                <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between font-mono-tech text-[9.5px] tracking-wider uppercase text-white/45">
                  <span>{item.category}</span>
                  <span className={tested ? 'text-white/85 font-bold' : ''}>
                    {tested ? (isItemPass ? 'Clear' : 'Busted') : 'Evaluate →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Authentic GTA Wanted Telemetry Monitor */}
        <div
          className={`lg:col-span-6 border p-5 sm:p-6 flex flex-col justify-between transition-colors ${
            isBusted
              ? 'bg-[#160a0e] border-[#ef4444]'
              : isPassed
                ? 'bg-[#091611] border-[#34d399]'
                : 'bg-[#0e1015] border-white/16'
          }`}
        >
          {/* Top Bar: Dispatch Header + Classic 5 GTA Stars */}
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/12">
            <span className="font-mono-tech text-[11px] font-bold tracking-[0.2em] uppercase text-white/70">
              {isBusted
                ? 'ALERT // VIOLATION DETECTED'
                : isPassed
                  ? 'STATUS // INTEGRITY VERIFIED'
                  : 'DISPATCH // AWAITING CASE'}
            </span>

            {/* Classic 5-Point GTA Wanted Stars */}
            <div className="flex items-center gap-1.5" aria-label={isBusted ? '5 Wanted Stars' : '0 Wanted Stars'}>
              {[0, 1, 2, 3, 4].map((starIdx) => {
                const lit = isBusted;
                return (
                  <motion.svg
                    key={`${starIdx}-${pulseKey}`}
                    viewBox="0 0 24 24"
                    className="w-5 h-5"
                    initial={lit ? { scale: 0.4, opacity: 0 } : false}
                    animate={
                      lit
                        ? { scale: [0.5, 1.2, 1], opacity: 1 }
                        : { scale: 1, opacity: 0.25 }
                    }
                    transition={{ delay: lit ? starIdx * 0.055 : 0, duration: 0.22 }}
                  >
                    <polygon
                      points="12,2 15.1,8.3 22,9.3 17,14.2 18.2,21 12,17.8 5.8,21 7,14.2 2,9.3 8.9,8.3"
                      fill={lit ? '#f5b82e' : 'none'}
                      stroke={lit ? '#0a0b0d' : '#ffffff'}
                      strokeWidth="1.5"
                    />
                  </motion.svg>
                );
              })}
            </div>
          </div>

          {/* Center Verdict Display */}
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={`${selected.id}-${pulseKey}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="my-auto py-4 flex flex-col items-start gap-3"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`px-2.5 py-0.5 font-mono-tech font-bold text-[11px] tracking-[0.16em] uppercase ${
                      isPassed
                        ? 'bg-[#34d399] text-[#0a0b0d]'
                        : 'bg-[#ef4444] text-white'
                    }`}
                  >
                    {isPassed ? '0★ CLEAR // ACCEPTABLE' : '5★ WANTED // UNACCEPTABLE'}
                  </span>
                  <span className="font-mono-tech text-[11px] tracking-wider uppercase text-white/60">
                    {selected.ethicalRule}
                  </span>
                </div>

                {/* Classic Rockstar Stamp */}
                <motion.div
                  initial={{ scale: 1.15, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className={`font-impact text-5xl sm:text-6xl uppercase tracking-wide leading-none ${
                    isPassed ? 'text-[#f5b82e]' : 'text-[#ef4444]'
                  }`}
                >
                  {selected.stampTitle}
                </motion.div>

                <p className="text-sm text-[#f4efe6]/90 leading-relaxed">
                  {selected.explanation}
                </p>

                <div className="w-full bg-[#090a0d] border border-white/12 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="font-mono-tech text-[10px] tracking-wider uppercase text-white/45 shrink-0">
                    Survey Proof
                  </span>
                  <span
                    className={`text-xs font-medium text-right ${
                      isPassed ? 'text-[#34d399]' : 'text-[#fca5a5]'
                    }`}
                  >
                    {selected.statCitation}
                  </span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="my-auto py-8 flex flex-col items-start gap-2.5"
              >
                <div className="font-gta font-extrabold text-2xl sm:text-3xl tracking-wide uppercase text-white/90">
                  Awaiting Case Selection
                </div>
                <p className="text-xs sm:text-sm text-white/60 max-w-md leading-relaxed">
                  Poll the room on whether each student scenario is acceptable or crosses the ethical
                  red line, then select a case file (or press keys{' '}
                  <kbd className="px-1.5 py-0.5 bg-white/12 font-mono-tech text-xs text-white">
                    1
                  </kbd>
                  –
                  <kbd className="px-1.5 py-0.5 bg-white/12 font-mono-tech text-xs text-white">
                    6
                  </kbd>
                  ) to reveal the survey-backed verdict.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Rule */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between font-mono-tech text-[10px] text-white/45 uppercase">
            <span>FPTU Integrity Standard</span>
            <span>Autonomy • Verification • Citation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
