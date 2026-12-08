import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, CornerDownLeft, Crosshair, Maximize, Minus, Plus } from 'lucide-react';
import { MISSIONS, RESEARCH_META, type MissionConfig } from '../../data/presentationData';
import { soundEngine } from '../../utils/soundEngine';
import { mediaUrl } from '../../utils/mediaUrl';

interface LeonidaMapHubProps {
  focusedIndex: number;
  completedMissions: string[];
  deployingMission: MissionConfig | null;
  justPassedMission: MissionConfig | null;
  onFocusMission: (index: number) => void;
  onDeployMission: (index: number) => void;
}

const MAP_IMG_W = 3328;
const MAP_IMG_H = 4608;
const BASE_W = 1000;
const BASE_H = (BASE_W * MAP_IMG_H) / MAP_IMG_W; // ~1384.615

function pctToWorld(xPct: number, yPct: number): { x: number; y: number } {
  return {
    x: (xPct / 100) * BASE_W,
    y: (yPct / 100) * BASE_H,
  };
}

function buildPathFromPcts(pts: [number, number][]): string {
  return pts
    .map(([xp, yp], idx) => {
      const { x, y } = pctToWorld(xp, yp);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

/**
 * Road- & causeway-aligned GPS paths traced along real highways of the crawled Leonida map.
 */
const GPS_LEGS: string[] = [
  // 01 Vice Beach (90.5, 44.8) -> North Causeway -> Downtown Vice (70.0, 51.5)
  buildPathFromPcts([
    [90.5, 44.8],
    [88.2, 44.3],
    [77.2, 44.3],
    [74.5, 44.8],
    [72.2, 48.0],
    [70.0, 51.5],
  ]),
  // 02 Downtown Vice (70.0, 51.5) -> Vice Interstate South -> Southside / Neon District (57.0, 72.2)
  buildPathFromPcts([
    [70.0, 51.5],
    [70.1, 56.5],
    [68.5, 62.5],
    [64.5, 67.5],
    [60.2, 70.4],
    [57.0, 72.2],
  ]),
  // 03 Southside (57.0, 72.2) -> Grassrivers Corridor -> Leonida Bay Coast (36.2, 71.2)
  buildPathFromPcts([
    [57.0, 72.2],
    [54.5, 69.8],
    [49.8, 66.8],
    [44.8, 64.0],
    [40.8, 67.5],
    [36.2, 71.2],
  ]),
  // 04 Leonida Bay Coast (36.2, 71.2) -> East-West Expressway -> Starfish Island Bridge (82.8, 53.0)
  buildPathFromPcts([
    [36.2, 71.2],
    [40.8, 67.5],
    [44.8, 64.0],
    [44.5, 52.8],
    [60.5, 51.5],
    [74.8, 51.4],
    [78.2, 51.8],
    [82.8, 53.0],
  ]),
];

interface PlaceLabel {
  name: string;
  xPct: number;
  yPct: number;
  tier: 'region' | 'district' | 'water';
  minScale?: number;
}

const LEONIDA_LABELS: PlaceLabel[] = [
  { name: 'MOUNT KALAGA', xPct: 50.0, yPct: 19.5, tier: 'region' },
  { name: 'PORT GELLHORN', xPct: 27.6, yPct: 34.1, tier: 'region' },
  { name: 'LAKE LEONIDA', xPct: 62.5, yPct: 29.1, tier: 'water' },
  { name: 'AMBROSIA', xPct: 55.6, yPct: 34.0, tier: 'district', minScale: 1.05 },
  { name: 'VCIA AIRPORT', xPct: 54.0, yPct: 58.6, tier: 'district' },
  { name: 'VICE CITY', xPct: 72.2, yPct: 47.0, tier: 'region' },
  { name: 'VICE BEACH', xPct: 90.0, yPct: 51.0, tier: 'region' },
  { name: 'STARFISH ISLAND', xPct: 82.8, yPct: 55.8, tier: 'district', minScale: 1.1 },
  { name: 'GRASSRIVERS', xPct: 48.2, yPct: 67.8, tier: 'water' },
  { name: 'LEONIDA BAY', xPct: 32.0, yPct: 82.0, tier: 'water' },
  { name: 'KEY LENTO', xPct: 58.2, yPct: 88.9, tier: 'region' },
  { name: 'MILE ZERO', xPct: 24.3, yPct: 91.2, tier: 'district' },
];

interface CameraState {
  scale: number;
  tx: number;
  ty: number;
}

/**
 * Authentic Rockstar Pause Menu + Crawled High-Resolution Leonida Interactive Map.
 */
export function LeonidaMapHub({
  focusedIndex,
  completedMissions,
  deployingMission,
  justPassedMission,
  onFocusMission,
  onDeployMission,
}: LeonidaMapHubProps) {
  const focusedMission = MISSIONS[focusedIndex];
  const isDeploying = Boolean(deployingMission);

  const paneRef = useRef<HTMLDivElement | null>(null);
  const [paneSize, setPaneSize] = useState({ width: 1080, height: 760 });
  const [camera, setCamera] = useState<CameraState>({ scale: 1.0, tx: 0, ty: 0 });
  const cameraRef = useRef<CameraState>({ scale: 1.0, tx: 0, ty: 0 });

  const commitCamera = useCallback((next: CameraState) => {
    cameraRef.current = next;
    setCamera(next);
  }, []);

  const animRafRef = useRef<number | null>(null);
  const initializedRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    moved: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const metrics = useMemo(() => {
    const w = Math.max(320, paneSize.width);
    const h = Math.max(240, paneSize.height);
    const fullScale = Math.min((w - 28) / BASE_W, (h - 28) / BASE_H);
    const metroScale = Math.max(fullScale * 1.72, (w * 0.94) / BASE_W);
    const minScale = fullScale * 0.88;
    const maxScale = Math.max(metroScale * 2.4, fullScale * 4.5);
    return { w, h, fullScale, metroScale, minScale, maxScale };
  }, [paneSize.height, paneSize.width]);

  const clampCamera = useCallback(
    (next: CameraState): CameraState => {
      const scale = Math.max(metrics.minScale, Math.min(metrics.maxScale, next.scale));
      const mapW = BASE_W * scale;
      const mapH = BASE_H * scale;

      let tx = next.tx;
      let ty = next.ty;

      if (mapW <= metrics.w) {
        tx = (metrics.w - mapW) / 2;
      } else {
        tx = Math.min(0, Math.max(metrics.w - mapW, tx));
      }

      if (mapH <= metrics.h) {
        ty = (metrics.h - mapH) / 2;
      } else {
        ty = Math.min(0, Math.max(metrics.h - mapH, ty));
      }

      return { scale, tx, ty };
    },
    [metrics],
  );

  const centerOnPct = useCallback(
    (xPct: number, yPct: number, scale: number): CameraState => {
      const world = pctToWorld(xPct, yPct);
      return clampCamera({
        scale,
        tx: metrics.w / 2 - world.x * scale,
        ty: metrics.h / 2 - world.y * scale,
      });
    },
    [clampCamera, metrics.h, metrics.w],
  );

  const animateCameraTo = useCallback(
    (target: CameraState, durationMs = 420) => {
      if (animRafRef.current !== null) {
        cancelAnimationFrame(animRafRef.current);
      }
      const clampedTarget = clampCamera(target);
      const from = cameraRef.current;
      const start = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const ease = 1 - Math.pow(1 - t, 3);
        const next = {
          scale: from.scale + (clampedTarget.scale - from.scale) * ease,
          tx: from.tx + (clampedTarget.tx - from.tx) * ease,
          ty: from.ty + (clampedTarget.ty - from.ty) * ease,
        };
        commitCamera(next);
        if (t < 1) {
          animRafRef.current = requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
        }
      };

      animRafRef.current = requestAnimationFrame(step);
    },
    [clampCamera, commitCamera],
  );

  // Measure map viewport container
  useEffect(() => {
    const el = paneRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setPaneSize({ width: rect.width, height: rect.height });
      }
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (animRafRef.current !== null) cancelAnimationFrame(animRafRef.current);
    };
  }, []);

  // Frame Central/South Leonida metro sector once dimensions settle
  useEffect(() => {
    if (paneSize.width <= 0 || paneSize.height <= 0) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      commitCamera(centerOnPct(64.0, 58.0, metrics.metroScale));
    }
  }, [centerOnPct, commitCamera, metrics.metroScale, paneSize.height, paneSize.width]);

  // Smooth zoom-in onto target mission when deploying
  useEffect(() => {
    if (!deployingMission) return;
    const targetScale = Math.min(metrics.maxScale, Math.max(metrics.metroScale * 1.75, 1.55));
    animateCameraTo(
      centerOnPct(deployingMission.mapCoords.x, deployingMission.mapCoords.y, targetScale),
      480,
    );
  }, [animateCameraTo, centerOnPct, deployingMission, metrics.maxScale, metrics.metroScale]);

  const handleZoomBy = useCallback(
    (factor: number) => {
      const cur = cameraRef.current;
      const nextScale = Math.max(metrics.minScale, Math.min(metrics.maxScale, cur.scale * factor));
      const ratio = nextScale / cur.scale;
      const cx = metrics.w / 2;
      const cy = metrics.h / 2;
      animateCameraTo(
        {
          scale: nextScale,
          tx: cx - (cx - cur.tx) * ratio,
          ty: cy - (cy - cur.ty) * ratio,
        },
        240,
      );
    },
    [animateCameraTo, metrics],
  );

  const handleFocusActive = useCallback(() => {
    soundEngine.playMapPing();
    const targetScale = Math.min(metrics.maxScale, Math.max(metrics.metroScale * 1.32, 1.25));
    animateCameraTo(
      centerOnPct(focusedMission.mapCoords.x, focusedMission.mapCoords.y, targetScale),
      400,
    );
  }, [animateCameraTo, centerOnPct, focusedMission.mapCoords.x, focusedMission.mapCoords.y, metrics.maxScale, metrics.metroScale]);

  const handleFullMap = useCallback(() => {
    soundEngine.playMapZoomOut();
    animateCameraTo(centerOnPct(50.0, 50.0, metrics.fullScale), 400);
  }, [animateCameraTo, centerOnPct, metrics.fullScale]);

  // Wheel zoom around cursor
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
    const rect = paneRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    const cur = cameraRef.current;
    const nextScale = Math.max(metrics.minScale, Math.min(metrics.maxScale, cur.scale * factor));
    const ratio = nextScale / cur.scale;

    commitCamera(
      clampCamera({
        scale: nextScale,
        tx: mx - (mx - cur.tx) * ratio,
        ty: my - (my - cur.ty) * ratio,
      }),
    );
  };

  // Drag pan
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;

    if (animRafRef.current !== null) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTx: cameraRef.current.tx,
      startTy: cameraRef.current.ty,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      drag.moved = true;
    }

    commitCamera(
      clampCamera({
        scale: cameraRef.current.scale,
        tx: drag.startTx + dx,
        ty: drag.startTy + dy,
      }),
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  // Keyboard shortcut Z to toggle focus / full island
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        if (cameraRef.current.scale <= metrics.fullScale * 1.15) {
          handleFocusActive();
        } else {
          handleFullMap();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFocusActive, handleFullMap, metrics.fullScale]);

  return (
    <div className="relative w-full h-full bg-[#0a0b0d] flex flex-col lg:flex-row overflow-hidden">
      {/* LEFT PANEL: Authentic GTA Pause Menu Mission List & Brief */}
      <aside className="w-full lg:w-[356px] xl:w-[392px] shrink-0 bg-[#0d0f13] border-b lg:border-b-0 lg:border-r border-white/15 flex flex-col justify-between z-20">
        {/* Top Research Context */}
        <div className="px-5 py-3.5 border-b border-white/12 bg-[#101318]">
          <div className="flex items-center justify-between text-[10px] font-mono-tech tracking-[0.18em] uppercase text-[#f5b82e]">
            <span>Central Research Question</span>
            <span className="text-white/50">n = {RESEARCH_META.sampleSize}</span>
          </div>
          <p className="mt-1.5 text-[13px] font-medium text-[#f4efe6] leading-snug">
            “{RESEARCH_META.researchQuestion}”
          </p>
        </div>

        {/* 5 Mission Rows — Rockstar Solid Focus Invert */}
        <div className="flex-1 flex flex-col divide-y divide-white/10 overflow-y-auto intel-scroll">
          {MISSIONS.map((mission, idx) => {
            const isFocused = idx === focusedIndex;
            const isPassed = completedMissions.includes(mission.id);

            return (
              <button
                key={mission.id}
                type="button"
                onMouseEnter={() => {
                  if (idx !== focusedIndex) {
                    soundEngine.playMapPing();
                    onFocusMission(idx);
                  }
                }}
                onClick={() => onDeployMission(idx)}
                className={`relative w-full text-left px-5 py-3 cursor-pointer flex items-center justify-between gap-3 ${
                  isFocused
                    ? 'bg-[#f4efe6] text-[#0a0b0d]'
                    : 'bg-transparent text-white/85 hover:bg-white/[0.04]'
                }`}
              >
                {isFocused && (
                  <span
                    className="absolute left-0 top-0 bottom-0 w-1"
                    style={{ backgroundColor: mission.accentHex }}
                  />
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono-tech text-[11px] font-bold ${
                        isFocused ? 'text-[#0a0b0d]/65' : 'text-white/45'
                      }`}
                    >
                      {mission.number}
                    </span>
                    <span className="font-gta font-extrabold text-lg sm:text-xl uppercase tracking-wide leading-none truncate">
                      {mission.title}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-[11px] truncate ${
                      isFocused ? 'text-[#0a0b0d]/70 font-medium' : 'text-white/50'
                    }`}
                  >
                    {mission.district} — {mission.subtitle}
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1">
                  <span
                    className={`font-mono-tech text-xs font-bold tabular-nums ${
                      isFocused ? 'text-[#0a0b0d]' : 'text-[#f5b82e]'
                    }`}
                  >
                    {mission.previewStat}
                  </span>
                  {isPassed ? (
                    <span
                      className={`inline-flex items-center gap-1 text-[9px] font-mono-tech font-bold uppercase tracking-wider px-1.5 py-0.5 ${
                        isFocused
                          ? 'bg-[#0a0b0d] text-[#34d399]'
                          : 'bg-[#34d399]/15 text-[#34d399]'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                      Passed
                    </span>
                  ) : (
                    <span
                      className={`text-[9px] font-mono-tech uppercase tracking-wider ${
                        isFocused ? 'text-[#0a0b0d]/55' : 'text-white/35'
                      }`}
                    >
                      {mission.slides.length} {mission.slides.length === 1 ? 'slide' : 'slides'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Mission Dossier Brief & Launch CTA */}
        <div className="p-5 border-t border-white/15 bg-[#101217]">
          <div className="flex items-center justify-between gap-4 text-[10px] font-mono-tech tracking-[0.14em] uppercase text-white/55 mb-1.5">
            <span className="truncate">
              {focusedMission.code} // {focusedMission.district}
            </span>
            <span className="text-[#f4efe6] font-bold shrink-0">{focusedMission.previewStat}</span>
          </div>

          <p className="text-xs text-white/75 leading-relaxed mb-4">{focusedMission.summary}</p>

          <button
            type="button"
            onClick={() => onDeployMission(focusedIndex)}
            className="w-full py-2.5 px-4 bg-[#f5b82e] hover:bg-[#f4efe6] text-[#0a0b0d] font-gta font-extrabold text-base tracking-[0.16em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Start Mission</span>
            <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </aside>

      {/* RIGHT PANE: Real Crawled Leonida Map Texture with Smooth Pan & Zoom */}
      <div
        ref={paneRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex-1 min-h-0 bg-[#2c87a5] overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* GPU-Transformed Map Texture + Road-Aligned SVG GPS Layer */}
        <div
          style={{
            width: `${BASE_W}px`,
            height: `${BASE_H}px`,
            transform: `translate3d(${camera.tx}px, ${camera.ty}px, 0) scale(${camera.scale})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 will-change-transform pointer-events-none"
        >
          <img
            src={mediaUrl('media/leonida-map.webp')}
            alt="Leonida Satellite Cartography Map"
            draggable={false}
            className="w-full h-full block select-none"
          />

          {/* Road-Following GPS Waypoint Route */}
          <svg
            viewBox={`0 0 ${BASE_W} ${BASE_H}`}
            className="absolute inset-0 w-full h-full overflow-visible"
          >
            {GPS_LEGS.map((pathD, idx) => {
              const fromMission = MISSIONS[idx];
              const isCompletedLeg = completedMissions.includes(fromMission.id);
              const isActiveLeg = idx === focusedIndex || idx + 1 === focusedIndex;

              if (!isCompletedLeg && !isActiveLeg) return null;

              const strokeWidth = Math.max(2.2, 4.2 / Math.sqrt(camera.scale));
              return (
                <g key={`gps-${fromMission.id}`}>
                  {/* Crisp dark road casing so GPS pops over bright daylight roads */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#0a0b0d"
                    strokeOpacity="0.85"
                    strokeWidth={strokeWidth + 2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isCompletedLeg ? '#34d399' : '#f5b82e'}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isCompletedLeg ? '' : 'gps-route-animated'}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Crisp 1:1 Screen-Space District Cartographic Labels */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {LEONIDA_LABELS.map((lbl) => {
            if (lbl.minScale && camera.scale < lbl.minScale) return null;
            const world = pctToWorld(lbl.xPct, lbl.yPct);
            const sx = camera.tx + world.x * camera.scale;
            const sy = camera.ty + world.y * camera.scale;

            if (sx < -80 || sx > paneSize.width + 80 || sy < -30 || sy > paneSize.height + 30) {
              return null;
            }

            return (
              <div
                key={lbl.name}
                style={{ left: `${sx}px`, top: `${sy}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-gta font-bold uppercase tracking-[0.2em] ${
                  lbl.tier === 'region'
                    ? 'text-[11px] sm:text-xs text-[#f7f5f0] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]'
                    : lbl.tier === 'water'
                      ? 'text-[10px] italic text-[#d8f3fc]/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]'
                      : 'text-[9.5px] text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]'
                }`}
              >
                {lbl.name}
              </div>
            );
          })}
        </div>

        {/* Crisp 1:1 Screen-Space Interactive Mission Blips */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          {MISSIONS.map((mission, idx) => {
            const isFocused = idx === focusedIndex;
            const isPassed = completedMissions.includes(mission.id);
            const world = pctToWorld(mission.mapCoords.x, mission.mapCoords.y);
            const sx = camera.tx + world.x * camera.scale;
            const sy = camera.ty + world.y * camera.scale;

            return (
              <div
                key={mission.id}
                style={{ left: `${sx}px`, top: `${sy}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto ${
                  isFocused ? 'z-30' : 'z-20'
                }`}
              >
                {isFocused && (
                  <motion.div
                    animate={{ scale: [1, 1.55, 1], opacity: [0.9, 0, 0.9] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#f5b82e]"
                  />
                )}

                <button
                  type="button"
                  onMouseEnter={() => {
                    if (idx !== focusedIndex) {
                      soundEngine.playMapPing();
                      onFocusMission(idx);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeployMission(idx);
                  }}
                  className="relative flex flex-col items-center cursor-pointer group focus:outline-none"
                >
                  {/* Crisp GTA Map Callout Flag */}
                  <div
                    className={`absolute bottom-full mb-2 px-2 py-0.5 bg-[#0a0b0d]/95 border text-[10px] font-gta font-bold tracking-[0.14em] uppercase whitespace-nowrap transition-opacity pointer-events-none shadow-lg ${
                      isFocused
                        ? 'opacity-100 border-[#f5b82e] text-[#f4efe6]'
                        : 'opacity-0 group-hover:opacity-100 border-white/40 text-white'
                    }`}
                  >
                    {mission.number} • {mission.title}
                  </div>

                  {/* High-Contrast GTA Radar Pin (stands out on bright daylight texture) */}
                  <div
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-gta font-extrabold text-base sm:text-lg border-[2.5px] transition-transform ${
                      isFocused
                        ? 'bg-[#f5b82e] text-[#0a0b0d] border-[#0a0b0d] ring-2 ring-white scale-115 shadow-[0_4px_16px_rgba(0,0,0,0.85)]'
                        : isPassed
                          ? 'bg-[#0f291d] text-[#34d399] border-[#34d399] ring-1 ring-[#0a0b0d] shadow-[0_3px_10px_rgba(0,0,0,0.7)]'
                          : 'bg-[#0a0b0d] text-[#f4efe6] border-white ring-1 ring-[#0a0b0d] group-hover:scale-110 shadow-[0_3px_10px_rgba(0,0,0,0.75)]'
                    }`}
                  >
                    {mission.blipLetter}

                    {isPassed && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#34d399] text-[#0a0b0d] flex items-center justify-center ring-2 ring-[#0a0b0d]">
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Subtle Inner Edge Vignette for Rockstar Frame Integration */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            boxShadow: 'inset 0 0 60px rgba(10, 11, 13, 0.45)',
          }}
        />

        {/* Top-Left Camera Controls */}
        <div className="absolute top-3.5 left-3.5 z-30 flex items-center bg-[#0a0b0d]/92 border border-white/20 divide-x divide-white/15 shadow-xl">
          <button
            type="button"
            onClick={() => handleZoomBy(1.25)}
            title="Zoom In"
            className="p-2 text-white/85 hover:bg-white hover:text-[#0a0b0d] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomBy(0.8)}
            title="Zoom Out"
            className="p-2 text-white/85 hover:bg-white hover:text-[#0a0b0d] transition cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFocusActive}
            title="Focus Active Mission (Z)"
            className="flex items-center gap-1.5 px-2.5 py-2 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-white/85 hover:bg-white hover:text-[#0a0b0d] transition cursor-pointer"
          >
            <Crosshair className="w-3 h-3 text-[#f5b82e]" />
            <span>Focus</span>
          </button>
          <button
            type="button"
            onClick={handleFullMap}
            title="View Full Leonida Map"
            className="flex items-center gap-1.5 px-2.5 py-2 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-white/85 hover:bg-white hover:text-[#0a0b0d] transition cursor-pointer"
          >
            <Maximize className="w-3 h-3" />
            <span>Full Map</span>
          </button>
        </div>

        {/* Map Bottom-Left Scale & Compass */}
        <div className="pointer-events-none absolute bottom-3 left-3.5 z-30 flex items-center gap-4 px-2.5 py-1 bg-[#0a0b0d]/85 border border-white/15 text-[10px] font-mono-tech text-white/80">
          <div className="flex items-center gap-1.5">
            <span>N</span>
            <span className="inline-block w-2 h-2 border-t-2 border-l-2 border-[#f5b82e] rotate-45 translate-y-0.5" />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-10 h-[2px] bg-white/60 relative">
              <span className="absolute left-0 -top-1 w-[1px] h-2 bg-white/75" />
              <span className="absolute right-0 -top-1 w-[1px] h-2 bg-white/75" />
            </span>
            <span>LEONIDA</span>
          </div>
        </div>

        {/* Map Bottom-Right Controls Hint */}
        <div className="pointer-events-none absolute bottom-3 right-3.5 z-30 hidden sm:flex items-center gap-3 px-2.5 py-1 bg-[#0a0b0d]/85 border border-white/15 text-[10px] font-mono-tech text-white/75 uppercase">
          <span>Drag Pan</span>
          <span>Scroll Zoom</span>
          <span>[Z] Focus</span>
          <span>[Enter] Deploy</span>
        </div>

        {/* JUST PASSED NOTIFICATION BANNER */}
        <AnimatePresence>
          {justPassedMission && !isDeploying && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-4 right-4 z-30 px-4 py-2 bg-[#0a0b0d]/95 border-l-4 border-[#f5b82e] border-y border-r border-white/15 flex items-center gap-3 shadow-2xl"
            >
              <span className="font-gta font-extrabold text-base tracking-[0.18em] uppercase text-[#f5b82e]">
                Mission Passed
              </span>
              <span className="font-mono-tech text-[11px] text-white/80">
                {justPassedMission.code}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* DEPLOYING TARGET-LOCK OVERLAY */}
        <AnimatePresence>
          {deployingMission && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute inset-0 z-40 bg-[#0a0b0d]/60 flex flex-col items-center justify-center text-center px-6"
            >
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.24 }}
                className="border-y-2 border-[#f5b82e] py-4 px-8 bg-[#0a0b0d]/92 shadow-2xl"
              >
                <div className="font-mono-tech text-[11px] tracking-[0.28em] uppercase text-[#f5b82e]">
                  {deployingMission.code} // {deployingMission.district}
                </div>
                <div className="mt-1 font-gta font-extrabold text-4xl sm:text-5xl uppercase tracking-wider text-[#f4efe6]">
                  {deployingMission.title}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
