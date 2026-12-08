import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Maximize2,
  MoreHorizontal,
  Gamepad2,
  Users,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { mediaUrl } from '../utils/mediaUrl';

interface PS5HomeProps {
  onLaunchGame: () => void;
  onDirectLaunchPresentation: () => void;
  onDirectLaunchCrew: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

interface GameTile {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  isHero?: boolean;
  isDirectPresentation?: boolean;
  isCrewShowcase?: boolean;
  bgGradient: string;
}

const TILES: GameTile[] = [
  {
    id: 'ps-store',
    title: 'PlayStation Store',
    subtitle: 'Browse digital games, add-ons & seasonal highlights',
    tag: 'SYSTEM',
    bgGradient: 'from-[#09152f] via-[#0c214a] to-[#060912]',
  },
  {
    id: 'gta6',
    title: 'Grand Theft Auto VI',
    subtitle: 'Welcome to Leonida — FPT University Presentation Edition',
    tag: 'PS5',
    isHero: true,
    bgGradient: 'from-[#1a0d1e] via-[#100b16] to-[#08090d]',
  },
  {
    id: 'astro',
    title: 'ASTRO BOT',
    subtitle: 'Galactic PlayStation 5 Celebration',
    tag: 'PS5',
    bgGradient: 'from-[#091830] via-[#0d2444] to-[#070b14]',
  },
  {
    id: 'gt7',
    title: 'Gran Turismo 7',
    subtitle: 'The Real Driving Simulator',
    tag: 'PS5',
    bgGradient: 'from-[#190c10] via-[#13141c] to-[#08090d]',
  },
  {
    id: 'fpt-deck',
    title: 'Presentation Slides',
    subtitle: 'Direct Launch — Enter Leonida AI Ethics Research Hub',
    tag: 'FPTU',
    isDirectPresentation: true,
    bgGradient: 'from-[#18120c] via-[#121013] to-[#090a0d]',
  },
  {
    id: 'crew-roles',
    title: 'Crew & Roles',
    subtitle: 'Group 6 Roster — Meet Each Member & Their Project Contributions',
    tag: 'CREW',
    isCrewShowcase: true,
    bgGradient: 'from-[#1b101b] via-[#120e17] to-[#08090d]',
  },
];

function useSystemClock() {
  const [time, setTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
  );
  useEffect(() => {
    const id = setInterval(() => {
      setTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      );
    }, 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export function PS5Home({
  onLaunchGame,
  onDirectLaunchPresentation,
  onDirectLaunchCrew,
  muted,
  onToggleMute,
  onToggleFullscreen,
}: PS5HomeProps) {
  const [selectedIndex, setSelectedIndex] = useState(1); // GTA VI focused by default
  const [activeTab, setActiveTab] = useState<'games' | 'media'>('games');
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [notice, setNotice] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clock = useSystemClock();

  const activeTile = TILES[selectedIndex];

  // Subtle PS5 ambient dust motes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 32 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.7 + 0.5,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -(Math.random() * 0.25 + 0.08),
      alpha: Math.random() * 0.32 + 0.08,
    }));

    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = window.innerHeight + 10;
          p.x = Math.random() * window.innerWidth;
        }
        if (p.x < -10) p.x = window.innerWidth + 10;
        if (p.x > window.innerWidth + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 225, ${p.alpha})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        soundEngine.playNavTick();
        setSelectedIndex((prev) => Math.min(prev + 1, TILES.length - 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        soundEngine.playNavTick();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (TILES[selectedIndex].isHero) {
          soundEngine.playLaunchWhoosh();
          onLaunchGame();
        } else if (TILES[selectedIndex].isDirectPresentation) {
          soundEngine.playLaunchWhoosh();
          onDirectLaunchPresentation();
        } else if (TILES[selectedIndex].isCrewShowcase) {
          soundEngine.playLaunchWhoosh();
          onDirectLaunchCrew();
        } else {
          soundEngine.playNavTick();
          setSelectedIndex(1);
          setNotice('Selected Grand Theft Auto VI — Press Enter or Play Game to start');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, onLaunchGame, onDirectLaunchPresentation, onDirectLaunchCrew]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * -12;
    const ny = (e.clientY / window.innerHeight - 0.5) * -8;
    setParallax({ x: nx, y: ny });
  };

  const handleTileClick = (idx: number) => {
    if (idx === selectedIndex && TILES[idx].isHero) {
      soundEngine.playLaunchWhoosh();
      onLaunchGame();
      return;
    }
    if (idx === selectedIndex && TILES[idx].isDirectPresentation) {
      soundEngine.playLaunchWhoosh();
      onDirectLaunchPresentation();
      return;
    }
    if (idx === selectedIndex && TILES[idx].isCrewShowcase) {
      soundEngine.playLaunchWhoosh();
      onDirectLaunchCrew();
      return;
    }
    soundEngine.playNavTick();
    setSelectedIndex(idx);
  };

  const handlePrimaryPlay = () => {
    if (activeTile.isHero) {
      soundEngine.playLaunchWhoosh();
      onLaunchGame();
    } else if (activeTile.isDirectPresentation) {
      soundEngine.playLaunchWhoosh();
      onDirectLaunchPresentation();
    } else if (activeTile.isCrewShowcase) {
      soundEngine.playLaunchWhoosh();
      onDirectLaunchCrew();
    } else {
      soundEngine.playNavTick();
      setSelectedIndex(1);
      setNotice('Switched to Grand Theft Auto VI — Ready to Launch');
    }
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } }}
      className="relative w-full h-full overflow-hidden bg-[#08090c] text-white"
    >
      {/* Dynamic Background Layer */}
      <AnimatePresence mode="wait">
        {activeTile.isHero ? (
          <motion.div
            key="hero-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
          >
            <motion.img
              src={mediaUrl('media/gta6-ps5-hero.jpg')}
              alt="Grand Theft Auto VI Leonida Sunset"
              animate={{
                x: parallax.x,
                y: parallax.y,
                scale: [1.04, 1.065, 1.04],
              }}
              transition={{
                x: { type: 'spring', stiffness: 70, damping: 24 },
                y: { type: 'spring', stiffness: 70, damping: 24 },
                scale: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="w-full h-full object-cover object-center will-change-transform"
            />
            {/* Clean PS5 legibility scrims */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#08090c] via-[#08090c]/30 to-black/55" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08090c]/88 via-[#08090c]/35 to-transparent" />
          </motion.div>
        ) : (
          <motion.div
            key={activeTile.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className={`absolute inset-0 bg-gradient-to-br ${activeTile.bgGradient}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_32%,rgba(255,255,255,0.06),transparent_55%)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ambient PS5 particles */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

      {/* Main PS5 UI Foreground */}
      <div className="relative z-20 flex flex-col justify-between w-full h-full px-8 sm:px-14 lg:px-16 pt-7 pb-8">
        {/* TOP SYSTEM BAR (Clean borderless PlayStation 5 header) */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => {
                soundEngine.playNavTick();
                setActiveTab('games');
              }}
              className={`font-display text-lg sm:text-xl tracking-wide transition-colors cursor-pointer ${
                activeTab === 'games'
                  ? 'font-semibold text-white'
                  : 'font-normal text-white/45 hover:text-white/80'
              }`}
            >
              Games
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playNavTick();
                setActiveTab('media');
                setNotice('Select Grand Theft Auto VI to launch full sequence, or Presentation Slides to jump straight to the deck');
              }}
              className={`font-display text-lg sm:text-xl tracking-wide transition-colors cursor-pointer ${
                activeTab === 'media'
                  ? 'font-semibold text-white'
                  : 'font-normal text-white/45 hover:text-white/80'
              }`}
            >
              Media
            </button>
          </div>

          {/* Right Status Cluster — clean icons without cluttered pill borders */}
          <div className="flex items-center gap-5 sm:gap-6">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              className="p-1.5 text-white/75 hover:text-white transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Fullscreen (F)"
              className="p-1.5 text-white/75 hover:text-white transition cursor-pointer"
            >
              <Maximize2 className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => soundEngine.playNavTick()}
              aria-label="Search"
              className="hidden sm:flex p-1.5 text-white/70 hover:text-white transition cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => soundEngine.playNavTick()}
              aria-label="Settings"
              className="hidden sm:flex p-1.5 text-white/70 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* PS5 User Profile */}
            <div className="flex items-center gap-2.5 pl-1">
              <div className="relative w-8 h-8 rounded-full bg-[#181c26] ring-1 ring-white/30 flex items-center justify-center text-[11px] font-bold tracking-wider text-white">
                FPT
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] ring-2 ring-[#08090c]" />
              </div>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-medium text-white/95">FPT_Leonida</span>
                <span className="text-[10px] text-white/50">Online</span>
              </div>
            </div>

            <span className="font-display text-lg sm:text-xl font-light tracking-wider text-white/90 tabular-nums pl-1">
              {clock}
            </span>
          </div>
        </header>

        {/* GAME CAROUSEL ROW */}
        <div className="mt-5 sm:mt-6 mb-auto">
          <div className="flex items-center gap-3.5 sm:gap-4">
            {TILES.map((tile, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <motion.button
                  key={tile.id}
                  type="button"
                  onClick={() => handleTileClick(idx)}
                  animate={{
                    scale: isSelected ? 1 : 0.9,
                    opacity: isSelected ? 1 : 0.65,
                  }}
                  whileHover={{ opacity: 1, scale: isSelected ? 1.02 : 0.95 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  className={`relative shrink-0 overflow-hidden cursor-pointer focus:outline-none ${
                    isSelected
                      ? 'w-24 h-24 sm:w-28 sm:h-28 rounded-[18px] ps5-active-ring p-[2.5px] bg-white/15'
                      : 'w-20 h-20 sm:w-22 sm:h-22 rounded-[14px] border border-white/12 bg-white/5'
                  }`}
                >
                  <div className="relative w-full h-full rounded-[15px] overflow-hidden bg-[#101218] flex items-center justify-center">
                    {tile.id === 'gta6' ? (
                      <img
                        src={mediaUrl('media/gta6-tile.png')}
                        alt="Grand Theft Auto VI"
                        className="w-full h-full object-cover object-center"
                      />
                    ) : tile.id === 'ps-store' ? (
                      <div className="w-full h-full bg-[#0a2a66] flex flex-col items-center justify-center p-2">
                        <div className="w-8 h-6 rounded-t-sm border-2 border-white/90 border-b-0 flex items-end justify-center pb-0.5">
                          <span className="text-[8px] font-extrabold tracking-tighter text-white">PS</span>
                        </div>
                        <div className="w-10 h-5 bg-white/95 rounded-b-[3px] flex items-center justify-center">
                          <span className="text-[7px] font-black tracking-wider text-[#0a2a66]">STORE</span>
                        </div>
                      </div>
                    ) : tile.id === 'astro' ? (
                      <div className="w-full h-full bg-gradient-to-b from-[#1e5ad7] to-[#0f2966] flex flex-col items-center justify-between p-2.5 text-center">
                        <div className="w-full flex justify-between items-center text-[7px] font-bold tracking-widest text-white/70">
                          <span>PS5</span>
                          <span>TEAM ASOBI</span>
                        </div>
                        <div className="font-display font-black text-sm leading-none tracking-tight text-white">
                          ASTRO
                          <span className="block text-[9px] font-semibold tracking-[0.26em] text-cyan-200 mt-0.5">
                            BOT
                          </span>
                        </div>
                        <div className="w-6 h-0.5 bg-white/60" />
                      </div>
                    ) : tile.id === 'gt7' ? (
                      <div className="w-full h-full bg-[#121318] relative flex flex-col items-center justify-center overflow-hidden">
                        <div className="absolute inset-x-0 top-0 h-1.5 bg-[#dc2626]" />
                        <div className="font-gta font-extrabold text-2xl tracking-wider text-white leading-none">
                          GT7
                        </div>
                        <div className="text-[7px] font-semibold tracking-[0.22em] text-white/55 uppercase mt-1">
                          GRAN TURISMO
                        </div>
                        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20" />
                      </div>
                    ) : tile.id === 'fpt-deck' ? (
                      <div className="w-full h-full bg-[#0e0f12] relative flex flex-col items-start justify-between p-2.5 border border-white/10">
                        <div className="w-full flex items-center justify-between">
                          <span className="px-1 py-0.5 bg-[#f5b82e] text-[#090a0d] text-[7px] font-extrabold tracking-wider uppercase">
                            FPTU
                          </span>
                          <span className="text-[7px] font-mono-tech text-white/50">n=40</span>
                        </div>
                        <div className="text-left">
                          <div className="font-gta font-extrabold text-sm leading-none tracking-wide text-white uppercase">
                            AI ETHICS
                          </div>
                          <div className="text-[7px] font-medium tracking-[0.14em] text-[#ff6b4a] uppercase mt-0.5">
                            DIRECT DECK
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full bg-[#100d15] relative flex flex-col items-start justify-between p-2.5 border border-white/10 overflow-hidden">
                        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ff8a3d] via-[#ff4fa3] to-[#38bdf8]" />
                        <div className="w-full flex items-center justify-between pt-0.5">
                          <span className="px-1 py-0.5 bg-[#ff4fa3] text-[#090a0d] text-[7px] font-extrabold tracking-wider uppercase">
                            CREW
                          </span>
                          <span className="text-[7px] font-mono-tech text-white/55">04</span>
                        </div>
                        <div className="text-left">
                          <div className="font-gta font-extrabold text-sm leading-none tracking-wide text-white uppercase">
                            GROUP 6
                          </div>
                          <div className="text-[7px] font-medium tracking-[0.14em] text-[#f5b82e] uppercase mt-0.5">
                            TEAM ROLES
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}

            {/* Active game title cue next to selected tile */}
            <motion.div
              key={activeTile.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="hidden lg:flex flex-col pl-3"
            >
              <span className="text-sm font-medium text-white/95 tracking-wide">
                {activeTile.title}
              </span>
              <span className="text-xs text-white/50">{activeTile.tag} • Installed</span>
            </motion.div>
          </div>
        </div>

        {/* Minimal System Toast */}
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="self-start mb-4 px-4 py-2 bg-[#111317]/95 border-l-2 border-white text-xs text-white/90 shadow-lg"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>

        {/* HERO LOWER CONTENT AREA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-2">
          {/* Lower Left: Game Branding + Play CTA */}
          <motion.div
            key={`hero-info-${activeTile.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <span className="px-2 py-0.5 rounded-[3px] bg-white text-[#0b0d14] text-[10px] font-extrabold tracking-wider uppercase">
                {activeTile.tag}
              </span>
              {activeTile.isHero && (
                <span className="text-[11px] font-semibold tracking-[0.2em] text-white/75 uppercase">
                  FPT University Edition
                </span>
              )}
            </div>

            {activeTile.isHero ? (
              <div className="mb-4 flex items-end gap-4">
                <img
                  src={mediaUrl('media/gta6-logo.png')}
                  alt="Grand Theft Auto VI"
                  className="w-40 sm:w-48 lg:w-52 h-auto drop-shadow-[0_8px_24px_rgba(0,0,0,0.65)] select-none"
                />
                <span className="font-display text-xl sm:text-2xl font-light tracking-[0.24em] text-white/80 uppercase pb-1.5">
                  Leonida
                </span>
              </div>
            ) : (
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mb-3">
                {activeTile.title}
              </h1>
            )}

            <p className="text-sm sm:text-[15px] text-white/72 mb-7 max-w-md leading-relaxed">
              {activeTile.subtitle}
            </p>

            {/* Primary Action Row */}
            <div className="flex items-center gap-3.5">
              <motion.button
                type="button"
                onClick={handlePrimaryPlay}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group relative overflow-hidden flex items-center gap-3 px-9 sm:px-11 py-3 rounded-full bg-white text-[#090b10] font-display font-bold text-base sm:text-lg tracking-wide shadow-[0_10px_28px_rgba(0,0,0,0.5)] cursor-pointer"
              >
                <span className="relative z-10 flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border-[1.75px] border-[#090b10]/70 text-[11px] font-extrabold">
                    ✕
                  </span>
                  {activeTile.isHero
                    ? 'Play Game'
                    : activeTile.isDirectPresentation
                      ? 'Open Presentation'
                      : activeTile.isCrewShowcase
                        ? 'View Crew Roles'
                        : 'Select GTA VI'}
                </span>
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </motion.button>

              {activeTile.isHero && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLaunchWhoosh();
                      onDirectLaunchPresentation();
                    }}
                    className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-display font-semibold tracking-wide text-white transition cursor-pointer"
                  >
                    Skip to Slides
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playLaunchWhoosh();
                      onDirectLaunchCrew();
                    }}
                    className="flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-xs sm:text-sm font-display font-semibold tracking-wide text-white transition cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#f5b82e]" />
                    <span>Crew Roles</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playNavTick();
                  setNotice('Controls: Play Game launches full Intro -> Cast Loading -> Map Hub');
                }}
                aria-label="More options"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </motion.div>

          {/* Lower Right: Clean unboxed PS5 Trophy Strip + DualSense Prompt */}
          <div className="flex flex-col items-start md:items-end gap-5">
            {activeTile.isHero && (
              <div className="flex items-center gap-6 border-t border-white/15 pt-3.5 text-right">
                <div>
                  <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium tracking-wider text-white/55 uppercase">
                    <Trophy className="w-3.5 h-3.5 text-[#f5b82e]" />
                    <span>Trophies</span>
                  </div>
                  <div className="font-display text-2xl font-light text-white tabular-nums mt-0.5">
                    48 / 48
                  </div>
                </div>
                <div className="w-px h-9 bg-white/15" />
                <div>
                  <div className="text-[11px] font-medium tracking-wider text-white/55 uppercase">
                    Progress
                  </div>
                  <div className="font-display text-2xl font-light text-white tabular-nums mt-0.5">
                    100%
                  </div>
                </div>
              </div>
            )}

            {/* DualSense Hint Bar */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-white/50">
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-white/65" />
                <span>← / → Browse</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded-[3px] bg-white/10 text-[10px] text-white/80 font-mono-tech">
                  Enter
                </kbd>
                <span>Launch</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded-[3px] bg-white/10 text-[10px] text-white/80 font-mono-tech">
                  F
                </kbd>
                <span>Fullscreen</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
