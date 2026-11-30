import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Hand, Search, X } from 'lucide-react';
import type { FingerCode, PatternCode } from '../types/ekasa.ts';
import { PATTERN_CATALOG, PATTERN_CODES } from '../lib/patternData.ts';
import { PATTERN_GUIDANCE_ASSETS } from '../lib/patternGuidanceAssets.ts';

interface PatternGuidancePanelProps {
  activeFingerCode: FingerCode;
  selectedPattern: PatternCode;
  onSelectPattern: (code: PatternCode) => void;
}

export const PatternGuidancePanel: React.FC<PatternGuidancePanelProps> = ({
  activeFingerCode,
  selectedPattern,
  onSelectPattern,
}) => {
  const [showOverlay, setShowOverlay] = useState(true);
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [atlasFilter, setAtlasFilter] = useState<'ALL' | 'Whorl' | 'Loop' | 'Arch'>('ALL');
  const [atlasSearch, setAtlasSearch] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const meta = PATTERN_CATALOG[selectedPattern] || PATTERN_CATALOG.L;
  const asset = PATTERN_GUIDANCE_ASSETS[selectedPattern] || PATTERN_GUIDANCE_ASSETS.L;
  const isLeftHand = activeFingerCode.startsWith('L');

  const filteredAtlas = PATTERN_CODES.filter((code) => {
    const m = PATTERN_CATALOG[code];
    if (atlasFilter !== 'ALL' && m.family !== atlasFilter) return false;
    if (atlasSearch.trim()) {
      const q = atlasSearch.toLowerCase();
      return (
        code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.identificationCue.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const renderRealisticThumb = (
    code: PatternCode,
    sizeClass: string,
    showPins: boolean
  ) => {
    const ref = PATTERN_GUIDANCE_ASSETS[code] || PATTERN_GUIDANCE_ASSETS.L;
    const itemMeta = PATTERN_CATALOG[code];
    const hasFailed = Boolean(failedImages[code]);
    return (
      <div
        className={`relative overflow-hidden rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] ${sizeClass}`}
      >
        {!hasFailed ? (
          <img
            src={ref.imageUrl}
            alt={`${code} ${itemMeta.name} realistic fingerprint reference`}
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => ({ ...prev, [code]: true }))}
            style={ref.transformCss ? { transform: ref.transformCss } : undefined}
            className="h-full w-full object-cover contrast-125"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3ECDD] to-[#FAF6EF] p-1 text-center">
            <span className="font-mono-num text-[12px] font-bold text-[#6B1E24]">{code}</span>
            <span className="text-[9px] text-[#6E655C]">{itemMeta.family}</span>
          </div>
        )}
        {showPins && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {ref.sampleDeltas.map((d, i) => (
              <React.Fragment key={i}>
                <line
                  x1={ref.sampleCore.x}
                  y1={ref.sampleCore.y}
                  x2={d.x}
                  y2={d.y}
                  stroke="#C9A227"
                  strokeWidth="1.4"
                  strokeDasharray="2 1.5"
                />
                <polygon
                  points={`${d.x},${d.y - 3.6} ${d.x - 3.4},${d.y + 2.8} ${d.x + 3.4},${d.y + 2.8}`}
                  fill="#C9A227"
                  stroke="#4F1519"
                  strokeWidth="1"
                />
              </React.Fragment>
            ))}
            <circle
              cx={ref.sampleCore.x}
              cy={ref.sampleCore.y}
              r="3.2"
              fill="#6B1E24"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </svg>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#E7DFCF] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
            PPT Pattern Guidance
          </h3>
          <p className="text-[12px] text-[#6E655C]">{asset.pptSlideRef}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowOverlay((s) => !s)}
            className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
            title="Toggle Center & Delta anatomical markers"
          >
            {showOverlay ? <Eye className="h-3.5 w-3.5 text-[#6B1E24]" /> : <EyeOff className="h-3.5 w-3.5" />}
            Core/Delta
          </button>
          <button
            type="button"
            onClick={() => setAtlasOpen(true)}
            className="inline-flex items-center gap-1 rounded-md bg-[#4F1519] px-2.5 py-1 text-[11.5px] font-medium text-[#C9A227] hover:bg-[#6B1E24]"
          >
            <BookOpen className="h-3.5 w-3.5" />
            All 20 PPT Slides
          </button>
        </div>
      </div>

      {/* Primary Selected Realistic Pattern Card */}
      <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3.5">
        <div className="flex items-start gap-3.5">
          {renderRealisticThumb(selectedPattern, 'h-28 w-28 shrink-0', showOverlay)}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B1E24]">
              <span className="font-mono-num font-bold">{meta.code}</span>
              <span aria-hidden="true">·</span>
              <span>{meta.family}</span>
              <span aria-hidden="true">·</span>
              <span>DISC {meta.discGroup}</span>
            </div>
            <h4 className="mt-0.5 font-display text-[16.5px] font-semibold leading-snug text-[#1A1A1A]">
              {meta.name}
            </h4>
            <p className="mt-1 text-[12px] font-medium text-[#1A1A1A]">
              {asset.coreCountLabel} · {asset.deltaCountLabel}
            </p>
            <p className="mt-1 text-[11.5px] text-[#6E655C]">
              Legend: <span className="font-semibold text-[#6B1E24]">● Center of Finger (Core)</span> ·{' '}
              <span className="font-semibold text-[#B7791F]">▲ Delta (Triradius)</span>
            </p>
          </div>
        </div>

        <ul className="mt-3 space-y-1 border-t border-[#E7DFCF] pt-2.5 text-[12px] text-[#1A1A1A]">
          {asset.howToIdentify.map((rule, idx) => (
            <li key={idx} className="flex gap-1.5">
              <span className="font-mono-num font-semibold text-[#6B1E24]">{idx + 1}.</span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Hand Orientation Diagnostic Note */}
      <div className="flex items-start gap-2 rounded-lg border border-[#E7DFCF] bg-white p-3 text-[12px] text-[#6E655C]">
        <Hand className="mt-0.5 h-4 w-4 shrink-0 text-[#6B1E24]" />
        <div>
          <p className="font-semibold text-[#1A1A1A]">
            Active Finger: {activeFingerCode} ({isLeftHand ? 'Left Hand' : 'Right Hand'})
          </p>
          <p className="mt-0.5">
            {isLeftHand
              ? 'Left Hand Orientation: Loop opening LEFT (pinky) = L Ulnar · opening RIGHT (thumb) = R Radial.'
              : 'Right Hand Orientation: Loop opening RIGHT (pinky) = L Ulnar · opening LEFT (thumb) = R Radial.'}
          </p>
          <p className="mt-1 text-[#4F1519]">{asset.handOrientationNote}</p>
        </div>
      </div>

      {/* Nearest Confusing Alternatives (Click to Switch) */}
      <div>
        <p className="mb-2 text-[12px] font-semibold text-[#6E655C]">
          Compare Nearest Lookalikes (Click to Select)
        </p>
        <div className="grid grid-cols-3 gap-2">
          {asset.lookalikes.map((altCode) => {
            const altMeta = PATTERN_CATALOG[altCode];
            const isSel = altCode === selectedPattern;
            return (
              <button
                key={altCode}
                type="button"
                onClick={() => onSelectPattern(altCode)}
                className={`flex flex-col items-center rounded-lg border p-2 text-center transition ${
                  isSel
                    ? 'border-[#6B1E24] bg-[#F3E6E4]'
                    : 'border-[#E7DFCF] bg-[#FAF6EF] hover:border-[#8A7F72]'
                }`}
              >
                {renderRealisticThumb(altCode, 'h-16 w-16', showOverlay)}
                <span className="mt-1.5 font-mono-num text-[12px] font-bold text-[#6B1E24]">
                  {altCode}
                </span>
                <span className="line-clamp-1 text-[11px] text-[#1A1A1A]">
                  {altMeta.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full 20-Pattern Realistic Reference Atlas Modal */}
      {atlasOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-[#E7DFCF] bg-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] px-6 py-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                  DMIT_Advance_Info_v3.pptx · Slides 6–34 Visual Library
                </p>
                <h2 className="font-display text-[21px] font-semibold text-[#1A1A1A]">
                  EKASA 20-Pattern Realistic Identification Guide
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAtlasOpen(false)}
                className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#FAF6EF]"
                aria-label="Close pattern atlas"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-[#FAF6EF] px-6 py-3">
              <div className="flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white p-1">
                {(['ALL', 'Whorl', 'Loop', 'Arch'] as const).map((fam) => (
                  <button
                    key={fam}
                    type="button"
                    onClick={() => setAtlasFilter(fam)}
                    className={`rounded-md px-3 py-1 text-[12.5px] font-medium ${
                      atlasFilter === fam ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
                    }`}
                  >
                    {fam === 'ALL' ? 'All 20 Codes' : `${fam}s`}
                  </button>
                ))}
              </div>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6E655C]" />
                <input
                  type="text"
                  value={atlasSearch}
                  onChange={(e) => setAtlasSearch(e.target.value)}
                  placeholder="Filter W8, Peacock, Loop…"
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white py-1.5 pl-8 pr-3 text-[13px] outline-none focus:border-[#6B1E24]"
                />
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAtlas.map((code) => {
                const m = PATTERN_CATALOG[code];
                const ref = PATTERN_GUIDANCE_ASSETS[code];
                const isSelected = code === selectedPattern;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      onSelectPattern(code);
                      setAtlasOpen(false);
                    }}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-[#6B1E24] bg-[#F3E6E4]/60'
                        : 'border-[#E7DFCF] bg-white hover:border-[#6B1E24]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {renderRealisticThumb(code, 'h-24 w-24 shrink-0', true)}
                      <div className="min-w-0">
                        <p className="font-mono-num text-[12px] font-bold text-[#6B1E24]">
                          {code} · {m.family} · ×{m.multiplier}
                        </p>
                        <h4 className="font-display text-[15px] font-semibold text-[#1A1A1A]">
                          {m.name}
                        </h4>
                        <p className="mt-1 text-[11.5px] text-[#6E655C]">{ref.pptSlideRef}</p>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#1A1A1A]">
                          {ref.coreCountLabel} · {ref.deltaCountLabel}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 border-t border-[#E7DFCF] pt-2 text-[12px] text-[#6E655C]">
                      {ref.howToIdentify[0]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
