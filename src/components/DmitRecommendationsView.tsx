import React, { useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import type { AstroResults, DmitResults, Member, NumerologyResults } from '../types/ekasa.ts';
import { deriveCareerGuideFromPercentages } from '../lib/dmitEngine.ts';
import {
  ACQUIRING_METHOD_PROFILES,
  LEADERSHIP_CONTENT,
  VAK_CONTENT,
} from '../lib/dmitContentCatalog.ts';

interface DmitRecommendationsViewProps {
  dmit: DmitResults;
  currentMember: Member;
  liveAstro?: AstroResults;
  liveNumero?: NumerologyResults;
  onOpenReportForMember?: (memberId: string) => void;
}

function renderStars(stars: number) {
  return (
    <span className="font-mono-num text-[#C9A227]">
      {'★'.repeat(stars)}
      <span className="text-[#E7DFCF]">{'★'.repeat(Math.max(0, 5 - stars))}</span>
    </span>
  );
}

export const DmitRecommendationsView: React.FC<DmitRecommendationsViewProps> = ({
  dmit,
  currentMember,
  liveAstro,
  liveNumero,
  onOpenReportForMember,
}) => {
  const [selectedCareerDomain, setSelectedCareerDomain] = useState<string>('ALL');
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [showAllActivities, setShowAllActivities] = useState(false);

  const careerGuideSections = useMemo(
    () =>
      dmit.careerGuideSections && dmit.careerGuideSections.length > 0
        ? dmit.careerGuideSections
        : deriveCareerGuideFromPercentages(dmit.fingerPercentages),
    [dmit]
  );

  const filteredGuideSections = useMemo(() => {
    if (selectedCareerDomain === 'ALL') return careerGuideSections;
    return careerGuideSections.filter((s) => s.domain === selectedCareerDomain);
  }, [careerGuideSections, selectedCareerDomain]);

  const sortedSubjects = useMemo(
    () => [...dmit.subjects].sort((a, b) => b.score - a.score),
    [dmit.subjects]
  );
  const sortedDomains = useMemo(
    () => [...dmit.careerDomains].sort((a, b) => b.score - a.score),
    [dmit.careerDomains]
  );
  const sortedActivities = useMemo(
    () => [...dmit.extraCurriculars].sort((a, b) => b.score - a.score),
    [dmit.extraCurriculars]
  );

  const vakDetail = VAK_CONTENT[dmit.vak.primary] || VAK_CONTENT.Visual;

  const acquiringBars = [
    { ...ACQUIRING_METHOD_PROFILES[0], pct: dmit.thinkingProcess.cognitive },
    { ...ACQUIRING_METHOD_PROFILES[1], pct: dmit.thinkingProcess.affective },
    { ...ACQUIRING_METHOD_PROFILES[2], pct: dmit.thinkingProcess.reverse },
    { ...ACQUIRING_METHOD_PROFILES[3], pct: dmit.thinkingProcess.reflective },
    { ...ACQUIRING_METHOD_PROFILES[4], pct: dmit.thinkingProcess.integrated },
  ].sort((a, b) => b.pct - a.pct);

  const quotientEntries = [
    { name: 'IQ', val: dmit.quotients.iq },
    { name: 'EQ', val: dmit.quotients.eq },
    { name: 'CQ', val: dmit.quotients.cq },
    { name: 'AQ', val: dmit.quotients.aq },
  ].sort((a, b) => b.val - a.val);

  return (
    <div className="space-y-5">
      {/* 1. Academic Stream + Subject Affinity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
              Stream Selection &amp; 18 Academic Subjects
            </h3>
            <span className="font-mono-num text-[12.5px] font-semibold text-[#2E7D4F]">
              Recommended: {dmit.streams.recommended}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {(
              [
                ['Science', dmit.streams.science],
                ['Commerce', dmit.streams.commerce],
                ['Arts', dmit.streams.arts],
              ] as const
            ).map(([stream, pct]) => (
              <div
                key={stream}
                className={`rounded-lg border p-2.5 ${
                  dmit.streams.recommended === stream
                    ? 'border-[#2E7D4F] bg-[#2E7D4F]/10'
                    : 'border-[#E7DFCF] bg-[#FAF6EF]'
                }`}
              >
                <p className="text-[11.5px] text-[#6E655C]">{stream}</p>
                <p className="font-mono-num text-[17px] font-semibold text-[#1A1A1A] tabular-nums">
                  {pct}%
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-1 pt-1 text-[13px]">
            {(showAllSubjects ? sortedSubjects : sortedSubjects.slice(0, 8)).map((sub) => (
              <div
                key={sub.name}
                className="flex items-center justify-between border-b border-[#F3ECDD] py-1"
              >
                <span className="truncate text-[#1A1A1A]">{sub.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[11.5px] text-[#6E655C] tabular-nums">
                    {sub.percent}%
                  </span>
                  {renderStars(sub.stars)}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAllSubjects((s) => !s)}
            className="text-[12px] font-medium text-[#6B1E24] hover:underline"
          >
            {showAllSubjects ? 'Show Top 8 Subjects' : `Show All ${sortedSubjects.length} Subjects`}
          </button>
        </div>

        {/* 2. Leadership Style & 22 Extra Curricular Activities */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
            <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
              Leadership Style Profile
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[#6E655C]">Object vs Concept</p>
                <p className="font-mono-num font-bold text-[#6B1E24] tabular-nums">
                  {dmit.leadership.object}% / {dmit.leadership.concept}%
                </p>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[#6E655C]">Task vs Relation</p>
                <p className="font-mono-num font-bold text-[#6B1E24] tabular-nums">
                  {dmit.leadership.task}% / {dmit.leadership.relationship}%
                </p>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[#6E655C]">Executor vs Thinker</p>
                <p className="font-mono-num font-bold text-[#6B1E24] tabular-nums">
                  {dmit.leadership.executor}% / {dmit.leadership.thinker}%
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-[12px] text-[#6E655C]">
              {LEADERSHIP_CONTENT.axes.map((ax) => (
                <p key={ax.pair}>
                  <strong className="text-[#1A1A1A]">{ax.pair}:</strong>{' '}
                  {ax.leftDesc} {ax.rightDesc}
                </p>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                Extra Curricular Activities (22 Domains)
              </h3>
              <button
                type="button"
                onClick={() => setShowAllActivities((a) => !a)}
                className="text-[12px] font-medium text-[#6B1E24] hover:underline"
              >
                {showAllActivities ? 'Show Top 8' : 'Show All 22'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 text-[12.5px]">
              {(showAllActivities ? sortedActivities : sortedActivities.slice(0, 8)).map((act) => (
                <div key={act.name} className="flex items-center justify-between border-b border-[#F3ECDD] py-1">
                  <span className="truncate text-[#1A1A1A]">{act.name}</span>
                  <span className="font-mono-num shrink-0 text-[11.5px] text-[#6B1E24] tabular-nums">
                    {act.percent}% · {act.stars}★
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Learning Communication (Acquiring Method) + VAK Study Guide */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
          <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
            Learning Communication &amp; Acquiring Methods
          </h3>
          <div className="space-y-2.5 text-[12.5px]">
            {acquiringBars.map((acq) => (
              <div
                key={acq.key}
                className={`rounded-lg border p-3 ${
                  acq.pct > 0 && acq.pct === acquiringBars[0].pct
                    ? 'border-[#6B1E24] bg-[#F3E6E4]/45'
                    : 'border-[#E7DFCF] bg-[#FAF6EF]/45'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-[#1A1A1A]">{acq.title}</span>
                  <span className="font-mono-num text-[#6B1E24] tabular-nums">{acq.pct}%</span>
                </div>
                <p className="text-[11.5px] text-[#6E655C]">{acq.subtitle}</p>
                <p className="mt-1 text-[#1A1A1A]">
                  <strong>Guiding Method:</strong> {acq.guidingMethod}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
              Preferred Learning Style (VAK)
            </h3>
            <span className="font-mono-num text-[12px] font-semibold text-[#6B1E24]">
              V {dmit.vak.visual}% · A {dmit.vak.auditory}% · K {dmit.vak.kinesthetic}%
            </span>
          </div>
          <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[12.5px] space-y-1.5">
            <p className="font-semibold text-[#4F1519]">{vakDetail.title}</p>
            <p className="text-[#1A1A1A]">{vakDetail.description}</p>
            <p>
              <strong className="text-[#2E7D4F]">Best Test Format:</strong> {vakDetail.bestTestType}
            </p>
            <p>
              <strong className="text-[#B42318]">Challenging Format:</strong> {vakDetail.worstTestType}
            </p>
          </div>
          <div>
            <p className="text-[12.5px] font-semibold text-[#1A1A1A] mb-1.5">
              Recommended Study &amp; Recall Tips
            </p>
            <ul className="list-disc space-y-1 pl-4 text-[12.5px] text-[#1A1A1A]">
              {vakDetail.studyTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 4. 22 Career Domains + Full 17-Domain Career Guide Matrix */}
      <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] pb-3">
          <div>
            <h3 className="font-display text-[18px] font-semibold text-[#6B1E24]">
              Career Domain Alignment &amp; 17-Domain Career Guide (RIASEC {dmit.holland.top3Code})
            </h3>
            <p className="text-[12px] text-[#6E655C]">
              Star suitability across all 22 core domains and specific career roles mapped from cortical lobe weights
            </p>
          </div>
          <select
            value={selectedCareerDomain}
            onChange={(e) => setSelectedCareerDomain(e.target.value)}
            aria-label="Filter Career Guide Domain"
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px] font-medium"
          >
            <option value="ALL">All 17 Career Domains</option>
            {careerGuideSections.map((sec) => (
              <option key={sec.domain} value={sec.domain}>
                {sec.domain}
              </option>
            ))}
          </select>
        </div>

        {/* Top 22 Career Domains Summary Grid */}
        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3 text-[12.5px]">
          {sortedDomains.map((dom) => (
            <div key={dom.name} className="flex items-center justify-between border-b border-[#F3ECDD] py-1">
              <span className="truncate font-medium text-[#1A1A1A]">{dom.name}</span>
              <span className="shrink-0 flex items-center gap-1.5">
                <span className="font-mono-num text-[11px] text-[#6E655C] tabular-nums">{dom.percent}%</span>
                {renderStars(dom.stars)}
              </span>
            </div>
          ))}
        </div>

        {/* Specific Career Roles Matrix */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 pt-2">
          {filteredGuideSections.map((sec) => (
            <div key={sec.domain} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]/50 p-3.5 space-y-1.5">
              <h4 className="font-semibold text-[13.5px] text-[#6B1E24] border-b border-[#E7DFCF] pb-1">
                {sec.domain}
              </h4>
              <div className="space-y-1 text-[12px]">
                {[...sec.items]
                  .sort((a, b) => b.score - a.score)
                  .map((roleItem) => (
                    <div key={roleItem.name} className="flex items-center justify-between gap-2">
                      <span className="truncate text-[#1A1A1A]">{roleItem.name}</span>
                      <span className="shrink-0">{renderStars(roleItem.stars)}</span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Counselling, Quotient & Holistic Integration Summary */}
      <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
        <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
          Counselling &amp; Holistic Action Plan
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-[13px]">
          <div className="rounded-lg bg-[#FAF6EF] p-3.5 space-y-1">
            <p className="font-semibold text-[#6B1E24]">
              Personality &amp; Quotient Focus
            </p>
            <p className="text-[#1A1A1A]">
              DISC <strong>{dmit.disc.label}</strong> · Lead strength:{' '}
              <strong>{quotientEntries[0].name}</strong> ({quotientEntries[0].val}%). Build{' '}
              <strong>{quotientEntries[quotientEntries.length - 1].name}</strong> (
              {quotientEntries[quotientEntries.length - 1].val}%) through weekly guided habits.
            </p>
          </div>

          <div className="rounded-lg bg-[#FAF6EF] p-3.5 space-y-1">
            <p className="font-semibold text-[#6B1E24]">ATD &amp; Learning Cadence</p>
            <p className="text-[#1A1A1A]">
              ATD <strong>{dmit.atd.finalDeg}°</strong> ({dmit.atd.band}) · TFRC{' '}
              <strong>{dmit.tfrc}</strong> ({dmit.tfrcBand}). Pair study cadence with calm BrainTap decompression.
            </p>
          </div>

          <div className="rounded-lg bg-[#FAF6EF] p-3.5 space-y-1">
            <p className="font-semibold text-[#6B1E24]">Vedic &amp; Lo Shu Alignment</p>
            <p className="text-[#1A1A1A]">
              {liveAstro ? `${liveAstro.luckyColour} · ${liveAstro.luckyGemGuidance}. ` : ''}
              {liveNumero && liveNumero.missingNumbers.length > 0
                ? `Balance Lo Shu missing digit(s): ${liveNumero.missingNumbers.join(', ')}.`
                : 'Complete Lo Shu grid balance.'}
            </p>
          </div>
        </div>

        {onOpenReportForMember && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DFCF] pt-4">
            <p className="text-[12.5px] text-[#6E655C]">
              Ready to compile the full multi-page Arch Point Wellness DMIT deliverable in Reports Studio.
            </p>
            <button
              type="button"
              onClick={() => onOpenReportForMember(currentMember.id)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
            >
              <FileText className="h-4 w-4" />
              Open Full Report in Studio
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
