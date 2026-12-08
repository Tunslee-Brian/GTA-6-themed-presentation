import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Home,
  Maximize2,
  Music,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MISSIONS, type MissionConfig } from '../../data/presentationData';
import { LeonidaMapHub } from './LeonidaMapHub';
import { MissionSlides } from './MissionSlides';
import { FullIntelDrawer } from './FullIntelDrawer';
import { soundEngine } from '../../utils/soundEngine';
import { loadingAudio } from '../../utils/loadingAudio';

interface PresentationStageProps {
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
}

type ViewMode = 'map' | 'deploying' | 'mission';

/**
 * Authentic GTA Pause Menu shell orchestrating the Leonida Map Hub and 5 Mission Decks.
 */
export function PresentationStage({
  muted,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
}: PresentationStageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const [deployingMission, setDeployingMission] = useState<MissionConfig | null>(null);
  const [justPassedMission, setJustPassedMission] = useState<MissionConfig | null>(null);
  const [showFullIntel, setShowFullIntel] = useState(false);
  const [ambientMusicEnabled, setAmbientMusicEnabled] = useState(
    () => !loadingAudio.isMusicPaused(),
  );

  const deployTimerRef = useRef<number | null>(null);
  const passedBannerTimerRef = useRef<number | null>(null);

  const activeMission = MISSIONS[focusedIndex];
  const activeSlideId = activeMission.slides[activeSlideIndex] ?? activeMission.slides[0];

  useEffect(() => {
    return () => {
      if (deployTimerRef.current) window.clearTimeout(deployTimerRef.current);
      if (passedBannerTimerRef.current) window.clearTimeout(passedBannerTimerRef.current);
    };
  }, []);

  const toggleAmbientMusic = useCallback(() => {
    soundEngine.playNavTick();
    setAmbientMusicEnabled((prev) => {
      const next = !prev;
      loadingAudio.setMusicPaused(!next);
      return next;
    });
  }, []);

  const deployMission = useCallback((index: number) => {
    if (deployTimerRef.current) window.clearTimeout(deployTimerRef.current);
    const target = MISSIONS[index];
    if (!target) return;

    setFocusedIndex(index);
    setActiveSlideIndex(0);
    setJustPassedMission(null);
    setDeployingMission(target);
    setViewMode('deploying');
    soundEngine.playMapZoomIn();

    deployTimerRef.current = window.setTimeout(() => {
      setDeployingMission(null);
      setViewMode('mission');
    }, 520);
  }, []);

  const returnToMap = useCallback(
    (markCompleted: boolean) => {
      if (deployTimerRef.current) window.clearTimeout(deployTimerRef.current);
      setDeployingMission(null);

      const currentMission = MISSIONS[focusedIndex];

      if (markCompleted && currentMission) {
        soundEngine.playMissionPassed();
        setCompletedMissions((prev) =>
          prev.includes(currentMission.id) ? prev : [...prev, currentMission.id],
        );
        setJustPassedMission(currentMission);
        if (passedBannerTimerRef.current) window.clearTimeout(passedBannerTimerRef.current);
        passedBannerTimerRef.current = window.setTimeout(() => {
          setJustPassedMission(null);
        }, 2800);
        setFocusedIndex((prev) => Math.min(prev + 1, MISSIONS.length - 1));
      } else {
        soundEngine.playMapZoomOut();
      }

      setViewMode('map');
    },
    [focusedIndex],
  );

  const handleNextSlide = useCallback(() => {
    if (activeSlideIndex < activeMission.slides.length - 1) {
      soundEngine.playNavTick();
      setActiveSlideIndex((prev) => prev + 1);
    } else {
      returnToMap(true);
    }
  }, [activeMission.slides.length, activeSlideIndex, returnToMap]);

  const handlePrevSlide = useCallback(() => {
    if (activeSlideIndex > 0) {
      soundEngine.playNavTick();
      setActiveSlideIndex((prev) => prev - 1);
    } else {
      returnToMap(false);
    }
  }, [activeSlideIndex, returnToMap]);

  // Unified Presenter Clicker & Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        soundEngine.playNavTick();
        setShowFullIntel((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showFullIntel) {
          soundEngine.playNavTick();
          setShowFullIntel(false);
        } else if (viewMode === 'mission') {
          returnToMap(false);
        }
        return;
      }

      if (showFullIntel) return;

      if ((e.key === 'Tab' || e.key === 'b' || e.key === 'B') && viewMode === 'mission') {
        e.preventDefault();
        returnToMap(false);
        return;
      }

      if (viewMode === 'map') {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          deployMission(focusedIndex);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          soundEngine.playMapPing();
          setFocusedIndex((prev) => (prev - 1 + MISSIONS.length) % MISSIONS.length);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          soundEngine.playMapPing();
          setFocusedIndex((prev) => (prev + 1) % MISSIONS.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          soundEngine.playMapPing();
          setFocusedIndex((prev) => (prev - 1 + MISSIONS.length) % MISSIONS.length);
        } else if (e.key >= '1' && e.key <= '5') {
          e.preventDefault();
          deployMission(Number(e.key) - 1);
        }
      } else if (viewMode === 'mission') {
        if (e.key === 'ArrowRight' || e.key === ' ') {
          e.preventDefault();
          handleNextSlide();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevSlide();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    deployMission,
    focusedIndex,
    handleNextSlide,
    handlePrevSlide,
    returnToMap,
    showFullIntel,
    viewMode,
  ]);

  const isMapActive = viewMode !== 'mission';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      className="relative w-full h-full bg-[#0a0b0d] text-[#f4efe6] flex flex-col overflow-hidden"
    >
      {/* PERSISTENT ROCKSTAR PAUSE MENU HEADER */}
      <header className="relative z-30 shrink-0 bg-[#0a0b0d] border-b border-white/15">
        {/* Top Brand & Utility Strip */}
        <div className="px-5 sm:px-8 py-2.5 flex items-center justify-between gap-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-1.5 py-0.5 bg-[#f4efe6] text-[#0a0b0d] font-gta font-extrabold text-xs tracking-wider uppercase shrink-0">
              VI
            </span>
            <span className="font-gta font-bold text-base sm:text-lg tracking-[0.14em] uppercase text-[#f4efe6] truncate">
              Leonida // FPT University Academic Integrity Study
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline font-mono-tech text-[11px] uppercase text-white/55 pr-2 border-r border-white/15">
              <span className="text-[#34d399] font-bold">{completedMissions.length}</span>/{MISSIONS.length} Passed
            </span>

            <button
              type="button"
              onClick={() => {
                soundEngine.playNavTick();
                setShowFullIntel(true);
              }}
              title="Open Full Research Report (I)"
              className="flex items-center gap-1.5 px-3 py-1 bg-[#14171d] hover:bg-white hover:text-[#0a0b0d] border border-white/18 font-mono-tech text-[11px] font-bold uppercase tracking-wider text-[#f4efe6] transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#f5b82e]" />
              <span className="hidden sm:inline">Intel [I]</span>
            </button>

            <button
              type="button"
              onClick={toggleAmbientMusic}
              title={ambientMusicEnabled ? 'Pause Theme Music' : 'Play Theme Music'}
              className={`p-1.5 border transition cursor-pointer ${
                ambientMusicEnabled
                  ? 'bg-[#f5b82e]/15 border-[#f5b82e]/50 text-[#f5b82e]'
                  : 'bg-[#14171d] border-white/15 text-white/50 hover:text-white'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title="Toggle All Audio (M)"
              className="p-1.5 bg-[#14171d] hover:bg-white/15 border border-white/15 text-white/80 transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Fullscreen (F)"
              className="p-1.5 bg-[#14171d] hover:bg-white/15 border border-white/15 text-white/80 transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onBackToPS5}
              title="Return to PS5 Home"
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#14171d] hover:bg-white/15 border border-white/15 font-mono-tech text-[11px] uppercase text-white/80 transition cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PS5</span>
            </button>
          </div>
        </div>

        {/* Authentic GTA Horizontal Pause Menu Tabs */}
        <nav className="px-5 sm:px-8 flex items-stretch overflow-x-auto intel-scroll bg-[#0d0f13]">
          <button
            type="button"
            onClick={() => {
              if (!isMapActive) {
                returnToMap(false);
              }
            }}
            className={`px-3.5 sm:px-4 py-2 font-gta font-extrabold text-sm sm:text-base tracking-[0.14em] uppercase border-r border-white/10 transition cursor-pointer shrink-0 ${
              isMapActive
                ? 'bg-[#f4efe6] text-[#0a0b0d]'
                : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            MAP
          </button>

          {MISSIONS.map((m, idx) => {
            const isTabActive = viewMode === 'mission' && idx === focusedIndex;
            const isPassed = completedMissions.includes(m.id);

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (viewMode === 'mission' && idx === focusedIndex) return;
                  deployMission(idx);
                }}
                className={`relative px-3.5 sm:px-4 py-2 font-gta font-bold text-sm sm:text-base tracking-[0.1em] uppercase border-r border-white/10 transition cursor-pointer shrink-0 flex items-center gap-2 ${
                  isTabActive
                    ? 'bg-[#f4efe6] text-[#0a0b0d]'
                    : 'text-white/55 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="font-mono-tech text-[11px] opacity-70">{m.number}</span>
                <span>{m.title}</span>
                {isPassed && !isTabActive && (
                  <span className="w-1.5 h-1.5 bg-[#34d399]" title="Completed" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* MAIN VIEWPORT: MAP HUB OR ACTIVE MISSION DECK */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {isMapActive ? (
            <motion.div
              key="leonida-map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.18 } }}
              className="w-full h-full"
            >
              <LeonidaMapHub
                focusedIndex={focusedIndex}
                completedMissions={completedMissions}
                deployingMission={deployingMission}
                justPassedMission={justPassedMission}
                onFocusMission={setFocusedIndex}
                onDeployMission={deployMission}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`mission-${activeMission.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.28 }}
              className="relative w-full h-full flex flex-col justify-between bg-[#0a0b0d] overflow-hidden"
            >
              {/* Slide Viewport */}
              <div className="relative z-20 flex-1 min-h-0 px-5 sm:px-10 lg:px-14 py-5 flex items-center justify-center overflow-y-auto intel-scroll">
                <div className="w-full max-w-7xl my-auto">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlideId}
                      initial={{ opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -14 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full"
                    >
                      <MissionSlides
                        slideId={activeSlideId}
                        onReturnToMap={() => returnToMap(true)}
                        onBackToPS5={onBackToPS5}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* Bottom Mission Control Strip */}
              <footer className="relative z-30 shrink-0 px-5 sm:px-8 py-2.5 bg-[#0d0f13] border-t border-white/14 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 font-mono-tech text-[11px] text-white/60">
                  <span className="uppercase">{activeMission.district}</span>
                  <span className="text-white/25">/</span>
                  <span className="tabular-nums text-[#f4efe6] font-bold">
                    SLIDE {String(activeSlideIndex + 1).padStart(2, '0')} OF{' '}
                    {String(activeMission.slides.length).padStart(2, '0')}
                  </span>

                  {/* Slide Step Indicators */}
                  <div className="hidden sm:flex items-center gap-1.5 pl-2">
                    {activeMission.slides.map((sId, idx) => {
                      const isCurrent = idx === activeSlideIndex;
                      return (
                        <button
                          key={sId}
                          type="button"
                          onClick={() => {
                            soundEngine.playNavTick();
                            setActiveSlideIndex(idx);
                          }}
                          className={`h-1.5 transition-all cursor-pointer ${
                            isCurrent ? 'w-7 bg-[#f5b82e]' : 'w-3 bg-white/25 hover:bg-white/60'
                          }`}
                          title={`Slide ${idx + 1}`}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    className="flex items-center gap-1 px-3.5 py-1.5 bg-[#14171d] hover:bg-white/15 border border-white/18 font-gta font-bold text-xs sm:text-sm tracking-wider uppercase text-white transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{activeSlideIndex === 0 ? 'Map' : 'Prev'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSlide}
                    className="flex items-center gap-1.5 px-5 py-1.5 bg-[#f4efe6] hover:bg-[#f5b82e] text-[#0a0b0d] font-gta font-extrabold text-xs sm:text-sm tracking-wider uppercase transition cursor-pointer"
                  >
                    <span>
                      {activeSlideIndex === activeMission.slides.length - 1
                        ? 'Complete Mission'
                        : 'Next Slide'}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Expandable Full Research Report Dossier */}
      <FullIntelDrawer
        open={showFullIntel}
        activeMissionId={activeMission.id}
        onClose={() => setShowFullIntel(false)}
      />
    </motion.div>
  );
}
