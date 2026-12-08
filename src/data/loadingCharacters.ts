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
  /** Focus point (CSS object-position) for zoomed roster portrait thumbnails */
  avatarObjectPosition: string;
  /** Short category badge displayed in the Crew Role Showcase */
  projectRoleBadge: string;
  /** Real academic/project team role displayed in the Crew Role Showcase */
  projectRole: string;
  /** Concise summary of the member's ownership in Group 6 */
  projectSummary: string;
  /** Key deliverables / tasks contributed to the project */
  contributions: string[];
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
    accentHex: '#FF9B55',
    accentSecondaryHex: '#C9349B',
    avatarObjectPosition: '58% 12%',
    projectRoleBadge: '01 // TEAM LEAD',
    projectRole: 'Team Leader & Web Architect',
    projectSummary:
      'Directed project vision, interactive GTA VI web architecture, and final integration across all research missions.',
    contributions: [
      'Designed PS5 & GTA VI interactive presentation experience',
      'Coordinated survey milestones, timeline & team alignment',
      'Synthesized final verdict framework & institutional roadmap',
    ],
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
    accentHex: '#5EEAD4',
    accentSecondaryHex: '#F36A78',
    avatarObjectPosition: '53% 14%',
    projectRoleBadge: '02 // RESEARCH & DATA',
    projectRole: 'Survey Lead & Data Analyst',
    projectSummary:
      'Led FPT University student survey distribution (n = 40) and quantified behavioral boundaries around AI workflows.',
    contributions: [
      'Designed 5-chart questionnaire on AI use & citation ethics',
      'Cleaned and analyzed n = 40 / n = 39 student responses',
      'Authored Chart 1–2 insights on human control & disclosure',
    ],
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
    accentHex: '#F36A78',
    accentSecondaryHex: '#FFB458',
    avatarObjectPosition: '50% 13%',
    projectRoleBadge: '03 // ETHICS & CONTENT',
    projectRole: 'Ethics Researcher & Content Strategist',
    projectSummary:
      'Investigated ethical risk patterns, privacy/IP trade-offs, and the 62.5% university curriculum readiness gap.',
    contributions: [
      'Compiled full academic literature & policy context report',
      'Analyzed data privacy (55%), IP & moral conflict findings',
      'Crafted Wanted Level Simulator scenarios & ethical rules',
    ],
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
    accentHex: '#C4B5FD',
    accentSecondaryHex: '#FF9B55',
    avatarObjectPosition: '41% 13%',
    projectRoleBadge: '04 // VISUALS & DELIVERY',
    projectRole: 'Visual Designer & Presenter',
    projectSummary:
      'Shaped visual storytelling, character asset direction, and live classroom presentation flow & Q&A defense.',
    contributions: [
      'Directed visual assets, character staging & Vice City aesthetic',
      'Structured mission slide pacing for live classroom projection',
      'Led live demo walkthrough & interactive audience polling',
    ],
  },
];
