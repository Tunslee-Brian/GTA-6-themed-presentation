export type WantedLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WantedTierMeta {
  level: WantedLevel;
  codename: string;
  dispatchLine: string;
  accentHex: string;
  policeCount: number;
  chopperCount: number;
  roadblockCount: number;
  strobeMs: number;
  /** Search perimeter radius in Leonida world units (BASE_W = 1000) */
  perimeterRadiusWorld: number;
  /** Speed multiplier for ground & air pursuit units */
  speedMultiplier: number;
}

export const WANTED_TIERS: Record<WantedLevel, WantedTierMeta> = {
  0: {
    level: 0,
    codename: 'STANDBY // CLEAR',
    dispatchLine: 'LCPD Scanner Quiet • No Active Pursuit',
    accentHex: '#9ca3af',
    policeCount: 0,
    chopperCount: 0,
    roadblockCount: 0,
    strobeMs: 0,
    perimeterRadiusWorld: 0,
    speedMultiplier: 0,
  },
  1: {
    level: 1,
    codename: 'LOCAL HEAT',
    dispatchLine: 'Unit Dispatched • Visual Sweep Initiated',
    accentHex: '#C4B5FD',
    policeCount: 1,
    chopperCount: 0,
    roadblockCount: 0,
    strobeMs: 860,
    perimeterRadiusWorld: 68,
    speedMultiplier: 0.55,
  },
  2: {
    level: 2,
    codename: 'SQUAD PURSUIT',
    dispatchLine: 'Cruisers Converging • Red/Blue Strobe Active',
    accentHex: '#FFB458',
    policeCount: 3,
    chopperCount: 0,
    roadblockCount: 0,
    strobeMs: 680,
    perimeterRadiusWorld: 92,
    speedMultiplier: 0.68,
  },
  3: {
    level: 3,
    codename: 'AIR SUPPORT',
    dispatchLine: 'Chopper Eagle-1 Airborne • Searchlight Sweep',
    accentHex: '#FF9B55',
    policeCount: 4,
    chopperCount: 1,
    roadblockCount: 0,
    strobeMs: 520,
    perimeterRadiusWorld: 118,
    speedMultiplier: 0.8,
  },
  4: {
    level: 4,
    codename: 'NOOSE ALERT',
    dispatchLine: 'Tactical Units + Bridge Roadblocks Deployed',
    accentHex: '#F87572',
    policeCount: 6,
    chopperCount: 2,
    roadblockCount: 2,
    strobeMs: 410,
    perimeterRadiusWorld: 145,
    speedMultiplier: 0.92,
  },
  5: {
    level: 5,
    codename: 'FEDERAL MANHUNT',
    dispatchLine: 'Heavy Airborne Net • Full District Perimeter',
    accentHex: '#F36A78',
    policeCount: 7,
    chopperCount: 3,
    roadblockCount: 4,
    strobeMs: 320,
    perimeterRadiusWorld: 172,
    speedMultiplier: 1.04,
  },
  6: {
    level: 6,
    codename: 'LEONIDA LOCKDOWN',
    dispatchLine: 'MAX 6★ CONTAINMENT • ALL UNITS ENGAGED',
    accentHex: '#FFB458',
    policeCount: 9,
    chopperCount: 4,
    roadblockCount: 5,
    strobeMs: 250,
    perimeterRadiusWorld: 205,
    speedMultiplier: 1.16,
  },
};

/**
 * Automatic 6-star wanted escalation:
 * - On Map/Crew with 0 completed missions: 0★ standby
 * - Entering a mission adds +1★ active heat (e.g. Mission 01 -> 1★, Mission 05 -> 5★)
 * - Completing all 5 missions unlocks 6★ MAX LEONIDA LOCKDOWN across Map & Missions
 */
export function computeAutoWantedStars(
  completedCount: number,
  viewMode: 'map' | 'mission' | 'crew',
): WantedLevel {
  if (completedCount >= 5) return 6;
  if (viewMode === 'mission') {
    return Math.min(6, Math.max(1, completedCount + 1)) as WantedLevel;
  }
  return Math.min(6, Math.max(0, completedCount)) as WantedLevel;
}

export interface PatrolRoute {
  id: string;
  closed: boolean;
  /** Waypoints in Leonida map percentage coordinates [xPct, yPct] */
  points: [number, number][];
}

/**
 * Highway- and causeway-aligned patrol circuits traced along real roads on leonida-map.webp.
 */
export const PATROL_ROUTES: PatrolRoute[] = [
  {
    id: 'vice-metro-loop',
    closed: true,
    points: [
      [90.5, 44.8],
      [88.2, 44.3],
      [77.2, 44.3],
      [74.5, 44.8],
      [72.2, 48.0],
      [70.0, 51.5],
      [74.8, 51.4],
      [78.2, 51.8],
      [82.8, 53.0],
      [88.4, 54.2],
      [90.2, 49.4],
    ],
  },
  {
    id: 'downtown-neon-corridor',
    closed: true,
    points: [
      [70.0, 51.5],
      [70.1, 56.5],
      [68.5, 62.5],
      [64.5, 67.5],
      [60.2, 70.4],
      [57.0, 72.2],
      [54.5, 69.8],
      [54.0, 58.6],
      [60.5, 51.5],
    ],
  },
  {
    id: 'bay-expressway-loop',
    closed: true,
    points: [
      [57.0, 72.2],
      [54.5, 69.8],
      [49.8, 66.8],
      [44.8, 64.0],
      [40.8, 67.5],
      [36.2, 71.2],
      [33.8, 63.0],
      [38.8, 54.0],
      [44.5, 52.8],
      [54.0, 58.6],
    ],
  },
  {
    id: 'north-highway-sweep',
    closed: false,
    points: [
      [27.6, 34.1],
      [36.5, 42.8],
      [44.5, 52.8],
      [60.5, 51.5],
      [70.0, 51.5],
      [74.5, 44.8],
      [88.2, 44.3],
    ],
  },
  {
    id: 'starfish-south-interstate',
    closed: false,
    points: [
      [82.8, 53.0],
      [74.8, 51.4],
      [70.0, 51.5],
      [70.1, 56.5],
      [68.5, 62.5],
      [64.5, 67.5],
      [57.0, 72.2],
      [58.1, 82.4],
    ],
  },
];

export interface RoadblockNode {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  angleDeg: number;
}

/**
 * Tactical causeway & bridge chokepoints activated at 4★–6★.
 */
export const ROADBLOCK_NODES: RoadblockNode[] = [
  {
    id: 'rb-starfish',
    label: 'STARFISH BRIDGE',
    xPct: 76.6,
    yPct: 51.6,
    angleDeg: 8,
  },
  {
    id: 'rb-north-causeway',
    label: 'NORTH CAUSEWAY',
    xPct: 80.2,
    yPct: 44.3,
    angleDeg: 2,
  },
  {
    id: 'rb-interstate',
    label: 'VICE INTERSTATE',
    xPct: 69.2,
    yPct: 59.8,
    angleDeg: 102,
  },
  {
    id: 'rb-grassrivers',
    label: 'GRASSRIVERS PASS',
    xPct: 44.6,
    yPct: 58.6,
    angleDeg: 90,
  },
  {
    id: 'rb-south-beach',
    label: 'SOUTH BEACH LINK',
    xPct: 86.4,
    yPct: 53.8,
    angleDeg: 162,
  },
];
