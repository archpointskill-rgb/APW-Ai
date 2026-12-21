import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers, FileText } from 'lucide-react';
import type {
  DmitEngineInputPayload,
  DmitEngineOutputPayload,
  Member,
} from '../types/ekasa.ts';
import {
  buildExactDmit45PagesHtml,
  DMIT_45_PAGE_CSS,
} from '../lib/dmitExactReportHtml.ts';
import { INDEX_ENTRIES } from '../lib/dmitExactReportText.ts';

interface DmitPrintableReportProps {
  dmitReport: DmitEngineOutputPayload;
  dmitInput?: DmitEngineInputPayload;
  member?: Member;
  reportNo: string;
  qrSvg?: string;
  counsellorNotes?: string;
  parentNote?: string;
  remedialPlan?: string[];
  statusLabel?: string;
  approvedBy?: string;
  coverPhotoUrl?: string;
}

const PAGE_LABELS: Array<{ value: number; dataPage: string; label: string }> = [
  { value: 0, dataPage: 'cover', label: 'Cover — Dermatoglyphics Multiple Intelligence Test' },
  { value: 1, dataPage: 'ii', label: 'Page ii — Index' },
  ...Array.from({ length: 43 }, (_, idx) => {
    const p = idx + 1;
    let secTitle = 'Report Section';
    for (let i = INDEX_ENTRIES.length - 1; i >= 0; i -= 1) {
      if (p >= INDEX_ENTRIES[i].page) {
        secTitle = INDEX_ENTRIES[i].title;
        break;
      }
    }
    return {
      value: p + 1,
      dataPage: String(p),
      label: `Page ${p} — ${secTitle}`,
    };
  }),
];

export const DmitPrintableReport: React.FC<DmitPrintableReportProps> = (props) => {
  const [viewMode, setViewMode] = useState<'all' | 'single'>('all');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [scale, setScale] = useState<number>(0.82);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);

  const allPagesHtml = useMemo(
    () =>
      buildExactDmit45PagesHtml({
        dmitReport: props.dmitReport,
        dmitInput: props.dmitInput,
        member: props.member,
        reportNo: props.reportNo,
        qrSvg: props.qrSvg,
        counsellorNotes: props.counsellorNotes,
        parentNote: props.parentNote,
        remedialPlan: props.remedialPlan,
        statusLabel: props.statusLabel,
        approvedBy: props.approvedBy,
        coverPhotoUrl: props.coverPhotoUrl,
      }),
    [
      props.dmitReport,
      props.dmitInput,
      props.member,
      props.reportNo,
      props.qrSvg,
      props.counsellorNotes,
      props.parentNote,
      props.remedialPlan,
      props.statusLabel,
      props.approvedBy,
      props.coverPhotoUrl,
    ]
  );

  // Measure container width and compute crisp A4 fit scale (base page width = 794px)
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
  }, []);

  // Show either all 45 pages or only the selected page in Single Page mode
  useEffect(() => {
    const host = pagesHostRef.current;
    if (!host) return;
    const sections = Array.from(host.querySelectorAll<HTMLElement>('section.page'));
    sections.forEach((sec, idx) => {
      if (viewMode === 'single') {
        sec.style.display = idx === activeIndex ? 'flex' : 'none';
      } else {
        sec.style.display = 'flex';
      }
    });
  }, [viewMode, activeIndex, allPagesHtml]);

  const jumpToPageIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(PAGE_LABELS.length - 1, idx));
    setActiveIndex(clamped);
    if (viewMode === 'all') {
      const host = pagesHostRef.current;
      const target = host?.querySelectorAll<HTMLElement>('section.page')[clamped];
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const singleOrAllCss = useMemo(
    () => `
      ${DMIT_45_PAGE_CSS}
      .dmit45-preview-stage {
        width: ${Math.round(794 * scale)}px;
        margin: 0 auto;
      }
      .dmit45-preview-scaler {
        width: 794px;
        transform: scale(${scale});
        transform-origin: top left;
      }
      .dmit45-preview-scaler section.page {
        margin-bottom: 18px;
        box-shadow: 0 6px 20px rgba(15, 23, 42, 0.12);
        border: 1px solid #E2E8F0;
      }
    `,
    [scale]
  );

  return (
    <div className="space-y-3" ref={viewportRef}>
      <style>{singleOrAllCss}</style>

      {/* Sticky Preview Navigation Bar */}
      <div className="no-print sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7DFCF] bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition ${
              viewMode === 'all'
                ? 'bg-[#1E3A68] text-white'
                : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            All 45 Pages
          </button>
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition ${
              viewMode === 'single'
                ? 'bg-[#1E3A68] text-white'
                : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Single Page View
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => jumpToPageIndex(activeIndex - 1)}
            className="rounded-lg border border-[#E7DFCF] bg-white p-1.5 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
            title="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <select
            value={activeIndex}
            onChange={(e) => jumpToPageIndex(Number(e.target.value))}
            aria-label="Jump to report page"
            className="max-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A]"
          >
            {PAGE_LABELS.map((item) => (
              <option key={item.dataPage} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={activeIndex >= PAGE_LABELS.length - 1}
            onClick={() => jumpToPageIndex(activeIndex + 1)}
            className="rounded-lg border border-[#E7DFCF] bg-white p-1.5 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
            title="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="font-mono-num ml-1 rounded bg-[#FAF6EF] px-2 py-1 text-[11px] font-semibold text-[#6E655C]">
            {activeIndex + 1} / {PAGE_LABELS.length}
          </span>
        </div>
      </div>

      {/* Rendered 45-Page A4 Preview Stage */}
      <div className="overflow-x-auto rounded-xl border border-[#E7DFCF] bg-[#F1F5F9] p-3">
        <div
          className="dmit45-preview-stage"
          style={{
            height:
              viewMode === 'single'
                ? `${Math.ceil(1145 * scale)}px`
                : `${Math.ceil(PAGE_LABELS.length * 1141 * scale)}px`,
          }}
        >
          <div
            ref={pagesHostRef}
            className="dmit45-root dmit45-preview-scaler"
            dangerouslySetInnerHTML={{ __html: allPagesHtml }}
          />
        </div>
      </div>
    </div>
  );
};
