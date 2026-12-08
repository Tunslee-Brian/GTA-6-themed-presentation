import { motion } from 'framer-motion';
import { MapPin, Home } from 'lucide-react';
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

interface MissionSlidesProps {
  slideId: SlideId;
  onReturnToMap: () => void;
  onBackToPS5: () => void;
}

/**
 * Renders each of the 11 editorial presentation screens with sharp projector legibility.
 */
export function MissionSlides({
  slideId,
  onReturnToMap,
  onBackToPS5,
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
      return <WantedSimulator />;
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
    <div className="w-full flex flex-col justify-center gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Editorial Spread */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-8 flex flex-col justify-between border border-white/15 bg-[#101216] p-6 sm:p-8"
        >
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <span className="px-2 py-0.5 bg-[#ff6b4a] text-[#0a0b0d] font-mono-tech text-[10px] font-bold tracking-[0.18em] uppercase">
                FPT University Study
              </span>
              <span className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-white/50">
                Central Research Question
              </span>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-4xl lg:text-[42px] leading-[1.14] text-[#f4efe6] tracking-tight">
              “What do FPT University students consider{' '}
              <span className="text-[#34d399] underline decoration-[#34d399]/50 underline-offset-4">
                acceptable
              </span>{' '}
              and{' '}
              <span className="text-[#ef4444] underline decoration-[#ef4444]/50 underline-offset-4">
                unacceptable
              </span>{' '}
              uses of AI in academic assignments?”
            </h1>

            <p className="mt-5 text-sm sm:text-base text-white/72 max-w-3xl leading-relaxed">
              As ChatGPT, Claude, and GitHub Copilot become routine across FPT University
              coursework and capstones, drawing a concrete boundary between cognitive assistance and
              passive delegation is essential to protecting academic integrity.
            </p>
          </div>

          {/* Bottom 3-Column Horizontal Statistical Ledger */}
          <div className="mt-7 pt-5 border-t border-white/14 grid grid-cols-3 gap-4 divide-x divide-white/12">
            {[
              { value: 'n = 40', label: 'FPTU Respondents', color: '#f5b82e' },
              { value: '03', label: 'Research Themes', color: '#38bdf8' },
              { value: '05', label: 'Survey Datasets', color: '#ff6b4a' },
            ].map((kpi, i) => (
              <div key={kpi.label} className={i > 0 ? 'pl-4' : ''}>
                <div
                  className="font-gta font-extrabold text-3xl sm:text-4xl leading-none tabular-nums"
                  style={{ color: kpi.color }}
                >
                  {kpi.value}
                </div>
                <div className="mt-1 font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-wider text-white/55">
                  {kpi.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Key-Art Dossier Frame */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-4 relative min-h-[220px] border border-white/15 bg-[#0d0f13] overflow-hidden flex flex-col justify-end"
        >
          <img
            src={mediaUrl('media/gta6-ps5-hero.jpg')}
            alt="Leonida Edition Visual"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0b0d] via-[#0a0b0d]/35 to-transparent" />
          <div className="relative z-10 p-5 border-t border-white/12 bg-[#0a0b0d]/85">
            <div className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#f5b82e]">
              Brief 01 // Context
            </div>
            <div className="mt-1 font-gta font-extrabold text-2xl uppercase tracking-wide text-[#f4efe6]">
              Generative AI Inflection
            </div>
            <p className="mt-1 text-xs text-white/65 leading-snug">
              Chart 4 ethical conflict analysis recorded n = 39 valid student responses.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function BriefingRoadmapSlide() {
  const pillars = [
    {
      num: '01',
      title: 'Acceptable vs. Unacceptable Use',
      sector: `${MISSIONS[1].code} // ${MISSIONS[1].district}`,
      metrics: 'Charts 1 & 2',
      summary:
        'Mapping how students split AI workflows (outlining vs. blind copy-paste) and when AI citation becomes mandatory.',
      color: '#38bdf8',
    },
    {
      num: '02',
      title: 'Influencing Factors & Moral Code',
      sector: `${MISSIONS[2].code} // ${MISSIONS[2].district}`,
      metrics: 'Charts 3 & 4',
      summary:
        'Examining top ethical fears—data privacy, IP, skill erosion—and how students react when AI clashes with design ethics.',
      color: '#f5b82e',
    },
    {
      num: '03',
      title: 'Academic Fairness & Training Gap',
      sector: `${MISSIONS[3].code} // ${MISSIONS[3].district}`,
      metrics: 'Chart 5',
      summary:
        'Evaluating whether current university AI Ethics & Tech Resilience education prepares students beyond generic warnings.',
      color: '#c084fc',
    },
  ];

  return (
    <div className="w-full flex flex-col justify-center gap-5">
      <div className="border-b border-white/15 pb-3">
        <div className="font-mono-tech text-[11px] font-bold tracking-[0.22em] uppercase text-[#f5b82e] mb-1">
          Investigation Architecture
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f4efe6] leading-none">
          Three Pillars of Academic Integrity
        </h2>
      </div>

      {/* Horizontal Numbered Dossier Rows */}
      <div className="border border-white/15 bg-[#101216] divide-y divide-white/12">
        {pillars.map((p, idx) => (
          <motion.div
            key={p.num}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-5 py-5 hover:bg-white/[0.03] transition-colors"
          >
            <div className="md:col-span-1 flex items-center gap-3">
              <span
                className="font-gta font-extrabold text-4xl leading-none"
                style={{ color: p.color }}
              >
                {p.num}
              </span>
            </div>

            <div className="md:col-span-4">
              <div className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-white/45 mb-0.5">
                Theme {p.num}
              </div>
              <h3 className="font-display font-bold text-lg sm:text-xl text-[#f4efe6] leading-snug">
                {p.title}
              </h3>
            </div>

            <p className="md:col-span-5 text-xs sm:text-sm text-white/72 leading-relaxed">
              {p.summary}
            </p>

            <div className="md:col-span-2 flex md:flex-col items-start md:items-end justify-between gap-1 text-right">
              <span
                className="px-2 py-0.5 font-mono-tech text-[11px] font-bold uppercase text-[#0a0b0d]"
                style={{ backgroundColor: p.color }}
              >
                {p.metrics}
              </span>
              <span className="font-mono-tech text-[10px] text-white/50">{p.sector}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ========================================================================== */
/* MISSION 02 // THE RED LINE (CHARTS 1 & 2)                                  */
/* ========================================================================== */

function ChartSlideShell({
  badge,
  title,
  question,
  sampleLabel,
  headlineStat,
  headlineLabel,
  takeaway,
  accentColor,
  children,
}: {
  badge: string;
  title: string;
  question: string;
  sampleLabel: string;
  headlineStat: string;
  headlineLabel: string;
  takeaway: string;
  accentColor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full flex flex-col justify-center gap-4">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/15 pb-3.5">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 mb-1.5">
            <span
              className="px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.18em] uppercase text-[#0a0b0d]"
              style={{ backgroundColor: accentColor }}
            >
              {badge}
            </span>
            <span className="font-mono-tech text-[11px] text-white/50">{sampleLabel}</span>
          </div>
          <h2 className="font-gta font-extrabold text-3xl sm:text-4xl uppercase tracking-wide text-[#f4efe6] leading-none">
            {title}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-white/75">{question}</p>
        </div>

        {/* Right Headline Stat Block */}
        <div className="shrink-0 bg-[#101216] border border-white/15 px-4 py-2.5 flex items-center gap-3.5">
          <span
            className="font-gta font-extrabold text-4xl leading-none tabular-nums"
            style={{ color: accentColor }}
          >
            {headlineStat}
          </span>
          <span className="font-mono-tech text-[10px] font-bold tracking-[0.16em] uppercase text-white/75 max-w-[120px] leading-tight">
            {headlineLabel}
          </span>
        </div>
      </div>

      {/* Main Chart Body */}
      <div className="border border-white/14 bg-[#0d0f13] p-4 sm:p-5">
        {children}
      </div>

      {/* Key Insight Footer Strip */}
      <div
        className="bg-[#111318] border border-white/12 border-l-4 px-4 py-2.5 flex items-center justify-between gap-3"
        style={{ borderLeftColor: accentColor }}
      >
        <p className="text-xs sm:text-sm text-[#f4efe6]/88">{takeaway}</p>
      </div>
    </div>
  );
}

function WorkflowChartSlide() {
  const chart = SURVEY_CHARTS.workflow;
  return (
    <ChartSlideShell
      badge="Chart 01 // AI Workflow"
      title="How Students Use AI in Assignments"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      headlineStat={chart.headlineStat}
      headlineLabel={chart.headlineLabel}
      takeaway={chart.takeaway}
      accentColor="#38bdf8"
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
      badge="Chart 02 // Citation Rules"
      title="Mandatory AI Disclosure Thresholds"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      headlineStat={chart.headlineStat}
      headlineLabel={chart.headlineLabel}
      takeaway={chart.takeaway}
      accentColor="#34d399"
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

/* ========================================================================== */
/* MISSION 03 // HEAT & ETHICS (CHARTS 3 & 4)                                 */
/* ========================================================================== */

function RisksChartSlide() {
  const chart = SURVEY_CHARTS.ethicalRisks;
  return (
    <ChartSlideShell
      badge="Chart 03 // Ethical Risks"
      title="Biggest Risks of Overusing AI"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      headlineStat={chart.headlineStat}
      headlineLabel={chart.headlineLabel}
      takeaway={chart.takeaway}
      accentColor="#ef4444"
    >
      <RockstarRiskBarChart
        data={chart.data}
        totalRespondents={chart.totalRespondents}
      />
    </ChartSlideShell>
  );
}

function ConflictChartSlide() {
  const chart = SURVEY_CHARTS.moralConflict;
  return (
    <ChartSlideShell
      badge="Chart 04 // Moral Conflict"
      title="When AI Violates Design or Personal Ethics"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      headlineStat={chart.headlineStat}
      headlineLabel={chart.headlineLabel}
      takeaway={chart.takeaway}
      accentColor="#34d399"
    >
      <div className="space-y-4">
        <RockstarDonutPanel
          data={chart.data}
          totalRespondents={chart.totalRespondents}
          centerStat="71.8%"
          centerLabel="Ethical Backbone (n=39)"
        />
        {/* Direct Integrity vs Speed Split Rule */}
        <div className="pt-3 border-t border-white/12 flex items-center gap-3 text-xs font-mono-tech uppercase">
          <span className="font-bold text-[#34d399] shrink-0">71.8% Ethical Action</span>
          <div className="flex-1 h-2 bg-white/10 flex gap-[2px]">
            <div className="h-full bg-[#22c55e]" style={{ width: '41.0%' }} />
            <div className="h-full bg-[#38bdf8]" style={{ width: '30.8%' }} />
            <div className="h-full bg-[#f5b82e]" style={{ width: '10.3%' }} />
            <div className="h-full bg-[#ef4444]" style={{ width: '17.9%' }} />
          </div>
          <span className="font-bold text-[#ef4444] shrink-0">17.9% Speed Shortcut</span>
        </div>
      </div>
    </ChartSlideShell>
  );
}

/* ========================================================================== */
/* MISSION 04 // SYSTEM GAP (CHART 5)                                         */
/* ========================================================================== */

function SystemGapSlide() {
  const chart = SURVEY_CHARTS.universityReadiness;
  return (
    <ChartSlideShell
      badge="Chart 05 // University Readiness"
      title="AI Ethics & Tech Resilience in Curriculum"
      question={chart.question}
      sampleLabel={chart.sampleLabel}
      headlineStat={chart.headlineStat}
      headlineLabel={chart.headlineLabel}
      takeaway={chart.takeaway}
      accentColor="#ff6b4a"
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
    <div className="w-full flex flex-col justify-center gap-5">
      <div className="border-b border-white/15 pb-3">
        <div className="font-mono-tech text-[11px] font-bold tracking-[0.22em] uppercase text-[#f5b82e] mb-1">
          Answering the Research Question
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f4efe6] leading-none">
          The Verdict: <span className="text-[#34d399]">Acceptable</span> vs.{' '}
          <span className="text-[#ef4444]">Unacceptable</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 border border-white/15 bg-[#0f1116] divide-y lg:divide-y-0 lg:divide-x divide-white/15">
        {/* Acceptable Column */}
        <div className="flex flex-col border-t-4 border-[#34d399]">
          <div className="px-5 py-3.5 border-b border-white/12 bg-[#0d1713] flex items-center justify-between">
            <span className="font-gta font-extrabold text-2xl tracking-wider uppercase text-[#34d399]">
              Acceptable // 0★ Clear
            </span>
            <span className="font-mono-tech text-[10px] font-bold tracking-widest uppercase text-[#34d399]">
              Ethical Standard
            </span>
          </div>

          <div className="divide-y divide-white/10 flex-1">
            {VERDICT_MATRIX.acceptable.map((item, idx) => (
              <div key={item.title} className="p-4 sm:p-5 flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-tech text-xs text-[#34d399]">0{idx + 1}</span>
                    <span className="font-display font-bold text-base text-[#f4efe6]">
                      {item.title}
                    </span>
                  </div>
                  <span className="font-gta font-extrabold text-lg text-[#34d399] shrink-0">
                    {item.stat}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-white/70 leading-relaxed pl-6">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Unacceptable Column */}
        <div className="flex flex-col border-t-4 border-[#ef4444]">
          <div className="px-5 py-3.5 border-b border-white/12 bg-[#190c10] flex items-center justify-between">
            <span className="font-gta font-extrabold text-2xl tracking-wider uppercase text-[#ef4444]">
              Unacceptable // 5★ Busted
            </span>
            <span className="font-mono-tech text-[10px] font-bold tracking-widest uppercase text-[#ef4444]">
              Red Line
            </span>
          </div>

          <div className="divide-y divide-white/10 flex-1">
            {VERDICT_MATRIX.unacceptable.map((item, idx) => (
              <div key={item.title} className="p-4 sm:p-5 flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono-tech text-xs text-[#ef4444]">0{idx + 1}</span>
                    <span className="font-display font-bold text-base text-[#f4efe6]">
                      {item.title}
                    </span>
                  </div>
                  <span className="font-gta font-extrabold text-lg text-[#ef4444] shrink-0">
                    {item.stat}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-white/70 leading-relaxed pl-6">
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
    <div className="w-full flex flex-col justify-center gap-5">
      <div className="border-b border-white/15 pb-3">
        <div className="font-mono-tech text-[11px] font-bold tracking-[0.22em] uppercase text-[#38bdf8] mb-1">
          Closing the 62.5% Gap • Institutional Roadmap
        </div>
        <h2 className="font-gta font-extrabold text-3xl sm:text-5xl uppercase tracking-wide text-[#f4efe6] leading-none">
          Recommendations for <span className="text-[#ff6b4a]">FPT University</span>
        </h2>
      </div>

      {/* Architectural 3-Column Blueprint Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-white/15 bg-[#101216] divide-y md:divide-y-0 md:divide-x divide-white/15">
        {RECOMMENDATIONS.map((rec, idx) => (
          <motion.div
            key={rec.code}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
            className="p-6 flex flex-col justify-between gap-5"
            style={{ borderTop: `3px solid ${rec.accentHex}` }}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span
                  className="px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-[0.18em] uppercase text-[#0a0b0d]"
                  style={{ backgroundColor: rec.accentHex }}
                >
                  {rec.code}
                </span>
                <span className="font-mono-tech text-[10px] uppercase text-white/45">
                  {rec.target}
                </span>
              </div>

              <h3 className="font-display font-bold text-xl text-[#f4efe6] leading-snug mb-3">
                {rec.title}
              </h3>
              <p className="text-xs sm:text-sm text-white/72 leading-relaxed">
                {rec.description}
              </p>
            </div>

            <div
              className="pt-3 border-t border-white/10 font-mono-tech text-[11px] font-semibold uppercase"
              style={{ color: rec.accentHex }}
            >
              {rec.metricBadge}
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
    <div className="w-full flex flex-col items-center justify-center text-center px-4 gap-6">
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center"
      >
        <div className="font-mono-tech text-[11px] font-bold tracking-[0.28em] uppercase text-white/55 mb-2">
          FPT University • Academic Integrity Research
        </div>

        <h1 className="font-impact text-6xl sm:text-8xl uppercase tracking-wide text-[#f5b82e] leading-none">
          MISSION PASSED!
        </h1>

        <div className="mt-2 font-gta font-bold text-2xl sm:text-3xl tracking-[0.28em] uppercase text-[#f4efe6]">
          + RESPECT // HUMAN AUTONOMY
        </div>
      </motion.div>

      {/* Core Thesis Editorial Rule */}
      <div className="max-w-3xl border-y border-white/18 py-4 px-6 bg-[#101216]">
        <p className="font-display font-medium text-base sm:text-xl text-[#f4efe6]/95 leading-relaxed">
          FPT University students view AI as a{' '}
          <span className="text-[#38bdf8] font-semibold">learning partner</span>, not a replacement.
          Ethical use rests on{' '}
          <span className="text-[#34d399] font-semibold">
            Human Autonomy + Verification + Transparency
          </span>
          .
        </p>
      </div>

      {/* 3-Column Headline Ledger */}
      <div className="grid grid-cols-3 w-full max-w-2xl border border-white/15 bg-[#0e1015] divide-x divide-white/15">
        {[
          { val: '82.5%', lbl: 'Keep Human Control', col: '#38bdf8' },
          { val: '100%', lbl: 'Support Citation (0% Exempt)', col: '#34d399' },
          { val: '71.8%', lbl: 'Defend Ethical Standards', col: '#f5b82e' },
        ].map((stat) => (
          <div key={stat.lbl} className="p-4 text-center">
            <div
              className="font-gta font-extrabold text-3xl sm:text-4xl leading-none tabular-nums"
              style={{ color: stat.col }}
            >
              {stat.val}
            </div>
            <div className="mt-1.5 font-mono-tech text-[10px] sm:text-[11px] uppercase text-white/60">
              {stat.lbl}
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => {
            soundEngine.playMapZoomOut();
            onReturnToMap();
          }}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#f5b82e] hover:bg-[#f4efe6] text-[#0a0b0d] font-gta font-extrabold text-base tracking-[0.14em] uppercase transition cursor-pointer"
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
          className="flex items-center gap-2 px-5 py-2.5 bg-[#14171d] hover:bg-white/15 border border-white/20 font-gta font-bold text-base tracking-[0.14em] uppercase text-white transition cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>PS5 Home</span>
        </button>
      </div>
    </div>
  );
}

export { RESEARCH_META };
