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
 * Editorial academic intelligence dossier containing the complete research report text.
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
            className="absolute inset-0 bg-black/70"
          />

          {/* Right Editorial Dossier Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-2xl h-full bg-[#0d0f13] border-l border-white/20 shadow-[-24px_0_60px_rgba(0,0,0,0.85)] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/15 bg-[#11141a] flex items-center justify-between gap-4">
              <div>
                <div className="font-mono-tech text-[10px] font-bold tracking-[0.22em] uppercase text-[#f5b82e]">
                  FPT University • Academic Dossier
                </div>
                <h3 className="font-gta font-extrabold text-2xl uppercase tracking-wide text-[#f4efe6] leading-tight">
                  Full Research Report Intel
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playNavTick();
                  handleClose();
                }}
                className="p-2 bg-white/8 hover:bg-white hover:text-[#0a0b0d] border border-white/15 text-white/80 transition cursor-pointer"
                title="Close Full Intel (Esc / I)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chapter Switcher Tabs */}
            <div className="px-6 border-b border-white/12 bg-[#0a0b0d] flex items-center divide-x divide-white/10 overflow-x-auto">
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
                    className={`px-4 py-2.5 font-mono-tech text-xs font-bold tracking-wider uppercase transition shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-[#f4efe6] text-[#0a0b0d]'
                        : 'bg-transparent text-white/55 hover:bg-white/[0.05] hover:text-white'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Report Body */}
            <div className="flex-1 overflow-y-auto intel-scroll px-6 py-6 space-y-5">
              <div>
                <div className="font-mono-tech text-[11px] font-bold tracking-[0.2em] uppercase text-[#38bdf8] mb-1">
                  {activeSection.chapterLabel}
                </div>
                <h4 className="font-gta font-extrabold text-3xl uppercase tracking-wide text-[#f4efe6]">
                  {activeSection.title}
                </h4>
              </div>

              {/* Key Metrics Ledger */}
              <div className="grid grid-cols-3 border border-white/14 bg-[#111318] divide-x divide-white/12">
                {activeSection.keyStats.map((stat) => (
                  <div key={stat.label} className="p-3.5 text-center">
                    <div className="font-gta font-extrabold text-2xl sm:text-3xl text-[#f5b82e] leading-none">
                      {stat.value}
                    </div>
                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-white/55 mt-1">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Academic Prose */}
              <div className="space-y-4">
                {activeSection.paragraphs.map((para, i) => (
                  <p key={i} className="text-sm text-[#e8e4dc]/88 leading-[1.7]">
                    {para}
                  </p>
                ))}
              </div>

              {activeSection.bullets && (
                <div className="border border-white/14 border-l-4 border-l-[#ff6b4a] bg-[#111318] p-4 space-y-2.5">
                  <div className="font-mono-tech text-[10px] font-bold tracking-[0.18em] uppercase text-white/55">
                    Core Behavioral Summary
                  </div>
                  {activeSection.bullets.map((bullet, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#f4efe6]/90">
                      <span className="font-mono-tech text-[#ff6b4a] font-bold">—</span>
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-white/12 bg-[#0a0b0d] flex items-center justify-between font-mono-tech text-[10px] uppercase text-white/45">
              <span>Aggregate Survey Data (n = 40 / n = 39)</span>
              <span>[Esc] or [I] to Close</span>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
