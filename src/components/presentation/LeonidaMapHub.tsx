import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Crosshair,
  Lock,
  Maximize,
  Minus,
  Plus,
} from 'lucide-react';
import {
  MISSIONS,
  RESEARCH_META,
  getMissionCharacter,
} from '../../data/presentationData';
import { soundEngine } from '../../utils/soundEngine';
import { mediaUrl } from '../../utils/mediaUrl';
import {
  GTA6SatelliteRenderer,
  LEONIDA_BASE_H,
  LEONIDA_BASE_W,
  preloadLeonidaMapTexture,
} from '../../utils/gta6ShaderRenderer';
import {
  clampMapCamera,
  clampOverviewCamera,
  computePaneMetrics,
  pctToWorld,
  type CameraState,
} from '../../utils/leonidaMapCamera';
import type { MapCameraSnapshot } from './GTA6SwitchOverlay';
import { MissionCharacterPortrait } from './MissionCharacterPortrait';
import { LeonidaPursuitLayer } from './LeonidaPursuitLayer';
import type { WantedLevel } from '../../data/wantedSystem';

interface LeonidaMapHubProps {
  focusedIndex: number;
  completedMissions: string[];
  wantedStars: WantedLevel;
  hideChrome?: boolean;
  initialCenterPct?: { x: number; y: number };
  onFocusMission: (index: number) => void;
  onDeployMission: (index: number) => void;
  onCameraChange?: (snapshot: MapCameraSnapshot) => void;
}

const BASE_W = LEONIDA_BASE_W;
const BASE_H = LEONIDA_BASE_H;

function buildPathFromPcts(pts: [number, number][]): string {
  return pts
    .map(([xp, yp], idx) => {
      const { x, y } = pctToWorld(xp, yp);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

const GPS_LEGS: string[] = [
  buildPathFromPcts([
    [90.5, 44.8],
    [88.2, 44.3],
    [77.2, 44.3],
    [74.5, 44.8],
    [72.2, 48.0],
    [70.0, 51.5],
  ]),
  buildPathFromPcts([
    [70.0, 51.5],
    [70.1, 56.5],
    [68.5, 62.5],
    [64.5, 67.5],
    [60.2, 70.4],
    [57.0, 72.2],
  ]),
  buildPathFromPcts([
    [57.0, 72.2],
    [54.5, 69.8],
    [49.8, 66.8],
    [44.8, 64.0],
    [40.8, 67.5],
    [36.2, 71.2],
  ]),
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

/**
 * 100% Full-Bleed Leonida Interactive Map with Floating Frosted-Glass Mission Rail
 * and minimal bottom-right map controls.
 */
export function LeonidaMapHub({
  focusedIndex,
  completedMissions,
  wantedStars,
  hideChrome = false,
  initialCenterPct = { x: 56.5, y: 56.0 },
  onFocusMission,
  onDeployMission,
  onCameraChange,
}: LeonidaMapHubProps) {
  const pursuitAnchorCoords = useMemo(() => {
    const lastCompletedId = completedMissions[completedMissions.length - 1];
    const lastCompleted = lastCompletedId
      ? MISSIONS.find((m) => m.id === lastCompletedId)
      : undefined;
    return lastCompleted?.mapCoords ?? { x: 70.0, y: 51.5 };
  }, [completedMissions]);

  const focusedMission = MISSIONS[focusedIndex];
  const focusedCharacter = getMissionCharacter(focusedMission);
  const isMissionUnlocked = useCallback(
    (idx: number) => idx === 0 || completedMissions.includes(MISSIONS[idx - 1]?.id ?? ''),
    [completedMissions],
  );
  const isFocusedUnlocked = isMissionUnlocked(focusedIndex);

  const paneRef = useRef<HTMLDivElement | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapRendererRef = useRef<GTA6SatelliteRenderer | null>(null);
  const mapImageReadyRef = useRef(false);
  const [mapGlReady, setMapGlReady] = useState(false);
  const [paneSize, setPaneSize] = useState({ width: 0, height: 0, left: 0, top: 0 });
  const [camera, setCamera] = useState<CameraState>({ scale: 1.0, tx: 0, ty: 0 });
  const cameraRef = useRef<CameraState>({ scale: 1.0, tx: 0, ty: 0 });

  const commitCamera = useCallback((next: CameraState) => {
    cameraRef.current = next;
    setCamera(next);
  }, []);

  const renderMapCanvas = useCallback((cam: CameraState, w: number, h: number) => {
    const renderer = mapRendererRef.current;
    if (!renderer || !mapImageReadyRef.current || w <= 0 || h <= 0) return;
    renderer.render({
      centerU: (w / 2 - cam.tx) / (cam.scale * BASE_W),
      centerV: (h / 2 - cam.ty) / (cam.scale * BASE_H),
      uvSpanX: w / (cam.scale * BASE_W),
      velX: 0,
      velY: 0,
      rollRad: 0,
      tilt: 0,
      aberration: 0,
      radialBlur: 0,
      warmTint: 0,
      exposureBoost: 0,
      vignette: 0,
      sharpen: 0.85,
    });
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

  const metrics = useMemo(
    () => computePaneMetrics(paneSize.width, paneSize.height),
    [paneSize.height, paneSize.width],
  );

  const clampCamera = useCallback(
    (next: CameraState): CameraState => clampMapCamera(next, metrics),
    [metrics],
  );

  const centerOnPct = useCallback(
    (xPct: number, yPct: number, scale: number): CameraState => {
      const world = pctToWorld(xPct, yPct);
      // Slight rightward optical balance on wide desktop screens so pins clear the floating left rail
      const railShiftX = metrics.w >= 1024 ? 130 : 0;
      return clampCamera({
        scale,
        tx: (metrics.w + railShiftX) / 2 - world.x * scale,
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

  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;

    const renderer = new GTA6SatelliteRenderer(canvas);
    mapRendererRef.current = renderer;
    let disposed = false;

    preloadLeonidaMapTexture()
      .then((img) => {
        if (disposed) return;
        renderer.setMapImage(img);
        mapImageReadyRef.current = true;
        setMapGlReady(true);
      })
      .catch(() => {});

    return () => {
      disposed = true;
      mapImageReadyRef.current = false;
      renderer.dispose();
      mapRendererRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const el = paneRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        mapRendererRef.current?.resize(rect.width, rect.height);
        setPaneSize({
          width: rect.width,
          height: rect.height,
          left: rect.left,
          top: rect.top,
        });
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

  useLayoutEffect(() => {
    if (paneSize.width <= 0 || paneSize.height <= 0) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      const world = pctToWorld(initialCenterPct.x, initialCenterPct.y);
      commitCamera(
        clampOverviewCamera(
          {
            scale: metrics.metroScale,
            tx: metrics.w / 2 - world.x * metrics.metroScale,
            ty: metrics.h / 2 - world.y * metrics.metroScale,
          },
          metrics,
        ),
      );
    } else {
      commitCamera(clampCamera(cameraRef.current));
    }
  }, [
    clampCamera,
    commitCamera,
    initialCenterPct.x,
    initialCenterPct.y,
    metrics,
    paneSize.height,
    paneSize.width,
  ]);

  useLayoutEffect(() => {
    if (paneSize.width <= 0 || paneSize.height <= 0) return;
    mapRendererRef.current?.resize(paneSize.width, paneSize.height);
    renderMapCanvas(camera, metrics.w, metrics.h);
  }, [camera, mapGlReady, metrics.h, metrics.w, paneSize.height, paneSize.width, renderMapCanvas]);

  useEffect(() => {
    if (paneSize.width <= 0 || paneSize.height <= 0) return;
    onCameraChange?.({
      scale: camera.scale,
      tx: camera.tx,
      ty: camera.ty,
      paneWidth: metrics.w,
      paneHeight: metrics.h,
      paneLeft: paneSize.left,
      paneTop: paneSize.top,
    });
  }, [
    camera.scale,
    camera.tx,
    camera.ty,
    metrics.h,
    metrics.w,
    onCameraChange,
    paneSize.height,
    paneSize.left,
    paneSize.top,
    paneSize.width,
  ]);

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
    const targetScale = Math.min(metrics.maxScale, Math.max(metrics.metroScale * 1.25, 1.15));
    animateCameraTo(
      centerOnPct(focusedMission.mapCoords.x, focusedMission.mapCoords.y, targetScale),
      400,
    );
  }, [
    animateCameraTo,
    centerOnPct,
    focusedMission.mapCoords.x,
    focusedMission.mapCoords.y,
    metrics.maxScale,
    metrics.metroScale,
  ]);

  const handleFullMap = useCallback(() => {
    soundEngine.playMapZoomOut();
    animateCameraTo(centerOnPct(50.0, 50.0, metrics.fullScale), 400);
  }, [animateCameraTo, centerOnPct, metrics.fullScale]);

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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, aside')) return;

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
    <div className="relative w-full h-full bg-[#2f90af] overflow-hidden">
      {/* 100% FULL-BLEED MAP CANVAS */}
      <div
        ref={paneRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`absolute inset-0 w-full h-full overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <canvas
          ref={mapCanvasRef}
          style={{ opacity: mapGlReady ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 w-full h-full block"
        />

        <div
          style={{
            width: `${BASE_W}px`,
            height: `${BASE_H}px`,
            transform: `translate3d(${camera.tx}px, ${camera.ty}px, 0) scale(${camera.scale})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 will-change-transform pointer-events-none"
        >
          {!mapGlReady && (
            <img
              src={mediaUrl('media/leonida-map.webp')}
              alt="Leonida Satellite Cartography Map"
              draggable={false}
              className="w-full h-full block select-none"
            />
          )}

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
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#0b0812"
                    strokeOpacity="0.82"
                    strokeWidth={strokeWidth + 2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isCompletedLeg ? '#5EEAD4' : '#FFB458'}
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
                    ? 'text-[11px] sm:text-xs text-[#f8f6f2] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]'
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

        {/* Real-Time GTA Police & Helicopter Pursuit Layer */}
        <LeonidaPursuitLayer
          wantedStars={wantedStars}
          camera={camera}
          cameraRef={cameraRef}
          paneWidth={paneSize.width}
          paneHeight={paneSize.height}
          anchorCoords={pursuitAnchorCoords}
          hideChrome={hideChrome}
        />

        {/* Crisp 1:1 Screen-Space Interactive Mission Blips */}
        <div className="absolute inset-0 z-20 pointer-events-none">
          {MISSIONS.map((mission, idx) => {
            const isFocused = idx === focusedIndex;
            const isPassed = completedMissions.includes(mission.id);
            const isUnlocked = isMissionUnlocked(idx);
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
                {isFocused && isUnlocked && (
                  <motion.div
                    animate={{ scale: [1, 1.55, 1], opacity: [0.85, 0, 0.85] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#ffb458]"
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
                    if (!isUnlocked) {
                      soundEngine.playNavTick();
                      onFocusMission(idx);
                      return;
                    }
                    onDeployMission(idx);
                  }}
                  className={`relative flex flex-col items-center group focus:outline-none ${
                    isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  {/* Frosted Callout Pill */}
                  <div
                    className={`hud-glass-pill absolute bottom-full mb-2 px-2.5 py-0.5 text-[10.5px] font-gta font-bold tracking-[0.14em] uppercase whitespace-nowrap transition-opacity pointer-events-none ${
                      isFocused
                        ? isUnlocked
                          ? 'opacity-100 border-[#ffb458]/70 text-[#f8f6f2]'
                          : 'opacity-100 border-white/20 text-white/60'
                        : 'opacity-0 group-hover:opacity-100 text-white/95'
                    }`}
                  >
                    {isUnlocked
                      ? `${mission.number} • ${mission.title}`
                      : `Locked • Complete ${MISSIONS[idx - 1].number}`}
                  </div>

                  {/* Radar Pin */}
                  <div
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-gta font-extrabold text-base sm:text-lg border-[2.5px] transition-transform ${
                      !isUnlocked
                        ? 'bg-[#0b0812]/80 text-white/35 border-white/25 ring-1 ring-[#0b0812] shadow-[0_3px_10px_rgba(0,0,0,0.55)]'
                        : isFocused
                          ? 'bg-[#ffb458] text-[#120d1d] border-[#120d1d] ring-2 ring-[#f8f6f2] scale-115 shadow-[0_6px_18px_rgba(0,0,0,0.75)]'
                          : isPassed
                            ? 'bg-[#0d2624] text-[#5eead4] border-[#5eead4] ring-1 ring-[#0b0812] shadow-[0_3px_10px_rgba(0,0,0,0.7)]'
                            : 'bg-[#141020] text-[#f8f6f2] border-white/90 ring-1 ring-[#0b0812] group-hover:scale-110 shadow-[0_3px_10px_rgba(0,0,0,0.75)]'
                    }`}
                  >
                    {isUnlocked ? mission.blipLetter : <Lock className="w-4 h-4" />}

                    {isPassed && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#5eead4] text-[#120d1d] flex items-center justify-center ring-2 ring-[#0b0812]">
                        <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                      </span>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Soft Edge Vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            boxShadow: 'inset 0 0 72px rgba(11, 8, 18, 0.34)',
          }}
        />
      </div>

      {/* FLOATING LEFT FROSTED MISSION RAIL (Tablet / Desktop) */}
      <motion.aside
        initial={{ opacity: 0, x: -16 }}
        animate={{
          opacity: hideChrome ? 0 : 1,
          x: hideChrome ? -16 : 0,
        }}
        transition={{ duration: hideChrome ? 0.2 : 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={`hidden md:flex flex-col absolute top-4 left-4 z-30 w-[308px] xl:w-[330px] max-h-[calc(100%-2rem)] hud-glass-strong rounded-3xl overflow-hidden will-change-transform ${
          hideChrome ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Rail Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#ffb458]">
              {RESEARCH_META.institution} • n={RESEARCH_META.sampleSize}
            </div>
            <h1 className="font-gta font-extrabold text-2xl uppercase tracking-wide text-[#f8f6f2] leading-tight">
              Leonida Missions
            </h1>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/10 text-xs font-semibold tabular-nums text-[#5eead4]">
            {completedMissions.length}/{MISSIONS.length}
          </span>
        </div>

        {/* 5 Sleek Mission Rows */}
        <div className="p-2 space-y-1 overflow-y-auto intel-scroll">
          {MISSIONS.map((mission, idx) => {
            const isFocused = idx === focusedIndex;
            const isPassed = completedMissions.includes(mission.id);
            const isUnlocked = isMissionUnlocked(idx);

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
                onClick={() => {
                  if (!isUnlocked) {
                    soundEngine.playNavTick();
                    onFocusMission(idx);
                    return;
                  }
                  onDeployMission(idx);
                }}
                className={`relative w-full text-left px-3.5 py-2.5 rounded-2xl transition-all flex items-center justify-between gap-3 ${
                  isFocused
                    ? isUnlocked
                      ? 'bg-[#f8f6f2] text-[#120d1d] shadow-[0_8px_22px_rgba(0,0,0,0.35)] cursor-pointer'
                      : 'bg-white/12 text-white/75 ring-1 ring-white/20 cursor-not-allowed'
                    : isUnlocked
                      ? 'bg-transparent text-white/85 hover:bg-white/[0.08] cursor-pointer'
                      : 'bg-transparent text-white/40 hover:bg-white/[0.04] cursor-not-allowed'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: !isUnlocked
                        ? 'rgba(255,255,255,0.28)'
                        : isFocused
                          ? '#120d1d'
                          : mission.accentHex,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="font-gta font-extrabold text-lg uppercase tracking-wide leading-none truncate">
                      {mission.number} {mission.title}
                    </div>
                    <div
                      className={`mt-0.5 text-[11px] truncate ${
                        isFocused && isUnlocked ? 'text-[#120d1d]/65 font-medium' : 'text-white/45'
                      }`}
                    >
                      {mission.district}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-1.5">
                  {!isUnlocked ? (
                    <Lock className="w-3.5 h-3.5 text-white/40" />
                  ) : isPassed ? (
                    <span
                      className={`inline-flex items-center gap-0.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        isFocused
                          ? 'bg-[#120d1d] text-[#5eead4]'
                          : 'bg-[#5eead4]/16 text-[#5eead4]'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span
                      className={`font-gta font-bold text-sm tabular-nums ${
                        isFocused ? 'text-[#120d1d]' : 'text-[#ffb458]'
                      }`}
                    >
                      {mission.previewStat}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Focused Mission Brief & Pill Launch CTA */}
        <div className="p-4 border-t border-white/10 bg-black/20">
          <div className="flex items-center gap-3 mb-2.5">
            <MissionCharacterPortrait
              mission={focusedMission}
              selected={false}
              isCurrent
              isPassed={completedMissions.includes(focusedMission.id)}
              size="sm"
              showNumberBadge={false}
            />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-white/55">
                {focusedCharacter.name} • {focusedMission.slides.length}{' '}
                {focusedMission.slides.length === 1 ? 'slide' : 'slides'}
              </div>
              <div className="font-gta font-bold text-base uppercase tracking-wide text-[#f8f6f2] leading-snug">
                {focusedMission.subtitle}
              </div>
            </div>
          </div>

          <p className="text-xs text-white/72 leading-relaxed mb-3.5">{focusedMission.summary}</p>

          <button
            type="button"
            disabled={!isFocusedUnlocked}
            onClick={() => onDeployMission(focusedIndex)}
            className={`w-full py-2.5 px-5 rounded-full font-gta font-extrabold text-base tracking-[0.14em] uppercase transition-colors flex items-center justify-center gap-2 ${
              isFocusedUnlocked
                ? 'bg-[#ffb458] hover:bg-[#f8f6f2] text-[#120d1d] cursor-pointer shadow-lg'
                : 'bg-white/10 text-white/45 cursor-not-allowed'
            }`}
          >
            {isFocusedUnlocked ? (
              <>
                <span>Start Mission</span>
                <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Complete {MISSIONS[focusedIndex - 1]?.number} First</span>
              </>
            )}
          </button>
        </div>
      </motion.aside>

      {/* COMPACT MOBILE MISSION BAR (< md) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: hideChrome ? 0 : 1, y: hideChrome ? 12 : 0 }}
        className={`flex md:hidden items-center justify-between gap-2 absolute inset-x-3 bottom-4 z-30 p-2.5 hud-glass-strong rounded-2xl ${
          hideChrome ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playMapPing();
            onFocusMission((focusedIndex - 1 + MISSIONS.length) % MISSIONS.length);
          }}
          className="p-2 rounded-full bg-white/10 text-white cursor-pointer"
          aria-label="Previous mission"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <div className="text-[10px] uppercase tracking-wider text-[#ffb458]">
            {focusedMission.number} • {focusedMission.district}
          </div>
          <div className="font-gta font-extrabold text-lg uppercase text-[#f8f6f2] truncate">
            {focusedMission.title}
          </div>
        </div>

        <button
          type="button"
          disabled={!isFocusedUnlocked}
          onClick={() => onDeployMission(focusedIndex)}
          className={`px-4 py-2 rounded-full font-gta font-bold text-sm uppercase ${
            isFocusedUnlocked
              ? 'bg-[#ffb458] text-[#120d1d] cursor-pointer'
              : 'bg-white/10 text-white/45 cursor-not-allowed'
          }`}
        >
          {isFocusedUnlocked ? 'Start' : 'Locked'}
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playMapPing();
            onFocusMission((focusedIndex + 1) % MISSIONS.length);
          }}
          className="p-2 rounded-full bg-white/10 text-white cursor-pointer"
          aria-label="Next mission"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </motion.div>

      {/* BOTTOM-RIGHT CONSOLIDATED MAP CONTROL PILL (Desktop/Tablet) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: hideChrome ? 0 : 1, y: hideChrome ? 8 : 0 }}
        transition={{ duration: 0.25 }}
        className={`hidden md:flex items-center gap-0.5 absolute bottom-4 right-4 z-30 hud-glass-pill p-1 ${
          hideChrome ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        <button
          type="button"
          onClick={() => handleZoomBy(1.25)}
          title="Zoom In"
          className="p-2 rounded-full text-white/80 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomBy(0.8)}
          title="Zoom Out"
          className="p-2 rounded-full text-white/80 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-white/15 mx-0.5" />
        <button
          type="button"
          onClick={handleFocusActive}
          title="Focus Active Mission (Z)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white/85 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#ffb458]" />
          <span>Focus</span>
        </button>
        <button
          type="button"
          onClick={handleFullMap}
          title="Full Leonida Map"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white/85 hover:bg-white/12 hover:text-white transition cursor-pointer"
        >
          <Maximize className="w-3.5 h-3.5" />
          <span>Full</span>
        </button>
      </motion.div>

      {/* SUBTLE COMPASS LABEL */}
      <div
        className={`pointer-events-none hidden md:flex items-center gap-2 absolute bottom-5 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[#0b0812]/55 backdrop-blur-md text-[10px] font-medium tracking-[0.2em] uppercase text-white/75 transition-opacity ${
          hideChrome ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span className="text-[#ffb458] font-bold">N ↑</span>
        <span>Leonida Sector</span>
      </div>
    </div>
  );
}
