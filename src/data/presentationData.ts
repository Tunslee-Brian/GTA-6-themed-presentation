import { LOADING_CHARACTERS, type LoadingCharacter } from './loadingCharacters';

export type SlideId =
  | 'briefing-hero'
  | 'briefing-roadmap'
  | 'chart-workflow'
  | 'chart-citation'
  | 'chart-risks'
  | 'chart-conflict'
  | 'chart-readiness'
  | 'verdict-matrix'
  | 'wanted-simulator'
  | 'recommendations'
  | 'mission-finale';

export interface MissionConfig {
  id: 'briefing' | 'red-line' | 'heat-ethics' | 'system-gap' | 'verdict';
  number: string;
  code: string;
  title: string;
  subtitle: string;
  district: string;
  blipLetter: string;
  /** Coordinates on the stitched Leonida map (percentage 0..100 of 3328x4608) */
  mapCoords: { x: number; y: number };
  /** Percentage origin for satellite camera zoom */
  zoomOrigin: { xPct: number; yPct: number };
  accentHex: string;
  accentSecondaryHex: string;
  previewStat: string;
  previewLabel: string;
  summary: string;
  slides: SlideId[];
  /** Crew member portrait bound to this mission for GTA 6 character-switch HUD */
  characterId: 'minh-tuan' | 'bao-lam' | 'chi-thanh' | 'minh-quang';
  /** Highlight full Group 6 crew ensemble alongside the lead portrait (e.g. finale) */
  isCrewEnsemble?: boolean;
  /** Short tactical action label shown on the GTA 6 Quick-Switch prompt */
  switchTag: string;
}

export interface ChartDatum {
  id: string;
  label: string;
  shortLabel: string;
  percentage: number;
  count: number;
  color: string;
  tag?: string;
  insight: string;
}

export interface SurveyChartConfig {
  id: string;
  chartNumber: number;
  question: string;
  sampleLabel: string;
  totalRespondents: number;
  headlineStat: string;
  headlineLabel: string;
  takeaway: string;
  data: ChartDatum[];
}

export interface VerdictPillar {
  title: string;
  stat: string;
  detail: string;
}

export interface WantedScenario {
  id: string;
  hotkey: string;
  codename: string;
  category: string;
  studentAction: string;
  verdict: 'acceptable' | 'unacceptable';
  wantedStars: 0 | 5 | 6;
  stampTitle: string;
  statCitation: string;
  ethicalRule: string;
  explanation: string;
}

export interface RecommendationItem {
  code: string;
  title: string;
  target: string;
  metricBadge: string;
  description: string;
  accentHex: string;
}

export interface FullIntelSection {
  missionId: MissionConfig['id'];
  chapterLabel: string;
  title: string;
  keyStats: { value: string; label: string }[];
  paragraphs: string[];
  bullets?: string[];
}

export const RESEARCH_META = {
  group: 'Group 6',
  institution: 'FPT University',
  title: 'Ethical AI Use in Academic Assignments',
  subtitle: 'FPT University Student Perception Research',
  researchQuestion:
    'What do FPT University students consider acceptable and unacceptable uses of AI in academic assignments?',
  sampleSize: 40,
  conflictSampleSize: 39,
};

export const MISSIONS: MissionConfig[] = [
  {
    id: 'briefing',
    number: '01',
    code: 'MISSION 01',
    title: 'THE BRIEFING',
    subtitle: 'Context & Core Research Question',
    district: 'Vice Beach • FPTU Sector',
    blipLetter: 'B',
    mapCoords: { x: 90.5, y: 44.8 },
    zoomOrigin: { xPct: 90.5, yPct: 44.8 },
    accentHex: '#FF9B55',
    accentSecondaryHex: '#FFB458',
    previewStat: 'n = 40',
    previewLabel: 'FPTU Survey Sample',
    summary:
      'Generative AI reshapes higher education at FPT University—defining the core inquiry into academic integrity.',
    slides: ['briefing-hero', 'briefing-roadmap'],
    characterId: 'minh-tuan',
    switchTag: 'OPEN BRIEF',
  },
  {
    id: 'red-line',
    number: '02',
    code: 'MISSION 02',
    title: 'THE RED LINE',
    subtitle: 'Acceptable vs. Unacceptable Boundaries',
    district: 'Downtown Vice',
    blipLetter: 'R',
    mapCoords: { x: 70.0, y: 51.5 },
    zoomOrigin: { xPct: 70.0, yPct: 51.5 },
    accentHex: '#5EEAD4',
    accentSecondaryHex: '#FFB458',
    previewStat: '82.5%',
    previewLabel: 'Human-Controlled AI Use',
    summary:
      'Students draw a clear boundary between AI-assisted ideation and blind automation, with 0% exempting AI from citation.',
    slides: ['chart-workflow', 'chart-citation'],
    characterId: 'bao-lam',
    switchTag: 'AUDIT LINE',
  },
  {
    id: 'heat-ethics',
    number: '03',
    code: 'MISSION 03',
    title: 'HEAT & ETHICS',
    subtitle: 'Ethical Risks & Moral Backbone',
    district: 'Neon District',
    blipLetter: 'H',
    mapCoords: { x: 57.0, y: 72.2 },
    zoomOrigin: { xPct: 57.0, yPct: 72.2 },
    accentHex: '#F36A78',
    accentSecondaryHex: '#C9349B',
    previewStat: '71.8%',
    previewLabel: 'Reject Unethical AI Outputs',
    summary:
      'Data leaks (55%), IP risks (52.5%), and skill erosion (52.5%) top student fears—yet 71.8% actively defend ethical standards.',
    slides: ['chart-risks', 'chart-conflict'],
    characterId: 'chi-thanh',
    switchTag: 'SCAN ETHICS',
  },
  {
    id: 'system-gap',
    number: '04',
    code: 'MISSION 04',
    title: 'SYSTEM GAP',
    subtitle: 'Academic Fairness & University Training',
    district: 'Leonida Bay',
    blipLetter: 'G',
    mapCoords: { x: 36.2, y: 71.2 },
    zoomOrigin: { xPct: 36.2, yPct: 71.2 },
    accentHex: '#C4B5FD',
    accentSecondaryHex: '#FF9B55',
    previewStat: '62.5%',
    previewLabel: 'Policy-Practice Gap',
    summary:
      'While 35% praise current rules, 62.5% report abstract theory or "sink-or-swim" gaps lacking hands-on ethical scenarios.',
    slides: ['chart-readiness'],
    characterId: 'minh-quang',
    switchTag: 'SYSTEM GAP',
  },
  {
    id: 'verdict',
    number: '05',
    code: 'MISSION 05',
    title: 'THE VERDICT',
    subtitle: 'Findings, Wanted Simulator & Finale',
    district: 'Starfish Island',
    blipLetter: 'V',
    mapCoords: { x: 82.8, y: 53.0 },
    zoomOrigin: { xPct: 82.8, yPct: 53.0 },
    accentHex: '#FFB458',
    accentSecondaryHex: '#5EEAD4',
    previewStat: '0★ vs 5★',
    previewLabel: 'Live Ethics Simulator',
    summary:
      'Synthesizing the research answer, testing live student scenarios in the Wanted Level Simulator, and closing with action items.',
    slides: ['verdict-matrix', 'wanted-simulator', 'recommendations', 'mission-finale'],
    characterId: 'minh-tuan',
    isCrewEnsemble: true,
    switchTag: 'FINAL VERDICT',
  },
];

/** Look up the crew character bound to a mission (falls back safely to the first member). */
export function getMissionCharacter(mission: MissionConfig): LoadingCharacter {
  return LOADING_CHARACTERS.find((c) => c.id === mission.characterId) ?? LOADING_CHARACTERS[0];
}

export const SURVEY_CHARTS: Record<
  'workflow' | 'citation' | 'ethicalRisks' | 'moralConflict' | 'universityReadiness',
  SurveyChartConfig
> = {
  workflow: {
    id: 'chart-1',
    chartNumber: 1,
    question:
      'How do you typically handle AI tools (ChatGPT, Claude, Copilot...) when completing coursework or projects?',
    sampleLabel: '40 responses • Single choice',
    totalRespondents: 40,
    headlineStat: '82.5%',
    headlineLabel: 'KEEP HUMAN CONTROL',
    takeaway:
      '82.5% (45% + 37.5%) treat AI as a brainstorming or drafting assistant while retaining human verification and ownership. Only 12.5% surrender full control.',
    data: [
      {
        id: 'brainstorm',
        label:
          'Use AI to suggest ideas/outlines, then independently research and write all content.',
        shortLabel: 'AI Outlining + Independent Writing',
        percentage: 45.0,
        count: 18,
        color: '#5EEAD4',
        tag: 'ACCEPTABLE',
        insight:
          'Most popular approach (18/40): AI sparks direction, but the student owns all research and writing.',
      },
      {
        id: 'verify-edit',
        label:
          'Let AI generate content/code, then thoroughly verify, edit, and cite sources in full.',
        shortLabel: 'AI Draft/Code + Audit & Citation',
        percentage: 37.5,
        count: 15,
        color: '#FFB458',
        tag: 'ACCEPTABLE',
        insight:
          'Co-pilot workflow (15/40): acceptable only when backed by rigorous review, editing, and full attribution.',
      },
      {
        id: 'over-rely',
        label:
          'Rely almost entirely on AI to produce outputs and submit right away with minimal review.',
        shortLabel: 'Full AI Reliance & Blind Submit',
        percentage: 12.5,
        count: 5,
        color: '#F36A78',
        tag: 'UNACCEPTABLE',
        insight:
          'Red-line violation (5/40): passive delegation without verification undermines academic integrity.',
      },
      {
        id: 'no-ai',
        label: 'Actively avoid AI to develop personal independent thinking.',
        shortLabel: 'Zero AI / Self-Reliant Growth',
        percentage: 5.0,
        count: 2,
        color: '#C4B5FD',
        tag: 'AI-FREE',
        insight:
          'Strict self-reliance (2/40): prioritizes unassisted cognitive conditioning over speed.',
      },
    ],
  },
  citation: {
    id: 'chart-2',
    chartNumber: 2,
    question: 'When must students be required to cite AI usage in academic work?',
    sampleLabel: '40 responses • Single choice',
    totalRespondents: 40,
    headlineStat: '0.0%',
    headlineLabel: 'EXEMPT CITATION',
    takeaway:
      'Zero respondents (0%) view AI like uncredited Google Search. 100% support mandatory citation depending on contribution depth—47.5% even for core ideas.',
    data: [
      {
        id: 'core-ideas',
        label: 'When using AI to obtain core ideas.',
        shortLabel: 'Core Ideas from AI',
        percentage: 47.5,
        count: 19,
        color: '#5EEAD4',
        tag: 'STRICT',
        insight:
          'Nearly half (19/40) enforce disclosure as soon as AI shapes the foundational thesis or outline.',
      },
      {
        id: 'partial-content',
        label: 'When using AI to write part of the content.',
        shortLabel: 'Partial Content Generation',
        percentage: 30.0,
        count: 12,
        color: '#FF9B55',
        tag: 'PARTIAL',
        insight:
          '12/40 require citation whenever AI directly generates paragraphs, snippets, or partial sections.',
      },
      {
        id: 'full-work',
        label: 'When using AI to generate the entire submission.',
        shortLabel: 'Entire Work Generated',
        percentage: 20.0,
        count: 8,
        color: '#FFB458',
        tag: 'FULL DRAFT',
        insight:
          '8/40 set the mandatory disclosure threshold at full-artifact AI generation.',
      },
      {
        id: 'whenever-ai',
        label: 'Always — whenever AI is used at all.',
        shortLabel: 'Every Single AI Use',
        percentage: 2.5,
        count: 1,
        color: '#C4B5FD',
        tag: 'ZERO-GAP',
        insight:
          '1/40 demands universal transparency regardless of how minor the AI assistance is.',
      },
      {
        id: 'no-cite',
        label: 'No disclosure needed (AI is a support tool like Google Search).',
        shortLabel: 'No Citation Needed (Google Search)',
        percentage: 0.0,
        count: 0,
        color: '#F36A78',
        tag: '0% CONSENSUS',
        insight:
          '0/40 agreed: students unanimously reject hiding AI behind the "just a search engine" excuse.',
      },
    ],
  },
  ethicalRisks: {
    id: 'chart-3',
    chartNumber: 3,
    question:
      'What are the biggest ethical risks students face when overusing AI in study and research? (Max 2)',
    sampleLabel: '40 responses • Multi-select (up to 2)',
    totalRespondents: 40,
    headlineStat: '55.0%',
    headlineLabel: '#1 DATA PRIVACY RISK',
    takeaway:
      'Students worry beyond grades: data leakage (55%), IP infringement (52.5%), cognitive decline (52.5%), and unverified bias (40%) reveal long-term awareness.',
    data: [
      {
        id: 'data-leak',
        label: 'Uploading personal info or sensitive internal data to public AI models.',
        shortLabel: 'Leaking Personal / Sensitive Data',
        percentage: 55.0,
        count: 22,
        color: '#C9349B',
        tag: '#1 CRITICAL',
        insight:
          'Top concern (22/40): pasting private credentials, client files, or internal datasets into public LLMs.',
      },
      {
        id: 'ip-infringement',
        label: 'Unintentional or intentional intellectual property (IP) infringement.',
        shortLabel: 'Intellectual Property Infringement',
        percentage: 52.5,
        count: 21,
        color: '#F36A78',
        tag: 'TIED #2 HIGH',
        insight:
          'Tied second (21/40): unattributed reuse of copyrighted code, prose, or proprietary training outputs.',
      },
      {
        id: 'skill-erosion',
        label: 'Gradual loss of independent thinking, complex problem-solving & creativity.',
        shortLabel: 'Losing Independent Thinking & Creativity',
        percentage: 52.5,
        count: 21,
        color: '#FF9B55',
        tag: 'TIED #2 HIGH',
        insight:
          'Tied second (21/40): long-term cognitive atrophy from outsourcing deep analytical struggle.',
      },
      {
        id: 'hallucination-bias',
        label: 'Accepting inaccurate info or AI-generated bias without verification.',
        shortLabel: 'Accepting AI Bias & Hallucinations',
        percentage: 40.0,
        count: 16,
        color: '#FFB458',
        tag: 'ELEVATED',
        insight:
          '16/40 warn against blindly trusting plausible-sounding fabrications or algorithmic bias.',
      },
    ],
  },
  moralConflict: {
    id: 'chart-4',
    chartNumber: 4,
    question:
      'If AI produces a working solution/code that conflicts with your design principles or personal ethics, how do you respond?',
    sampleLabel: '39 responses • Single choice',
    totalRespondents: 39,
    headlineStat: '71.8%',
    headlineLabel: 'DEFEND ETHICAL STANDARDS',
    takeaway:
      '71.8% (41% modify + 30.8% rebuild) refuse to compromise ethics for convenience—demonstrating strong technical resilience against 17.9% who prioritize speed.',
    data: [
      {
        id: 'modify-ethics',
        label:
          'Analyze risks and proactively modify the AI solution to satisfy both effectiveness and ethics.',
        shortLabel: 'Analyze Risks & Modify Ethically',
        percentage: 41.0,
        count: 16,
        color: '#5EEAD4',
        tag: 'ETHICAL',
        insight:
          'Leading response (16/39): combine engineering judgment with ethical refactoring.',
      },
      {
        id: 'rebuild-scratch',
        label: 'Reject the AI answer and rebuild the solution independently from scratch.',
        shortLabel: 'Reject AI & Rebuild from Scratch',
        percentage: 30.8,
        count: 12,
        color: '#C4B5FD',
        tag: 'ETHICAL',
        insight:
          'Principled stance (12/39): zero tolerance for solutions that violate design or moral standards.',
      },
      {
        id: 'ignore-ethics',
        label: 'Ignore ethics/principles as long as the output is fast and effective.',
        shortLabel: 'Ignore Ethics for Fast Output',
        percentage: 17.9,
        count: 7,
        color: '#F36A78',
        tag: 'HIGH HEAT',
        insight:
          'Warning minority (7/39): deadline pressure tempts shortcuts around ethical guardrails.',
      },
      {
        id: 'follow-majority',
        label: 'Rely on the majority decision or instructor/team guidance.',
        shortLabel: 'Defer to Majority / Instructor',
        percentage: 10.3,
        count: 4,
        color: '#FFB458',
        tag: 'PASSIVE',
        insight:
          'Uncertain group (4/39): depends on external authority rather than personal ethical conviction.',
      },
    ],
  },
  universityReadiness: {
    id: 'chart-5',
    chartNumber: 5,
    question:
      'How do you evaluate current university training on "AI Ethics" and "Tech Resilience" in the curriculum?',
    sampleLabel: '40 responses • Single choice',
    totalRespondents: 40,
    headlineStat: '62.5%',
    headlineLabel: 'REPORT TRAINING GAPS',
    takeaway:
      '62.5% (42.5% theory-only + 20% underemphasized) highlight a critical gap between abstract policy warnings and hands-on real-world practice.',
    data: [
      {
        id: 'theory-only',
        label: 'Still limited to abstract theory / generic warnings; lacks real-world practical cases.',
        shortLabel: 'Theory-Only / Lacks Real Cases',
        percentage: 42.5,
        count: 17,
        color: '#FF9B55',
        tag: 'SYSTEM GAP',
        insight:
          'Plurality verdict (17/40): students hear warnings, yet lack concrete case-study drills.',
      },
      {
        id: 'well-integrated',
        label: 'Well-integrated across courses with clear academic integrity regulations.',
        shortLabel: 'Well-Integrated with Clear Rules',
        percentage: 35.0,
        count: 14,
        color: '#5EEAD4',
        tag: 'SOLID BASE',
        insight:
          'Positive foundation (14/40): existing regulations establish clear baseline expectations.',
      },
      {
        id: 'sink-or-swim',
        label: 'Underemphasized; students mostly "sink or swim" and bear responsibility alone.',
        shortLabel: 'Underemphasized ("Sink or Swim")',
        percentage: 20.0,
        count: 8,
        color: '#F36A78',
        tag: 'SYSTEM GAP',
        insight:
          '8/40 feel unguided when navigating nuanced real-world AI dilemmas in projects.',
      },
      {
        id: 'unnecessary',
        label: 'Unnecessary; strictly a matter of personal self-discipline, no training needed.',
        shortLabel: 'Unnecessary (Personal Self-Control)',
        percentage: 2.5,
        count: 1,
        color: '#C4B5FD',
        tag: 'MINORITY',
        insight:
          'Only 1/40 believes institutions should stay out of AI ethics education completely.',
      },
    ],
  },
};

export const VERDICT_MATRIX: {
  acceptable: VerdictPillar[];
  unacceptable: VerdictPillar[];
} = {
  acceptable: [
    {
      title: 'Ideation & Cognitive Co-Pilot',
      stat: '45.0%',
      detail:
        'Using AI to brainstorm ideas, map outlines, and expand initial angles—then independently researching and authoring all content.',
    },
    {
      title: 'Verification & Ethical Ownership',
      stat: '37.5% • 71.8%',
      detail:
        'Reviewing, testing, and refactoring AI-generated text or code to meet accuracy, design, and personal ethical standards.',
    },
    {
      title: 'Mandatory Transparency & Citation',
      stat: '47.5% • 100%',
      detail:
        'Explicitly declaring and citing AI contributions whenever core ideas, partial text, or generated drafts assist the assignment.',
    },
  ],
  unacceptable: [
    {
      title: 'Passive Copy-Paste Delegation',
      stat: '12.5%',
      detail:
        'Outsourcing entire assignments to AI and submitting outputs directly without human verification, editing, or critical review.',
    },
    {
      title: 'Privacy, IP & Ethical Shortcuts',
      stat: '55.0% • 17.9%',
      detail:
        'Uploading confidential/personal data to public LLMs, infringing IP, or ignoring design ethics simply for fast results.',
    },
    {
      title: 'Concealing AI Authorship',
      stat: '0% EXEMPT',
      detail:
        'Withholding AI citations or misrepresenting AI-generated work as 100% original independent research.',
    },
  ],
};

export const WANTED_SCENARIOS: WantedScenario[] = [
  {
    id: 'outline-partner',
    hotkey: '1',
    codename: 'OUTLINE PARTNER',
    category: 'Ideation Workflow',
    studentAction:
      'Prompts ChatGPT to brainstorm 3 essay structures, then closes AI, reads peer-reviewed papers, and writes the entire paper independently.',
    verdict: 'acceptable',
    wantedStars: 0,
    stampTitle: 'MISSION PASSED',
    statCitation: '45.0% Consensus (Chart 1) • Cite core ideas (47.5%, Chart 2)',
    ethicalRule: 'HUMAN COGNITIVE OWNERSHIP',
    explanation:
      'AI acts strictly as an ideation catalyst. The student retains full intellectual authorship, critical research, and citation integrity.',
  },
  {
    id: 'audit-and-cite',
    hotkey: '2',
    codename: 'AUDIT & REFACTOR',
    category: 'Code & Drafting',
    studentAction:
      'Uses Copilot for boilerplate code, catches an insecure pattern, rewrites it to match clean architecture rules, and cites AI in the README.',
    verdict: 'acceptable',
    wantedStars: 0,
    stampTitle: 'MISSION PASSED',
    statCitation: '37.5% Audit Workflow (Chart 1) + 41.0% Ethical Refactor (Chart 4)',
    ethicalRule: 'VERIFIED MASTERY & TRANSPARENCY',
    explanation:
      'Demonstrates both technical competence and ethical transparency—actively inspecting, fixing, and disclosing AI assistance.',
  },
  {
    id: 'one-click-submit',
    hotkey: '3',
    codename: 'ONE-CLICK SUBMIT',
    category: 'Academic Integrity',
    studentAction:
      'Feeds the assignment rubric to an LLM, copies the generated 1,500-word report verbatim, and uploads it to LMS 5 minutes before deadline.',
    verdict: 'unacceptable',
    wantedStars: 5,
    stampTitle: 'BUSTED',
    statCitation: 'Rejected as Unacceptable — only 12.5% admit blind reliance (Chart 1)',
    ethicalRule: 'PASSIVE DELEGATION VIOLATION',
    explanation:
      'Zero human verification, zero independent synthesis, and zero transparency. Classic academic dishonesty that erodes problem-solving skills.',
  },
  {
    id: 'sensitive-data-drop',
    hotkey: '4',
    codename: 'DATA BREACH DROP',
    category: 'Privacy & Security',
    studentAction:
      'Pastes real enterprise internship datasets, API keys, and classmates’ personal emails into a public AI chat to debug a capstone dashboard.',
    verdict: 'unacceptable',
    wantedStars: 6,
    stampTitle: 'BUSTED',
    statCitation: '#1 Ethical Risk flagged by 55.0% of respondents (Chart 3)',
    ethicalRule: 'CONFIDENTIAL DATA LEAKAGE',
    explanation:
      'Public AI models risk exposing sensitive internal or personal records. Always anonymize or use local/approved sandboxes.',
  },
  {
    id: 'speed-over-ethics',
    hotkey: '5',
    codename: 'SPEED OVER ETHICS',
    category: 'Moral Conflict',
    studentAction:
      'AI writes a scraper that bypasses site rate-limits and scrapes private profiles; student keeps it anyway because "it compiles and runs fast."',
    verdict: 'unacceptable',
    wantedStars: 5,
    stampTitle: 'BUSTED',
    statCitation: 'Rejected by 71.8% (Chart 4) • Only 17.9% sacrifice ethics for speed',
    ethicalRule: 'DESIGN & ETHICAL COMPROMISE',
    explanation:
      'Working code is not ethical code. Tech resilience requires rejecting or refactoring flawed AI shortcuts regardless of deadline pressure.',
  },
  {
    id: 'ghost-authorship',
    hotkey: '6',
    codename: 'GHOST AUTHORSHIP',
    category: 'Citation Transparency',
    studentAction:
      'Uses Claude to draft two core literature review sections, swaps a few synonyms, and submits with no AI disclosure—"like using Google Search."',
    verdict: 'unacceptable',
    wantedStars: 6,
    stampTitle: 'BUSTED',
    statCitation: '0.0% accept "No citation needed" (Chart 2) • 100% demand disclosure',
    ethicalRule: 'CONCEALED AI CONTRIBUTION',
    explanation:
      'Not a single surveyed student equated uncredited AI drafting to a search engine. Concealing AI authorship breaks academic trust.',
  },
];

export const RECOMMENDATIONS: RecommendationItem[] = [
  {
    code: 'ACTION 01',
    title: 'Course-Specific AI Citation Standards',
    target: 'University & Academic Affairs',
    metricBadge: 'Closes 47.5% / 100% Citation Need',
    description:
      'Publish clear, subject-by-subject AI disclosure templates (for essays, coding labs, and capstones) so students know exactly when and how to cite.',
    accentHex: '#5EEAD4',
  },
  {
    code: 'ACTION 02',
    title: 'Hands-On "Tech Resilience" Case Labs',
    target: 'Curriculum & Workshops',
    metricBadge: 'Bridges 62.5% Training Gap',
    description:
      'Replace abstract policy warnings with real-world ethical dilemma drills: auditing biased outputs, protecting sensitive data, and refactoring flawed AI code.',
    accentHex: '#FF9B55',
  },
  {
    code: 'ACTION 03',
    title: 'Process- & Critical-Thinking Assessment',
    target: 'Lecturers & Grading Rubrics',
    metricBadge: 'Protects 52.5% Skill Integrity',
    description:
      'Shift evaluation toward oral defenses, iterative commit histories, and critical reasoning checks—rewarding authentic student mastery over polished final files.',
    accentHex: '#F36A78',
  },
];

export const FULL_INTEL_SECTIONS: FullIntelSection[] = [
  {
    missionId: 'briefing',
    chapterLabel: 'SECTION 01 // INTRODUCTION & CONTEXT',
    title: 'Generative AI Turning Point at FPT University',
    keyStats: [
      { value: '40', label: 'Students Surveyed' },
      { value: '3', label: 'Research Themes' },
      { value: '5', label: 'Survey Charts' },
    ],
    paragraphs: [
      'The rapid rise of Generative AI tools such as ChatGPT, Claude, and GitHub Copilot is creating a major inflection point across higher education. For students at FPT University—an environment consistently at the forefront of modern technology adoption—integrating AI into coursework assignments and capstone projects has become commonplace.',
      'However, this rapid adoption introduces unprecedented challenges in academic ethics: drawing a clear boundary between using technology to amplify human thinking versus over-relying on AI in ways that lead to dependency or academic dishonesty.',
      'To examine student awareness and perspectives on integrity in the digital era, this study surveyed 40 FPT University students. The analysis addresses the central research question: "What do FPT University students consider acceptable and unacceptable uses of AI in academic assignments?"',
    ],
  },
  {
    missionId: 'red-line',
    chapterLabel: 'SECTION 2.1 // THEME 1: ACCEPTABLE VS. UNACCEPTABLE USE',
    title: 'Human Control & Citation Transparency',
    keyStats: [
      { value: '45.0%', label: 'Ideation + Self-Write' },
      { value: '37.5%', label: 'AI Draft + Audit/Cite' },
      { value: '0.0%', label: 'Exempt from Citation' },
    ],
    paragraphs: [
      'Results from Chart 1 demonstrate clear student awareness regarding how AI should be handled during academic work. Exactly 45.0% (18 respondents) use AI to brainstorm ideas or outlines before independently researching and writing all content. Another 37.5% (15 respondents) allow AI to generate initial text or code, but always inspect, edit thoroughly, and cite sources in full.',
      'Combined, these two groups account for 82.5% of respondents, establishing the dominant standard: AI is acceptable when it operates as an assistive tool while the learner retains active control. Conversely, 12.5% (5 respondents) admit relying almost completely on AI and submitting outputs with little verification—behavior widely deemed unacceptable by the academic community—while 5.0% (2 respondents) avoid AI entirely to build personal thinking.',
      'Regarding citation rules (Chart 2), students strongly endorse transparency: 47.5% require citing AI when obtaining core ideas, 30.0% when AI writes part of the content, 20.0% when AI generates the entire submission, and 2.5% whenever AI is used at all. Notably, 0% claimed no disclosure is needed (treating AI like Google Search), confirming strong consensus on academic transparency.',
    ],
  },
  {
    missionId: 'heat-ethics',
    chapterLabel: 'SECTION 2.2 // THEME 2: INFLUENCING FACTORS & ETHICS',
    title: 'Perceived Risks & Ethical Resilience',
    keyStats: [
      { value: '55.0%', label: 'Data Privacy Risk' },
      { value: '52.5%', label: 'IP & Skill Loss' },
      { value: '71.8%', label: 'Defend Ethics (n=39)' },
    ],
    paragraphs: [
      'When evaluating the greatest ethical risks of overusing AI (Chart 3, up to two selections), students identified uploading personal data or sensitive internal information to public AI models (55.0%, 22 responses) and unintentional or intentional intellectual property infringement (52.5%, 21 responses) as their top two concerns.',
      'Equally, 52.5% (21 responses) feared gradually losing independent thinking, complex problem-solving, and personal creativity, while 40.0% (16 responses) flagged accepting inaccurate or biased AI outputs without verification. This reflects a mature, multi-dimensional outlook covering both immediate academic accuracy and long-term career safety.',
      'In scenarios where AI generates working code or solutions that conflict with personal ethics or design principles (Chart 4, n = 39), 41.0% (16 respondents) analyze risks and proactively modify the AI solution to satisfy both effectiveness and ethical standards, while 30.8% (12 respondents) reject the AI answer outright and rebuild from scratch. Over 71% (71.8%) uphold ethical resilience, compared to 17.9% (7 respondents) who prioritize speed over ethics and 10.3% (4 respondents) who defer to majority or instructor guidance.',
    ],
  },
  {
    missionId: 'system-gap',
    chapterLabel: 'SECTION 2.3 // THEME 3: ACADEMIC FAIRNESS & TRAINING',
    title: 'Bridging the University Policy-Practice Gap',
    keyStats: [
      { value: '42.5%', label: 'Theory-Only Warnings' },
      { value: '20.0%', label: '"Sink or Swim"' },
      { value: '35.0%', label: 'Well-Integrated' },
    ],
    paragraphs: [
      'Evaluating how universities currently equip students with "AI Ethics" and "Tech Resilience" (Chart 5, n = 40), 42.5% (17 respondents) observe that instruction remains stuck at abstract theory or generic warnings without real-world practical scenarios.',
      'An additional 20.0% (8 respondents) feel this training is underemphasized, leaving students largely to "sink or swim" and bear responsibility alone. Together, 62.5% indicate an instructional gap.',
      'While 35.0% (14 respondents) believe integrity rules are well-integrated into courses and only 2.5% (1 respondent) view formal training as unnecessary, the overall findings highlight an urgent gap between high-level policy and practical classroom readiness.',
    ],
  },
  {
    missionId: 'verdict',
    chapterLabel: 'SECTIONS 3 & 4 // RESEARCH ANSWER & RECOMMENDATIONS',
    title: 'Synthesis, Verdict & Institutional Roadmap',
    keyStats: [
      { value: '3', label: 'Acceptable Pillars' },
      { value: '3', label: 'Unacceptable Lines' },
      { value: '3', label: 'FPTU Action Items' },
    ],
    paragraphs: [
      'Synthesizing the survey data answers the research question through two unmistakable behavioral boundaries. FPT University students view AI as a capable learning assistant rather than a replacement for human effort. The dividing line between ethical use and academic misconduct rests on learner autonomy (verification and revision) and transparency (full citation).',
      'To close the 62.5% practical training gap, university leadership and faculty should publish detailed course-level AI citation guidelines, embed real-world "Tech Resilience" dilemma labs into the curriculum, and evolve grading toward process verification and critical thinking defenses rather than final-product inspection alone.',
    ],
    bullets: [
      'Acceptable: Ideation & outlining partner (45%), verified & edited AI drafts/code (37.5% / 41%), and explicit AI source citation (47.5%–100%).',
      'Unacceptable: Blind AI delegation without verification (12.5%), leaking sensitive data or ignoring design/IP ethics (55% / 52.5% / 17.9%), and concealing AI authorship (0% exempt).',
    ],
  },
];
