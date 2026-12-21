import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DmitResults, FingerCode, FingerInput } from '../types/ekasa.ts';
import {
  deriveHollandSubFactorsFromPercentages,
  deriveThoughtProcessLobes,
  getMiDominanceBand,
  getSplitLobeBand,
} from '../lib/dmitEngine.ts';
import {
  ATD_BRACKETS,
  BRAIN_LOBES_CONTENT,
  DISC_BIRD_PROFILES,
  MCKENZIE_CONTENT,
  MULTIPLE_INTELLIGENCE_CONTENT,
  QUOTIENT_CONTENT,
  RIASEC_PROFILES,
  SENSES_CONTENT,
  SPLIT_BRAIN_CONTENT,
  TFRC_BRACKETS,
} from '../lib/dmitContentCatalog.ts';
import { ThreeBrainExplorer } from './ThreeBrainExplorer.tsx';

interface DmitFullAnalysisViewProps {
  dmit: DmitResults;
  fingers: Record<FingerCode, FingerInput>;
  onJumpToRecommendations: () => void;
}

type DmitSubSection = 'synopsis' | 'disc' | 'riasec' | 'brain_metrics' | 'intelligences';

const SPLIT_LEFT_BRAIN: Array<{ finger: FingerCode; label: string; functionDesc: string }> = [
  { finger: 'R1', label: 'Intrapersonal · Executive', functionDesc: 'Self-leadership, decision-making & willpower' },
  { finger: 'R2', label: 'Logical-Mathematical', functionDesc: 'Analytical reasoning, numbers & sequence' },
  { finger: 'R3', label: 'Fine Motor · Tactile', functionDesc: 'Hand-eye craft, precision & writing control' },
  { finger: 'R4', label: 'Linguistic · Verbal', functionDesc: 'Vocabulary, grammar, comprehension & speech' },
  { finger: 'R5', label: 'Naturalistic · Observation', functionDesc: 'Sensory detail, categorization & awareness' },
];

const SPLIT_RIGHT_BRAIN: Array<{ finger: FingerCode; label: string; functionDesc: string }> = [
  { finger: 'L1', label: 'Interpersonal · Social', functionDesc: 'Empathy, leadership, persuasion & rapport' },
  { finger: 'L2', label: 'Spatial Imagination', functionDesc: '3D conceptualization, creativity & vision' },
  { finger: 'L3', label: 'Gross Motor · Physical', functionDesc: 'Agility, posture, coordination & stamina' },
  { finger: 'L4', label: 'Musical · Auditory', functionDesc: 'Pitch, rhythm, voice tone & emotional cadence' },
  { finger: 'L5', label: 'Visual-Spatial · Aesthetic', functionDesc: 'Visual memory, colour balance & pattern scanning' },
];

const MI_SUB_GROUPS: Record<string, string[]> = {
  linguistic: ['Linguistic'],
  logical: ['Logical'],
  visual: ['Visual', 'Imagination'],
  musical: ['Musical'],
  intra: ['Intrapersonal'],
  inter: ['Interpersonal'],
  kinesthetic: ['Kinesthetic'],
  naturalist: ['Naturalist'],
};

export const DmitFullAnalysisView: React.FC<DmitFullAnalysisViewProps> = ({
  dmit,
  fingers,
  onJumpToRecommendations,
}) => {
  const [section, setSection] = useState<DmitSubSection>('synopsis');
  const [selectedMiKey, setSelectedMiKey] = useState<string>(
    () => [...dmit.multipleIntelligences].sort((a, b) => a.rank - b.rank)[0]?.key || 'linguistic'
  );

  const lobeChartData = [
    { name: 'Prefrontal', pct: dmit.lobes.prefrontal },
    { name: 'Frontal', pct: dmit.lobes.frontal },
    { name: 'Parietal', pct: dmit.lobes.parietal },
    { name: 'Temporal', pct: dmit.lobes.temporal },
    { name: 'Occipital', pct: dmit.lobes.occipital },
  ];

  const thoughtLobes = dmit.thoughtProcessLobes || deriveThoughtProcessLobes(dmit.lobes);
  const hollandSubFactors =
    dmit.hollandSubFactors || deriveHollandSubFactorsFromPercentages(dmit.fingerPercentages);
  const riasecChartData = [
    { code: 'R · Realistic', pct: dmit.holland.R },
    { code: 'I · Investigative', pct: dmit.holland.I },
    { code: 'A · Artistic', pct: dmit.holland.A },
    { code: 'S · Social', pct: dmit.holland.S },
    { code: 'E · Enterprising', pct: dmit.holland.E },
    { code: 'C · Conventional', pct: dmit.holland.C },
  ];

  const primaryDisc = DISC_BIRD_PROFILES[dmit.disc.primary] || DISC_BIRD_PROFILES.Dove;
  const secondaryDisc = DISC_BIRD_PROFILES[dmit.disc.secondary] || DISC_BIRD_PROFILES.Dove;
  const sortedMis = [...dmit.multipleIntelligences].sort((a, b) => a.rank - b.rank);
  const activeMi = sortedMis.find((m) => m.key === selectedMiKey) || sortedMis[0];
  const activeMiContent =
    MULTIPLE_INTELLIGENCE_CONTENT[activeMi?.key || 'linguistic'] ||
    MULTIPLE_INTELLIGENCE_CONTENT.linguistic;
  const activeSubGroups = MI_SUB_GROUPS[activeMi?.key || 'linguistic'] || [];
  const activeSubItems = dmit.subIntelligences.filter((s) => activeSubGroups.includes(s.group));

  return (
    <div className="space-y-5">
      {/* Top 6-Card Executive Synopsis */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">DISC Bird Profile</p>
          <p className="font-display text-[17px] font-semibold text-[#6B1E24]">{dmit.disc.label}</p>
          <p className="text-[11px] text-[#6E655C]">
            L1 {dmit.disc.primaryPattern} · R1 {dmit.disc.secondaryPattern}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">Brain Balance (L / R)</p>
          <p className="font-mono-num text-[16px] font-semibold text-[#1A1A1A] tabular-nums">
            {dmit.leftBrainPct}% / {dmit.rightBrainPct}%
          </p>
          <p className="text-[11px] text-[#6E655C]">
            {dmit.leftBrainPct >= dmit.rightBrainPct ? 'Left Analytic Lead' : 'Right Creative Lead'}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">Inborn Potential (TFRC)</p>
          <p className="font-mono-num text-[16px] font-semibold text-[#1A1A1A] tabular-nums">
            {dmit.tfrc}
          </p>
          <p className="text-[11px] text-[#6E655C]">{dmit.tfrcBand}</p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">Learning Speed (ATD)</p>
          <p className="font-mono-num text-[16px] font-semibold text-[#1A1A1A] tabular-nums">
            {dmit.atd.finalDeg}°
          </p>
          <p className="text-[11px] text-[#6E655C]">{dmit.atd.band}</p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">VAK Modality</p>
          <p className="font-display text-[17px] font-semibold text-[#1A1A1A]">{dmit.vak.primary}</p>
          <p className="font-mono-num text-[11px] text-[#6E655C] tabular-nums">
            V{dmit.vak.visual} · A{dmit.vak.auditory} · K{dmit.vak.kinesthetic}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
          <p className="text-[11.5px] text-[#6E655C]">Stream · RIASEC</p>
          <p className="font-display text-[17px] font-semibold text-[#2E7D4F]">
            {dmit.streams.recommended}
          </p>
          <p className="font-mono-num text-[11px] text-[#6E655C]">{dmit.holland.top3Code}</p>
        </div>
      </div>

      {/* Sub-Section Switcher covering all official DMIT Report chapters */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['synopsis', 'Synopsis & Split Lobes'],
              ['disc', 'DISC · SWOT · Compatibility'],
              ['riasec', 'RIASEC & McKenzie'],
              ['brain_metrics', 'Brain · TFRC · ATD · Senses'],
              ['intelligences', '8 Multiple Intelligences'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`rounded-lg border px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition ${
                section === id
                  ? 'border-[#6B1E24] bg-[#6B1E24] text-white'
                  : 'border-[#E7DFCF] bg-white text-[#6E655C] hover:text-[#1A1A1A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onJumpToRecommendations}
          className="text-[12.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap"
        >
          Career Guide, Streams &amp; VAK →
        </button>
      </div>

      {/* SECTION 1: SYNOPSIS, 3D BRAIN, 5 LOBES, 10-FINGER SPLIT LOBES, QUOTIENTS */}
      {section === 'synopsis' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ThreeBrainExplorer dmit={dmit} />
            </div>
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 xl:col-span-5">
              <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                Central Nervous System &amp; 5 Cortical Lobes (%)
              </h4>
              <p className="mb-3 text-[12px] text-[#6E655C]">
                Prefrontal (Action) · Frontal (Thinking) · Parietal (Tactile) · Temporal (Auditory) · Occipital (Visual)
              </p>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={lobeChartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" />
                    <XAxis dataKey="name" tick={{ fontSize: 11.5, fill: '#1A1A1A' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6E655C' }} />
                    <Tooltip />
                    <Bar dataKey="pct" name="Share %" fill="#6B1E24" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* 10-Finger Split Lobes Reading Matrix */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-3">
              <div>
                <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                  Split Lobes Reading (10-Finger Cortical Matrix)
                </h4>
                <p className="text-[12px] text-[#6E655C]">
                  Right Hand reflects Left Brain · Left Hand reflects Right Brain · Arch (X1–X4) indicates Unlimited Potential (UL)
                </p>
              </div>
              <div className="flex flex-wrap gap-3 font-mono-num text-[11px] text-[#6E655C]">
                <span className="font-semibold text-[#2E7D4F]">Strong ≥13%</span>
                <span className="font-semibold text-[#B7791F]">Good 10–12.9%</span>
                <span className="font-semibold text-[#2563EB]">Average 7–9.9%</span>
                <span className="font-semibold text-[#B42318]">Weak &lt;7%</span>
                <span className="font-semibold text-[#6B1E24]">UL (Arch)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {(
                [
                  ['Left Brain Hemispheric Lobes (Right Hand R1–R5)', SPLIT_LEFT_BRAIN],
                  ['Right Brain Hemispheric Lobes (Left Hand L1–L5)', SPLIT_RIGHT_BRAIN],
                ] as const
              ).map(([title, items]) => (
                <div key={title} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-3.5 space-y-2">
                  <h5 className="text-[12.5px] font-semibold text-[#4F1519]">{title}</h5>
                  <div className="divide-y divide-[#E7DFCF] text-[12.5px]">
                    {items.map((item) => {
                      const pct = dmit.fingerPercentages[item.finger] ?? 10;
                      const pat = fingers[item.finger]?.pattern;
                      const band = getSplitLobeBand(pct, pat);
                      const tierClass =
                        band.tier === 'strong'
                          ? 'text-[#2E7D4F]'
                          : band.tier === 'good'
                          ? 'text-[#B7791F]'
                          : band.tier === 'avg'
                          ? 'text-[#2563EB]'
                          : band.tier === 'ul'
                          ? 'text-[#6B1E24]'
                          : 'text-[#B42318]';
                      return (
                        <div key={item.finger} className="flex items-center justify-between gap-3 py-2">
                          <div>
                            <p className="font-semibold text-[#1A1A1A]">
                              <span className="font-mono-num text-[#6B1E24]">{item.finger}</span> · {item.label}{' '}
                              {pat ? <span className="font-mono-num text-[11px] text-[#6E655C]">({pat})</span> : null}
                            </p>
                            <p className="text-[11.5px] text-[#6E655C]">{item.functionDesc}</p>
                          </div>
                          <div className="shrink-0 text-right font-mono-num">
                            <p className="font-semibold text-[#1A1A1A] tabular-nums">{pct}%</p>
                            <p className={`text-[11px] font-semibold ${tierClass}`}>{band.label}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Quotients with Detailed Descriptions */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              Multiple Quotients Profile (IQ · EQ · CQ · AQ)
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {QUOTIENT_CONTENT.map((q) => {
                const val =
                  q.code === 'IQ'
                    ? dmit.quotients.iq
                    : q.code === 'EQ'
                    ? dmit.quotients.eq
                    : q.code === 'CQ'
                    ? dmit.quotients.cq
                    : dmit.quotients.aq;
                return (
                  <div key={q.code} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1A1A1A]">
                        {q.code} · {q.name}
                      </span>
                      <span className="font-mono-num text-[15px] font-bold text-[#6B1E24] tabular-nums">
                        {val}%
                      </span>
                    </div>
                    <div className="h-2 rounded bg-[#E7DFCF]">
                      <div
                        className="h-full rounded bg-[#6B1E24]"
                        style={{ width: `${Math.min(100, val)}%` }}
                      />
                    </div>
                    <p className="text-[11.5px] text-[#6E655C]">{q.mappedTo}</p>
                    <p className="text-[12.5px] text-[#1A1A1A]">{q.description}</p>
                    <p className="text-[11.5px] text-[#6B1E24]">
                      <strong>Nurture Tip:</strong> {q.nurtureTip}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: DISC BIRD PROFILING, SWOT, RELATIONSHIP COMPATIBILITY */}
      {section === 'disc' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] pb-3">
              <div>
                <p className="text-[12px] text-[#6E655C]">
                  Primary (Left Thumb L1: {dmit.disc.primaryPattern}) · Secondary (Right Thumb R1: {dmit.disc.secondaryPattern})
                </p>
                <h4 className="font-display text-[20px] font-semibold text-[#6B1E24]">
                  {primaryDisc.archetypeTitle}
                  {dmit.disc.secondary !== dmit.disc.primary
                    ? ` + Secondary ${secondaryDisc.bird} (${secondaryDisc.trait})`
                    : ''}
                </h4>
                <p className="text-[13px] text-[#1A1A1A]">{primaryDisc.tagline}</p>
              </div>
              <div className="flex gap-3 font-mono-num text-[12px]">
                {(['Eagle', 'Peacock', 'Dove', 'Owl'] as const).map((b) => (
                  <div key={b} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-center">
                    <p className="text-[10.5px] text-[#6E655C]">{b}</p>
                    <p className="font-bold text-[#1A1A1A] tabular-nums">{dmit.disc.distribution[b]}%</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 text-[12.5px]">
              {(
                [
                  ['Typical Behaviour', primaryDisc.typicalBehaviour],
                  ['Extreme Behaviour (Under Stress)', primaryDisc.extremeBehaviour],
                  ['What Desires', primaryDisc.whatDesires],
                  ['What Turns Off', primaryDisc.whatTurnsOff],
                  ['Loves', primaryDisc.loves],
                  ['Hates', primaryDisc.hates],
                  ['Motivated By', primaryDisc.motivatedBy],
                  ['Prefers To', primaryDisc.prefersTo],
                  ['Watch Out For & Success Tips', [...primaryDisc.watchOutFor, ...primaryDisc.successTips]],
                ] as const
              ).map(([heading, bullets]) => (
                <div key={heading} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5">
                  <h5 className="font-semibold text-[#4F1519]">{heading}</h5>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#1A1A1A]">
                    {bullets.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* SWOT Matrix */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              SWOT Analysis ({primaryDisc.bird} Profile)
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-[12.5px]">
              {(
                [
                  ['Strengths', primaryDisc.swot.strengths, 'text-[#2E7D4F]'],
                  ['Weaknesses', primaryDisc.swot.weaknesses, 'text-[#B7791F]'],
                  ['Opportunities', primaryDisc.swot.opportunities, 'text-[#6B1E24]'],
                  ['Threats', primaryDisc.swot.threats, 'text-[#B42318]'],
                ] as const
              ).map(([title, list, cls]) => (
                <div key={title} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-3.5">
                  <h5 className={`font-semibold ${cls}`}>{title}</h5>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#1A1A1A]">
                    {list.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* 4x4 Relationship Compatibility & Workplace Tips */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              Relationship Compatibility ({primaryDisc.bird} Pairing Guide)
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-[12.5px]">
              {(['Eagle', 'Peacock', 'Dove', 'Owl'] as const).map((other) => {
                const rel = primaryDisc.compatibility[other];
                return (
                  <div key={other} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5 space-y-1.5">
                    <h5 className="font-semibold text-[#1A1A1A]">
                      {primaryDisc.bird} &amp; {other}
                    </h5>
                    <p className="text-[#6E655C]">{rel.dynamic}</p>
                    <ul className="list-disc pl-4 text-[#1A1A1A]">
                      {rel.tips.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[12.5px]">
              <p className="font-semibold text-[#4F1519]">Workplace &amp; Study Collaboration Tips</p>
              <ul className="mt-1 list-disc pl-4 text-[#1A1A1A]">
                {primaryDisc.workplaceTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: RIASEC & 12 SUB-FACTORS + MCKENZIE */}
      {section === 'riasec' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 xl:col-span-6">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                  Holland R.I.A.S.E.C. Profile
                </h4>
                <span className="font-mono-num text-[13px] font-bold text-[#2E7D4F]">
                  Top 3 Code: {dmit.holland.top3Code}
                </span>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riasecChartData} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#6E655C' }} />
                    <YAxis dataKey="code" type="category" width={115} tick={{ fontSize: 11.5, fill: '#1A1A1A' }} />
                    <Tooltip />
                    <Bar dataKey="pct" name="Share %" fill="#6B1E24" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 xl:col-span-6">
              <h4 className="font-display text-[17px] font-semibold text-[#6B1E24] mb-3">
                12 RIASEC Sub-Factors Breakdown
              </h4>
              <div className="divide-y divide-[#E7DFCF] text-[12.5px]">
                {hollandSubFactors.map((sf) => (
                  <div key={sf.label} className="flex items-center justify-between py-1.5">
                    <span>
                      <strong className="font-mono-num text-[#6B1E24]">{sf.dimension}</strong> · {sf.label}
                    </span>
                    <span className="font-mono-num font-semibold text-[#1A1A1A] tabular-nums">{sf.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Complete 6-Dimension RIASEC Reference Matrix */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              R.I.A.S.E.C. Personality &amp; Work Environment Reference
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 text-[12.5px]">
              {RIASEC_PROFILES.map((rp) => (
                <div key={rp.code} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1A1A1A]">
                      {rp.name} ({rp.nickname})
                    </span>
                    <span className="font-mono-num font-bold text-[#6B1E24]">{dmit.holland[rp.code]}%</span>
                  </div>
                  <p className="text-[#6E655C]">
                    <strong className="text-[#1A1A1A]">Traits:</strong> {rp.traits}
                  </p>
                  <p className="text-[#6E655C]">
                    <strong className="text-[#1A1A1A]">Environment:</strong> {rp.workEnvironment}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* McKenzie's Theory */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              McKenzie’s Domain Profile (Analytic · Interactive · Introspective)
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-[12.5px]">
              {(
                [
                  ['analytic', dmit.mckenzie.analytic, MCKENZIE_CONTENT.analytic],
                  ['interactive', dmit.mckenzie.interactive, MCKENZIE_CONTENT.interactive],
                  ['introspective', dmit.mckenzie.introspective, MCKENZIE_CONTENT.introspective],
                ] as const
              ).map(([k, pct, info]) => (
                <div key={k} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1A1A1A]">{info.title}</span>
                    <span className="font-mono-num font-bold text-[#6B1E24] tabular-nums">{pct}%</span>
                  </div>
                  <p className="text-[11.5px] text-[#6E655C]">{info.focus}</p>
                  <p className="text-[#1A1A1A]">{info.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: SPLIT BRAIN, 5 LOBES DETAIL, TFRC, ATD, THOUGHT PROCESS, 5 SENSES */}
      {section === 'brain_metrics' && (
        <div className="space-y-5">
          {/* Brain Dominance & Whole-Brain Development */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                Brain Dominance (Roger Sperry Split-Brain Theory)
              </h4>
              <span className="font-mono-num text-[13px] font-semibold text-[#1A1A1A]">
                Left Brain {dmit.leftBrainPct}% · Right Brain {dmit.rightBrainPct}%
              </span>
            </div>
            <p className="text-[12.5px] text-[#6E655C]">{SPLIT_BRAIN_CONTENT.theoryNote}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-[12.5px]">
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-3.5">
                <p className="font-semibold text-[#4F1519]">Left Brain Dominance ({dmit.leftBrainPct}%)</p>
                <ul className="mt-1.5 list-disc pl-4 text-[#1A1A1A]">
                  {SPLIT_BRAIN_CONTENT.leftBrainTraits.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-3.5">
                <p className="font-semibold text-[#4F1519]">Right Brain Dominance ({dmit.rightBrainPct}%)</p>
                <ul className="mt-1.5 list-disc pl-4 text-[#1A1A1A]">
                  {SPLIT_BRAIN_CONTENT.rightBrainTraits.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[12.5px]">
              <p className="font-semibold text-[#1A1A1A]">Whole-Brain Synchronization Strategies</p>
              <ul className="mt-1 list-disc pl-4 text-[#6E655C]">
                {SPLIT_BRAIN_CONTENT.wholeBrainStrategies.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5 Brain Lobes Functional Matrix */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
              5 Brain Lobes Functional Matrix
            </h4>
            <div className="space-y-2.5 text-[12.5px]">
              {BRAIN_LOBES_CONTENT.map((lobe) => (
                <div key={lobe.key} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#1A1A1A]">{lobe.name}</span>
                    <span className="font-mono-num font-bold text-[#6B1E24] tabular-nums">
                      {dmit.lobes[lobe.key]}% · Thought Axis: {lobe.thoughtAxis}
                    </span>
                  </div>
                  <p className="mt-1 text-[#6E655C]">{lobe.description}</p>
                  <p className="mt-1 text-[12px] text-[#1A1A1A]">
                    <strong>{lobe.rightHandFinger}:</strong> {lobe.rightHandRole} |{' '}
                    <strong>{lobe.leftHandFinger}:</strong> {lobe.leftHandRole}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* TFRC & ATD Brackets */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                  Inborn Potential (TFRC = {dmit.tfrc})
                </h4>
                <span className="font-mono-num text-[12px] font-semibold text-[#2E7D4F]">
                  {dmit.tfrcBand}
                </span>
              </div>
              <div className="space-y-2 text-[12.5px]">
                {TFRC_BRACKETS.map((b) => {
                  const active = dmit.tfrcBand === b.band;
                  return (
                    <div
                      key={b.band}
                      className={`rounded-lg border p-3 ${
                        active ? 'border-[#6B1E24] bg-[#F3E6E4]/60' : 'border-[#E7DFCF] bg-[#FAF6EF]/40'
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>{b.band}</span>
                        <span className="font-mono-num text-[#6E655C]">{b.range}</span>
                      </div>
                      <p className="mt-1 text-[#6E655C]">{b.meaning}</p>
                      {active && <p className="mt-1 text-[#4F1519]"><strong>Guidance:</strong> {b.guidance}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                  Learning Sensitivity (ATD L:{dmit.atd.leftDeg}° / R:{dmit.atd.rightDeg}°)
                </h4>
                <span className="font-mono-num text-[12px] font-semibold text-[#2E7D4F]">
                  Avg {dmit.atd.finalDeg}° · {dmit.atd.band}
                </span>
              </div>
              <div className="space-y-2 text-[12.5px]">
                {ATD_BRACKETS.map((b) => {
                  const active = dmit.atd.band === b.band;
                  return (
                    <div
                      key={b.band}
                      className={`rounded-lg border p-3 ${
                        active ? 'border-[#6B1E24] bg-[#F3E6E4]/60' : 'border-[#E7DFCF] bg-[#FAF6EF]/40'
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>{b.band}</span>
                        <span className="font-mono-num text-[#6E655C]">{b.range}</span>
                      </div>
                      <p className="mt-1 text-[#6E655C]">{b.characteristics}</p>
                      {active && <p className="mt-1 text-[#4F1519]"><strong>Note:</strong> {b.recommendations}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Thought Process (5 axes) + Making Sense (5 senses) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
              <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                Thought Process Profile
              </h4>
              <div className="space-y-2 text-[12.5px]">
                {(
                  [
                    ['Action (Prefrontal)', thoughtLobes.action],
                    ['Thinking (Frontal)', thoughtLobes.thinking],
                    ['Tactile (Parietal)', thoughtLobes.tactile],
                    ['Auditory (Temporal)', thoughtLobes.auditory],
                    ['Visual (Occipital)', thoughtLobes.visual],
                  ] as const
                ).map(([lbl, val]) => (
                  <div key={lbl}>
                    <div className="flex justify-between">
                      <span className="font-medium text-[#1A1A1A]">{lbl}</span>
                      <span className="font-mono-num font-semibold text-[#6B1E24] tabular-nums">{val}%</span>
                    </div>
                    <div className="mt-1 h-2 rounded bg-[#F3ECDD]">
                      <div className="h-full rounded bg-[#6B1E24]" style={{ width: `${Math.min(100, val * 2.5)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
              <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                Making Sense (5 Sensory Modalities)
              </h4>
              <div className="space-y-2 text-[12.5px]">
                {(['see', 'listen', 'touch', 'taste', 'smell'] as const).map((sk) => (
                  <div key={sk} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-2.5">
                    <div className="flex justify-between font-semibold">
                      <span className="capitalize text-[#1A1A1A]">{sk}</span>
                      <span className="font-mono-num text-[#6B1E24] tabular-nums">{dmit.senses[sk]}%</span>
                    </div>
                    <p className="text-[11.5px] text-[#6E655C]">{SENSES_CONTENT[sk]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: 8 MULTIPLE INTELLIGENCES DEEP-DIVE */}
      {section === 'intelligences' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-[17px] font-semibold text-[#6B1E24]">
                Multiple Intelligence Overview (Rank #1 – #8)
              </h4>
              <p className="text-[11.5px] text-[#6E655C]">
                &gt;13% High Dominant · 11–13% Dominant · 9–11% Average · &lt;9% Less Dominant
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {sortedMis.map((mi) => {
                const isSelected = activeMi?.key === mi.key;
                return (
                  <button
                    key={mi.key}
                    type="button"
                    onClick={() => setSelectedMiKey(mi.key)}
                    className={`rounded-lg border p-3 text-left transition ${
                      isSelected
                        ? 'border-[#6B1E24] bg-[#F3E6E4]'
                        : 'border-[#E7DFCF] bg-[#FAF6EF]/50 hover:border-[#6B1E24]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono-num text-[11.5px]">
                      <span className="font-bold text-[#6B1E24]">#{mi.rank}</span>
                      <span className="font-semibold text-[#1A1A1A] tabular-nums">{mi.pct}%</span>
                    </div>
                    <p className="mt-1 font-medium text-[13px] text-[#1A1A1A]">{mi.label}</p>
                    <p className="text-[11px] text-[#6E655C]">{getMiDominanceBand(mi.pct)}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dedicated Intelligence Deep-Dive Card */}
          {activeMi && (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-3">
                <div>
                  <p className="text-[12px] text-[#6E655C]">
                    Rank #{activeMi.rank} · {activeMiContent.brainLocation} · {getMiDominanceBand(activeMi.pct)}
                  </p>
                  <h4 className="font-display text-[20px] font-semibold text-[#6B1E24]">
                    {activeMiContent.title} ({activeMi.pct}%)
                  </h4>
                </div>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[#1A1A1A]">
                {activeMiContent.definition}
              </p>

              {/* Sub-Intelligence Bars */}
              {activeSubItems.length > 0 && (
                <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/60 p-4 space-y-2.5">
                  <h5 className="text-[12.5px] font-semibold text-[#4F1519]">
                    Sub-Intelligence Distribution
                  </h5>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {activeSubItems.map((sub) => (
                      <div key={`${sub.group}-${sub.label}`}>
                        <div className="flex justify-between text-[12.5px]">
                          <span className="text-[#1A1A1A]">{sub.label}</span>
                          <span className="font-mono-num font-semibold text-[#6B1E24] tabular-nums">
                            {sub.pct}%
                          </span>
                        </div>
                        <div className="mt-1 h-2 rounded bg-[#E7DFCF]">
                          <div
                            className="h-full rounded bg-[#C9A227]"
                            style={{ width: `${Math.min(100, sub.pct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-[12.5px]">
                <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5">
                  <h5 className="font-semibold text-[#4F1519]">Key Characteristics</h5>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#1A1A1A]">
                    {activeMiContent.characteristics.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5 space-y-2">
                  <div>
                    <h5 className="font-semibold text-[#4F1519]">Possible Career Interests</h5>
                    <p className="mt-1 text-[#1A1A1A]">{activeMiContent.careerInterests.join(' · ')}</p>
                  </div>
                  <div>
                    <h5 className="font-semibold text-[#4F1519]">Successful Personalities</h5>
                    <p className="mt-1 text-[#6E655C]">{activeMiContent.successfulPersonalities.join(' · ')}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[12.5px]">
                <h5 className="font-semibold text-[#2E7D4F]">Development Remedies &amp; Daily Practice</h5>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#1A1A1A]">
                  {activeMiContent.remedies.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
