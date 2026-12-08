import { mediaUrl } from '../utils/mediaUrl';

export interface ParallaxVector {
  x: string;
  y: string;
  scale: number;
}

export interface LoadingCharacter {
  id: string;
  name: string;
  role: string;
  tagline: string;
  bgSrc: string;
  fgSrc: string;
  /** CSS clip-path polygon creating GTA 6's tilted cinematic matte frame */
  frameClipPath: string;
  /** Independent 2.5D parallax drift for background plate vs foreground cutout */
  motion: {
    bgFrom: ParallaxVector;
    bgTo: ParallaxVector;
    fgFrom: ParallaxVector;
    fgTo: ParallaxVector;
  };
  /** Placement of the character + role HUD so it never overlaps the subject */
  captionAlign: 'left' | 'right';
  /** Vice City accent gradient/glow tailored to each artwork */
  accentHex: string;
  accentSecondaryHex: string;
}

export const LOADING_SLIDE_DURATION_MS = 7800;

export const LOADING_CHARACTERS: LoadingCharacter[] = [
  {
    id: 'minh-tuan',
    name: 'Minh Tuấn',
    role: 'THE MASTERMIND',
    tagline: 'Precision. Timing. Not a single second wasted.',
    bgSrc: mediaUrl('media/loading/characters/minh-tuan-bg.webp'),
    fgSrc: mediaUrl('media/loading/characters/minh-tuan-fg.png'),
    // Left-down to right-up subtle GTA 6 cinematic tilt
    frameClipPath: 'polygon(2.2% 7.4%, 97.8% 3.6%, 97.8% 95.6%, 2.2% 93.4%)',
    motion: {
      bgFrom: { x: '-1.6%', y: '0.4%', scale: 1.07 },
      bgTo: { x: '1.6%', y: '-0.4%', scale: 1.11 },
      fgFrom: { x: '1.8%', y: '0.8%', scale: 1.01 },
      fgTo: { x: '-1.2%', y: '-0.4%', scale: 1.06 },
    },
    captionAlign: 'left',
    accentHex: '#ff8a3d',
    accentSecondaryHex: '#ff4fa3',
  },
  {
    id: 'bao-lam',
    name: 'Nguyễn Đắc Bảo Lâm',
    role: 'THE ROBBER',
    tagline: 'Loyal to the crew — trigger-ready on every corner.',
    bgSrc: mediaUrl('media/loading/characters/bao-lam-bg.webp'),
    fgSrc: mediaUrl('media/loading/characters/bao-lam-fg.png'),
    // Counter-tilt: left-up to right-down
    frameClipPath: 'polygon(2.2% 4.0%, 97.8% 7.6%, 97.8% 93.2%, 2.2% 95.8%)',
    motion: {
      bgFrom: { x: '1.6%', y: '0.3%', scale: 1.07 },
      bgTo: { x: '-1.8%', y: '-0.3%', scale: 1.11 },
      fgFrom: { x: '-1.5%', y: '0.6%', scale: 1.0 },
      fgTo: { x: '1.4%', y: '-0.5%', scale: 1.06 },
    },
    captionAlign: 'left',
    accentHex: '#38bdf8',
    accentSecondaryHex: '#ff5ea8',
  },
  {
    id: 'chi-thanh',
    name: 'Nguyễn Phúc Chí Thanh',
    role: 'NIGHTLIFE KINGPIN',
    tagline: 'Every VIP room in Vice City runs on his tab.',
    bgSrc: mediaUrl('media/loading/characters/chi-thanh-bg.webp'),
    fgSrc: mediaUrl('media/loading/characters/chi-thanh-fg.png'),
    // Left-down to right-up tilt
    frameClipPath: 'polygon(2.2% 7.6%, 97.8% 3.8%, 97.8% 95.8%, 2.2% 93.0%)',
    motion: {
      bgFrom: { x: '-1.5%', y: '-0.3%', scale: 1.08 },
      bgTo: { x: '1.7%', y: '0.4%', scale: 1.12 },
      fgFrom: { x: '1.5%', y: '0.7%', scale: 1.01 },
      fgTo: { x: '-1.3%', y: '-0.5%', scale: 1.065 },
    },
    captionAlign: 'left',
    accentHex: '#ff4fa3',
    accentSecondaryHex: '#facc15',
  },
  {
    id: 'minh-quang',
    name: 'Trần Vũ Minh Quang',
    role: 'STREET FENCE',
    tagline: 'Heavy gold, rare stock, and connections on every block.',
    bgSrc: mediaUrl('media/loading/characters/minh-quang-bg.webp'),
    fgSrc: mediaUrl('media/loading/characters/minh-quang-fg.png'),
    // Counter-tilt: left-up to right-down
    frameClipPath: 'polygon(2.2% 3.8%, 97.8% 7.4%, 97.8% 93.4%, 2.2% 95.6%)',
    motion: {
      bgFrom: { x: '1.5%', y: '0.4%', scale: 1.07 },
      bgTo: { x: '-1.6%', y: '-0.4%', scale: 1.11 },
      fgFrom: { x: '-1.4%', y: '0.8%', scale: 1.01 },
      fgTo: { x: '1.5%', y: '-0.4%', scale: 1.06 },
    },
    captionAlign: 'right',
    accentHex: '#c084fc',
    accentSecondaryHex: '#f59e0b',
  },
];
