import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { PS5Home } from './components/PS5Home';
import { PS5LaunchTransition } from './components/PS5LaunchTransition';
import { GTAIntroStage } from './components/GTAIntroStage';
import { GTALoadingStage } from './components/GTALoadingStage';
import { PresentationStage } from './components/presentation/PresentationStage';
import { soundEngine } from './utils/soundEngine';
import { loadingAudio } from './utils/loadingAudio';

type AppStage = 'ps5-home' | 'ps5-launching' | 'gta-intro' | 'gta-loading' | 'presentation';

export function App() {
  const [stage, setStage] = useState<AppStage>('ps5-home');
  const [muted, setMuted] = useState(false);
  const [loadingAudioBlocked, setLoadingAudioBlocked] = useState(false);
  const mutedRef = useRef(muted);

  // Preload loading theme early so playback starts instantaneously on stage entry
  useEffect(() => {
    loadingAudio.preload();
  }, []);

  // Manage loading theme lifecycle & smooth ducking across gta-loading -> presentation
  useEffect(() => {
    if (stage === 'gta-loading') {
      loadingAudio.start(mutedRef.current, setLoadingAudioBlocked, 0.85);
    } else if (stage === 'presentation') {
      loadingAudio.start(mutedRef.current, setLoadingAudioBlocked, 0.18);
    } else {
      loadingAudio.stop();
    }
  }, [stage]);

  // Clean up audio on app unmount
  useEffect(() => {
    return () => {
      loadingAudio.stop();
    };
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    soundEngine.setMuted(next);
    loadingAudio.setMuted(next);
    if (!next) {
      soundEngine.unlock();
      loadingAudio.unlock();
    }
  }, [muted]);

  const handleLaunchGame = useCallback(() => {
    soundEngine.unlock();
    loadingAudio.unlock();
    setStage('ps5-launching');
  }, []);

  const handleDirectLaunchPresentation = useCallback(() => {
    soundEngine.unlock();
    loadingAudio.unlock();
    setStage('presentation');
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  }, []);

  // Global presentation shortcuts: F (Fullscreen), M (Mute), Esc (Return to PS5 Home)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if (
        e.key === 'Escape' &&
        stage !== 'ps5-home' &&
        stage !== 'presentation' &&
        !document.fullscreenElement
      ) {
        e.preventDefault();
        soundEngine.playNavTick();
        setStage('ps5-home');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, toggleFullscreen, toggleMute]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090b10]">
      <AnimatePresence mode="wait">
        {stage === 'ps5-home' && (
          <PS5Home
            key="ps5-home"
            muted={muted}
            onToggleMute={toggleMute}
            onToggleFullscreen={toggleFullscreen}
            onLaunchGame={handleLaunchGame}
            onDirectLaunchPresentation={handleDirectLaunchPresentation}
          />
        )}

        {stage === 'ps5-launching' && (
          <PS5LaunchTransition
            key="ps5-launching"
            onComplete={() => setStage('gta-intro')}
          />
        )}

        {stage === 'gta-intro' && (
          <GTAIntroStage
            key="gta-intro"
            muted={muted}
            onToggleMute={toggleMute}
            onToggleFullscreen={toggleFullscreen}
            onBackToPS5={() => {
              soundEngine.playNavTick();
              setStage('ps5-home');
            }}
            onCompleteIntro={() => setStage('gta-loading')}
          />
        )}

        {stage === 'gta-loading' && (
          <GTALoadingStage
            key="gta-loading"
            muted={muted}
            audioBlocked={loadingAudioBlocked}
            onToggleMute={toggleMute}
            onToggleFullscreen={toggleFullscreen}
            onBackToPS5={() => {
              soundEngine.playNavTick();
              setStage('ps5-home');
            }}
            onCompleteLoading={() => setStage('presentation')}
          />
        )}

        {stage === 'presentation' && (
          <PresentationStage
            key="presentation"
            muted={muted}
            onToggleMute={toggleMute}
            onToggleFullscreen={toggleFullscreen}
            onBackToPS5={() => {
              soundEngine.playNavTick();
              setStage('ps5-home');
            }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default App;
