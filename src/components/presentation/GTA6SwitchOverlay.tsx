import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Heart } from 'lucide-react';
import {
  MISSIONS,
  getMissionCharacter,
  type MissionConfig,
} from '../../data/presentationData';
import {
  GTA6SatelliteRenderer,
  LEONIDA_BASE_H,
  LEONIDA_BASE_W,
  LEONIDA_MAP_ASPECT,
  preloadLeonidaMapTexture,
  type SatelliteFrameParams,
} from '../../utils/gta6ShaderRenderer';
import { MissionCharacterPortrait } from './MissionCharacterPortrait';

export interface MapCameraSnapshot {
  scale: number;
  tx: number;
  ty: number;
  paneWidth: number;
  paneHeight: number;
  paneLeft: number;
  paneTop: number;
}

export interface TransitionRequest {
  id: number;
  mode: 'map-to-mission' | 'mission-to-mission' | 'mission-to-map';
  fromMission: MissionConfig;
  toMission: MissionConfig;
  fromIndex: number;
  toIndex: number;
  markCompleted?: boolean;
  completedMissions?: string[];
  /** Live camera snapshot when departing from LeonidaMapHub */
  fromCamera?: MapCameraSnapshot | null;
  /** Exact target camera snapshot on LeonidaMapHub when returning */
  toMapCamera?: MapCameraSnapshot | null;
  /** Fallback center percentage on LeonidaMapHub when returning */
  toMapCenterPct?: { x: number; y: number };
}

interface GTA6SwitchOverlayProps {
  request: TransitionRequest | null;
  onCommitDestination: () => void;
  onFinish: () => void;
  onCancelAudio?: () => void;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Quintic snap curve producing explosive mid-pan whip acceleration */
function easeInOutQuint(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function pulseEnvelope(u: number, start: number, end: number): number {
  if (u < start || u > end) return 0;
  return Math.sin(((u - start) / (end - start)) * Math.PI);
}

function getDurationMs(mode: TransitionRequest['mode'], reducedMotion: boolean): number {
  if (reducedMotion) return 320;
  if (mode === 'mission-to-map') return 1350;
  if (mode === 'map-to-mission') return 2000;
  return 2250;
}

interface OverlayViewportRect {
  width: number;
  height: number;
  left: number;
  top: number;
}

/**
 * Convert a LeonidaMapHub pane-local camera snapshot into full-overlay WebGL camera parameters
 * so transitions lift off and land pixel-for-pixel with zero map or pin jump.
 */
function cameraSnapshotToOverlayView(
  cam: MapCameraSnapshot,
  overlay: OverlayViewportRect,
): { centerU: number; centerV: number; uvSpanX: number } {
  const localCenterX = overlay.left + overlay.width / 2 - cam.paneLeft;
  const localCenterY = overlay.top + overlay.height / 2 - cam.paneTop;
  const wx = (localCenterX - cam.tx) / cam.scale;
  const wy = (localCenterY - cam.ty) / cam.scale;
  return {
    centerU: wx / LEONIDA_BASE_W,
    centerV: wy / LEONIDA_BASE_H,
    uvSpanX: Math.max(0.10, Math.min(5.0, overlay.width / (cam.scale * LEONIDA_BASE_W))),
  };
}

/**
 * Exact inverse of gta6ShaderRenderer.ts fragment projection:
 * maps normalized [0..1] Leonida UV coordinates to overlay screen pixels (including roll & tilt).
 */
function projectMapToScreen(
  uMap: number,
  vMap: number,
  shader: SatelliteFrameParams,
  viewW: number,
  viewH: number,
): { x: number; y: number } {
  const viewAspect = viewW / Math.max(1, viewH);
  const mapScaleX = shader.uvSpanX;
  const mapScaleY = shader.uvSpanX * (LEONIDA_MAP_ASPECT / viewAspect);

  const pBackX = (uMap - shader.centerU) / mapScaleX;
  const pBackY = (vMap - shader.centerV) / mapScaleY;

  const qX = pBackX * viewAspect;
  const qY = pBackY;

  const denom = 1 + qY * shader.tilt;
  const pRotY = Math.abs(denom) > 0.001 ? qY / denom : qY;
  const invPersp = Math.max(0.55, 1 - pRotY * shader.tilt);
  const pRotX = qX / invPersp;

  const c = Math.cos(shader.rollRad);
  const s = Math.sin(shader.rollRad);
  const pScreenX = pRotX * c + pRotY * s;
  const pScreenY = -pRotX * s + pRotY * c;

  return {
    x: (0.5 + pScreenX / viewAspect) * viewW,
    y: (0.5 + pScreenY) * viewH,
  };
}

/**
 * Compute camera position, 2-beat zoom-in with crisp mid-altitude hold,
 * clear destination visibility, and smooth HUD/DOF envelopes for GTA 6 transitions.
 */
function sampleFlightFrame(
  u: number,
  request: TransitionRequest,
  overlay: OverlayViewportRect,
): {
  shader: SatelliteFrameParams;
  canvasOpacity: number;
  blurBgOpacity: number;
  hudOpacity: number;
  hudOffsetY: number;
  hudScale: number;
  hudTargetLocked: boolean;
  reticleOpacity: number;
  reticleScale: number;
  shutterFlash: number;
} {
  const fromU = request.fromMission.mapCoords.x / 100;
  const fromV = request.fromMission.mapCoords.y / 100;
  const toU = request.toMission.mapCoords.x / 100;
  const toV = request.toMission.mapCoords.y / 100;

  if (request.mode === 'mission-to-map') {
    // 2-Step Reverse Zoom Out: Step 1 (mid-altitude) -> crisp hold -> Step 2 (exact map landing)
    const startSpanX = 0.102;
    const midSpanX = 0.24;

    const fallbackSpanX = Math.max(
      0.56,
      Math.min(1.4, overlay.width / (1.15 * LEONIDA_BASE_W)),
    );
    const targetPct = request.toMapCenterPct ?? { x: 64, y: 58 };
    const endView = request.toMapCamera
      ? cameraSnapshotToOverlayView(request.toMapCamera, overlay)
      : {
          centerU: targetPct.x / 100,
          centerV: targetPct.y / 100,
          uvSpanX: fallbackSpanX,
        };

    const endSpanX = endView.uvSpanX;
    const endU = endView.centerU;
    const endV = endView.centerV;

    let uvSpanX = startSpanX;
    let panFrac = 0;

    if (u < 0.08) {
      uvSpanX = startSpanX;
      panFrac = 0;
    } else if (u < 0.34) {
      // Beat 1: Fly straight up from the departing point (keep pin dead-center)
      const s1 = easeOutCubic((u - 0.08) / 0.26);
      uvSpanX = startSpanX * Math.pow(midSpanX / startSpanX, s1);
      panFrac = 0;
    } else if (u < 0.54) {
      // Mid-altitude hold directly over the departing point
      uvSpanX = midSpanX;
      panFrac = 0;
    } else if (u < 0.84) {
      // Beat 2: Pull out to overview and glide smoothly into the map pane frame
      const s2 = easeInOutCubic((u - 0.54) / 0.30);
      uvSpanX = midSpanX * Math.pow(endSpanX / midSpanX, s2);
      panFrac = s2;
    } else {
      uvSpanX = endSpanX;
      panFrac = 1;
    }

    const centerU = fromU + (endU - fromU) * panFrac;
    const centerV = fromV + (endV - fromV) * panFrac;

    const step1Burst = pulseEnvelope(u, 0.08, 0.34);
    const step2Burst = pulseEnvelope(u, 0.54, 0.84);
    const activeBurst = Math.max(step1Burst, step2Burst);

    const canvasOpacity =
      smoothstep(0.03, 0.16, u) * (1 - smoothstep(0.84, 1.0, u));
    const blurBgOpacity =
      smoothstep(0.0, 0.09, u) * (1 - smoothstep(0.11, 0.22, u)) * 0.88;

    return {
      shader: {
        centerU,
        centerV,
        uvSpanX,
        velX: (endU - fromU) * step2Burst * 0.08,
        velY: (endV - fromV) * step2Burst * 0.08,
        rollRad: step2Burst * 0.016,
        tilt: 0.07 * activeBurst,
        aberration: activeBurst * 0.52,
        radialBlur: activeBurst * 0.55,
        warmTint: activeBurst * 0.36,
        exposureBoost: activeBurst * 0.16,
        vignette: activeBurst * 0.34,
        sharpen: 0.56,
      },
      canvasOpacity,
      blurBgOpacity,
      hudOpacity: 0,
      hudOffsetY: 0,
      hudScale: 1,
      hudTargetLocked: false,
      reticleOpacity: 0,
      reticleScale: 1,
      shutterFlash: 0,
    };
  }

  // Forward flight: map-to-mission or mission-to-mission
  let startU = fromU;
  let startV = fromV;
  let startSpanX = 0.102;

  if (request.mode === 'map-to-mission' && request.fromCamera) {
    const startView = cameraSnapshotToOverlayView(request.fromCamera, overlay);
    startU = startView.centerU;
    startV = startView.centerV;
    startSpanX = startView.uvSpanX;
  }

  const dU = toU - startU;
  const dV = toV - startV;
  const dist = Math.hypot(dU, dV * 1.38);
  const peakSpanX = Math.max(0.56, Math.min(0.84, Math.max(startSpanX * 1.08, dist * 1.3)));
  const midOutSpanX = 0.24;
  // Mid-altitude lock span: wide enough to read streets/coastline clearly around the destination
  const midInSpanX = 0.19;
  // Final plunge span: tight close-up while preserving crisp native road/building detail
  const diveEndSpanX = 0.102;

  const perpU = dist > 0.001 ? -dV / dist : 0.2;
  const perpV = dist > 0.001 ? dU / dist : 0.0;
  const arcSign = dU >= 0 ? 1 : -1;
  const arcAmp = Math.min(0.09, Math.max(0.025, dist * 0.16)) * arcSign;
  const inlandBiasU = 0.62;
  const inlandBiasV = 0.54;

  const isFromMap = request.mode === 'map-to-mission';
  const panStart = isFromMap ? 0.06 : 0.27;
  const panEnd = isFromMap ? 0.37 : 0.54;

  const panPos = (tNorm: number) => {
    const p = easeInOutQuint(clamp01((tNorm - panStart) / (panEnd - panStart)));
    const arcLift = Math.sin(p * Math.PI);
    const rawU = startU + dU * p + perpU * arcAmp * arcLift;
    const rawV = startV + dV * p + perpV * arcAmp * arcLift;
    const inlandWeight = arcLift * 0.26;
    return {
      u: rawU + (inlandBiasU - rawU) * inlandWeight,
      v: rawV + (inlandBiasV - rawV) * inlandWeight,
    };
  };

  const curPos = panPos(u);
  const prevPos = panPos(Math.max(0, u - 0.018));
  const rawVelX = (curPos.u - prevPos.u) * 2.5;
  const rawVelY = (curPos.v - prevPos.v) * 2.5;
  const rawVelMag = Math.hypot(rawVelX, rawVelY);
  const velCap = rawVelMag > 0.14 ? 0.14 / rawVelMag : 1.0;
  const cappedVelX = rawVelX * velCap;
  const cappedVelY = rawVelY * velCap;

  // Strictly 2 Zoom-In Beats (Beat 1 -> Crisp Mid-Altitude Hold -> Beat 2 Final Dive)
  let uvSpanX = midInSpanX;
  let zoomOutPulse = 0;
  let zoomInStep1Pulse = 0;
  let zoomInStep2Dive = 0;

  if (isFromMap) {
    // From Map: Pan over to target at cruise altitude -> Zoom-In Beat 1 -> Hold -> Zoom-In Beat 2
    const cruiseSpanX = Math.max(startSpanX, Math.min(0.76, Math.max(0.42, dist * 1.18)));

    if (u < 0.38) {
      // Smoothly lift only if user started zoomed tightly in; otherwise glide steadily across map
      const lift = smoothstep(0.04, 0.34, u);
      uvSpanX = startSpanX * Math.pow(cruiseSpanX / startSpanX, lift);
    } else if (u < 0.56) {
      // Zoom-In Beat 1: Cruise -> Mid-Altitude Lock
      const s1 = easeOutCubic((u - 0.38) / 0.18);
      uvSpanX = cruiseSpanX * Math.pow(midInSpanX / cruiseSpanX, s1);
      zoomInStep1Pulse = pulseEnvelope(u, 0.38, 0.56);
    } else if (u < 0.76) {
      // Mid-Altitude Hold: crisp view of destination + reticle lock
      uvSpanX = midInSpanX;
    } else {
      // Zoom-In Beat 2: Final plunge into target
      const s2 = Math.pow(clamp01((u - 0.76) / 0.24), 1.65);
      uvSpanX = midInSpanX * Math.pow(diveEndSpanX / midInSpanX, s2);
      zoomInStep2Dive = Math.pow(clamp01((u - 0.76) / 0.24), 1.25);
    }
  } else {
    // From Mission: Zoom-Out Step 1 -> Hold -> Zoom-Out Step 2 + Whip-Pan -> Zoom-In Beat 1 -> Hold -> Zoom-In Beat 2
    if (u < 0.08) {
      uvSpanX = startSpanX;
    } else if (u < 0.19) {
      const out1 = easeOutCubic((u - 0.08) / 0.11);
      uvSpanX = startSpanX * Math.pow(midOutSpanX / startSpanX, out1);
      zoomOutPulse = pulseEnvelope(u, 0.08, 0.19);
    } else if (u < 0.27) {
      uvSpanX = midOutSpanX;
    } else if (u < 0.43) {
      const out2 = easeInOutCubic((u - 0.27) / 0.16);
      uvSpanX = midOutSpanX * Math.pow(peakSpanX / midOutSpanX, out2);
      zoomOutPulse = pulseEnvelope(u, 0.27, 0.43) * 0.75;
    } else if (u < 0.54) {
      // Finish Whip-Pan at high cruise altitude before starting the 2-beat zoom-in
      uvSpanX = peakSpanX;
    } else if (u < 0.69) {
      // Zoom-In Beat 1: High Cruise -> Mid-Altitude Lock
      const in1 = easeOutCubic((u - 0.54) / 0.15);
      uvSpanX = peakSpanX * Math.pow(midInSpanX / peakSpanX, in1);
      zoomInStep1Pulse = pulseEnvelope(u, 0.54, 0.69);
    } else if (u < 0.84) {
      // Mid-Altitude Hold: crisp view of destination + reticle lock
      uvSpanX = midInSpanX;
    } else {
      // Zoom-In Beat 2: Final plunge into target
      const in2 = Math.pow(clamp01((u - 0.84) / 0.16), 1.65);
      uvSpanX = midInSpanX * Math.pow(diveEndSpanX / midInSpanX, in2);
      zoomInStep2Dive = Math.pow(clamp01((u - 0.84) / 0.16), 1.25);
    }
  }

  const whipActive = pulseEnvelope(u, panStart, panEnd);
  const preTriggerPulse = u < 0.12 ? Math.sin((u / 0.12) * Math.PI) : 0;
  const velMag = Math.hypot(cappedVelX, cappedVelY);
  const speedNorm = clamp01(velMag / 0.14);

  const canvasOpacity = isFromMap
    ? smoothstep(0.02, 0.15, u) * (1 - smoothstep(0.85, 1.0, u))
    : smoothstep(0.04, 0.17, u) * (1 - smoothstep(0.86, 1.0, u));

  // Smooth fade-in then fade-out of departing DOF blur (prevents 1-frame snap at u=0)
  const blurBgOpacity = isFromMap
    ? 0
    : smoothstep(0.0, 0.09, u) * (1 - smoothstep(0.11, 0.23, u)) * 0.86;

  // Smooth bottom-right Crew Lock Card entrance & exit with subtle slide + scale
  const hudIn = smoothstep(0.02, 0.13, u);
  const hudOutStart = isFromMap ? 0.24 : 0.26;
  const hudOut = 1 - smoothstep(hudOutStart, hudOutStart + 0.13, u);
  const hudOpacity = hudIn * hudOut;
  const hudOffsetY = (1 - hudIn) * 12 + (1 - hudOut) * 6;
  const hudScale = 0.97 + hudIn * 0.03;
  const hudTargetLocked = u >= 0.08;

  // Target Reticle appears cleanly as Zoom-In Beat 1 arrives, stays crisp during hold & Beat 2 start
  const retInStart = isFromMap ? 0.34 : 0.50;
  const retOutStart = isFromMap ? 0.82 : 0.87;
  const retIn = smoothstep(retInStart, retInStart + 0.11, u);
  const retOut = 1 - smoothstep(retOutStart, retOutStart + 0.08, u);
  const reticleOpacity = retIn * retOut;
  const reticleScale = 1.1 - retIn * 0.1 - (1 - retOut) * 0.08;

  // Gentle sunlit shutter kiss at the very end without washing out the map
  const shutterFlash =
    u >= 0.91 && u <= 0.99
      ? Math.sin(((u - 0.91) / 0.08) * Math.PI) * 0.26
      : 0;

  const rollDir = rawVelX >= 0 ? 1 : -1;
  const rollRad = rollDir * whipActive * 0.034 * speedNorm;
  const goldenActivity = Math.max(
    whipActive * 0.52,
    zoomOutPulse * 0.58,
    zoomInStep1Pulse * 0.28,
    zoomInStep2Dive * 0.36,
  );

  return {
    shader: {
      centerU: curPos.u,
      centerV: curPos.v,
      uvSpanX: Math.max(0.055, uvSpanX),
      velX: cappedVelX * (0.48 + whipActive * 0.72),
      velY: cappedVelY * (0.48 + whipActive * 0.72),
      rollRad,
      tilt: whipActive * 0.11 + zoomInStep2Dive * 0.04,
      aberration: Math.max(
        preTriggerPulse * 0.6,
        whipActive * 0.95,
        zoomOutPulse * 0.55,
        zoomInStep1Pulse * 0.32,
        zoomInStep2Dive * 0.34,
      ),
      radialBlur: Math.max(
        zoomOutPulse * 0.55,
        zoomInStep1Pulse * 0.28,
        zoomInStep2Dive * 0.36,
      ),
      warmTint: goldenActivity,
      exposureBoost: Math.max(whipActive * 0.52 * speedNorm, zoomInStep2Dive * 0.12),
      vignette: Math.max(preTriggerPulse * 0.38, zoomInStep2Dive * 0.34),
      sharpen: 0.78,
    },
    canvasOpacity,
    blurBgOpacity,
    hudOpacity,
    hudOffsetY,
    hudScale,
    hudTargetLocked,
    reticleOpacity,
    reticleScale,
    shutterFlash,
  };
}

/**
 * Full-screen GTA 6 Aerial Director overlay combining the GPU WebGL2 satellite shader,
 * Beat 1 bottom-right character lock HUD, Beat 3 target reticle, and instant skip.
 */
export function GTA6SwitchOverlay({
  request,
  onCommitDestination,
  onFinish,
  onCancelAudio,
}: GTA6SwitchOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GTA6SatelliteRenderer | null>(null);

  const blurLayerRef = useRef<HTMLDivElement | null>(null);
  const pinsLayerRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const containerRectRef = useRef<OverlayViewportRect>({
    width: 1280,
    height: 720,
    left: 0,
    top: 0,
  });

  const [hudLockedId, setHudLockedId] = useState<number | null>(null);
  const hudLocked = Boolean(request && hudLockedId === request.id);
  const hudLockedRef = useRef(false);
  const committedRef = useRef(false);
  const finishedRef = useRef(false);
  const startTimeRef = useRef<number>(0);

  const onCommitRef = useRef(onCommitDestination);
  const onFinishRef = useRef(onFinish);
  const onCancelAudioRef = useRef(onCancelAudio);

  useEffect(() => {
    onCommitRef.current = onCommitDestination;
    onFinishRef.current = onFinish;
    onCancelAudioRef.current = onCancelAudio;
  }, [onCancelAudio, onCommitDestination, onFinish]);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const durationMs = getDurationMs(request?.mode ?? 'map-to-mission', Boolean(reducedMotion));

  const completeNow = useCallback(
    (skipped: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (skipped) {
        onCancelAudioRef.current?.();
      }
      if (!committedRef.current) {
        committedRef.current = true;
        onCommitRef.current();
      }
      onFinishRef.current();
    },
    [],
  );

  // Allow instant skip via Enter, Space, Escape or click after initial 160ms beat
  useEffect(() => {
    if (!request) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (performance.now() - startTimeRef.current >= 160) {
          completeNow(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [completeNow, request]);

  // Persistent WebGL2 context & pre-uploaded Leonida mipmap texture (0ms lag on mission click)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const renderer = new GTA6SatelliteRenderer(canvas);
    rendererRef.current = renderer;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = rect.width || 1280;
      const h = rect.height || 720;
      containerRectRef.current = { width: w, height: h, left: rect.left, top: rect.top };
      // Cap transition canvas DPR at 1.25 for silky 60fps motion blur on HiDPI displays
      renderer.resize(w, h, 1.25);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    let disposed = false;
    preloadLeonidaMapTexture()
      .then((img) => {
        if (!disposed) {
          renderer.setMapImage(img);
        }
      })
      .catch(() => {
        // Ignore if image fails; DOM layers still complete transition cleanly
      });

    return () => {
      disposed = true;
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Animation loop driven when an active TransitionRequest is supplied
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!request) {
      if (canvas) canvas.style.opacity = '0';
      if (pinsLayerRef.current) pinsLayerRef.current.style.opacity = '0';
      if (blurLayerRef.current) blurLayerRef.current.style.opacity = '0';
      if (hudRef.current) hudRef.current.style.opacity = '0';
      if (reticleRef.current) reticleRef.current.style.opacity = '0';
      if (flashRef.current) flashRef.current.style.opacity = '0';
      return;
    }

    committedRef.current = false;
    finishedRef.current = false;
    hudLockedRef.current = false;

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        containerRectRef.current = {
          width: rect.width,
          height: rect.height,
          left: rect.left,
          top: rect.top,
        };
        rendererRef.current?.resize(rect.width, rect.height, 1.25);
      }
    }

    let disposed = false;
    let rafId = 0;

    startTimeRef.current = performance.now();
    const commitThreshold =
      request.mode === 'mission-to-map'
        ? 0.84
        : request.mode === 'map-to-mission'
          ? 0.85
          : 0.86;

    const tick = (now: number) => {
      if (disposed || finishedRef.current) return;

      const elapsed = now - startTimeRef.current;
      const u = clamp01(elapsed / durationMs);

      if (reducedMotion) {
        if (u >= 0.5 && !committedRef.current) {
          committedRef.current = true;
          onCommitRef.current();
        }
        if (flashRef.current) {
          flashRef.current.style.opacity = String(Math.sin(u * Math.PI) * 0.25);
        }
      } else {
        const overlayRect = containerRectRef.current;
        const frame = sampleFlightFrame(u, request, overlayRect);

        rendererRef.current?.render(frame.shader);
        if (canvas) canvas.style.opacity = frame.canvasOpacity.toFixed(3);

        if (pinsLayerRef.current) {
          pinsLayerRef.current.style.opacity = frame.canvasOpacity.toFixed(3);
          for (let i = 0; i < MISSIONS.length; i += 1) {
            const pinEl = pinRefs.current[i];
            if (!pinEl) continue;
            const m = MISSIONS[i];
            const pt = projectMapToScreen(
              m.mapCoords.x / 100,
              m.mapCoords.y / 100,
              frame.shader,
              overlayRect.width,
              overlayRect.height,
            );
            pinEl.style.transform = `translate3d(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
            if (request.mode !== 'mission-to-map' && i === request.toIndex) {
              pinEl.style.opacity = (1 - frame.reticleOpacity).toFixed(3);
            } else {
              pinEl.style.opacity = '1';
            }
          }
        }

        if (blurLayerRef.current) {
          blurLayerRef.current.style.opacity = frame.blurBgOpacity.toFixed(3);
        }
        if (hudRef.current) {
          hudRef.current.style.opacity = frame.hudOpacity.toFixed(3);
          hudRef.current.style.transform = `translate3d(0, ${frame.hudOffsetY.toFixed(1)}px, 0) scale(${frame.hudScale.toFixed(4)})`;
        }
        if (frame.hudTargetLocked && !hudLockedRef.current) {
          hudLockedRef.current = true;
          setHudLockedId(request.id);
        }
        if (reticleRef.current) {
          reticleRef.current.style.opacity = frame.reticleOpacity.toFixed(3);
          reticleRef.current.style.transform = `scale(${frame.reticleScale.toFixed(4)})`;
        }
        if (flashRef.current) {
          flashRef.current.style.opacity = frame.shutterFlash.toFixed(3);
        }

        if (u >= commitThreshold && !committedRef.current) {
          committedRef.current = true;
          onCommitRef.current();
        }
      }

      if (u >= 1) {
        completeNow(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
    };
  }, [completeNow, durationMs, reducedMotion, request]);

  const toMission = request?.toMission ?? MISSIONS[0];
  const fromMission = request?.fromMission ?? MISSIONS[0];
  const toChar = getMissionCharacter(toMission);
  const fromChar = getMissionCharacter(fromMission);
  const isSwitch = request?.mode === 'mission-to-mission';
  const isActive = Boolean(request);

  return (
    <div
      ref={containerRef}
      onClick={() => {
        if (isActive && performance.now() - startTimeRef.current >= 160) {
          completeNow(true);
        }
      }}
      title={isActive ? 'Click or press Enter/Space to skip' : undefined}
      className={`absolute inset-0 z-40 overflow-hidden select-none ${
        isActive ? 'cursor-pointer pointer-events-auto visible' : 'pointer-events-none invisible'
      }`}
    >
      {/* Beat 1 Golden Sunlit DOF Wash & Warm Amber Edge Glow (no expensive backdrop-blur) */}
      <div
        ref={blurLayerRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 bg-[#1f1505]/55"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(255, 212, 102, 0.24) 0%, rgba(245, 168, 46, 0.14) 48%, rgba(12, 9, 4, 0.78) 100%)',
            boxShadow:
              'inset 16px 0 44px rgba(245, 184, 46, 0.28), inset -16px 0 44px rgba(255, 122, 68, 0.26), inset 0 0 110px rgba(18, 12, 4, 0.72)',
          }}
        />
      </div>

      {/* Persistent GPU WebGL2 Satellite Whip-Pan + Radial Dive Canvas */}
      <canvas
        ref={canvasRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 w-full h-full block"
      />

      {/* Screen-Space Projected Mission Pins (stays glued 1:1 to map during zoom-out & zoom-in) */}
      <div
        ref={pinsLayerRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {request &&
          MISSIONS.map((mission, idx) => {
            const isFocusedPin = idx === request.toIndex;
            const isPassedPin =
              Boolean(request.completedMissions?.includes(mission.id)) ||
              (request.mode === 'mission-to-map' &&
                Boolean(request.markCompleted) &&
                mission.id === request.fromMission.id);

            return (
              <div
                key={mission.id}
                ref={(el) => {
                  pinRefs.current[idx] = el;
                }}
                style={{ left: 0, top: 0 }}
                className={`absolute flex flex-col items-center will-change-transform ${
                  isFocusedPin ? 'z-20' : 'z-10'
                }`}
              >
                {isFocusedPin && (
                  <div className="hud-glass-pill absolute bottom-full mb-2 px-2.5 py-0.5 border-[#ffb458]/70 text-[10.5px] font-gta font-bold tracking-[0.14em] uppercase whitespace-nowrap text-[#f8f6f2]">
                    {mission.number} • {mission.title}
                  </div>
                )}

                <div
                  className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-gta font-extrabold text-base sm:text-lg border-[2.5px] ${
                    isFocusedPin
                      ? 'bg-[#ffb458] text-[#120d1d] border-[#120d1d] ring-2 ring-[#f8f6f2] scale-115 shadow-[0_6px_18px_rgba(0,0,0,0.75)]'
                      : isPassedPin
                        ? 'bg-[#0d2624] text-[#5eead4] border-[#5eead4] ring-1 ring-[#0b0812] shadow-[0_3px_10px_rgba(0,0,0,0.7)]'
                        : 'bg-[#141020] text-[#f8f6f2] border-white/90 ring-1 ring-[#0b0812] shadow-[0_3px_10px_rgba(0,0,0,0.75)]'
                  }`}
                >
                  {mission.blipLetter}

                  {isPassedPin && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#5eead4] text-[#120d1d] flex items-center justify-center ring-2 ring-[#0b0812]">
                      <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* Beat 3: Straight-Down Satellite Target Lock Reticle (pin dead-center on map destination) */}
      {request && request.mode !== 'mission-to-map' && (
        <div
          ref={reticleRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
        >
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 flex items-center justify-center">
            {/* Crisp Rockstar Corner Bracket Target Ring centered directly over destination */}
            <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#f5b82e]" />
            <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#f5b82e]" />
            <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#f5b82e]" />
            <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#f5b82e]" />

            <span
              className="w-9 h-9 rounded-full flex items-center justify-center font-gta font-extrabold text-lg text-[#0a0b0d] ring-2 ring-white shadow-[0_0_24px_rgba(0,0,0,0.85)]"
              style={{ backgroundColor: toMission.accentHex }}
            >
              {toMission.blipLetter}
            </span>

            {/* Target District & Mission Telemetry anchored below the ring so center stays locked */}
            <div className="hud-glass-pill absolute top-full left-1/2 -translate-x-1/2 mt-3 px-5 py-2 border-[#ffb458]/50 text-center whitespace-nowrap">
              <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-[#ffb458]">
                {toMission.code} • {toMission.district}
              </div>
              <div className="font-gta font-extrabold text-xl sm:text-2xl uppercase tracking-wider text-[#f8f6f2] leading-tight">
                {toMission.title}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Beat 1 Bottom-Right GTA 6 Crew Lock Card */}
      {request && request.mode !== 'mission-to-map' && (
        <div
          ref={hudRef}
          style={{ opacity: 0 }}
          className="pointer-events-none absolute bottom-6 right-6 flex flex-col items-end gap-2 will-change-transform origin-bottom-right"
        >
          <div className="hud-glass-pill px-3.5 py-1 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#ffb458]">
              {isSwitch ? `${fromChar.name.split(' ').slice(-1)[0]} → ${toChar.name.split(' ').slice(-1)[0]}` : 'DEPLOYING'}
            </span>
            <span className="text-white/30">•</span>
            <span className="font-gta font-bold text-xs uppercase tracking-wider text-[#f8f6f2]">
              {toMission.code} • {toMission.title}
            </span>
          </div>

          <div className="relative flex items-end gap-2 p-2 rounded-2xl hud-glass-strong">
            <span className="px-2 py-0.5 bg-[#f8f6f2] text-[#120d1d] font-gta font-extrabold text-[10px] tracking-wider rounded-full shadow-md self-start -mt-2">
              R1
            </span>

            {isSwitch && (
              <>
                <MissionCharacterPortrait
                  mission={fromMission}
                  selected={!hudLocked}
                  isCurrent
                  size="md"
                />
                <span className="self-center -mx-1 z-20 w-4 h-4 rounded-full bg-[#0a0b0d] flex items-center justify-center ring-1 ring-white/25">
                  <Heart className="w-2.5 h-2.5 text-[#ff4fa3] fill-[#ff4fa3]" />
                </span>
              </>
            )}

            <MissionCharacterPortrait
              mission={toMission}
              selected={hudLocked || !isSwitch}
              size="md"
            />
          </div>
        </div>
      )}

      {/* Warm Sunlit Golden Dive Shutter Flash */}
      <div
        ref={flashRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 bg-[#ffebad]"
      />
    </div>
  );
}
