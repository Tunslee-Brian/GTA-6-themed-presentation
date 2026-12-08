import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  PATROL_ROUTES,
  ROADBLOCK_NODES,
  WANTED_TIERS,
  type PatrolRoute,
  type WantedLevel,
} from '../../data/wantedSystem';
import { pctToWorld, type CameraState } from '../../utils/leonidaMapCamera';

interface LeonidaPursuitLayerProps {
  wantedStars: WantedLevel;
  camera: CameraState;
  cameraRef: React.RefObject<CameraState>;
  paneWidth: number;
  paneHeight: number;
  anchorCoords: { x: number; y: number };
  hideChrome?: boolean;
}

interface CompiledRoute {
  closed: boolean;
  points: { x: number; y: number }[];
  cumLen: number[];
  totalLen: number;
  vertexProgress: number[];
  segAnglesDeg: number[];
}

interface JunctionBranch {
  routeIdx: number;
  progress: number;
  dir: 1 | -1;
}

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function lerpAngleDeg(current: number, target: number, t: number): number {
  const diff = normalizeDeg(target - current);
  return current + diff * t;
}

function compileRoute(route: PatrolRoute): CompiledRoute {
  const pts = route.points.map(([xp, yp]) => ({ x: xp, y: yp }));
  const segPts = route.closed ? [...pts, pts[0]] : pts;
  const cumLen: number[] = [0];
  const segAnglesDeg: number[] = [];
  let total = 0;

  for (let i = 1; i < segPts.length; i++) {
    const dx = segPts[i].x - segPts[i - 1].x;
    const dy = segPts[i].y - segPts[i - 1].y;
    total += Math.hypot(dx, dy);
    cumLen.push(total);
    segAnglesDeg.push((Math.atan2(dy, dx) * 180) / Math.PI);
  }

  const totalLen = Math.max(0.001, total);
  const vertexProgress = cumLen.map((d) => d / totalLen);

  return {
    closed: route.closed,
    points: segPts,
    cumLen,
    totalLen,
    vertexProgress,
    segAnglesDeg,
  };
}

function sampleCompiledRoute(
  route: CompiledRoute,
  progress01: number,
  forward: boolean,
): { xPct: number; yPct: number; headingDeg: number; cornerSlowdown: number; segIdx: number } {
  const clamped = Math.max(0, Math.min(1, progress01));
  const targetDist = clamped * route.totalLen;

  let segIdx = 0;
  for (let i = 1; i < route.cumLen.length; i++) {
    if (route.cumLen[i] >= targetDist) {
      segIdx = i - 1;
      break;
    }
    segIdx = i - 1;
  }

  const p0 = route.points[segIdx];
  const p1 = route.points[segIdx + 1] ?? p0;
  const d0 = route.cumLen[segIdx];
  const d1 = route.cumLen[segIdx + 1] ?? d0 + 0.001;
  const segFrac = (targetDist - d0) / Math.max(0.0001, d1 - d0);

  const xPct = p0.x + (p1.x - p0.x) * segFrac;
  const yPct = p0.y + (p1.y - p0.y) * segFrac;
  const baseHeading = route.segAnglesDeg[segIdx] ?? 0;
  const headingDeg = forward ? baseHeading : baseHeading + 180;

  // Decelerate smoothly when approaching or exiting sharp intersections
  const nextSegIdx = forward
    ? segIdx + 1 < route.segAnglesDeg.length
      ? segIdx + 1
      : route.closed
        ? 0
        : segIdx
    : segIdx - 1 >= 0
      ? segIdx - 1
      : route.closed
        ? route.segAnglesDeg.length - 1
        : segIdx;

  const angleDelta = Math.abs(
    normalizeDeg((route.segAnglesDeg[nextSegIdx] ?? baseHeading) - baseHeading),
  );
  const nearVertex = forward ? Math.max(0, (segFrac - 0.68) / 0.32) : Math.max(0, (0.32 - segFrac) / 0.32);
  const cornerSlowdown = 1 - Math.min(0.45, (angleDelta / 120) * 0.45 * nearVertex);

  return { xPct, yPct, headingDeg, cornerSlowdown, segIdx };
}

const COMPILED_ROUTES = PATROL_ROUTES.map(compileRoute);

/**
 * Precompute shared highway intersections so police cruisers can intelligently
 * switch onto connecting roads instead of following fixed single loops forever.
 */
const ROUTE_JUNCTIONS: JunctionBranch[][][] = (() => {
  const table: JunctionBranch[][][] = COMPILED_ROUTES.map((r) =>
    r.points.map(() => []),
  );

  for (let rA = 0; rA < COMPILED_ROUTES.length; rA++) {
    const routeA = COMPILED_ROUTES[rA];
    const countA = routeA.closed ? routeA.points.length - 1 : routeA.points.length;

    for (let vA = 0; vA < countA; vA++) {
      const pA = routeA.points[vA];

      for (let rB = 0; rB < COMPILED_ROUTES.length; rB++) {
        if (rA === rB) continue;
        const routeB = COMPILED_ROUTES[rB];
        const countB = routeB.closed ? routeB.points.length - 1 : routeB.points.length;

        for (let vB = 0; vB < countB; vB++) {
          const pB = routeB.points[vB];
          if (Math.hypot(pA.x - pB.x, pA.y - pB.y) <= 0.6) {
            const progB = routeB.vertexProgress[vB];
            if (routeB.closed || vB < countB - 1) {
              table[rA][vA].push({ routeIdx: rB, progress: progB, dir: 1 });
            }
            if (routeB.closed || vB > 0) {
              table[rA][vA].push({ routeIdx: rB, progress: progB, dir: -1 });
            }
          }
        }
      }
    }
  }

  return table;
})();

interface CopSimSeed {
  routeIdx: number;
  startProgress: number;
  startDir: 1 | -1;
  baseSpeed: number;
  sweepFreq: number;
  sweepAmp: number;
  isTactical: boolean;
}

const COP_SEEDS: CopSimSeed[] = [
  { routeIdx: 0, startProgress: 0.08, startDir: 1, baseSpeed: 0.012, sweepFreq: 1.4, sweepAmp: 12, isTactical: false },
  { routeIdx: 1, startProgress: 0.18, startDir: 1, baseSpeed: 0.014, sweepFreq: 1.6, sweepAmp: 14, isTactical: false },
  { routeIdx: 0, startProgress: 0.54, startDir: -1, baseSpeed: 0.013, sweepFreq: 1.3, sweepAmp: 11, isTactical: false },
  { routeIdx: 2, startProgress: 0.24, startDir: 1, baseSpeed: 0.013, sweepFreq: 1.5, sweepAmp: 13, isTactical: false },
  { routeIdx: 3, startProgress: 0.35, startDir: 1, baseSpeed: 0.015, sweepFreq: 1.7, sweepAmp: 15, isTactical: true },
  { routeIdx: 4, startProgress: 0.48, startDir: -1, baseSpeed: 0.016, sweepFreq: 1.5, sweepAmp: 14, isTactical: true },
  { routeIdx: 1, startProgress: 0.68, startDir: -1, baseSpeed: 0.017, sweepFreq: 1.8, sweepAmp: 16, isTactical: true },
  { routeIdx: 2, startProgress: 0.78, startDir: -1, baseSpeed: 0.015, sweepFreq: 1.4, sweepAmp: 12, isTactical: true },
  { routeIdx: 0, startProgress: 0.86, startDir: 1, baseSpeed: 0.018, sweepFreq: 1.9, sweepAmp: 17, isTactical: true },
];

interface ChopperSimSeed {
  sectorCenter: { x: number; y: number };
  orbitRxPct: number;
  orbitRyPct: number;
  angularSpeed: number;
  startAngle: number;
  tiltRad: number;
  searchFreq: number;
  reverseRotor: boolean;
}

/**
 * Helicopters patrol dedicated Leonida air sectors independently of mouse hover.
 */
const CHOPPER_SEEDS: ChopperSimSeed[] = [
  { sectorCenter: { x: 72.5, y: 52.0 }, orbitRxPct: 9.5, orbitRyPct: 7.0, angularSpeed: 0.28, startAngle: 0.4, tiltRad: 0.22, searchFreq: 1.15, reverseRotor: false },
  { sectorCenter: { x: 85.0, y: 49.0 }, orbitRxPct: 8.5, orbitRyPct: 8.0, angularSpeed: -0.24, startAngle: 2.5, tiltRad: -0.35, searchFreq: 1.35, reverseRotor: true },
  { sectorCenter: { x: 56.5, y: 63.5 }, orbitRxPct: 11.5, orbitRyPct: 9.0, angularSpeed: 0.21, startAngle: 4.3, tiltRad: 0.48, searchFreq: 1.5, reverseRotor: false },
  { sectorCenter: { x: 43.0, y: 62.5 }, orbitRxPct: 12.0, orbitRyPct: 10.0, angularSpeed: -0.19, startAngle: 5.5, tiltRad: -0.18, searchFreq: 1.65, reverseRotor: true },
];

/**
 * Real-time 60fps GTA 5 Tactical Pursuit Overlay on the Leonida Map:
 * - 1★–6★: Smart Police Cruisers (flashing red/blue + vision cones) with junction AI, corner braking & spacing
 * - 3★–6★: Spinning '+' Police Helicopters patrolling Leonida air sectors (independent of hover)
 * - 4★–6★: Search perimeter halo, highway bridge roadblocks, and edge lightbar glow
 */
export function LeonidaPursuitLayer({
  wantedStars,
  camera,
  cameraRef,
  paneWidth,
  paneHeight,
  anchorCoords,
  hideChrome = false,
}: LeonidaPursuitLayerProps) {
  const tier = WANTED_TIERS[wantedStars];

  // Mutable 60fps simulation state (updated directly via DOM transforms without React re-renders)
  const simRef = useRef({
    cops: COP_SEEDS.map((s) => {
      const sample = sampleCompiledRoute(COMPILED_ROUTES[s.routeIdx], s.startProgress, s.startDir === 1);
      return {
        routeIdx: s.routeIdx,
        progress: s.startProgress,
        dir: s.startDir,
        xPct: sample.xPct,
        yPct: sample.yPct,
        headingDeg: sample.headingDeg,
        junctionCooldown: 0,
      };
    }),
    chopperAngles: CHOPPER_SEEDS.map((s) => s.startAngle),
    perimeterCenter: { x: anchorCoords.x, y: anchorCoords.y },
    elapsedSec: 0,
  });

  const targetAnchorRef = useRef(anchorCoords);
  const starsRef = useRef(wantedStars);

  useLayoutEffect(() => {
    targetAnchorRef.current = anchorCoords;
    starsRef.current = wantedStars;
  }, [anchorCoords, wantedStars]);

  const copElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copConeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chopperElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const chopperBeamRefs = useRef<(HTMLDivElement | null)[]>([]);
  const perimeterElRef = useRef<HTMLDivElement | null>(null);
  const roadblockElRefs = useRef<(HTMLDivElement | null)[]>([]);

  const applyFrameToDom = useCallback(() => {
    const cam = cameraRef.current ?? camera;
    const stars = starsRef.current;
    const activeTier = WANTED_TIERS[stars];
    const sim = simRef.current;

    // 1. Update Search Perimeter Halo centered on committed pursuit anchor
    if (perimeterElRef.current) {
      if (stars >= 1 && activeTier.perimeterRadiusWorld > 0) {
        const pw = pctToWorld(sim.perimeterCenter.x, sim.perimeterCenter.y);
        const sx = cam.tx + pw.x * cam.scale;
        const sy = cam.ty + pw.y * cam.scale;
        const radiusPx = Math.max(46, Math.min(340, activeTier.perimeterRadiusWorld * cam.scale));
        const d = radiusPx * 2;
        perimeterElRef.current.style.opacity = '1';
        perimeterElRef.current.style.left = `${sx}px`;
        perimeterElRef.current.style.top = `${sy}px`;
        perimeterElRef.current.style.width = `${d}px`;
        perimeterElRef.current.style.height = `${d}px`;
      } else {
        perimeterElRef.current.style.opacity = '0';
      }
    }

    // 2. Update Police Cruisers along Leonida highways
    for (let i = 0; i < COP_SEEDS.length; i++) {
      const el = copElRefs.current[i];
      if (!el) continue;

      if (i >= activeTier.policeCount) {
        el.style.opacity = '0';
        continue;
      }

      const seed = COP_SEEDS[i];
      const state = sim.cops[i];
      const world = pctToWorld(state.xPct, state.yPct);
      const sx = cam.tx + world.x * cam.scale;
      const sy = cam.ty + world.y * cam.scale;

      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;

      const coneEl = copConeRefs.current[i];
      if (coneEl) {
        const sweepOffset = Math.sin(sim.elapsedSec * seed.sweepFreq + i * 1.3) * seed.sweepAmp;
        const coneScale = Math.max(0.8, Math.min(1.45, 0.72 + Math.sqrt(cam.scale) * 0.34));
        coneEl.style.transform = `rotate(${(state.headingDeg + sweepOffset).toFixed(1)}deg) scale(${coneScale.toFixed(2)})`;
      }
    }

    // 3. Update Police Helicopters (independent Leonida air sectors)
    for (let i = 0; i < CHOPPER_SEEDS.length; i++) {
      const el = chopperElRefs.current[i];
      if (!el) continue;

      if (i >= activeTier.chopperCount) {
        el.style.opacity = '0';
        continue;
      }

      const seed = CHOPPER_SEEDS[i];
      const theta = sim.chopperAngles[i];
      const localX = Math.cos(theta) * seed.orbitRxPct;
      const localY = (Math.sin(theta) + 0.25 * Math.sin(theta * 2)) * seed.orbitRyPct;
      const cosT = Math.cos(seed.tiltRad);
      const sinT = Math.sin(seed.tiltRad);

      const xPct = Math.max(12, Math.min(94, seed.sectorCenter.x + localX * cosT - localY * sinT));
      const yPct = Math.max(12, Math.min(92, seed.sectorCenter.y + localX * sinT + localY * cosT));

      const world = pctToWorld(xPct, yPct);
      const sx = cam.tx + world.x * cam.scale;
      const sy = cam.ty + world.y * cam.scale;

      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;

      const beamEl = chopperBeamRefs.current[i];
      if (beamEl) {
        const toSectorDeg =
          (Math.atan2(seed.sectorCenter.y - yPct, seed.sectorCenter.x - xPct) * 180) / Math.PI;
        const scanDeg = Math.sin(sim.elapsedSec * seed.searchFreq + i * 2.1) * 26;
        const beamScale = Math.max(0.85, Math.min(1.45, 0.78 + Math.sqrt(cam.scale) * 0.3));
        beamEl.style.transform = `rotate(${(toSectorDeg + scanDeg).toFixed(1)}deg) scale(${beamScale.toFixed(2)})`;
      }
    }

    // 4. Update Highway Roadblock Nodes (4★–6★)
    for (let i = 0; i < ROADBLOCK_NODES.length; i++) {
      const el = roadblockElRefs.current[i];
      if (!el) continue;

      if (i >= activeTier.roadblockCount) {
        el.style.opacity = '0';
        continue;
      }

      const node = ROADBLOCK_NODES[i];
      const world = pctToWorld(node.xPct, node.yPct);
      const sx = cam.tx + world.x * cam.scale;
      const sy = cam.ty + world.y * cam.scale;

      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${node.angleDeg}deg)`;
    }
  }, [camera, cameraRef]);

  // Synchronize immediately on zoom/pan camera changes or star changes
  useLayoutEffect(() => {
    applyFrameToDom();
  }, [applyFrameToDom, camera, paneHeight, paneWidth, wantedStars]);

  // Continuous 60fps smart pursuit loop
  useEffect(() => {
    if (wantedStars <= 0) {
      applyFrameToDom();
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const sim = simRef.current;
      const curStars = starsRef.current;
      const curTier = WANTED_TIERS[curStars];
      const speedMul = reducedMotion ? 0 : curTier.speedMultiplier;

      sim.elapsedSec += dt;

      // Gently update perimeter center only on committed mission changes
      const anchor = targetAnchorRef.current;
      const anchorLerp = reducedMotion ? 1 : Math.min(1, dt * 2.2);
      sim.perimeterCenter.x += (anchor.x - sim.perimeterCenter.x) * anchorLerp;
      sim.perimeterCenter.y += (anchor.y - sim.perimeterCenter.y) * anchorLerp;

      if (!reducedMotion) {
        for (let i = 0; i < curTier.policeCount && i < COP_SEEDS.length; i++) {
          const seed = COP_SEEDS[i];
          const state = sim.cops[i];
          const route = COMPILED_ROUTES[state.routeIdx];
          state.junctionCooldown = Math.max(0, state.junctionCooldown - dt);

          const currentSample = sampleCompiledRoute(route, state.progress, state.dir === 1);

          // Anti-clustering: yield if another cruiser is directly ahead on a similar heading
          let spacingFactor = 1.0;
          for (let j = 0; j < curTier.policeCount && j < COP_SEEDS.length; j++) {
            if (i === j) continue;
            const other = sim.cops[j];
            const dx = other.xPct - state.xPct;
            const dy = other.yPct - state.yPct;
            const dist = Math.hypot(dx, dy);
            if (dist < 4.5 && dist > 0.01) {
              const toOtherDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
              const inFront = Math.abs(normalizeDeg(toOtherDeg - state.headingDeg)) < 48;
              const sameWay = Math.abs(normalizeDeg(other.headingDeg - state.headingDeg)) < 60;
              if (inFront && sameWay) {
                spacingFactor = Math.min(spacingFactor, 0.35);
              }
            }
          }

          const effectiveSpeed =
            seed.baseSpeed * speedMul * currentSample.cornerSlowdown * spacingFactor;
          let nextP = state.progress + state.dir * effectiveSpeed * dt;

          if (route.closed) {
            if (nextP >= 1) nextP -= 1;
            else if (nextP < 0) nextP += 1;
          } else {
            if (nextP >= 1) {
              nextP = 1 - (nextP - 1);
              state.dir = -1;
            } else if (nextP <= 0) {
              nextP = -nextP;
              state.dir = 1;
            }
          }

          state.progress = nextP;

          // Smart Junction AI: evaluate turning onto intersecting roads to flank & spread coverage
          if (state.junctionCooldown <= 0) {
            const junctions = ROUTE_JUNCTIONS[state.routeIdx];
            for (let v = 0; v < junctions.length; v++) {
              const branches = junctions[v];
              if (branches.length === 0) continue;
              const vProg = route.vertexProgress[v];
              if (Math.abs(state.progress - vProg) < 0.012) {
                // Score each branch by proximity to pursuit zone + avoiding crowded routes
                let bestBranch: JunctionBranch | null = null;
                let bestScore = 0.25; // threshold so cruisers also continue straight naturally

                for (const branch of branches) {
                  const bRoute = COMPILED_ROUTES[branch.routeIdx];
                  const lookAhead = Math.max(
                    0,
                    Math.min(1, branch.progress + branch.dir * 0.08),
                  );
                  const aheadPt = sampleCompiledRoute(bRoute, lookAhead, branch.dir === 1);
                  const distToAnchor = Math.hypot(
                    aheadPt.xPct - anchor.x,
                    aheadPt.yPct - anchor.y,
                  );

                  let crowding = 0;
                  for (let k = 0; k < curTier.policeCount; k++) {
                    if (k !== i && sim.cops[k].routeIdx === branch.routeIdx) crowding += 1;
                  }

                  const flankBonus = curStars >= 3 ? Math.max(0, 1 - distToAnchor / 45) * 0.65 : 0.35;
                  const spreadBonus = Math.max(0, 0.45 - crowding * 0.22);
                  const score = flankBonus + spreadBonus + ((i + Math.floor(sim.elapsedSec)) % 3) * 0.08;

                  if (score > bestScore) {
                    bestScore = score;
                    bestBranch = branch;
                  }
                }

                if (bestBranch) {
                  state.routeIdx = bestBranch.routeIdx;
                  state.progress = bestBranch.progress;
                  state.dir = bestBranch.dir;
                  state.junctionCooldown = 4.8;
                } else {
                  state.junctionCooldown = 2.2;
                }
                break;
              }
            }
          }

          const updatedRoute = COMPILED_ROUTES[state.routeIdx];
          const updatedSample = sampleCompiledRoute(updatedRoute, state.progress, state.dir === 1);
          state.xPct = updatedSample.xPct;
          state.yPct = updatedSample.yPct;
          state.headingDeg = lerpAngleDeg(
            state.headingDeg,
            updatedSample.headingDeg,
            Math.min(1, dt * 8.5),
          );
        }

        for (let i = 0; i < CHOPPER_SEEDS.length; i++) {
          const seed = CHOPPER_SEEDS[i];
          sim.chopperAngles[i] += seed.angularSpeed * (0.75 + curStars * 0.06) * dt;
        }
      }

      applyFrameToDom();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyFrameToDom, wantedStars]);

  const strobeStyle = useMemo(
    () =>
      ({
        '--strobe-ms': `${Math.max(240, tier.strobeMs || 560)}ms`,
      }) as React.CSSProperties,
    [tier.strobeMs],
  );

  if (wantedStars <= 0) return null;

  return (
    <div
      aria-hidden="true"
      style={strobeStyle}
      className={`pointer-events-none absolute inset-0 z-[15] overflow-hidden transition-opacity duration-200 ${
        hideChrome ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle Peripheral Police Strobe Horizon (4★–6★) */}
      {wantedStars >= 4 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: wantedStars >= 6 ? 0.52 : wantedStars === 5 ? 0.34 : 0.2,
          }}
        >
          <div className="absolute inset-0 busted-lightbar-left" />
          <div className="absolute inset-0 busted-lightbar-right" />
        </div>
      )}

      {/* Active Sector Search Perimeter Halo */}
      <div
        ref={perimeterElRef}
        style={{ opacity: 0 }}
        className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 will-change-transform"
      >
        <div
          className={`w-full h-full rounded-full border-2 border-dashed gta-perimeter-rotate ${
            wantedStars >= 5
              ? 'border-[#ef4444]/65 shadow-[0_0_28px_rgba(239,68,68,0.22),inset_0_0_32px_rgba(37,137,255,0.16)]'
              : wantedStars >= 3
                ? 'border-[#38bdf8]/55 shadow-[0_0_22px_rgba(56,189,248,0.18)]'
                : 'border-white/25'
          }`}
        />
        {wantedStars >= 3 && (
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-[1px] bg-[#0a0b0d]/90 border border-white/20 font-mono-tech text-[8px] font-bold tracking-[0.18em] uppercase text-[#f5b82e] whitespace-nowrap shadow-md">
            {wantedStars >= 6 ? 'LOCKDOWN ZONE' : 'SEARCH PERIMETER'}
          </div>
        )}
      </div>

      {/* Highway Bridge Roadblocks (4★–6★) */}
      {ROADBLOCK_NODES.map((node, idx) => (
        <div
          key={node.id}
          ref={(el) => {
            roadblockElRefs.current[idx] = el;
          }}
          style={{ opacity: 0, left: 0, top: 0 }}
          className="absolute -ml-3.5 -mt-1.5 w-7 h-3 flex items-center justify-between px-0.5 bg-[#0a0b0d] border border-[#f5b82e]/85 shadow-[0_2px_8px_rgba(0,0,0,0.85)] will-change-transform"
        >
          <span className="w-1.5 h-1.5 rounded-full gta-cop-beacon" />
          <span className="h-[3px] flex-1 mx-0.5 bg-[repeating-linear-gradient(45deg,#ef4444_0_3px,#f5b82e_3px_6px)]" />
          <span className="w-1.5 h-1.5 rounded-full gta-cop-beacon-alt" />
        </div>
      ))}

      {/* GTA 5 Police Cruisers: Flashing Red/Blue Circles + Vision Cones */}
      {COP_SEEDS.map((seed, idx) => {
        const gradRedId = `cop-cone-red-${idx}`;
        const gradBlueId = `cop-cone-blue-${idx}`;
        const isAlt = idx % 2 === 1;

        return (
          <div
            key={`cop-unit-${idx}`}
            ref={(el) => {
              copElRefs.current[idx] = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform"
          >
            {/* GTA 5 Rotating Radar Vision Cone */}
            <div
              ref={(el) => {
                copConeRefs.current[idx] = el;
              }}
              className="absolute left-0 top-0 w-0 h-0 origin-[0_0]"
            >
              <svg
                width="84"
                height="84"
                viewBox="0 0 84 84"
                className="-mt-[42px] overflow-visible"
              >
                <defs>
                  <linearGradient id={gradRedId} x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#ff2244" stopOpacity="0.46" />
                    <stop offset="65%" stopColor="#ff2244" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#ff2244" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={gradBlueId} x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#2589ff" stopOpacity="0.48" />
                    <stop offset="65%" stopColor="#2589ff" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#2589ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 0 42 L 76 16 A 78 78 0 0 1 76 68 Z"
                  fill={`url(#${gradRedId})`}
                  className={isAlt ? 'gta-cone-b' : 'gta-cone-a'}
                />
                <path
                  d="M 0 42 L 76 16 A 78 78 0 0 1 76 68 Z"
                  fill={`url(#${gradBlueId})`}
                  className={isAlt ? 'gta-cone-a' : 'gta-cone-b'}
                />
              </svg>
            </div>

            {/* GTA 5 Flashing Red/Blue Circular Cruiser Blip */}
            <div className="relative -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
              <div
                className={`w-[17px] h-[17px] sm:w-[19px] sm:h-[19px] rounded-full border-[2.5px] border-[#0a0b0d] ring-1 ring-white/85 flex items-center justify-center ${
                  isAlt ? 'gta-cop-beacon-alt' : 'gta-cop-beacon'
                }`}
              >
                {seed.isTactical && wantedStars >= 4 ? (
                  <span className="w-1.5 h-1.5 rotate-45 bg-white shadow-sm" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-white/95" />
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* GTA 5 Police Helicopters: Spinning '+' Rotor Blip + Altitude Shadow + Searchlight */}
      {CHOPPER_SEEDS.map((seed, idx) => {
        const beamGradId = `heli-beam-${idx}`;
        const isHighLockdown = wantedStars >= 5;

        return (
          <div
            key={`chopper-unit-${idx}`}
            ref={(el) => {
              chopperElRefs.current[idx] = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform z-10"
          >
            {/* Aerial Searchlight Cone Sweeping Terrain Below */}
            <div
              ref={(el) => {
                chopperBeamRefs.current[idx] = el;
              }}
              className="absolute left-0 top-0 w-0 h-0 origin-[0_0]"
            >
              <svg
                width="124"
                height="96"
                viewBox="0 0 124 96"
                className="-mt-[48px] overflow-visible"
              >
                <defs>
                  <linearGradient id={beamGradId} x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop
                      offset="0%"
                      stopColor={isHighLockdown ? '#fef08a' : '#e0f2fe'}
                      stopOpacity="0.44"
                    />
                    <stop
                      offset="72%"
                      stopColor={isHighLockdown ? '#f5b82e' : '#38bdf8'}
                      stopOpacity="0.16"
                    />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 0 48 L 114 26 A 115 115 0 0 1 114 70 Z"
                  fill={`url(#${beamGradId})`}
                />
                <ellipse
                  cx="104"
                  cy="48"
                  rx="11"
                  ry="16"
                  fill={isHighLockdown ? 'rgba(254, 240, 138, 0.16)' : 'rgba(224, 242, 254, 0.16)'}
                />
              </svg>
            </div>

            {/* Ground Altitude Shadow ('+' silhouette offset below/right) */}
            <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 translate-x-[11px] translate-y-[15px] opacity-45 blur-[1px]">
              <svg
                width="26"
                height="26"
                viewBox="0 0 32 32"
                className={seed.reverseRotor ? 'gta-rotor-spin-reverse' : 'gta-rotor-spin'}
              >
                <path
                  d="M16 4 V28 M4 16 H28"
                  stroke="#000000"
                  strokeWidth="5.2"
                  strokeLinecap="square"
                />
              </svg>
            </div>

            {/* Crisp GTA 5 Spinning '+' Helicopter Radar Icon */}
            <div className="relative -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
              {/* Subtle rotor-disc wash ring */}
              <span className="absolute w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/30 bg-[#0a0b0d]/20" />

              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                className={`sm:w-[30px] sm:h-[30px] drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)] ${
                  seed.reverseRotor ? 'gta-rotor-spin-reverse' : 'gta-rotor-spin'
                }`}
              >
                {/* High-contrast black Rockstar outline */}
                <path
                  d="M16 3.5 V28.5 M3.5 16 H28.5"
                  stroke="#0a0b0d"
                  strokeWidth="7.2"
                  strokeLinecap="square"
                />
                {/* Crisp white/gold GTA 5 '+' Rotor Cross */}
                <path
                  d="M16 4.5 V27.5 M4.5 16 H27.5"
                  stroke={wantedStars >= 6 ? '#f5b82e' : '#f8fafc'}
                  strokeWidth="3.6"
                  strokeLinecap="square"
                />
              </svg>

              {/* Central Red/Blue Police Aviation Beacon */}
              <span
                className={`absolute w-2 h-2 rounded-full border border-[#0a0b0d] ${
                  idx % 2 === 0 ? 'gta-cop-beacon' : 'gta-cop-beacon-alt'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
