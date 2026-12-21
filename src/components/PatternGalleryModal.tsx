import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Layers,
  Search,
  Sparkles,
  SunMoon,
  X,
} from 'lucide-react';
import type { FingerCode, PatternCode } from '../types/ekasa.ts';
import { PATTERN_CATALOG, PATTERN_CODES } from '../lib/patternData.ts';
import {
  PATTERN_EDUCATION_META,
  PATTERN_GUIDANCE_ASSETS,
} from '../lib/patternGuidanceAssets.ts';

interface PatternGalleryModalProps {
  open: boolean;
  onClose: () => void;
  activeFingerCode: FingerCode;
  selectedPattern: PatternCode;
  onSelectPattern: (code: PatternCode) => void;
}

type GalleryFilter = 'RARE' | 'ALL' | 'Whorl' | 'Loop' | 'Arch';

const RARE_ORDER: PatternCode[] = [
  'W',
  'W8',
  'W10',
  'W6',
  'W7',
  'X4',
  'X3',
  'R1',
  'W9',
  'W11',
  'L1',
  'X2',
  'R',
  'W3',
  'W4',
  'X1',
  'W5',
  'W1',
  'W2',
  'L',
];

export const PatternGalleryModal: React.FC<PatternGalleryModalProps> = ({
  open,
  onClose,
  activeFingerCode,
  selectedPattern,
  onSelectPattern,
}) => {
  const [filter, setFilter] = useState<GalleryFilter>('RARE');
  const [search, setSearch] = useState('');
  const [spotlightCode, setSpotlightCode] = useState<PatternCode>(() =>
    PATTERN_EDUCATION_META[selectedPattern]?.rarityTier === 'Classic' ? 'W' : selectedPattern
  );
  const [showAnatomy, setShowAnatomy] = useState(true);
  const [opticalDarkMode, setOpticalDarkMode] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleCodes = useMemo(() => {
    const base = RARE_ORDER.filter((code) => {
      const m = PATTERN_CATALOG[code];
      const edu = PATTERN_EDUCATION_META[code];
      if (filter === 'RARE') {
        return edu.rarityTier === 'Very Rare' || edu.rarityTier === 'Rare' || edu.rarityTier === 'Uncommon';
      }
      if (filter !== 'ALL' && m.family !== filter) return false;
      return true;
    });
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return PATTERN_CODES.filter((code) => {
      const m = PATTERN_CATALOG[code];
      const edu = PATTERN_EDUCATION_META[code];
      return (
        code.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.family.toLowerCase().includes(q) ||
        edu.memberHeadline.toLowerCase().includes(q) ||
        edu.memberPlainEnglish.toLowerCase().includes(q)
      );
    });
  }, [filter, search]);

  if (!open) return null;

  const activeSpotCode = visibleCodes.includes(spotlightCode)
    ? spotlightCode
    : visibleCodes[0] || spotlightCode;
  const spotMeta = PATTERN_CATALOG[activeSpotCode] || PATTERN_CATALOG.W;
  const spotAsset = PATTERN_GUIDANCE_ASSETS[activeSpotCode] || PATTERN_GUIDANCE_ASSETS.W;
  const spotEdu = PATTERN_EDUCATION_META[activeSpotCode] || PATTERN_EDUCATION_META.W;

  const renderPlate = (code: PatternCode, sizeClass: string, showMarkers: boolean) => {
    const ref = PATTERN_GUIDANCE_ASSETS[code] || PATTERN_GUIDANCE_ASSETS.L;
    const itemMeta = PATTERN_CATALOG[code];
    const hasFailed = Boolean(failedImages[code]);

    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-[#E7DFCF] ${
          opticalDarkMode ? 'bg-[#0C0C0E]' : 'bg-[#FAF6EF]'
        } ${sizeClass}`}
      >
        {!hasFailed ? (
          <img
            src={ref.imageUrl}
            alt={`${code} ${itemMeta.name} member education print`}
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => ({ ...prev, [code]: true }))}
            style={ref.transformCss ? { transform: ref.transformCss } : undefined}
            className={`h-full w-full object-cover transition ${
              opticalDarkMode ? 'invert contrast-150 brightness-110' : 'contrast-125'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAF6EF] p-2 text-center">
            <span className="font-mono-num text-[14px] font-bold text-[#6B1E24]">{code}</span>
            <span className="text-[11px] text-[#6E655C]">{itemMeta.name}</span>
          </div>
        )}

        {showMarkers && (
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
                  strokeWidth="1.5"
                  strokeDasharray="2.5 1.5"
                />
                <polygon
                  points={`${d.x},${d.y - 3.8} ${d.x - 3.5},${d.y + 3} ${d.x + 3.5},${d.y + 3}`}
                  fill="#C9A227"
                  stroke="#4F1519"
                  strokeWidth="1"
                />
              </React.Fragment>
            ))}
            <circle
              cx={ref.sampleCore.x}
              cy={ref.sampleCore.y}
              r="3.4"
              fill="#6B1E24"
              stroke="#FFFFFF"
              strokeWidth="1.3"
            />
          </svg>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pattern-gallery-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#E7DFCF] bg-[#FAF6EF] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-white px-6 py-4">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              Member Education · Rare &amp; Classic Dermatoglyphic Plates
            </p>
            <h2
              id="pattern-gallery-title"
              className="font-display text-[22px] font-semibold text-[#1A1A1A]"
            >
              EKASA Fingerprint Pattern Gallery
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAnatomy((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition ${
                showAnatomy
                  ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                  : 'border-[#E7DFCF] bg-white text-[#1A1A1A]'
              }`}
            >
              {showAnatomy ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              Core &amp; Delta Pins
            </button>
            <button
              type="button"
              onClick={() => setOpticalDarkMode((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition ${
                opticalDarkMode
                  ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                  : 'border-[#E7DFCF] bg-white text-[#1A1A1A]'
              }`}
              title="Preview how white-ridge optical scanner prints look vs ivory paper plates"
            >
              <SunMoon className="h-3.5 w-3.5" />
              {opticalDarkMode ? 'Optical Scanner View' : 'Ivory Print View'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#FAF6EF]"
              aria-label="Close pattern gallery"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-[#FAF6EF] px-6 py-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white p-1">
            {(
              [
                ['RARE', 'Rare & Special'],
                ['ALL', 'All 20 Patterns'],
                ['Whorl', 'Whorls'],
                ['Loop', 'Loops'],
                ['Arch', 'Arches'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-md px-3 py-1 text-[12.5px] font-medium whitespace-nowrap transition ${
                  filter === id
                    ? 'bg-[#6B1E24] text-white'
                    : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6E655C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Accidental, Deep Pocket, W8…"
              className="w-full rounded-lg border border-[#E7DFCF] bg-white py-1.5 pl-8 pr-3 text-[13px] outline-none focus:border-[#6B1E24]"
            />
          </div>
        </div>

        {/* Main 2-Pane Education Body */}
        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
          {/* Left: High-Contrast Pattern Plates Grid */}
          <div className="overflow-y-auto border-b border-[#E7DFCF] p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
            {visibleCodes.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-[#E7DFCF] bg-white p-6 text-center">
                <p className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                  No pattern matched &ldquo;{search}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setFilter('ALL');
                  }}
                  className="mt-2 text-[12.5px] font-medium text-[#6B1E24] hover:underline"
                >
                  Show all 20 EKASA patterns
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleCodes.map((code) => {
                  const m = PATTERN_CATALOG[code];
                  const edu = PATTERN_EDUCATION_META[code];
                  const isSpot = code === activeSpotCode;
                  const isAssigned = code === selectedPattern;

                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSpotlightCode(code)}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                        isSpot
                          ? 'border-[#6B1E24] bg-white ring-1 ring-[#6B1E24]/30'
                          : 'border-[#E7DFCF] bg-white hover:border-[#8A7F72]'
                      }`}
                    >
                      {renderPlate(code, 'h-24 w-24 shrink-0', showAnatomy)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-num text-[12px] font-bold text-[#6B1E24]">
                            {code} · {m.family}
                          </span>
                          <span
                            className={`font-mono-num text-[10.5px] font-semibold ${
                              edu.rarityTier === 'Very Rare'
                                ? 'text-[#B42318]'
                                : edu.rarityTier === 'Rare'
                                ? 'text-[#9A6B13]'
                                : 'text-[#6E655C]'
                            }`}
                          >
                            {edu.rarityTier}
                          </span>
                        </div>
                        <h3 className="mt-0.5 font-display text-[14.5px] font-semibold leading-snug text-[#1A1A1A]">
                          {m.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[#6E655C]">
                          {edu.memberHeadline}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-num text-[#6E655C]">
                          <span>{edu.prevalence}</span>
                          {isAssigned && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[#2E7D4F]">
                              <Check className="h-3 w-3" /> Active ({activeFingerCode})
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Member Education Spotlight Inspector */}
          <div className="flex flex-col justify-between overflow-y-auto bg-white p-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                {renderPlate(activeSpotCode, 'h-36 w-36 shrink-0', showAnatomy)}
                <div className="min-w-0 flex-1">
                  <p className="font-mono-num text-[12px] font-semibold text-[#6B1E24]">
                    {spotMeta.code} · {spotEdu.rarityTier} ({spotEdu.prevalence})
                  </p>
                  <h3 className="mt-0.5 font-display text-[21px] font-semibold leading-tight text-[#1A1A1A]">
                    {spotMeta.name}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#6E655C]">
                    {spotAsset.coreCountLabel} · {spotAsset.deltaCountLabel}
                  </p>
                  <p className="mt-1.5 font-mono-num text-[12px] text-[#1A1A1A]">
                    DISC: <strong>{spotMeta.discGroup}</strong> ({spotMeta.discTrait}) · Factor ×{spotMeta.multiplier}
                  </p>
                </div>
              </div>

              {/* Member Plain-English Card */}
              <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4">
                <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                  <Sparkles className="h-3.5 w-3.5" />
                  For Member &amp; Parent Education
                </p>
                <p className="mt-1.5 font-display text-[15.5px] font-semibold text-[#1A1A1A]">
                  {spotEdu.memberHeadline}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#1A1A1A]">
                  {spotEdu.memberPlainEnglish}
                </p>
              </div>

              {/* Counsellor Talking Point */}
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                  Counsellor Explanation Tip
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#1A1A1A]">
                  {spotEdu.counsellorTalkingPoint}
                </p>
                <p className="mt-2 border-t border-[#E7DFCF] pt-2 text-[12px] text-[#4F1519]">
                  <strong>Learning Takeaway:</strong> {spotEdu.learningTakeaway}
                </p>
              </div>

              {/* Anatomical Checklist */}
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                  How to Spot This Pattern ({spotAsset.pptSlideRef})
                </p>
                <ul className="mt-1.5 space-y-1 text-[12.5px] text-[#1A1A1A]">
                  {spotAsset.howToIdentify.map((line, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="font-mono-num font-bold text-[#6B1E24]">{idx + 1}.</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Footer Action */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7DFCF] pt-4">
              <span className="text-[12px] text-[#6E655C]">
                Active Finger: <strong className="font-mono-num text-[#1A1A1A]">{activeFingerCode}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[#E7DFCF] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF] whitespace-nowrap"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectPattern(activeSpotCode);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Apply {activeSpotCode} to {activeFingerCode}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
