import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  Layers,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import type {
  EkasaAstrologyAwareness,
  EkasaChakrasSection,
  EkasaGrowthMessage,
  EkasaHandwritingTraits,
  EkasaNumerologyProfile,
  GeneratedEkasaReport,
} from '../types/ekasa.ts';
import { formatDateIN } from '../lib/formatters.ts';
import {
  buildEkasa28PagesInnerHtml,
  EKASA_28_PAGE_CSS,
  EKASA_28_PAGE_LABELS,
} from '../lib/ekasaReportPrint.ts';

interface EkasaReportEditorProps {
  ekasaReport: GeneratedEkasaReport;
  qrSvg?: string;
  saving?: boolean;
  regenerating?: boolean;
  downloadingPdf?: boolean;
  initialTab?: 'preview' | 'edit';
  onSaveToMember: (updated: GeneratedEkasaReport) => Promise<void>;
  onDownloadPdf: (currentDraft: GeneratedEkasaReport) => void | Promise<void>;
  onRegenerate: () => Promise<void>;
  readOnly?: boolean;
}

export const EkasaReportEditor: React.FC<EkasaReportEditorProps> = ({
  ekasaReport,
  qrSvg,
  saving = false,
  regenerating = false,
  downloadingPdf = false,
  initialTab = 'preview',
  onSaveToMember,
  onDownloadPdf,
  onRegenerate,
  readOnly = false,
}) => {
  const [draft, setDraft] = useState<GeneratedEkasaReport>(ekasaReport);
  const [workspaceTab, setWorkspaceTab] = useState<'preview' | 'edit'>(readOnly ? 'preview' : initialTab);
  const [viewMode, setViewMode] = useState<'all' | 'single'>('all');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scale, setScale] = useState<number>(0.78);
  const [dirty, setDirty] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(ekasaReport);
    setDirty(false);
  }, [ekasaReport]);

  useEffect(() => {
    if (!readOnly && initialTab) {
      setWorkspaceTab(initialTab);
    }
  }, [initialTab, readOnly]);

  const patchField = <K extends keyof GeneratedEkasaReport>(
    key: K,
    value: GeneratedEkasaReport[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    await onSaveToMember(draft);
    setDirty(false);
  };

  const allPagesHtml = useMemo(
    () => buildEkasa28PagesInnerHtml(draft, qrSvg),
    [draft, qrSvg]
  );

  useEffect(() => {
    const updateScale = () => {
      const containerWidth = viewportRef.current?.clientWidth || 794;
      const available = Math.max(320, containerWidth - 28);
      const next = Math.min(1, Number((available / 794).toFixed(3)));
      setScale(next);
    };
    updateScale();
    const ro =
      typeof ResizeObserver !== 'undefined' && viewportRef.current
        ? new ResizeObserver(updateScale)
        : null;
    if (ro && viewportRef.current) ro.observe(viewportRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [workspaceTab]);

  useEffect(() => {
    if (workspaceTab !== 'preview') return;
    const host = pagesHostRef.current;
    if (!host) return;
    const targets = Array.from(
      host.querySelectorAll<HTMLElement>('.ekasa-cover, .ekasa-page, .ekasa-back')
    );
    targets.forEach((el, idx) => {
      if (viewMode === 'single') {
        el.style.display = idx === activeIndex ? 'flex' : 'none';
      } else {
        el.style.display = 'flex';
      }
    });
  }, [workspaceTab, viewMode, activeIndex, allPagesHtml]);

  const jumpToPageIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(EKASA_28_PAGE_LABELS.length - 1, idx));
    setActiveIndex(clamped);
    if (viewMode === 'all') {
      const host = pagesHostRef.current;
      const target = host?.querySelectorAll<HTMLElement>(
        '.ekasa-cover, .ekasa-page, .ekasa-back'
      )[clamped];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const previewCss = useMemo(
    () => `
      ${EKASA_28_PAGE_CSS}
      .ekasa28-preview-stage {
        width: ${Math.round(794 * scale)}px;
        margin: 0 auto;
      }
      .ekasa28-preview-scaler {
        width: 794px;
        transform: scale(${scale});
        transform-origin: top left;
      }
      .ekasa28-preview-scaler .ekasa-cover,
      .ekasa28-preview-scaler .ekasa-page,
      .ekasa28-preview-scaler .ekasa-back {
        margin-bottom: 18px;
        box-shadow: 0 8px 24px rgba(38, 26, 23, 0.16);
      }
    `,
    [scale]
  );

  // Safe helpers for nested edits
  const hwTraits: EkasaHandwritingTraits = draft.handwritingTraits || {
    personalityTraits: draft.handwritingAwarenessBody || '',
    emotionalStability: '',
    sampleQuote: '',
  };
  const chakras7: EkasaChakrasSection = draft.chakras7 || {
    totalEnergyPct: 76,
    items: [],
  };
  const astro: EkasaAstrologyAwareness = draft.astrologyAwareness || {
    rashi: '',
    nakshatra: '',
    element: '',
    lagnaHint: '',
    currentMahadasha: '',
    dashaEndYear: 2030,
    sadeSatiStatus: '',
    characteristics: [],
    dashaAwareness: [],
  };
  const numero: EkasaNumerologyProfile = draft.numerologyProfile || {
    moolank: 1,
    bhagyank: 1,
    naamankChaldean: 1,
    personalYear: 1,
    archetypeTitle: '',
    traits: '',
    keyStrengths: '',
    challenges: '',
    luckyNumbers: '',
    luckyAlphabets: '',
    luckyColor: '',
    luckyDays: '',
    quote: '',
  };
  const growth: EkasaGrowthMessage = draft.growthMessage || {
    introLine: '',
    imperatives: [],
    affirmation: draft.affirmationText || '',
    coreLifeTheme: '',
  };

  return (
    <div className="space-y-4" ref={viewportRef}>
      {/* Sticky Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C9A227]/60 bg-[#FAF3E3] px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#6B1E24]" />
            <p className="font-display text-[17px] font-semibold text-[#4F1519]">
              EKASA Flower Report (28 Pages) — {draft.fullName}
            </p>
            {dirty && (
              <span className="rounded bg-[#F6ECC9] px-2 py-0.5 text-[11px] font-semibold text-[#6B1E24]">
                Unsaved edits
              </span>
            )}
          </div>
          <p className="text-[12px] text-[#6E655C]">
            DMIT + Astrology + Numerology Template · Reference: {draft.sampleReportName || 'EKASA Flower PDF'} · Updated{' '}
            {formatDateIN((draft.updatedAt || draft.generatedAt).slice(0, 10))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              <div className="inline-flex rounded-lg border border-[#D8C59B] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12.5px] font-medium transition ${
                    workspaceTab === 'preview'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#1A1A1A] hover:bg-[#FAF6EF]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  28-Page Flower Preview
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceTab('edit')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12.5px] font-medium transition ${
                    workspaceTab === 'edit'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#1A1A1A] hover:bg-[#FAF6EF]'
                  }`}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Report Content
                </button>
              </div>

              <button
                type="button"
                disabled={regenerating}
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                {regenerating ? 'Regenerating…' : 'Regenerate'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D4F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#246640] disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : dirty ? (
                  <Save className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                {saving ? 'Saving…' : dirty ? 'Save to Member Record' : 'Saved on Member'}
              </button>
            </>
          )}

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={() => onDownloadPdf(draft)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingPdf ? 'Creating 28-Page PDF…' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE 28-PAGE FLOWER PREVIEW */}
      {workspaceTab === 'preview' && (
        <div className="space-y-3">
          <style>{previewCss}</style>

          {/* Sticky Page Navigation Bar */}
          <div className="no-print sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7DFCF] bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                  viewMode === 'all'
                    ? 'bg-[#6B1E24] text-white'
                    : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                All 28 Pages
              </button>
              <button
                type="button"
                onClick={() => setViewMode('single')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                  viewMode === 'single'
                    ? 'bg-[#6B1E24] text-white'
                    : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Single Page
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => jumpToPageIndex(activeIndex - 1)}
                className="rounded-lg border border-[#E7DFCF] p-1 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <select
                value={activeIndex}
                onChange={(e) => jumpToPageIndex(Number(e.target.value))}
                className="max-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1 text-[12px] font-medium text-[#1A1A1A]"
              >
                {EKASA_28_PAGE_LABELS.map((item, idx) => (
                  <option key={item.page} value={idx}>
                    Page {item.page} — {item.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={activeIndex >= EKASA_28_PAGE_LABELS.length - 1}
                onClick={() => jumpToPageIndex(activeIndex + 1)}
                className="rounded-lg border border-[#E7DFCF] p-1 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7DFCF] bg-[#E8E0D2] p-3">
            <div className="ekasa28-preview-stage">
              <div
                ref={pagesHostRef}
                className="ekasa28-preview-scaler"
                dangerouslySetInnerHTML={{ __html: allPagesHtml }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INLINE CONTENT EDITOR */}
      {workspaceTab === 'edit' && (
        <div className="space-y-4">
          {/* 1. Profile & Welcome */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-3">
            <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
              Pages 1, 2, 3 &amp; 10 — Cover, Welcome, Congratulations &amp; Profile
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Full Name</label>
                <input
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => patchField('fullName', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">First Name</label>
                <input
                  type="text"
                  value={draft.firstName}
                  onChange={(e) => patchField('firstName', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Assessment Date &amp; Place</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.assessmentDate}
                    onChange={(e) => patchField('assessmentDate', e.target.value)}
                    className="mt-0.5 w-1/2 rounded-lg border border-[#D8C59B] px-2.5 py-1.5 text-[12.5px]"
                  />
                  <input
                    type="text"
                    value={draft.assessmentPlace}
                    onChange={(e) => patchField('assessmentPlace', e.target.value)}
                    className="mt-0.5 w-1/2 rounded-lg border border-[#D8C59B] px-2.5 py-1.5 text-[12.5px]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">DOB</label>
                <input
                  type="text"
                  value={draft.dob}
                  onChange={(e) => patchField('dob', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Birth Place</label>
                <input
                  type="text"
                  value={draft.birthPlace}
                  onChange={(e) => patchField('birthPlace', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Counsellor</label>
                <input
                  type="text"
                  value={draft.counsellorName || ''}
                  onChange={(e) => patchField('counsellorName', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Page 2 Welcome Intro</label>
                <textarea
                  rows={3}
                  value={draft.welcomeIntro}
                  onChange={(e) => patchField('welcomeIntro', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Page 3 Congratulations Letter</label>
                <textarea
                  rows={3}
                  value={draft.congratulationsBody}
                  onChange={(e) => patchField('congratulationsBody', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
            </div>
          </section>

          {/* 2. Personality, Mind Map & 12 Traits */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
                Pages 11 &amp; 12 — Personality ({draft.primaryPersonalityBird} + {draft.secondaryPersonalityBird}), Mind Map &amp; 12 Traits
              </h3>
              <span className="rounded bg-[#FAF3E3] px-2.5 py-1 text-[11.5px] font-semibold text-[#6B1E24]">
                DMIT Locked: {draft.primaryPersonalityBird} ({draft.primaryTraitWord || 'Primary'}) / {draft.secondaryPersonalityBird} ({draft.secondaryTraitWord || 'Secondary'})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Archetype Combination Title</label>
                <input
                  type="text"
                  value={draft.personalityComboTitle}
                  onChange={(e) => patchField('personalityComboTitle', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">12 Trait Tiles (comma-separated)</label>
                <input
                  type="text"
                  value={(draft.personalityTraits || []).join(', ')}
                  onChange={(e) =>
                    patchField(
                      'personalityTraits',
                      e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    )
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#5A4F45]">Personality Summary</label>
              <textarea
                rows={2}
                value={draft.personalitySummary}
                onChange={(e) => patchField('personalitySummary', e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
              />
            </div>

            {Array.isArray(draft.personalityMindMap) && draft.personalityMindMap.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {draft.personalityMindMap.map((branch, idx) => (
                  <div key={idx} className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5 space-y-1">
                    <input
                      type="text"
                      value={branch.title}
                      onChange={(e) => {
                        const next = [...(draft.personalityMindMap || [])];
                        next[idx] = { ...branch, title: e.target.value };
                        patchField('personalityMindMap', next);
                      }}
                      className="w-full rounded border border-[#D8C59B] bg-white px-2 py-1 text-[12px] font-semibold text-[#4F1519]"
                    />
                    <input
                      type="text"
                      value={(branch.items || []).join('; ')}
                      onChange={(e) => {
                        const next = [...(draft.personalityMindMap || [])];
                        next[idx] = {
                          ...branch,
                          items: e.target.value.split(';').map((s) => s.trim()).filter(Boolean),
                        };
                        patchField('personalityMindMap', next);
                      }}
                      className="w-full rounded border border-[#D8C59B] bg-white px-2 py-1 text-[11.5px]"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Brain Dominance, Learning Type, VAK & Leadership */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
                Pages 13–16 — Brain Dominance, Learning Profile, VAK &amp; Leadership
              </h3>
              <span className="rounded bg-[#FAF3E3] px-2.5 py-1 text-[11.5px] font-mono-num font-semibold text-[#6B1E24]">
                DMIT Locked: Left {draft.leftBrainPct} · Right {draft.rightBrainPct} · Primary VAK: {draft.vakPrimaryStyle} ({draft.vakPrimaryPct})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Brain Dominance — You Have</label>
                <textarea
                  rows={2}
                  value={draft.brainYouHaveBody}
                  onChange={(e) => patchField('brainYouHaveBody', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Brain Dominance — You Also Have</label>
                <textarea
                  rows={2}
                  value={draft.brainYouAlsoHaveBody}
                  onChange={(e) => patchField('brainYouAlsoHaveBody', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">VAK Primary Style Description</label>
                <textarea
                  rows={2}
                  value={draft.vakPrimaryDescription}
                  onChange={(e) => patchField('vakPrimaryDescription', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Secondary Styles Summary</label>
                <textarea
                  rows={2}
                  value={draft.vakSecondarySummary}
                  onChange={(e) => patchField('vakSecondarySummary', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[12.5px]"
                />
              </div>
            </div>
          </section>

          {/* 4. Hobbies, 12 Subjective Skills & IEACQ */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
                Pages 17–19 — Hobbies, 12 Subjective Skills &amp; IEACQ
              </h3>
              <span className="rounded bg-[#FAF3E3] px-2.5 py-1 text-[11.5px] font-mono-num font-semibold text-[#6B1E24]">
                DMIT Locked: {draft.ieacqOrder} (EQ {draft.eqPct} · IQ {draft.iqPct} · AQ {draft.aqPct} · CQ {draft.cqPct})
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold text-[#5A4F45]">EQ Description</label>
                <textarea
                  rows={2}
                  value={draft.eqDescription}
                  onChange={(e) => patchField('eqDescription', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5A4F45]">IQ Description</label>
                <textarea
                  rows={2}
                  value={draft.iqDescription}
                  onChange={(e) => patchField('iqDescription', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5A4F45]">AQ Description</label>
                <textarea
                  rows={2}
                  value={draft.aqDescription}
                  onChange={(e) => patchField('aqDescription', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#5A4F45]">CQ Description</label>
                <textarea
                  rows={2}
                  value={draft.cqDescription}
                  onChange={(e) => patchField('cqDescription', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#5A4F45]">12 Subjective Skills Table (Page 18)</label>
              <div className="mt-1 space-y-1.5">
                {(draft.subjectiveSkills || []).map((row, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={row.skillArea}
                      onChange={(e) => {
                        const next = [...draft.subjectiveSkills];
                        next[idx] = { ...row, skillArea: e.target.value };
                        patchField('subjectiveSkills', next);
                      }}
                      className="col-span-3 rounded border border-[#D8C59B] px-2 py-1 text-[12px] font-semibold"
                    />
                    <input
                      type="text"
                      value={row.rating}
                      onChange={(e) => {
                        const next = [...draft.subjectiveSkills];
                        next[idx] = { ...row, rating: e.target.value };
                        patchField('subjectiveSkills', next);
                      }}
                      className="col-span-2 rounded border border-[#D8C59B] px-2 py-1 text-center text-[12px]"
                    />
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => {
                        const next = [...draft.subjectiveSkills];
                        next[idx] = { ...row, description: e.target.value };
                        patchField('subjectiveSkills', next);
                      }}
                      className="col-span-7 rounded border border-[#D8C59B] px-2 py-1 text-[12px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 5. Handwriting, 7 Chakras, Astrology & Numerology */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-4">
            <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
              Pages 20–23 — Handwriting, 7 Chakras, Astrology &amp; Numerology
            </h3>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Handwriting — Personality Traits</label>
                <textarea
                  rows={2}
                  value={hwTraits.personalityTraits}
                  onChange={(e) =>
                    patchField('handwritingTraits', { ...hwTraits, personalityTraits: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Handwriting — Emotional Stability</label>
                <textarea
                  rows={2}
                  value={hwTraits.emotionalStability}
                  onChange={(e) =>
                    patchField('handwritingTraits', { ...hwTraits, emotionalStability: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
            </div>

            {chakras7.items.length > 0 && (
              <div className="space-y-2 border-t border-[#E7DFCF] pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-semibold text-[#4F1519]">7 Chakras Balance &amp; Insights</label>
                  <div className="flex items-center gap-2 text-[12px]">
                    <span>Total Energy %:</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={chakras7.totalEnergyPct}
                      onChange={(e) =>
                        patchField('chakras7', {
                          ...chakras7,
                          totalEnergyPct: Number(e.target.value) || 75,
                        })
                      }
                      className="w-16 rounded border border-[#D8C59B] px-2 py-0.5 text-center font-semibold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {chakras7.items.map((c, idx) => (
                    <div key={c.key || idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => {
                          const next = [...chakras7.items];
                          next[idx] = { ...c, name: e.target.value };
                          patchField('chakras7', { ...chakras7, items: next });
                        }}
                        className="col-span-3 rounded border border-[#D8C59B] px-2 py-1 text-[12px] font-semibold"
                      />
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={c.balancePct}
                        onChange={(e) => {
                          const next = [...chakras7.items];
                          next[idx] = { ...c, balancePct: Number(e.target.value) || 70 };
                          patchField('chakras7', { ...chakras7, items: next });
                        }}
                        className="col-span-2 rounded border border-[#D8C59B] px-2 py-1 text-center text-[12px]"
                      />
                      <input
                        type="text"
                        value={c.insight}
                        onChange={(e) => {
                          const next = [...chakras7.items];
                          next[idx] = { ...c, insight: e.target.value };
                          patchField('chakras7', { ...chakras7, items: next });
                        }}
                        className="col-span-7 rounded border border-[#D8C59B] px-2 py-1 text-[12px]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 border-t border-[#E7DFCF] pt-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">
                  Astrological Characteristics ({astro.rashi} · {astro.nakshatra}) — 1 per line
                </label>
                <textarea
                  rows={4}
                  value={(astro.characteristics || []).join('\n')}
                  onChange={(e) =>
                    patchField('astrologyAwareness', {
                      ...astro,
                      characteristics: e.target.value.split('\n').filter((l) => l.trim()),
                    })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">
                  Dasha Awareness ({astro.currentMahadasha} through {astro.dashaEndYear}) — 1 per line
                </label>
                <textarea
                  rows={4}
                  value={(astro.dashaAwareness || []).join('\n')}
                  onChange={(e) =>
                    patchField('astrologyAwareness', {
                      ...astro,
                      dashaAwareness: e.target.value.split('\n').filter((l) => l.trim()),
                    })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#E7DFCF] pt-3 md:grid-cols-3">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">
                  Numerology Archetype (Moolank {numero.moolank} / Bhagyank {numero.bhagyank})
                </label>
                <input
                  type="text"
                  value={numero.archetypeTitle}
                  onChange={(e) =>
                    patchField('numerologyProfile', { ...numero, archetypeTitle: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-2.5 py-1.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Key Strengths</label>
                <input
                  type="text"
                  value={numero.keyStrengths}
                  onChange={(e) =>
                    patchField('numerologyProfile', { ...numero, keyStrengths: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-2.5 py-1.5 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Numerology Quote</label>
                <input
                  type="text"
                  value={numero.quote}
                  onChange={(e) =>
                    patchField('numerologyProfile', { ...numero, quote: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-2.5 py-1.5 text-[12.5px]"
                />
              </div>
            </div>
          </section>

          {/* 6. Growth Message, Career, Relationships & Word Picture */}
          <section className="rounded-xl border border-[#D8C59B] bg-white p-5 space-y-3">
            <h3 className="font-display text-[17px] font-semibold text-[#4F1519]">
              Pages 24–26 — Growth Message, Career &amp; Relationships, Word Picture
            </h3>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Growth Imperatives (1 per line)</label>
                <textarea
                  rows={3}
                  value={(growth.imperatives || []).join('\n')}
                  onChange={(e) =>
                    patchField('growthMessage', {
                      ...growth,
                      imperatives: e.target.value.split('\n').filter((l) => l.trim()),
                    })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Core Life Theme</label>
                <textarea
                  rows={3}
                  value={growth.coreLifeTheme}
                  onChange={(e) =>
                    patchField('growthMessage', { ...growth, coreLifeTheme: e.target.value })
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Career &amp; Work Direction (1 per line)</label>
                <textarea
                  rows={3}
                  value={(draft.careerWorkDirection || []).join('\n')}
                  onChange={(e) =>
                    patchField(
                      'careerWorkDirection',
                      e.target.value.split('\n').filter((l) => l.trim())
                    )
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Relationships &amp; Life Skills (1 per line)</label>
                <textarea
                  rows={3}
                  value={(draft.relationshipsLifeSkills || []).join('\n')}
                  onChange={(e) =>
                    patchField(
                      'relationshipsLifeSkills',
                      e.target.value.split('\n').filter((l) => l.trim())
                    )
                  }
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2 text-[12.5px]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] font-semibold text-[#5A4F45]">Page 26 — Word Picture &amp; Life Story</label>
              <textarea
                rows={4}
                value={draft.wordPictureBody}
                onChange={(e) => patchField('wordPictureBody', e.target.value)}
                className="mt-0.5 w-full rounded-lg border border-[#D8C59B] p-2.5 text-[13px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">EKASA Affirmation / Essence Line</label>
                <input
                  type="text"
                  value={draft.wordPictureEssenceLine || draft.affirmationText}
                  onChange={(e) => {
                    patchField('wordPictureEssenceLine', e.target.value);
                    patchField('affirmationText', e.target.value);
                  }}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] font-semibold text-[#5A4F45]">Gratitude Closing Motto</label>
                <input
                  type="text"
                  value={draft.gratitudeWish}
                  onChange={(e) => patchField('gratitudeWish', e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[#D8C59B] px-3 py-1.5 text-[13px]"
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
