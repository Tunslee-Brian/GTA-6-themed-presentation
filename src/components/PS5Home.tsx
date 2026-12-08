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
  Sparkles,
  ShoppingBag,
  Flag,
  Layers,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { mediaUrl } from '../utils/mediaUrl';

interface PS5HomeProps {
  onLaunchGame: () => void;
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
  bgGradient: string;
}

const TILES: GameTile[] = [
  {
    id: 'ps-store',
    title: 'PlayStation Store',
    subtitle: 'Browse digital games, add-ons & seasonal highlights',
    tag: 'SYSTEM',
    bgGradient: 'from-[#0b1b3d] via-[#0d275c] to-[#060d1f]',
  },
  {
    id: 'gta6',
    title: 'Grand Theft Auto VI',
    subtitle: 'Welcome to Leonida — FPT University Presentation Edition',
    tag: 'PS5',
    isHero: true,
    bgGradient: 'from-[#1a0d26] via-[#120b1e] to-[#080a10]',
  },
  {
    id: 'astro',
    title: 'ASTRO BOT',
    subtitle: 'Galactic PlayStation 5 Celebration',
    tag: 'PS5',
    bgGradient: 'from-[#091d3a] via-[#0e2d52] to-[#070d19]',
  },
  {
    id: 'gt7',
    title: 'Gran Turismo 7',
    subtitle: 'The Real Driving Simulator',
    tag: 'PS5',
    bgGradient: 'from-[#1d0e14] via-[#18121f] to-[#080a0f]',
  },
  {
    id: 'fpt-deck',
    title: 'Presentation Slides',
    subtitle: 'Coming Next — Unlocked after GTA VI Intro',
    tag: 'FPTU',
    bgGradient: 'from-[#22120a] via-[#191012] to-[#090a0f]',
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

  // Ambient PS5 floating particles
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

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 2.1 + 0.6,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(Math.random() * 0.35 + 0.1),
      alpha: Math.random() * 0.45 + 0.12,
      warm: Math.random() > 0.45,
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
        ctx.fillStyle = p.warm
          ? `rgba(255, 185, 130, ${p.alpha})`
          : `rgba(255, 130, 210, ${p.alpha * 0.85})`;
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

  // Keyboard navigation (PS5 DualSense / presentation remote friendly)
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
        } else {
          soundEngine.playNavTick();
          setSelectedIndex(1);
          setNotice('Selected Grand Theft Auto VI — Press Enter or Play Game to start');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, onLaunchGame]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * -14;
    const ny = (e.clientY / window.innerHeight - 0.5) * -10;
    setParallax({ x: nx, y: ny });
  };

  const handleTileClick = (idx: number) => {
    if (idx === selectedIndex && TILES[idx].isHero) {
      soundEngine.playLaunchWhoosh();
      onLaunchGame();
      return;
    }
    soundEngine.playNavTick();
    setSelectedIndex(idx);
  };

  const handlePrimaryPlay = () => {
    if (activeTile.isHero) {
      soundEngine.playLaunchWhoosh();
      onLaunchGame();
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
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
      className="relative w-full h-full overflow-hidden bg-[#080a10] text-white"
    >
      {/* Dynamic Background Layer */}
      <AnimatePresence mode="wait">
        {activeTile.isHero ? (
          <motion.div
            key="hero-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="absolute inset-0"
          >
            <motion.img
              src={mediaUrl('media/gta6-ps5-hero.jpg')}
              alt="Grand Theft Auto VI Leonida Sunset"
              animate={{
                x: parallax.x,
                y: parallax.y,
                scale: [1.05, 1.075, 1.05],
              }}
              transition={{
                x: { type: 'spring', stiffness: 70, damping: 24 },
                y: { type: 'spring', stiffness: 70, damping: 24 },
                scale: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="w-full h-full object-cover object-center will-change-transform"
            />
            {/* PS5 signature readability scrims */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#06080f] via-[#06080f]/35 to-black/55" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070911]/88 via-[#070911]/35 to-transparent" />
            <div
              className="absolute inset-0 pointer-events-none opacity-45"
              style={{
                background:
                  'radial-gradient(circle at 78% 35%, rgba(255, 79, 163, 0.16), transparent 52%)',
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key={activeTile.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className={`absolute inset-0 bg-gradient-to-br ${activeTile.bgGradient}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_35%,rgba(255,255,255,0.08),transparent_55%)]" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ambient PS5 particles */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10" />

      {/* Main PS5 UI Foreground */}
      <div className="relative z-20 flex flex-col justify-between w-full h-full px-8 sm:px-14 lg:px-16 pt-7 pb-8">
        {/* TOP SYSTEM BAR */}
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
                  : 'font-normal text-white/45 hover:text-white/75'
              }`}
            >
              Games
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playNavTick();
                setActiveTab('media');
                setNotice('Presentation Media Mode — Select Grand Theft Auto VI to launch');
              }}
              className={`font-display text-lg sm:text-xl tracking-wide transition-colors cursor-pointer ${
                activeTab === 'media'
                  ? 'font-semibold text-white'
                  : 'font-normal text-white/45 hover:text-white/75'
              }`}
            >
              Media
            </button>
          </div>

          {/* Right Status Cluster */}
          <div className="flex items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Fullscreen (F)"
              className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white transition cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => soundEngine.playNavTick()}
              aria-label="Search"
              className="hidden sm:flex p-2 text-white/75 hover:text-white transition cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => soundEngine.playNavTick()}
              aria-label="Settings"
              className="hidden sm:flex p-2 text-white/75 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* PS5 User Profile */}
            <div className="flex items-center gap-2.5 pl-1">
              <div className="relative w-9 h-9 rounded-full bg-gradient-to-tr from-[#f36f21] via-[#ff3b9a] to-[#5d4fff] p-[2px] shadow-lg">
                <div className="w-full h-full rounded-full bg-[#131622] flex items-center justify-center text-xs font-bold tracking-wider text-white">
                  FPT
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22c55e] ring-2 ring-[#0b0d14]" />
              </div>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-semibold text-white/95 flex items-center gap-1">
                  FPT_Leonida
                  <span className="text-[10px] font-bold text-[#facc15]">+</span>
                </span>
                <span className="text-[10px] text-white/50">Online</span>
              </div>
            </div>

            <span className="font-display text-lg sm:text-xl font-light tracking-wider text-white/90 tabular-nums pl-1">
              {clock}
            </span>
          </div>
        </header>

        {/* GAME CAROUSEL ROW (PS5 Top-Upper Band) */}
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
                    opacity: isSelected ? 1 : 0.68,
                  }}
                  whileHover={{ opacity: 1, scale: isSelected ? 1.02 : 0.95 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  className={`relative shrink-0 overflow-hidden cursor-pointer focus:outline-none ${
                    isSelected
                      ? 'w-24 h-24 sm:w-28 sm:h-28 rounded-[20px] ps5-active-ring p-[3px] bg-white/15'
                      : 'w-20 h-20 sm:w-22 sm:h-22 rounded-[16px] border border-white/15 bg-white/5'
                  }`}
                >
                  <div className="relative w-full h-full rounded-[16px] overflow-hidden bg-[#121520] flex items-center justify-center">
                    {tile.id === 'gta6' ? (
                      <img
                        src={mediaUrl('media/gta6-tile.png')}
                        alt="Grand Theft Auto VI"
                        className="w-full h-full object-cover object-center"
                      />
                    ) : tile.id === 'ps-store' ? (
                      <div className="w-full h-full bg-gradient-to-br from-[#0d47a1] to-[#082257] flex items-center justify-center">
                        <ShoppingBag className="w-8 h-8 text-white/90" />
                      </div>
                    ) : tile.id === 'astro' ? (
                      <div className="w-full h-full bg-gradient-to-br from-[#2563eb] via-[#1d4ed8] to-[#0f172a] flex flex-col items-center justify-center gap-1">
                        <Sparkles className="w-7 h-7 text-cyan-200" />
                        <span className="text-[9px] font-bold tracking-widest text-white/85">
                          ASTRO
                        </span>
                      </div>
                    ) : tile.id === 'gt7' ? (
                      <div className="w-full h-full bg-gradient-to-br from-[#991b1b] via-[#1e293b] to-[#0f172a] flex flex-col items-center justify-center gap-1">
                        <Flag className="w-7 h-7 text-rose-200" />
                        <span className="text-[9px] font-bold tracking-widest text-white/85">
                          GT7
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#f36f21]/30 via-[#1f1624] to-[#0f111a] flex flex-col items-center justify-center gap-1">
                        <Layers className="w-7 h-7 text-[#f36f21]" />
                        <span className="text-[9px] font-bold tracking-wider text-white/80">
                          SLIDES
                        </span>
                      </div>
                    )}
                  </div>
                </motion.button>
              );
            })}

            {/* Active game title pill next to selected tile (classic PS5 cue) */}
            <motion.div
              key={activeTile.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className="hidden lg:flex flex-col pl-3"
            >
              <span className="text-sm font-medium text-white/95 tracking-wide">
                {activeTile.title}
              </span>
              <span className="text-xs text-white/50">{activeTile.tag} • Installed</span>
            </motion.div>
          </div>
        </div>

        {/* Toast Notification if user clicks non-hero item */}
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="self-start mb-4 px-4 py-2 rounded-xl bg-black/65 backdrop-blur-xl border border-white/15 text-xs text-white/90 shadow-lg"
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
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <span className="px-2.5 py-0.5 rounded-[5px] bg-white text-[#0b0d14] text-[11px] font-extrabold tracking-wider uppercase shadow-sm">
                {activeTile.tag}
              </span>
              {activeTile.isHero && (
                <span className="px-2.5 py-0.5 rounded-[5px] bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-semibold tracking-[0.16em] text-white/85 uppercase">
                  FPT University Edition
                </span>
              )}
            </div>

            {activeTile.isHero ? (
              <div className="mb-4">
                <div className="flex items-end gap-4">
                  <img
                    src={mediaUrl('media/gta6-logo.png')}
                    alt="Grand Theft Auto VI"
                    className="w-40 sm:w-48 lg:w-56 h-auto drop-shadow-[0_8px_24px_rgba(0,0,0,0.65)] select-none"
                  />
                  <span className="font-display text-xl sm:text-2xl font-light tracking-[0.22em] text-white/80 uppercase pb-1.5">
                    Leonida
                  </span>
                </div>
              </div>
            ) : (
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white mb-3">
                {activeTile.title}
              </h1>
            )}

            <p className="text-sm sm:text-[15px] text-white/70 mb-7 max-w-md leading-relaxed">
              {activeTile.subtitle}
            </p>

            {/* Primary Action Row */}
            <div className="flex items-center gap-3.5">
              <motion.button
                type="button"
                onClick={handlePrimaryPlay}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="group relative overflow-hidden flex items-center gap-3 px-9 sm:px-11 py-3.5 rounded-full bg-white text-[#090b10] font-display font-bold text-base sm:text-lg tracking-wide shadow-[0_0_32px_rgba(255,255,255,0.28)] hover:shadow-[0_0_44px_rgba(255,140,200,0.5)] transition-shadow cursor-pointer"
              >
                <span className="relative z-10 flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border-[1.75px] border-[#090b10]/70 text-[11px] font-extrabold">
                    ✕
                  </span>
                  {activeTile.isHero ? 'Play Game' : 'Select GTA VI'}
                </span>
                {/* Subtle PS5 shimmer sweep */}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-black/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playNavTick();
                  setNotice('Controls: Click Play Game or press Enter to launch GTA VI Intro');
                }}
                aria-label="More options"
                className="w-12 h-12 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          </motion.div>

          {/* Lower Right: PS5 Trophy / Activity Card + DualSense Prompt */}
          <div className="flex flex-col items-start md:items-end gap-4">
            {activeTile.isHero && (
              <div className="w-full sm:w-80 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/12 p-4 shadow-2xl">
                <div className="flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-white/70 uppercase">
                    <Trophy className="w-4 h-4 text-[#facc15]" />
                    <span>Trophies</span>
                  </div>
                  <span className="text-xs font-semibold text-white/90">48 / 48</span>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs text-white/50">Progress</div>
                    <div className="font-display text-2xl font-semibold text-white">100%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-white/50">Presentation</div>
                    <div className="text-xs font-semibold text-[#ff8a3d]">
                      FPT University Ready
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* DualSense Hint Bar */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-white/55">
              <span className="flex items-center gap-1.5">
                <Gamepad2 className="w-3.5 h-3.5 text-white/70" />
                <span>← / → Browse</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] text-white/80">
                  Enter
                </kbd>
                <span>Launch</span>
              </span>
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-[10px] text-white/80">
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
