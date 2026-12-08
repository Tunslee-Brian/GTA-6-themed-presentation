import { LEONIDA_BASE_H, LEONIDA_BASE_W } from './gta6ShaderRenderer';
import type { MapCameraSnapshot } from '../components/presentation/GTA6SwitchOverlay';

export interface CameraState {
  scale: number;
  tx: number;
  ty: number;
}

export function pctToWorld(xPct: number, yPct: number): { x: number; y: number } {
  return {
    x: (xPct / 100) * LEONIDA_BASE_W,
    y: (yPct / 100) * LEONIDA_BASE_H,
  };
}

export function computePaneMetrics(paneWidth: number, paneHeight: number) {
  const w = Math.max(320, paneWidth);
  const h = Math.max(240, paneHeight);
  const fullScale = Math.min((w - 28) / LEONIDA_BASE_W, (h - 28) / LEONIDA_BASE_H);
  const metroScale = Math.max(fullScale * 1.72, (w * 0.94) / LEONIDA_BASE_W);
  const minScale = fullScale * 0.65;
  const maxScale = Math.max(metroScale * 3.2, fullScale * 6.0);
  return { w, h, fullScale, metroScale, minScale, maxScale };
}

/**
 * Permissive interactive pan & zoom clamp: allows dragging any edge of the island
 * past the viewport center with generous ocean margin for effortless panning and cursor-zooming.
 */
export function clampMapCamera(
  next: CameraState,
  metrics: ReturnType<typeof computePaneMetrics>,
): CameraState {
  const scale = Math.max(metrics.minScale, Math.min(metrics.maxScale, next.scale));

  const minCenterX = -0.22 * LEONIDA_BASE_W;
  const maxCenterX = 1.22 * LEONIDA_BASE_W;
  const minCenterY = -0.18 * LEONIDA_BASE_H;
  const maxCenterY = 1.18 * LEONIDA_BASE_H;

  const minTx = metrics.w / 2 - maxCenterX * scale;
  const maxTx = metrics.w / 2 - minCenterX * scale;
  const minTy = metrics.h / 2 - maxCenterY * scale;
  const maxTy = metrics.h / 2 - minCenterY * scale;

  return {
    scale,
    tx: Math.min(maxTx, Math.max(minTx, next.tx)),
    ty: Math.min(maxTy, Math.max(minTy, next.ty)),
  };
}

/**
 * Tighter framing clamp for automatic overview resets so the island fills the map pane cleanly.
 */
export function clampOverviewCamera(
  next: CameraState,
  metrics: ReturnType<typeof computePaneMetrics>,
): CameraState {
  const scale = Math.max(metrics.minScale, Math.min(metrics.maxScale, next.scale));
  const mapW = LEONIDA_BASE_W * scale;
  const mapH = LEONIDA_BASE_H * scale;

  const tx =
    mapW <= metrics.w
      ? (metrics.w - mapW) / 2
      : Math.min(0, Math.max(metrics.w - mapW, next.tx));
  const ty =
    mapH <= metrics.h
      ? (metrics.h - mapH) / 2
      : Math.min(0, Math.max(metrics.h - mapH, next.ty));

  return { scale, tx, ty };
}

export function computeDefaultMetroCamera(
  paneWidth: number,
  paneHeight: number,
  paneLeft = 0,
  paneTop = 0,
  centerPct: { x: number; y: number } = { x: 64.0, y: 58.0 },
): MapCameraSnapshot {
  const metrics = computePaneMetrics(paneWidth, paneHeight);
  const world = pctToWorld(centerPct.x, centerPct.y);
  const cam = clampOverviewCamera(
    {
      scale: metrics.metroScale,
      tx: metrics.w / 2 - world.x * metrics.metroScale,
      ty: metrics.h / 2 - world.y * metrics.metroScale,
    },
    metrics,
  );
  return {
    ...cam,
    paneWidth: metrics.w,
    paneHeight: metrics.h,
    paneLeft,
    paneTop,
  };
}
