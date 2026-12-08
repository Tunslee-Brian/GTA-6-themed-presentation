import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { mediaUrl } from '../utils/mediaUrl';

interface PS5LaunchTransitionProps {
  onComplete: () => void;
}

export function PS5LaunchTransition({ onComplete }: PS5LaunchTransitionProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 1150);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      className="relative w-full h-full overflow-hidden bg-black flex items-center justify-center"
    >
      {/* Zooming key-art splash card */}
      <motion.img
        src={mediaUrl('media/gta6-ps5-hero.jpg')}
        alt="Launching Grand Theft Auto VI"
        initial={{ scale: 1.06, opacity: 0.85, filter: 'brightness(0.8)' }}
        animate={{ scale: 1.16, opacity: 0.28, filter: 'brightness(0.45) blur(4px)' }}
        transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Sweeping PS5 optical sheen */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-white/12 to-transparent animate-sheen" />
      </div>

      {/* Centered Splash Emblem */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.92, 1, 1.02, 1.05] }}
        transition={{ duration: 1.15, times: [0, 0.25, 0.78, 1], ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <img
          src={mediaUrl('media/gta6-logo.png')}
          alt="Grand Theft Auto VI"
          className="w-52 sm:w-64 h-auto drop-shadow-[0_12px_32px_rgba(0,0,0,0.75)] select-none"
        />
      </motion.div>
    </motion.div>
  );
}
