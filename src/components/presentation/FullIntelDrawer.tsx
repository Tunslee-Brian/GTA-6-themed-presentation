import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { FULL_INTEL_SECTIONS, type MissionConfig } from '../../data/presentationData';
import { soundEngine } from '../../utils/soundEngine';

interface FullIntelDrawerProps {
  open: boolean;
  activeMissionId: MissionConfig['id'];
  onClose: () => void;
}

/**
 * Obsidian-Plum Frosted Research Dossier containing the complete academic study report.
 */
export function FullIntelDrawer({
  open,
  activeMissionId,
  onClose,
}: FullIntelDrawerProps) {
  const [tabOverride, setTabOverride] = useState<MissionConfig['id'] | null>(null);
  const selectedMissionId = tabOverride ?? activeMissionId;

  const handleClose = () => {
    setTabOverride(null);
    onClose();
  };

  const activeSection =
    FULL_INTEL_SECTIONS.find((s) => s.missionId === selectedMissionId) ?? FULL_INTEL_SECTIONS[0];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              soundEngine.playNavTick();
              handleClose();
            }}
            className="absolute inset-0 bg-[#07040e]/70 backdrop-blur-sm"
          />

          {/* Right Frosted Editorial Dossier Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-2xl h-full bg-[#0e0a18]/92 backdrop-blur-2xl border-l border-white/12 shadow-[-24px_0_60px_rgba(4,2,10,0.85)] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 sm:px-8 py-5 border-b border-white/10 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#ffb458]">
                  FPT University • Academic Dossier
                </div>
                <h3 className="font-gta font-extrabold text-2xl sm:text-3xl uppercase tracking-wide text-[#f8f6f2] leading-tight">
                  Full Research Report Intel
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playNavTick();
                  handleClose();
                }}
                className="p-2.5 rounded-full bg-white/8 hover:bg-[#f8f6f2] hover:text-[#120d1d] text-white/80 transition cursor-pointer"
                title="Close Full Intel (Esc / I)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chapter Switcher Pill Tabs */}
            <div className="px-6 sm:px-8 py-3 border-b border-white/10 flex items-center gap-2 overflow-x-auto">
              {FULL_INTEL_SECTIONS.map((sec, idx) => {
                const isSelected = sec.missionId === selectedMissionId;
                return (
                  <button
                    key={sec.missionId}
                    type="button"
                    onClick={() => {
                      soundEngine.playNavTick();
                      setTabOverride(sec.missionId);
                    }}
                    className={`px-4 py-1.5 rounded-full font-gta font-bold text-sm tracking-wider uppercase transition shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#f8f6f2] text-[#120d1d] shadow'
                        : 'bg-white/6 text-white/65 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Report Body */}
            <div className="flex-1 overflow-y-auto intel-scroll px-6 sm:px-8 py-6 space-y-6">
              <div>
                <div className="text-xs font-semibold tracking-[0.18em] uppercase text-[#5eead4] mb-1">
                  {activeSection.chapterLabel}
                </div>
                <h4 className="font-gta font-extrabold text-3xl uppercase tracking-wide text-[#f8f6f2]">
                  {activeSection.title}
                </h4>
              </div>

              {/* Open Vertical-Divided Key Metrics */}
              <div className="grid grid-cols-3 border-y border-white/12 py-4 divide-x divide-white/12">
                {activeSection.keyStats.map((stat) => (
                  <div key={stat.label} className="px-3 text-center">
                    <div className="font-gta font-extrabold text-2xl sm:text-3xl text-[#ffb458] leading-none">
                      {stat.value}
                    </div>
                    <div className="text-[11px] font-medium text-white/55 mt-1.5">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Academic Prose */}
              <div className="space-y-4">
                {activeSection.paragraphs.map((para, i) => (
                  <p key={i} className="text-sm text-white/82 leading-[1.75]">
                    {para}
                  </p>
                ))}
              </div>

              {activeSection.bullets && (
                <div className="hud-glass rounded-2xl p-5 space-y-2.5">
                  <div className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#f36a78]">
                    Core Behavioral Summary
                  </div>
                  {activeSection.bullets.map((bullet, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-white/88">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#f36a78] shrink-0" />
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 sm:px-8 py-3.5 border-t border-white/10 flex items-center justify-between text-xs text-white/45">
              <span>Aggregate Survey Data (n = 40 / n = 39)</span>
              <span>Esc or I to Close</span>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
