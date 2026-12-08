import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Home,
  MapPin,
  Maximize2,
  Music,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MISSIONS, type MissionConfig } from '../../data/presentationData';
import { computeDefaultMetroCamera } from '../../utils/leonidaMapCamera';
import { LeonidaMapHub } from './LeonidaMapHub';
import { LoadingScreenBackdrop } from './LoadingScreenBackdrop';
import { MissionSlides } from './MissionSlides';
import { CrewRoleShowcase } from './CrewRoleShowcase';
import { FullIntelDrawer } from './FullIntelDrawer';
import {
  GTA6SwitchOverlay,
  type MapCameraSnapshot,
  type TransitionRequest,
} from './GTA6SwitchOverlay';
import { GTA6QuickSwitchHUD } from './GTA6QuickSwitchHUD';
import {
  MissionPassedOverlay,
  type MissionPassedPhase,
  type MissionPassedSession,
} from './MissionPassedOverlay';
import { WantedStarsHUD } from './WantedStarsHUD';
import { computeAutoWantedStars, type WantedLevel } from '../../data/wantedSystem';
import { soundEngine } from '../../utils/soundEngine';
import { loadingAudio } from '../../utils/loadingAudio';
import {
  preloadCharacterPortraits,
  preloadLeonidaMapTexture,
} from '../../utils/gta6ShaderRenderer';

interface PresentationStageProps {
  initialViewMode?: 'map' | 'crew';
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBackToPS5: () => void;
}

type ViewMode = 'map' | 'mission' | 'crew';

/**
 * Full-bleed GTA VI Presentation Shell orchestrating the 100% Leonida Map Hub,
 * Crew Showcase, 5 Mission Decks, Radial Switch Wheel [G], and floating corner HUD pills.
 */
export function PresentationStage({
  initialViewMode = 'map',
  muted,
  onToggleMute,
  onToggleFullscreen,
  onBackToPS5,
}: PresentationStageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [maxSlideByMission, setMaxSlideByMission] = useState<Record<string, number>>({});
  const [crewMemberIndex, setCrewMemberIndex] = useState(0);
  const [completedMissions, setCompletedMissions] = useState<string[]>([]);
  const [activeTransition, setActiveTransition] = useState<TransitionRequest | null>(null);
  const [transitionCommitted, setTransitionCommitted] = useState(false);
  const [mapCenterPct, setMapCenterPct] = useState<{ x: number; y: number }>({
    x: 56.5,
    y: 56.0,
  });
  const [quickSwitchOpen, setQuickSwitchOpen] = useState(false);
  const [justPassedMission, setJustPassedMission] = useState<MissionConfig | null>(null);
  const [missionPassedSession, setMissionPassedSession] = useState<MissionPassedSession | null>(
    null,
  );
  const [missionPassedPhase, setMissionPassedPhase] = useState<MissionPassedPhase>('idle');
  const [showFullIntel, setShowFullIntel] = useState(false);
  const [manualWantedStars, setManualWantedStars] = useState<WantedLevel | null>(null);
  const [simulatorWantedSpike, setSimulatorWantedSpike] = useState<WantedLevel | null>(null);
  const [ambientMusicEnabled, setAmbientMusicEnabled] = useState(
    () => !loadingAudio.isMusicPaused(),
  );

  const transitionIdRef = useRef(0);
  const cancelAudioRef = useRef<(() => void) | null>(null);
  const mapCameraRef = useRef<MapCameraSnapshot | null>(null);
  const passedBannerTimerRef = useRef<number | null>(null);
  const missionPassedSessionRef = useRef<MissionPassedSession | null>(null);
  const prevWantedStarsRef = useRef<WantedLevel>(0);

  const activeMission = MISSIONS[focusedIndex];
  const activeSlideId = activeMission.slides[activeSlideIndex] ?? activeMission.slides[0];

  const autoWantedStars = computeAutoWantedStars(completedMissions.length, viewMode);
  const activeSimulatorSpike =
    viewMode === 'mission' && activeSlideId === 'wanted-simulator'
      ? simulatorWantedSpike
      : null;
  const effectiveWantedStars: WantedLevel =
    activeSimulatorSpike ?? manualWantedStars ?? autoWantedStars;

  useEffect(() => {
    const prev = prevWantedStarsRef.current;
    prevWantedStarsRef.current = effectiveWantedStars;

    if (effectiveWantedStars <= prev) return;
    if (missionPassedSessionRef.current !== null) return;

    let radioTimer: number | undefined;
    let sirenTimer: number | undefined;

    if (activeSimulatorSpike === null) {
      soundEngine.playWantedStarGain(effectiveWantedStars);
    }

    if (effectiveWantedStars >= 3) {
      radioTimer = window.setTimeout(() => {
        soundEngine.playPoliceRadioChirp();
      }, 150);
    }

    if (
      effectiveWantedStars === 3 ||
      effectiveWantedStars === 5 ||
      effectiveWantedStars === 6
    ) {
      sirenTimer = window.setTimeout(() => {
        soundEngine.playSirenWailBurst(effectiveWantedStars - 2);
      }, 280);
    }

    return () => {
      if (radioTimer !== undefined) window.clearTimeout(radioTimer);
      if (sirenTimer !== undefined) window.clearTimeout(sirenTimer);
    };
  }, [activeSimulatorSpike, effectiveWantedStars]);

  useEffect(() => {
    void preloadLeonidaMapTexture().catch(() => {});
    preloadCharacterPortraits();
    soundEngine.preloadMissionPassedSFX();

    return () => {
      cancelAudioRef.current?.();
      cancelAudioRef.current = null;
      if (passedBannerTimerRef.current) window.clearTimeout(passedBannerTimerRef.current);
    };
  }, []);

  const handleMapCameraChange = useCallback((snapshot: MapCameraSnapshot) => {
    mapCameraRef.current = snapshot;
  }, []);

  const toggleAmbientMusic = useCallback(() => {
    soundEngine.playNavTick();
    setAmbientMusicEnabled((prev) => {
      const next = !prev;
      loadingAudio.setMusicPaused(!next);
      return next;
    });
  }, []);

  const isMissionUnlocked = useCallback(
    (index: number) =>
      index === 0 || completedMissions.includes(MISSIONS[index - 1]?.id ?? ''),
    [completedMissions],
  );

  const deployMission = useCallback(
    (index: number) => {
      if (missionPassedSessionRef.current) return;
      const target = MISSIONS[index];
      if (!target) return;
      if (!isMissionUnlocked(index)) {
        soundEngine.playNavTick();
        return;
      }
      if (viewMode === 'mission' && index === focusedIndex && !activeTransition) {
        setQuickSwitchOpen(false);
        return;
      }

      const mode: TransitionRequest['mode'] =
        viewMode === 'map' ? 'map-to-mission' : 'mission-to-mission';
      const fromMission = MISSIONS[focusedIndex] ?? target;

      setQuickSwitchOpen(false);
      setJustPassedMission(null);
      setTransitionCommitted(false);

      cancelAudioRef.current?.();
      const durationSec = mode === 'map-to-mission' ? 2.0 : 2.25;
      loadingAudio.duckTemporarily(Math.round(durationSec * 1000) - 200, 0.045);
      cancelAudioRef.current = soundEngine.playGTA6CharacterSwitch(
        durationSec,
        mode === 'map-to-mission',
      );

      setActiveTransition({
        id: ++transitionIdRef.current,
        mode,
        fromMission,
        toMission: target,
        fromIndex: focusedIndex,
        toIndex: index,
        completedMissions,
        fromCamera: mode === 'map-to-mission' ? mapCameraRef.current : null,
      });
    },
    [activeTransition, completedMissions, focusedIndex, isMissionUnlocked, viewMode],
  );

  const openCrewShowcase = useCallback(
    (memberIdx?: number) => {
      if (activeTransition || missionPassedSessionRef.current) return;
      if (typeof memberIdx === 'number') {
        setCrewMemberIndex(memberIdx);
      }
      setQuickSwitchOpen(false);
      setJustPassedMission(null);
      soundEngine.playNavTick();
      setViewMode('crew');
    },
    [activeTransition],
  );

  const returnToMap = useCallback(
    (markCompleted: boolean) => {
      if (missionPassedSessionRef.current) return;
      if (viewMode === 'map' && !activeTransition) return;
      if (activeTransition?.mode === 'mission-to-map') return;

      if (viewMode === 'crew' && !activeTransition) {
        soundEngine.playNavTick();
        setViewMode('map');
        return;
      }

      const departingMission = MISSIONS[focusedIndex];
      if (!departingMission) return;

      const alreadyCompleted = completedMissions.includes(departingMission.id);
      const completedCountAfter = alreadyCompleted
        ? completedMissions.length
        : completedMissions.length + 1;
      const isLastRemainingMission =
        !alreadyCompleted && completedCountAfter >= MISSIONS.length;

      if (markCompleted && viewMode === 'mission' && isLastRemainingMission) {
        const wantedStarsAfter = computeAutoWantedStars(completedCountAfter, 'map');

        setQuickSwitchOpen(false);
        setShowFullIntel(false);
        setSimulatorWantedSpike(null);
        setJustPassedMission(null);
        cancelAudioRef.current?.();
        cancelAudioRef.current = null;

        const nextSession: MissionPassedSession = {
          id: ++transitionIdRef.current,
          mission: departingMission,
          missionIndex: focusedIndex,
          completedCountAfter,
          totalMissions: MISSIONS.length,
          wantedStarsAfter,
          alreadyCompletedBefore: alreadyCompleted,
        };
        missionPassedSessionRef.current = nextSession;
        setMissionPassedSession(nextSession);
        return;
      }

      const nextFocus = markCompleted
        ? Math.min(focusedIndex + 1, MISSIONS.length - 1)
        : focusedIndex;

      setQuickSwitchOpen(false);
      setTransitionCommitted(false);
      cancelAudioRef.current?.();
      loadingAudio.duckTemporarily(1180, 0.06);
      cancelAudioRef.current = soundEngine.playGTA6MapAscent(1.35);

      const prevCam = mapCameraRef.current;
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
      const paneW = prevCam ? prevCam.paneWidth : Math.max(320, vw);
      const paneH = prevCam ? prevCam.paneHeight : Math.max(240, vh);
      const paneLeft = prevCam ? prevCam.paneLeft : 0;
      const paneTop = prevCam ? prevCam.paneTop : 0;

      const returnCenterPct = {
        x: departingMission.mapCoords.x,
        y: departingMission.mapCoords.y,
      };

      setActiveTransition({
        id: ++transitionIdRef.current,
        mode: 'mission-to-map',
        fromMission: departingMission,
        toMission: MISSIONS[nextFocus] ?? departingMission,
        fromIndex: focusedIndex,
        toIndex: nextFocus,
        markCompleted,
        completedMissions,
        toMapCamera: computeDefaultMetroCamera(
          paneW,
          paneH,
          paneLeft,
          paneTop,
          returnCenterPct,
        ),
        toMapCenterPct: returnCenterPct,
      });
    },
    [activeTransition, completedMissions, focusedIndex, viewMode],
  );

  const handleCommitTransitionDestination = useCallback(() => {
    const req = activeTransition;
    if (!req) return;
    setTransitionCommitted(true);

    if (req.mode === 'mission-to-map') {
      if (req.toMapCenterPct) {
        setMapCenterPct(req.toMapCenterPct);
      }
      setViewMode('map');
      if (req.markCompleted) {
        soundEngine.playMissionPassed();
        setCompletedMissions((prev) =>
          prev.includes(req.fromMission.id) ? prev : [...prev, req.fromMission.id],
        );
        setJustPassedMission(req.fromMission);
        if (passedBannerTimerRef.current) window.clearTimeout(passedBannerTimerRef.current);
        passedBannerTimerRef.current = window.setTimeout(() => {
          setJustPassedMission(null);
        }, 2800);
        setFocusedIndex(req.toIndex);
      }
      return;
    }

    setFocusedIndex(req.toIndex);
    setActiveSlideIndex(0);
    setJustPassedMission(null);
    setViewMode('mission');
  }, [activeTransition]);

  const handleFinishTransition = useCallback(() => {
    cancelAudioRef.current = null;
    setTransitionCommitted(false);
    setActiveTransition(null);
  }, []);

  const handleCancelTransitionAudio = useCallback(() => {
    cancelAudioRef.current?.();
    cancelAudioRef.current = null;
  }, []);

  const handlePrepareMapBehindMissionPassed = useCallback(() => {
    const session = missionPassedSessionRef.current;
    if (!session) return;

    const nextFocus = Math.min(session.missionIndex + 1, MISSIONS.length - 1);
    setMapCenterPct({
      x: session.mission.mapCoords.x,
      y: session.mission.mapCoords.y,
    });
    setCompletedMissions((prev) =>
      prev.includes(session.mission.id) ? prev : [...prev, session.mission.id],
    );
    setFocusedIndex(nextFocus);
    setJustPassedMission(null);
    setViewMode('map');
  }, []);

  const handleCompleteMissionPassed = useCallback(() => {
    missionPassedSessionRef.current = null;
    setMissionPassedSession(null);
    setMissionPassedPhase('idle');
  }, []);

  const openQuickSwitch = useCallback(() => {
    if (activeTransition || missionPassedSessionRef.current) return;
    setQuickSwitchOpen((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playSwitchHudOpen();
      } else {
        soundEngine.playNavTick();
      }
      return next;
    });
  }, [activeTransition]);

  const handleNextSlide = useCallback(() => {
    if (activeSlideIndex < activeMission.slides.length - 1) {
      soundEngine.playNavTick();
      const nextIdx = activeSlideIndex + 1;
      setActiveSlideIndex(nextIdx);
      setMaxSlideByMission((prev) => ({
        ...prev,
        [activeMission.id]: Math.max(prev[activeMission.id] ?? 0, nextIdx),
      }));
    } else {
      returnToMap(true);
    }
  }, [activeMission.id, activeMission.slides.length, activeSlideIndex, returnToMap]);

  const handlePrevSlide = useCallback(() => {
    if (activeSlideIndex > 0) {
      soundEngine.playNavTick();
      setActiveSlideIndex((prev) => prev - 1);
    } else {
      returnToMap(false);
    }
  }, [activeSlideIndex, returnToMap]);

  // Unified Presenter Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (activeTransition || quickSwitchOpen || missionPassedSessionRef.current) return;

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
        } else if (viewMode === 'mission' || viewMode === 'crew') {
          returnToMap(false);
        }
        return;
      }

      if (showFullIntel) return;

      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        soundEngine.playNavTick();
        setSimulatorWantedSpike(null);
        setManualWantedStars(Math.min(6, effectiveWantedStars + 1) as WantedLevel);
        return;
      }

      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        soundEngine.playNavTick();
        setSimulatorWantedSpike(null);
        setManualWantedStars(Math.max(0, effectiveWantedStars - 1) as WantedLevel);
        return;
      }

      if (e.key === '0') {
        e.preventDefault();
        soundEngine.playNavTick();
        setSimulatorWantedSpike(null);
        setManualWantedStars(null);
        return;
      }

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        if (viewMode === 'crew') {
          returnToMap(false);
        } else {
          openCrewShowcase();
        }
        return;
      }

      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        openQuickSwitch();
        return;
      }

      if (
        (e.key === 'Tab' || e.key === 'b' || e.key === 'B') &&
        (viewMode === 'mission' || viewMode === 'crew')
      ) {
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
    activeTransition,
    deployMission,
    effectiveWantedStars,
    focusedIndex,
    handleNextSlide,
    handlePrevSlide,
    openCrewShowcase,
    openQuickSwitch,
    quickSwitchOpen,
    returnToMap,
    showFullIntel,
    viewMode,
  ]);

  const isMapActive = viewMode === 'map';
  const isUiHidden = Boolean(activeTransition) && !transitionCommitted;
  const sceneFilterClass =
    missionPassedPhase === 'frame2' || missionPassedPhase === 'fading'
      ? 'mission-passed-scene-frame2 pointer-events-none'
      : missionPassedPhase === 'frame1'
        ? 'mission-passed-scene-frame1 pointer-events-none'
        : '';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      className="relative w-full h-full bg-[#0b0812] text-[#f8f6f2] overflow-hidden"
    >
      {/* LIVE FULL-BLEED SCENE WRAPPER */}
      <div
        className={`relative w-full h-full overflow-hidden origin-center will-change-[filter,transform] ${sceneFilterClass}`}
      >
        <AnimatePresence mode="sync">
          {isMapActive ? (
            <motion.div
              key="leonida-map"
              initial={{ opacity: activeTransition || missionPassedSession ? 1 : 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 w-full h-full"
            >
              <LeonidaMapHub
                focusedIndex={focusedIndex}
                completedMissions={completedMissions}
                wantedStars={effectiveWantedStars}
                hideChrome={isUiHidden}
                initialCenterPct={mapCenterPct}
                onFocusMission={setFocusedIndex}
                onDeployMission={deployMission}
                onCameraChange={handleMapCameraChange}
              />
            </motion.div>
          ) : viewMode === 'crew' ? (
            <motion.div
              key="crew-showcase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.28 }}
              className="absolute inset-0 w-full h-full"
            >
              <CrewRoleShowcase
                isActive={!showFullIntel && !activeTransition && viewMode === 'crew'}
                activeIndex={crewMemberIndex}
                onChangeIndex={setCrewMemberIndex}
              />
            </motion.div>
          ) : (
            <motion.div
              key={`mission-${activeMission.id}`}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{
                opacity: isUiHidden ? 0 : 1,
                scale: isUiHidden ? 0.985 : 1,
              }}
              exit={{ opacity: 0, transition: { duration: 0.14 } }}
              transition={{
                duration: isUiHidden ? 0.22 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`absolute inset-0 w-full h-full overflow-hidden ${
                isUiHidden ? 'pointer-events-none' : ''
              }`}
            >
              {/* Atmospheric Obsidian-Plum Vice City Backdrop */}
              <LoadingScreenBackdrop />

              {/* Full-Bleed Centered Slide Canvas (generous margins clear top/bottom corner pills) */}
              <div className="relative z-20 w-full h-full px-6 sm:px-12 lg:px-16 pt-16 pb-[88px] flex items-center justify-center overflow-y-auto intel-scroll">
                <div className="w-full max-w-[1220px] my-auto">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlideId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full"
                    >
                      <MissionSlides
                        slideId={activeSlideId}
                        onReturnToMap={() => returnToMap(true)}
                        onBackToPS5={onBackToPS5}
                        onTriggerWantedSpike={setSimulatorWantedSpike}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TOP-LEFT CORNER HUD PILL (Slides & Crew only; Map uses floating Mission Rail) */}
        {!isMapActive && (
          <motion.div
            initial={false}
            animate={{
              opacity: isUiHidden ? 0 : 1,
              y: isUiHidden ? -8 : 0,
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed top-4 left-4 sm:left-6 z-30 flex items-center gap-2 ${
              isUiHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <div className="hud-glass-pill p-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => returnToMap(false)}
                title="Back to Leonida Map (Tab / Esc)"
                className="flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 hover:text-white transition cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#ffb458]" />
                <span>Map</span>
              </button>

              <span className="w-px h-3.5 bg-white/15" />

              {viewMode === 'mission' ? (
                <button
                  type="button"
                  onClick={openQuickSwitch}
                  title="Switch Mission or Crew (G)"
                  className="flex items-center gap-2 px-3 py-1 rounded-full hover:bg-white/10 transition cursor-pointer"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: activeMission.accentHex }}
                  />
                  <span className="font-gta font-bold text-sm tracking-wider uppercase text-[#f8f6f2]">
                    {activeMission.number} • {activeMission.title}
                  </span>
                  <span className="text-[11px] text-white/50 tabular-nums">
                    {activeSlideIndex + 1}/{activeMission.slides.length}
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1">
                  <span className="w-2 h-2 rounded-full bg-[#f36a78]" />
                  <span className="font-gta font-bold text-sm tracking-wider uppercase text-[#f8f6f2]">
                    Group 6 • Crew Roster
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* TOP-RIGHT CORNER HUD CLUSTER (Wanted Stars + Utility Pill) */}
        <motion.div
          initial={false}
          animate={{
            opacity: isUiHidden ? 0 : 1,
            y: isUiHidden ? -8 : 0,
          }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed top-4 right-4 sm:right-6 z-30 flex flex-col items-end gap-2 ${
            isUiHidden ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <div className="flex items-start gap-2">
            {/* Clean Utility Pill */}
            <div className="hud-glass-pill p-1 flex items-center gap-0.5">
              {isMapActive && (
                <>
                  <button
                    type="button"
                    onClick={() => openCrewShowcase()}
                    title="Crew & Roles (C)"
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-[#ffb458] hover:text-white transition cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Crew</span>
                  </button>
                  <button
                    type="button"
                    onClick={openQuickSwitch}
                    title="Quick Wheel (G)"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/80 hover:text-white transition cursor-pointer"
                  >
                    <Disc3 className="w-3.5 h-3.5 text-[#c4b5fd]" />
                    <span className="hidden md:inline">Wheel</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playNavTick();
                  setShowFullIntel(true);
                }}
                title="Full Research Intel (I)"
                className="flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 hover:text-white transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#5eead4]" />
                <span className="hidden sm:inline">Intel</span>
              </button>

              <span className="w-px h-3.5 bg-white/12 mx-0.5" />

              <button
                type="button"
                onClick={toggleAmbientMusic}
                title={ambientMusicEnabled ? 'Pause Theme Music' : 'Play Theme Music'}
                className={`p-1.5 rounded-full transition cursor-pointer ${
                  ambientMusicEnabled
                    ? 'text-[#ffb458] bg-white/10'
                    : 'text-white/50 hover:text-white hover:bg-white/10'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title="Toggle All Audio (M)"
                className="p-1.5 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={onToggleFullscreen}
                title="Fullscreen (F)"
                className="p-1.5 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>

              {(isMapActive || viewMode === 'crew') && (
                <button
                  type="button"
                  onClick={onBackToPS5}
                  title="Return to PS5 Home"
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/12 text-xs font-medium text-white/75 hover:text-white transition cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">PS5</span>
                </button>
              )}
            </div>

            {viewMode !== 'crew' && (
              <WantedStarsHUD
                stars={effectiveWantedStars}
                autoStars={autoWantedStars}
                isManualOverride={manualWantedStars !== null}
                isSimulatorSpike={activeSimulatorSpike !== null}
                hideChrome={isUiHidden}
                viewMode={viewMode}
                onSelectStars={(next) => {
                  setSimulatorWantedSpike(null);
                  setManualWantedStars(next);
                }}
              />
            )}
          </div>

          {/* Stacked Mission Passed Toast on Map */}
          <AnimatePresence>
            {isMapActive && justPassedMission && !activeTransition && !missionPassedSession && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="pointer-events-none hud-glass-pill px-4 py-1.5 border-[#ffb458]/50 flex items-center gap-2.5"
              >
                <span className="w-2 h-2 rounded-full bg-[#5eead4]" />
                <span className="font-gta font-bold text-sm tracking-[0.14em] uppercase text-[#ffb458]">
                  Mission Passed
                </span>
                <span className="text-xs text-white/75">{justPassedMission.title}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* BOTTOM-CENTER FLOATING PILL BAR (Mission slides only — Reference 2 inspired) */}
        {viewMode === 'mission' && (
          <motion.div
            initial={false}
            animate={{
              opacity: isUiHidden ? 0 : 1,
              y: isUiHidden ? 10 : 0,
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 ${
              isUiHidden ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <div className="hud-glass-pill p-1.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevSlide}
                className="flex items-center gap-1 px-3.5 py-1.5 rounded-full hover:bg-white/12 text-xs font-medium text-white/85 hover:text-white transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{activeSlideIndex === 0 ? 'Map' : 'Prev'}</span>
              </button>

              {/* Step Pill Dots (locked until reached sequentially) */}
              <div className="hidden sm:flex items-center gap-1.5 px-2">
                {activeMission.slides.map((sId, idx) => {
                  const isCurrent = idx === activeSlideIndex;
                  const maxAllowed = completedMissions.includes(activeMission.id)
                    ? activeMission.slides.length - 1
                    : (maxSlideByMission[activeMission.id] ?? 0);
                  const isSlideUnlocked = idx <= maxAllowed;

                  return (
                    <button
                      key={sId}
                      type="button"
                      disabled={!isSlideUnlocked}
                      onClick={() => {
                        if (!isSlideUnlocked) return;
                        soundEngine.playNavTick();
                        setActiveSlideIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all ${
                        isCurrent
                          ? 'w-6 bg-[#f8f6f2] cursor-pointer'
                          : isSlideUnlocked
                            ? 'w-1.5 bg-white/38 hover:bg-white/75 cursor-pointer'
                            : 'w-1.5 bg-white/12 cursor-not-allowed'
                      }`}
                      title={isSlideUnlocked ? `Slide ${idx + 1}` : `Slide ${idx + 1} (Locked)`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={openQuickSwitch}
                title="Open GTA VI Radial Wheel (G)"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/16 text-xs font-medium text-white/90 transition cursor-pointer"
              >
                <span className="px-1.5 py-[1px] rounded-full bg-white/15 text-[10px] font-bold tracking-wide text-[#ffb458]">
                  G
                </span>
                <span className="hidden sm:inline">Wheel</span>
              </button>

              <button
                type="button"
                onClick={handleNextSlide}
                className="flex items-center gap-1 px-4 sm:px-5 py-1.5 rounded-full bg-[#f8f6f2] hover:bg-[#ffb458] text-[#120d1d] font-gta font-bold text-sm tracking-wider uppercase transition cursor-pointer"
              >
                <span>
                  {activeSlideIndex === activeMission.slides.length - 1
                    ? 'Complete'
                    : 'Next'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </motion.div>
        )}
      </div>

      {/* GTA VI Radial Quick-Switch Wheel [G] */}
      <AnimatePresence>
        {quickSwitchOpen && !activeTransition && !missionPassedSession && (
          <GTA6QuickSwitchHUD
            currentIndex={focusedIndex}
            currentCrewIndex={crewMemberIndex}
            viewMode={viewMode}
            completedMissions={completedMissions}
            onSelectMission={(idx) => deployMission(idx)}
            onSelectCrew={(idx) => openCrewShowcase(idx)}
            onReturnToMap={() => returnToMap(false)}
            onClose={() => setQuickSwitchOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Persistent Full-Viewport GTA 6 Satellite Switch & Dive Director */}
      <GTA6SwitchOverlay
        request={activeTransition}
        onCommitDestination={handleCommitTransitionDestination}
        onFinish={handleFinishTransition}
        onCancelAudio={handleCancelTransitionAudio}
      />

      {/* Cinematic GTA Mission Passed Sequence */}
      <MissionPassedOverlay
        session={missionPassedSession}
        onPhaseChange={setMissionPassedPhase}
        onPrepareMapBehindFade={handlePrepareMapBehindMissionPassed}
        onComplete={handleCompleteMissionPassed}
      />

      {/* Expandable Full Research Report Dossier */}
      <FullIntelDrawer
        open={showFullIntel}
        activeMissionId={activeMission.id}
        onClose={() => setShowFullIntel(false)}
      />
    </motion.div>
  );
}
