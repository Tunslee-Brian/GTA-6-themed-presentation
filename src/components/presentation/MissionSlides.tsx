import { motion } from 'framer-motion';
import { Home, MapPin } from 'lucide-react';
import {
  MISSIONS,
  RECOMMENDATIONS,
  RESEARCH_META,
  SURVEY_CHARTS,
  VERDICT_MATRIX,
  type SlideId,
} from '../../data/presentationData';
import { RockstarDonutPanel, RockstarRiskBarChart } from './RockstarCharts';
import { WantedSimulator } from './WantedSimulator';
import { soundEngine } from '../../utils/soundEngine';
import { mediaUrl } from '../../utils/mediaUrl';
import type { WantedLevel } from '../../data/wantedSystem';

interface MissionSlidesProps {
  slideId: SlideId;
  onReturnToMap: () => void;
  onBackToPS5: () => void;
  onTriggerWantedSpike?: (stars: WantedLevel | null) => void;
}

/**
 * Renders the 11 editorial & frosted-glass presentation screens with clean projector legibility.
 */
export function MissionSlides({
  slideId,
  onReturnToMap,
  onBackToPS5,
  onTriggerWantedSpike,
}: MissionSlidesProps) {
  switch (slideId) {
    case 'briefing-hero':
      return <BriefingHeroSlide />;
    case 'briefing-roadmap':
      return <BriefingRoadmapSlide />;
    case 'chart-workflow':
      return <WorkflowChartSlide />;
    case 'chart-citation':
      return <CitationChartSlide />;
    case 'chart-risks':
      return <RisksChartSlide />;
    case 'chart-conflict':
      return <ConflictChartSlide />;
    case 'chart-readiness':
      return <SystemGapSlide />;
    case 'verdict-matrix':
      return <VerdictMatrixSlide />;
    case 'wanted-simulator':
      return <WantedSimulator onTriggerWantedSpike={onTriggerWantedSpike} />;
    case 'recommendations':
      return <RecommendationsSlide />;
    case 'mission-finale':
      return (
        <MissionFinaleSlide
          onReturnToMap={onReturnToMap}
          onBackToPS5={onBackToPS5}
        />
      );
  }
}

/* ========================================================================== */
/* MISSION 01 // THE BRIEFING                                                 */
/* ========================================================================== */

function BriefingHeroSlide() {
  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
      {/* Left: Open Editorial Research Question Spread (No Outer Box) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="lg:col-span-7 flex flex-col justify-between gap-7"
      >
        <div>
          <div className="flex items-center gap-3 mb-3 text-xs font-semibold tracking-[0.18em] uppercase text-[#ffb458]">
            <span>FPT University Study</span>
            <span className="text-white/30">•</span>
            <span className="text-white/60">Central Research Question</span>
          </div>

          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.14] text-[#f8f6f2] tracking-tight">
            “What do FPT University students consider{' '}
            <span className="text-[#5eead4] underline decoration-[#5eead4]/55 underline-offset-4">
              acceptable
            </span>{' '}
            and{' '}
            <span className="text-[#f36a78] underline decoration-[#f36a78]/55 underline-offset-4">
              unacceptable
            </span>{' '}
            uses of AI in academic assignments?”
          </h1>

          <p className="mt-5 text-sm sm:text-base text-white/72 max-w-2xl leading-relaxed">
            As ChatGPT, Claude, and GitHub Copilot become routine across coursework and capstones,
            drawing a clear boundary between cognitive assistance and passive delegation is essential
            to protecting academic integrity.
          </p>
        </div>

        {/* Open Horizontal Statistical Ledger separated by 1px Editorial Rules */}
        <div className="pt-5 border-t border-white/14 grid grid-cols-3 gap-4 divide-x divide-white/12">
          {[
            { value: 'n = 40', label: 'FPTU Respondents', color: '#FFB458' },
            { value: '03', label: 'Research Themes', color: '#5EEAD4' },
            { value: '05', label: 'Survey Datasets', color: '#F36A78' },
          ].map((kpi, i) => (
            <div key={kpi.label} className={i > 0 ? 'pl-5' : ''}>
              <div
                className="font-gta font-extrabold text-3xl sm:text-4xl leading-none tabular-nums"
                style={{ color: kpi.color }}
              >
                {kpi.value}
              </div>
              <div className="mt-1.5 text-xs font-medium text-white/58">{kpi.label}</div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Right: Clean Floating Artwork Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="lg:col-span-5 relative min-h-[280px] sm:min-h-[340px] rounded-3xl overflow-hidden border border-white/14 shadow-[0_24px_60px_rgba(4,2,10,0.65)] flex flex-col justify-end"
      >
        <img
          src={mediaUrl('media/gta6-ps5-hero.jpg')}
          alt="Leonida Edition Visual"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,8,18,0.08) 0%, rgba(59,20,107,0.35) 55%, rgba(11,8,18,0.94) 100%)',
          }}
        />
        <div className="relative z-10 p-6">
          <div className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#ffb458]">
            Brief 01 • Context
          </div>
          <div className="mt-1 font-gta font-extrabold text-2xl sm:text-3xl uppercase tracking-wide text-[#f8f6f2]">
            Generative AI Inflection
          </div>
          <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-snug">
            Survey covers n = 40 FPTU students, with n = 39 valid responses on ethical conflict
            (Chart 4).
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function BriefingRoadmapSlide() {
  const pillars = [
    {
      num: '01',
      title: 'Acceptable vs. Unacceptable Use',
      sector: `${MISSIONS[1].code} • ${MISSIONS[1].district}`,
      metrics: 'Charts 1 & 2',
      summary:
        'Mapping how students split AI workflows (outlining vs. blind copy-paste) and when AI citation becomes mandatory.',
      gradient: 'linear-gradient(95deg, #3B146B 0%, #7B208F 58%, #C9349B 100%)',
    },
    {
      num: '02',
      title: 'Influencing Factors & Moral Code',
      sector: `${MISSIONS[2].code} • ${MISSIONS[2].district}`,
      metrics: 'Charts 3 & 4',
      summary:
        'Examining top ethical fears—data privacy, IP, skill erosion—and how students react when AI clashes with design ethics.',
      gradient: 'linear-gradient(95deg, #7B208F 0%, #C9349B 55%, #F36A78 100%)',
    },
    {
      num: '03',
      title: 'Academic Fairness & Training Gap',
      sector: `${MISSIONS[3].code} • ${MISSIONS[3].district}`,
      metrics: 'Chart 5',
      summary:
        'Evaluating whether current university AI Ethics & Tech Resilience education prepares students beyond generic warnings.',
      gradient: 'linear-gradient(95deg, #F36A78 0%, #FF9B55 55%, #FFB458 100%)',
    },
  ];

  return (
    <div className="w-full flex flex-col justify-center gap-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#ffb458] mb-1">
          Investigation Architecture
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f8f6f2] leading-none">
          Three Pillars of Academic Integrity
        </h2>
      </div>

      {/* Reference 1 ("THE PALETTE") Homage: Full-Width Horizontal Vice Sunset Bands */}
      <div className="rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(4,2,10,0.6)] divide-y divide-white/20">
        {pillars.map((p, idx) => (
          <motion.div
            key={p.num}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            style={{ background: p.gradient }}
            className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-6 sm:px-8 py-6"
          >
            {/* Left Band Title & Number */}
            <div className="md:col-span-5 flex items-baseline gap-4">
              <span className="font-gta font-extrabold text-4xl sm:text-5xl leading-none text-white/90">
                {p.num}
              </span>
              <div>
                <h3 className="font-gta font-extrabold text-xl sm:text-2xl uppercase tracking-wide text-white leading-tight">
                  {p.title}
                </h3>
                <span className="text-xs font-medium text-white/80">{p.metrics}</span>
              </div>
            </div>

            {/* Right Description separated by Reference 1's signature 1px vertical hairline */}
            <div className="md:col-span-7 md:border-l md:border-white/35 md:pl-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-white/95 leading-relaxed max-w-xl">
                {p.summary}
              </p>
              <span className="shrink-0 px-3 py-1 rounded-full bg-black/25 text-[11px] font-medium text-white/90 whitespace-nowrap self-start sm:self-center">
                {p.sector}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* MISSION 02–04 // CHARTS 1–5                                                */
/* ========================================================================== */

function ChartSlideShell({
  kicker,
  title,
  question,
  sampleLabel,
  takeaway,
  accentColor,
  children,
}: {
  kicker: string;
  title: string;
  question: string;
  sampleLabel: string;
  takeaway: string;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full flex flex-col justify-center gap-5">
      {/* Open Editorial Header (Zero Duplicate Stat Boxes) */}
      <div className="border-b border-white/14 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="max-w-3xl">
          <div
            className="text-xs font-semibold tracking-[0.18em] uppercase mb-1"
            style={{ color: accentColor }}
          >
            {kicker}
          </div>
          <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f8f6f2] leading-[0.98]">
            {title}
          </h2>
          <p className="mt-2 text-xs sm:text-[15px] text-white/70 leading-snug">{question}</p>
        </div>

        <span className="shrink-0 text-xs font-medium text-white/50">{sampleLabel}</span>
      </div>

      {/* Main Chart Visualization */}
      <div>{children}</div>

      {/* Single Clean Editorial Insight Line */}
      <div className="flex items-center gap-3.5 pt-1">
        <span
          className="w-1 h-8 rounded-full shrink-0"
          style={{ backgroundColor: accentColor }}
        />
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed">{takeaway}</p>
      </div>
    </div>
  );
}

function WorkflowChartSlide() {
  const chart = SURVEY_CHARTS.workflow;
  return (
    <ChartSlideShell
      kicker="Chart 01 • AI Workflow"
      title="How Students Use AI in Assignments"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      takeaway={chart.takeaway}
      accentColor="#5EEAD4"
    >
      <RockstarDonutPanel
        data={chart.data}
        totalRespondents={chart.totalRespondents}
        centerStat="82.5%"
        centerLabel="Active Human Control"
      />
    </ChartSlideShell>
  );
}

function CitationChartSlide() {
  const chart = SURVEY_CHARTS.citation;
  return (
    <ChartSlideShell
      kicker="Chart 02 • Citation Rules"
      title="Mandatory AI Disclosure Thresholds"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      takeaway={chart.takeaway}
      accentColor="#FFB458"
    >
      <RockstarDonutPanel
        data={chart.data}
        totalRespondents={chart.totalRespondents}
        centerStat="100%"
        centerLabel="Endorse Citation"
        zeroHighlightText="No respondent treats AI like uncredited Google Search"
      />
    </ChartSlideShell>
  );
}

function RisksChartSlide() {
  const chart = SURVEY_CHARTS.ethicalRisks;
  return (
    <ChartSlideShell
      kicker="Chart 03 • Ethical Risks"
      title="Biggest Risks of Overusing AI"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      takeaway={chart.takeaway}
      accentColor="#F36A78"
    >
      <RockstarRiskBarChart data={chart.data} totalRespondents={chart.totalRespondents} />
    </ChartSlideShell>
  );
}

function ConflictChartSlide() {
  const chart = SURVEY_CHARTS.moralConflict;
  return (
    <ChartSlideShell
      kicker="Chart 04 • Moral Conflict"
      title="When AI Violates Design or Personal Ethics"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      takeaway={chart.takeaway}
      accentColor="#5EEAD4"
    >
      <div className="space-y-4">
        <RockstarDonutPanel
          data={chart.data}
          totalRespondents={chart.totalRespondents}
          centerStat="71.8%"
          centerLabel="Defend Ethics (n=39)"
        />
        {/* Minimal Integrity vs Speed Split Rule */}
        <div className="pt-3 border-t border-white/10 flex items-center gap-3 text-xs font-medium">
          <span className="font-semibold text-[#5eead4] shrink-0">71.8% Ethical Action</span>
          <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden flex gap-[2px]">
            <div className="h-full bg-[#5EEAD4]" style={{ width: '41.0%' }} />
            <div className="h-full bg-[#C4B5FD]" style={{ width: '30.8%' }} />
            <div className="h-full bg-[#FFB458]" style={{ width: '10.3%' }} />
            <div className="h-full bg-[#F36A78]" style={{ width: '17.9%' }} />
          </div>
          <span className="font-semibold text-[#f36a78] shrink-0">17.9% Speed Shortcut</span>
        </div>
      </div>
    </ChartSlideShell>
  );
}

function SystemGapSlide() {
  const chart = SURVEY_CHARTS.universityReadiness;
  return (
    <ChartSlideShell
      kicker="Chart 05 • University Readiness"
      title="AI Ethics & Tech Resilience in Curriculum"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      takeaway={chart.takeaway}
      accentColor="#FF9B55"
    >
      <RockstarDonutPanel
        data={chart.data}
        totalRespondents={chart.totalRespondents}
        centerStat="62.5%"
        centerLabel="Theory / Practice Gap"
      />
    </ChartSlideShell>
  );
}

/* ========================================================================== */
/* MISSION 05 // THE VERDICT (MATRIX, RECOMMENDATIONS, FINALE)                */
/* ========================================================================== */

function VerdictMatrixSlide() {
  return (
    <div className="w-full flex flex-col justify-center gap-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#ffb458] mb-1">
          Answering the Research Question
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f8f6f2] leading-none">
          The Verdict: <span className="text-[#5eead4]">Acceptable</span> vs.{' '}
          <span className="text-[#f36a78]">Unacceptable</span>
        </h2>
      </div>

      {/* Single Frosted Ledger Split by Clean 1px Vertical Hairline */}
      <div className="hud-glass rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 lg:divide-x divide-white/12">
        {/* Acceptable Column */}
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/12">
            <span className="font-gta font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-[#5eead4]">
              Acceptable • 0★ Clear
            </span>
            <span className="px-3 py-0.5 rounded-full bg-[#5eead4]/15 text-[11px] font-semibold text-[#5eead4]">
              Ethical Standard
            </span>
          </div>

          <div className="divide-y divide-white/10">
            {VERDICT_MATRIX.acceptable.map((item, idx) => (
              <div key={item.title} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-semibold text-[#5eead4]">0{idx + 1}</span>
                    <span className="font-display font-bold text-base text-[#f8f6f2]">
                      {item.title}
                    </span>
                  </div>
                  <span className="font-gta font-extrabold text-xl text-[#5eead4] shrink-0">
                    {item.stat}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-white/68 leading-relaxed pl-6">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Unacceptable Column */}
        <div className="flex flex-col gap-5 lg:pl-10">
          <div className="flex items-center justify-between pb-3 border-b border-white/12">
            <span className="font-gta font-extrabold text-2xl sm:text-3xl tracking-wider uppercase text-[#f36a78]">
              Unacceptable • Red Line
            </span>
            <span className="px-3 py-0.5 rounded-full bg-[#f36a78]/15 text-[11px] font-semibold text-[#f36a78]">
              5★–6★ Violation
            </span>
          </div>

          <div className="divide-y divide-white/10">
            {VERDICT_MATRIX.unacceptable.map((item, idx) => (
              <div key={item.title} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-semibold text-[#f36a78]">0{idx + 1}</span>
                    <span className="font-display font-bold text-base text-[#f8f6f2]">
                      {item.title}
                    </span>
                  </div>
                  <span className="font-gta font-extrabold text-xl text-[#f36a78] shrink-0">
                    {item.stat}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-white/68 leading-relaxed pl-6">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function RecommendationsSlide() {
  return (
    <div className="w-full flex flex-col justify-center gap-6">
      <div>
        <div className="text-xs font-semibold tracking-[0.2em] uppercase text-[#5eead4] mb-1">
          Closing the 62.5% Gap • Institutional Roadmap
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f8f6f2] leading-none">
          Recommendations for <span className="vc-gradient-text">FPT University</span>
        </h2>
      </div>

      {/* 3 Spacious Frosted Glass Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {RECOMMENDATIONS.map((rec, idx) => (
          <motion.div
            key={rec.code}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            className="hud-glass rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
          >
            <div>
              <div
                className="w-14 h-1 rounded-full mb-5"
                style={{ backgroundColor: rec.accentHex }}
              />

              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="text-xs font-bold tracking-[0.14em] uppercase"
                  style={{ color: rec.accentHex }}
                >
                  {rec.code}
                </span>
                <span className="text-[11px] text-white/50">{rec.target}</span>
              </div>

              <h3 className="font-display font-bold text-xl text-[#f8f6f2] leading-snug mb-3">
                {rec.title}
              </h3>
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed">{rec.description}</p>
            </div>

            <div className="pt-3.5 border-t border-white/10">
              <span
                className="inline-block px-3 py-1 rounded-full text-xs font-semibold"
                style={{
                  color: rec.accentHex,
                  backgroundColor: `${rec.accentHex}18`,
                }}
              >
                {rec.metricBadge}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function MissionFinaleSlide({
  onReturnToMap,
  onBackToPS5,
}: {
  onReturnToMap: () => void;
  onBackToPS5: () => void;
}) {
  return (
    <div className="w-full flex flex-col items-center justify-center text-center px-4 gap-7">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center"
      >
        <div className="text-xs font-semibold tracking-[0.24em] uppercase text-white/60 mb-2">
          FPT University • Academic Integrity Research
        </div>

        <h1 className="font-impact text-6xl sm:text-8xl uppercase tracking-wide vc-gradient-text leading-none">
          MISSION PASSED!
        </h1>

        <div className="mt-2 font-gta font-bold text-2xl sm:text-3xl tracking-[0.26em] uppercase text-[#f8f6f2]">
          + RESPECT • HUMAN AUTONOMY
        </div>
      </motion.div>

      {/* Open Editorial Thesis */}
      <div className="max-w-3xl border-y border-white/16 py-5 px-4">
        <p className="font-display font-medium text-base sm:text-xl text-[#f8f6f2]/92 leading-relaxed">
          FPT University students view AI as a{' '}
          <span className="text-[#5eead4] font-semibold">learning partner</span>, not a replacement.
          Ethical use rests on{' '}
          <span className="text-[#ffb458] font-semibold">
            Human Autonomy + Verification + Transparency
          </span>
          .
        </p>
      </div>

      {/* 3-Column Open Summary Ledger */}
      <div className="w-full max-w-2xl grid grid-cols-3 divide-x divide-white/14">
        {[
          { val: '82.5%', lbl: 'Keep Human Control', col: '#5EEAD4' },
          { val: '100%', lbl: 'Support Citation (0% Exempt)', col: '#FFB458' },
          { val: '71.8%', lbl: 'Defend Ethical Standards', col: '#F36A78' },
        ].map((stat) => (
          <div key={stat.lbl} className="px-4 py-2 text-center">
            <div
              className="font-gta font-extrabold text-3xl sm:text-4xl leading-none tabular-nums"
              style={{ color: stat.col }}
            >
              {stat.val}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-white/60">{stat.lbl}</div>
          </div>
        ))}
      </div>

      {/* Clean Rounded Pill Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={onReturnToMap}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#f8f6f2] hover:bg-[#ffb458] text-[#120d1d] font-gta font-extrabold text-base tracking-[0.12em] uppercase transition cursor-pointer shadow-lg"
        >
          <MapPin className="w-4 h-4" />
          <span>Return to Leonida Map</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playNavTick();
            onBackToPS5();
          }}
          className="hud-glass-pill flex items-center gap-2 px-5 py-2.5 hover:bg-white/15 font-gta font-bold text-base tracking-[0.12em] uppercase text-white transition cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>PS5 Home</span>
        </button>
      </div>
    </div>
  );
}

export { RESEARCH_META };
