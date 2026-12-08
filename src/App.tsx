import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { PS5Home } from './components/PS5Home';
import { PS5LaunchTransition } from './components/PS5LaunchTransition';
import { GTAIntroStage } from './components/GTAIntroStage';
import { GTALoadingStage } from './components/GTALoadingStage';
import { soundEngine } from './utils/soundEngine';

type AppStage = 'ps5-home' | 'ps5-launching' | 'gta-intro' | 'gta-loading';

export function App() {
  const [stage, setStage] = useState<AppStage>('ps5-home');
  const [muted, setMuted] = useState(false);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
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
      } else if (e.key === 'Escape' && stage !== 'ps5-home' && !document.fullscreenElement) {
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
            onLaunchGame={() => setStage('ps5-launching')}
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
