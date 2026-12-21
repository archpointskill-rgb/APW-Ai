import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  Ruler,
  Search,
  Sparkles,
  Target,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { FingerAngle, FingerCode, FingerInput } from '../types/ekasa.ts';
import { PATTERN_CATALOG } from '../lib/patternData.ts';
import { PATTERN_GUIDANCE_ASSETS, pickFarthestDelta } from '../lib/patternGuidanceAssets.ts';
import { detectRidgeCrossingsOnImage, type RidgeAnalysisResult } from './RidgeCounterViewer.tsx';

interface AssessmentAssistanceModalProps {
  open: boolean;
  onClose: () => void;
  fingerList: Array<{ code: FingerCode; label: string; shortName: string }>;
  activeFingerIdx: number;
  onSelectFingerIdx: (idx: number) => void;
  fingers: Record<FingerCode, FingerInput>;
  useEnhanced: boolean;
  onToggleEnhanced: () => void;
  onUpdateFinger: (code: FingerCode, patch: Partial<FingerInput>) => void;
  onBatchUploadFiles: (files: FileList | File[] | null) => void;
  onLoadSampleSet: () => void;
}

type GuideStep = 1 | 2 | 3 | 4;
type MarkerTool = 'core' | 'delta';

const STEP_META: Array<{ step: GuideStep; shortTitle: string; subtitle: string }> = [
  { step: 1, shortTitle: '1. Ridge Flow', subtitle: 'Pattern family & type lines' },
  { step: 2, shortTitle: '2. Mark Center', subtitle: 'Locate innermost Core (●)' },
  { step: 3, shortTitle: '3. Mark Delta', subtitle: 'Find Y-divergence (▲)' },
  { step: 4, shortTitle: '4. Verify Count', subtitle: 'Center → Delta ridge line' },
];

export const AssessmentAssistanceModal: React.FC<AssessmentAssistanceModalProps> = ({
  open,
  onClose,
  fingerList,
  activeFingerIdx,
  onSelectFingerIdx,
  fingers,
  useEnhanced,
  onToggleEnhanced,
  onUpdateFinger,
  onBatchUploadFiles,
  onLoadSampleSet,
}) => {
  const activeMeta = fingerList[activeFingerIdx] || fingerList[0];
  const fingerCode = activeMeta.code;
  const finger = fingers[fingerCode];
  const patternMeta = PATTERN_CATALOG[finger.pattern] || PATTERN_CATALOG.L;
  const asset = PATTERN_GUIDANCE_ASSETS[finger.pattern] || PATTERN_GUIDANCE_ASSETS.L;
  const isWhorl = patternMeta.family === 'Whorl';
  const isArch = finger.pattern === 'X1' || finger.pattern === 'X2';
  const isLeftHand = fingerCode.startsWith('L');

  const [step, setStep] = useState<GuideStep>(2);
  const [markerTool, setMarkerTool] = useState<MarkerTool>('core');
  const [dragging, setDragging] = useState<MarkerTool | null>(null);
  const [zoom, setZoom] = useState(1.2);
  const [invertPrint, setInvertPrint] = useState(false);
  const [showOverlayGuides, setShowOverlayGuides] = useState(true);
  const [showReferenceSideBySide, setShowReferenceSideBySide] = useState(true);
  const [precisionMode, setPrecisionMode] = useState(true);
  const [measurementMode, setMeasurementMode] = useState(false);
  const [measureStart, setMeasureStart] = useState<{ x: number; y: number } | null>(null);
  const [measureEnd, setMeasureEnd] = useState<{ x: number; y: number } | null>(null);
  const [measureDragging, setMeasureDragging] = useState<'start' | 'end' | null>(null);
  const [measureAnalysis, setMeasureAnalysis] = useState<RidgeAnalysisResult | null>(null);
  const [hoverXY, setHoverXY] = useState<{ x: number; y: number } | null>(null);
  const [analysis, setAnalysis] = useState<RidgeAnalysisResult>({
    ridgeCount: finger.rc || 0,
    pixelDistance: 0,
    avgRidgeSpacingPx: null,
    tickPositions: [],
    waveform: [],
  });

  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const core = finger.coreXY || asset.sampleCore || { x: 50, y: 48 };
  const farthestDelta =
    pickFarthestDelta(core, [finger.deltaXY, finger.delta2XY]) ||
    pickFarthestDelta(core, asset.sampleDeltas) || { x: 25, y: 72 };

  const displayedSrc = useEnhanced
    ? finger.enhancedImageDataUrl || finger.imageDataUrl
    : finger.imageDataUrl;

  const angleKeys = (['C', 'L', 'R'] as FingerAngle[]).filter((a) => Boolean(finger.angles?.[a]));

  // Keep active tool aligned with current tutorial step
  useEffect(() => {
    if (step === 2) setMarkerTool('core');
    else if (step === 3 && !isArch) setMarkerTool('delta');
  }, [step, isArch]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const recomputeLiveRidges = useCallback(
    (
      nextCore: { x: number; y: number },
      nextDelta: { x: number; y: number },
      persistRc: boolean
    ) => {
      const box = canvasBoxRef.current;
      const containerSize = box
        ? { width: box.clientWidth || 380, height: box.clientHeight || 434 }
        : null;
      const res = detectRidgeCrossingsOnImage(imgRef.current, nextCore, nextDelta, isArch, {
        containerSize,
        invertPrint,
      });
      setAnalysis(res);
      if (persistRc) {
        onUpdateFinger(fingerCode, { rc: res.ridgeCount });
      }
    },
    [fingerCode, invertPrint, isArch, onUpdateFinger]
  );

  useEffect(() => {
    if (!open) return;
    recomputeLiveRidges(core, farthestDelta, false);
  }, [open, fingerCode, finger.imageDataUrl, useEnhanced, finger.pattern, invertPrint]);

  // Clear custom measurement points when switching to another finger
  useEffect(() => {
    setMeasureStart(null);
    setMeasureEnd(null);
    setMeasureAnalysis(null);
    setMeasureDragging(null);
  }, [fingerCode]);

  const computeMeasurement = useCallback(
    (startPt: { x: number; y: number } | null, endPt: { x: number; y: number } | null) => {
      if (!startPt || !endPt) {
        setMeasureAnalysis(null);
        return;
      }
      const box = canvasBoxRef.current;
      const containerSize = box
        ? { width: box.clientWidth || 380, height: box.clientHeight || 434 }
        : null;
      const res = detectRidgeCrossingsOnImage(imgRef.current, startPt, endPt, false, {
        containerSize,
        invertPrint,
      });
      setMeasureAnalysis(res);
    },
    [invertPrint]
  );

  useEffect(() => {
    if (!open) return;
    computeMeasurement(measureStart, measureEnd);
  }, [open, measureStart, measureEnd, invertPrint, useEnhanced, computeMeasurement]);

  const toPercentCoords = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = canvasBoxRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.max(0, Math.min(100, Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10));
    const y = Math.max(0, Math.min(100, Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10));
    return { x, y };
  };

  const moveMarker = useCallback(
    (target: MarkerTool, pt: { x: number; y: number }) => {
      const nextCore = target === 'core' ? pt : core;
      const nextDelta = target === 'delta' ? pt : farthestDelta;
      onUpdateFinger(fingerCode, {
        coreXY: nextCore,
        deltaXY: nextDelta,
        delta2XY: null,
      });
      recomputeLiveRidges(nextCore, nextDelta, true);
    },
    [core, farthestDelta, fingerCode, onUpdateFinger, recomputeLiveRidges]
  );

  const nudgeActiveMarker = (dx: number, dy: number) => {
    const base = markerTool === 'core' ? core : farthestDelta;
    const nextPt = {
      x: Math.max(0, Math.min(100, Math.round((base.x + dx) * 10) / 10)),
      y: Math.max(0, Math.min(100, Math.round((base.y + dy) * 10) / 10)),
    };
    moveMarker(markerTool, nextPt);
  };

  const loupeTarget = useMemo(() => {
    if (measureDragging === 'start' && measureStart) return measureStart;
    if (measureDragging === 'end' && measureEnd) return measureEnd;
    if (dragging === 'core') return core;
    if (dragging === 'delta') return farthestDelta;
    if (hoverXY) return hoverXY;
    if (measurementMode && measureEnd) return measureEnd;
    if (measurementMode && measureStart) return measureStart;
    if (markerTool === 'core') return core;
    return farthestDelta;
  }, [
    measureDragging,
    measureStart,
    measureEnd,
    dragging,
    hoverXY,
    measurementMode,
    markerTool,
    core,
    farthestDelta,
  ]);

  const loupeStatusLabel = measureDragging
    ? `Adjusting Measure ${measureDragging === 'start' ? 'Start (S)' : 'End (E)'}`
    : dragging
    ? `Dragging ${dragging === 'core' ? 'Center (●)' : 'Farthest Delta (▲)'}`
    : measurementMode && hoverXY
    ? measureStart && !measureEnd
      ? 'Click Ending Ridge Point (E)'
      : 'Click Starting Ridge Point (S)'
    : hoverXY
    ? `Inspecting Segment (${markerTool === 'core' ? 'Center Mode' : 'Farthest Delta Mode'})`
    : `Anchored on ${markerTool === 'core' ? 'Center (●)' : 'Farthest Delta (▲)'}`;

  // Draw 3.5x magnified precision segment onto the Zoom & Precision loupe canvas
  useEffect(() => {
    if (!open || !precisionMode || !displayedSrc) return;
    const canvas = loupeCanvasRef.current;
    const img = imgRef.current;
    const box = canvasBoxRef.current;
    if (!canvas || !img || !img.complete || img.naturalWidth === 0 || !box) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width; // 196
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const boxW = box.clientWidth || 380;
    const boxH = box.clientHeight || 434;

    // Map container percentage to natural image pixel coordinates accounting for object-contain
    const scaleContain = Math.min(boxW / natW, boxH / natH);
    const drawnW = natW * scaleContain;
    const drawnH = natH * scaleContain;
    const offsetX = (boxW - drawnW) / 2;
    const offsetY = (boxH - drawnH) / 2;

    const toImgPx = (pt: { x: number; y: number }) => {
      const containerX = (pt.x / 100) * boxW;
      const containerY = (pt.y / 100) * boxH;
      return {
        x: (containerX - offsetX) / scaleContain,
        y: (containerY - offsetY) / scaleContain,
      };
    };

    const centerImg = toImgPx(loupeTarget);
    const magnification = 3.5;
    const cropSpan = Math.max(40, Math.min(natW, natH) / magnification);
    const halfSpan = cropSpan / 2;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0F0F12';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    if (invertPrint) {
      ctx.filter = 'invert(1)';
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      img,
      centerImg.x - halfSpan,
      centerImg.y - halfSpan,
      cropSpan,
      cropSpan,
      0,
      0,
      size,
      size
    );
    ctx.restore();

    const toLoupePx = (pt: { x: number; y: number }) => {
      const p = toImgPx(pt);
      return {
        x: ((p.x - (centerImg.x - halfSpan)) / cropSpan) * size,
        y: ((p.y - (centerImg.y - halfSpan)) / cropSpan) * size,
      };
    };

    // Subtle micro-grid
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    const stepPx = size / 6;
    for (let g = 1; g < 6; g++) {
      const pos = g * stepPx;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(size, pos);
      ctx.stroke();
    }

    // Counting segment projected into magnified window
    if (!isArch) {
      const pCore = toLoupePx(core);
      const pD1 = toLoupePx(farthestDelta);
      ctx.strokeStyle = '#C9A227';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pCore.x, pCore.y);
      ctx.lineTo(pD1.x, pD1.y);
      ctx.stroke();
    }

    // Custom Measurement Tool segment inside loupe
    if (measurementMode && measureStart) {
      const targetEnd = measureEnd || hoverXY;
      if (targetEnd) {
        const pS = toLoupePx(measureStart);
        const pE = toLoupePx(targetEnd);
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        if (!measureEnd) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(pS.x, pS.y);
        ctx.lineTo(pE.x, pE.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw markers that fall within the loupe viewport
    const drawPin = (pt: { x: number; y: number }, fill: string, label: string) => {
      const p = toLoupePx(pt);
      if (p.x < -12 || p.x > size + 12 || p.y < -12 || p.y > size + 12) return;
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fill === '#C9A227' ? '#1A1A1A' : '#FFFFFF';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.x, p.y + 0.5);
    };

    drawPin(core, '#6B1E24', 'C');
    if (!isArch) drawPin(farthestDelta, '#C9A227', 'Δ');
    if (measurementMode && measureStart) drawPin(measureStart, '#047857', 'S');
    if (measurementMode && measureEnd) drawPin(measureEnd, '#047857', 'E');

    // Precision Crosshair Reticle at center of loupe
    const mid = size / 2;
    const reticleColor = measurementMode
      ? '#6EE7B7'
      : markerTool === 'core'
      ? '#F3E6E4'
      : '#F6ECC9';
    ctx.strokeStyle = reticleColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mid, mid, 16, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mid - 26, mid);
    ctx.lineTo(mid - 6, mid);
    ctx.moveTo(mid + 6, mid);
    ctx.lineTo(mid + 26, mid);
    ctx.moveTo(mid, mid - 26);
    ctx.lineTo(mid, mid - 6);
    ctx.moveTo(mid, mid + 6);
    ctx.lineTo(mid, mid + 26);
    ctx.stroke();
  }, [
    open,
    precisionMode,
    displayedSrc,
    loupeTarget,
    invertPrint,
    core,
    farthestDelta,
    markerTool,
    isArch,
    useEnhanced,
    measurementMode,
    measureStart,
    measureEnd,
    hoverXY,
  ]);

  const spanDistance = useMemo(
    () => Math.round(Math.hypot(farthestDelta.x - core.x, farthestDelta.y - core.y) * 10) / 10,
    [core.x, core.y, farthestDelta.x, farthestDelta.y]
  );

  const diagnosticFeedback = useMemo(() => {
    if (!displayedSrc) {
      return {
        tone: 'info' as const,
        headline: 'Upload all fingerprint scans at once to calibrate markers on your live print',
        detail:
          'Select all 30 C/L/R scans (or all 10 finger prints) at once, or load the 10-finger 500-DPI sample set below.',
      };
    }
    if (isArch) {
      return {
        tone: 'ok' as const,
        headline: `${patternMeta.name} (${finger.pattern}) requires 0 Deltas — Ridge Count = 0`,
        detail:
          'Verify there are no closed recurving ridges forming a loop pocket. If ridges tent upward without recurving, keep RC at 0.',
      };
    }
    if (spanDistance < 9) {
      return {
        tone: 'warn' as const,
        headline: 'Center and Farthest Delta are placed very close together',
        detail:
          'In Loops and Whorls, mark the Delta farthest from Center where upper and lower type lines diverge (~15%–45% away from Center).',
      };
    }
    return {
      tone: 'ok' as const,
      headline: isWhorl
        ? `Farthest Delta Aligned · ${analysis.ridgeCount} ridge lines across ${analysis.pixelDistance} px`
        : `Center & Delta Aligned · ${analysis.ridgeCount} ridge lines across ${analysis.pixelDistance} px`,
      detail:
        'Only the single farthest Delta from Center is calculated. Red ticks mark each ridge crossing along the straight line between Center and Delta (endpoints excluded).',
    };
  }, [
    displayedSrc,
    isArch,
    patternMeta.name,
    finger.pattern,
    spanDistance,
    isWhorl,
    analysis.ridgeCount,
    analysis.pixelDistance,
  ]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assessment-assistance-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-white px-5 py-3.5">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              Interactive Biometric Calibration · Real-Time Scan Overlay
            </p>
            <h2
              id="assessment-assistance-title"
              className="font-display text-[21px] font-semibold text-[#1A1A1A]"
            >
              Assessment Assistance — Identifying Center &amp; Delta Points
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Unified batch upload only */}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              Upload All Scans at Once (30 / 10)
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  onBatchUploadFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#FAF6EF] hover:text-[#1A1A1A]"
              aria-label="Close Assessment Assistance"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Finger Switcher + Stepper Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-[#FAF6EF] px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {fingerList.map((f, idx) => {
              const item = fingers[f.code];
              const isSelected = idx === activeFingerIdx;
              const hasScan = Boolean(item.imageDataUrl);
              return (
                <button
                  key={f.code}
                  type="button"
                  onClick={() => onSelectFingerIdx(idx)}
                  className={`rounded-md border px-2 py-1 font-mono-num text-[11.5px] font-semibold transition whitespace-nowrap ${
                    isSelected
                      ? 'border-[#6B1E24] bg-[#6B1E24] text-white'
                      : hasScan
                      ? 'border-[#2E7D4F]/40 bg-white text-[#1A1A1A] hover:border-[#6B1E24]'
                      : 'border-[#E7DFCF] bg-white/70 text-[#6E655C] hover:border-[#8A7F72]'
                  }`}
                  title={`${f.label}${hasScan ? ' · Scan loaded' : ' · No scan yet'}`}
                >
                  {f.code}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white p-1">
            {STEP_META.map((s) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setStep(s.step)}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition whitespace-nowrap ${
                  step === s.step
                    ? 'bg-[#6B1E24] text-white'
                    : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                {s.shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Main Interactive Content Grid */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 lg:grid-cols-12">
          {/* LEFT: Live Uploaded Scan with Interactive Overlay Guide */}
          <div className="space-y-3 lg:col-span-6">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                    Live Interactive Scan · {activeMeta.label}
                  </h3>
                  <p className="text-[12px] text-[#6E655C]">
                    Click or drag markers directly on your scan · Pattern{' '}
                    <strong className="font-mono-num text-[#6B1E24]">
                      {finger.pattern} ({patternMeta.name})
                    </strong>
                  </p>
                </div>

                {/* Angle Switcher if 3 scans (C/L/R) uploaded */}
                {angleKeys.length > 1 && (
                  <div className="flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-0.5 text-[11px]">
                    {(['C', 'L', 'R'] as FingerAngle[]).map((ang) => {
                      const scan = finger.angles?.[ang];
                      if (!scan) return null;
                      const activeAng = (finger.activeAngle || 'C') === ang;
                      return (
                        <button
                          key={ang}
                          type="button"
                          onClick={() =>
                            onUpdateFinger(fingerCode, {
                              activeAngle: ang,
                              imageDataUrl: scan.imageDataUrl,
                              enhancedImageDataUrl: scan.enhancedImageDataUrl,
                              quality: scan.quality,
                            })
                          }
                          className={`rounded px-2 py-0.5 font-mono-num font-semibold ${
                            activeAng ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
                          }`}
                        >
                          {ang}
                          {finger.bestAngle === ang ? '★' : ''}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Placement Tool Selector + Visual Helpers */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMarkerTool('core');
                      setStep(2);
                    }}
                    className={`rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition ${
                      markerTool === 'core'
                        ? 'bg-[#6B1E24] text-white'
                        : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    ● Place Center (Core)
                  </button>
                  {!isArch && (
                    <button
                      type="button"
                      onClick={() => {
                        setMarkerTool('delta');
                        setStep(3);
                      }}
                      className={`rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition ${
                        markerTool === 'delta'
                          ? 'bg-[#C9A227] text-[#1A1A1A]'
                          : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                      }`}
                    >
                      ▲ Place Farthest Delta
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMeasurementMode((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold whitespace-nowrap transition ${
                      measurementMode
                        ? 'bg-[#2E7D4F] text-white'
                        : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#2E7D4F]'
                    }`}
                    title="Click a start ridge point and end ridge point to automatically count lines between them"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Measurement Tool
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrecisionMode((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold whitespace-nowrap transition ${
                      precisionMode
                        ? 'bg-[#6B1E24] text-white'
                        : 'border border-[#E7DFCF] text-[#1A1A1A] hover:border-[#6B1E24]'
                    }`}
                    title="Toggle 3.5x magnified segment loupe for manual point placement"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Zoom &amp; Precision
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOverlayGuides((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] px-2 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                    title="Toggle educational overlay cues"
                  >
                    {showOverlayGuides ? (
                      <Eye className="h-3.5 w-3.5 text-[#6B1E24]" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-[#6E655C]" />
                    )}
                    Guides
                  </button>
                  <button
                    type="button"
                    onClick={onToggleEnhanced}
                    className={`rounded-md px-2 py-1 text-[11.5px] font-medium whitespace-nowrap ${
                      useEnhanced
                        ? 'bg-[#4F1519] text-[#C9A227]'
                        : 'border border-[#E7DFCF] text-[#1A1A1A]'
                    }`}
                  >
                    <Sparkles className="mr-1 inline h-3 w-3" />
                    Enhance
                  </button>
                  <button
                    type="button"
                    onClick={() => setInvertPrint((v) => !v)}
                    className={`rounded-md px-2 py-1 text-[11.5px] font-medium whitespace-nowrap ${
                      invertPrint ? 'bg-[#1A1A1A] text-white' : 'border border-[#E7DFCF] text-[#6E655C]'
                    }`}
                  >
                    Invert
                  </button>
                </div>
              </div>

              {/* Interactive Fingerprint Calibration Canvas (Zoom applied to stage wrapper so markers lock to image) */}
              <div className="relative mx-auto aspect-[7/8] w-full max-w-[380px] overflow-hidden rounded-xl border border-[#8A7F72]/60 bg-[#0F0F12] select-none">
                <div
                  ref={canvasBoxRef}
                  onClick={(e) => {
                    if (dragging || measureDragging) return;
                    const pt = toPercentCoords(e);
                    if (!pt) return;
                    if (measurementMode) {
                      if (!measureStart || (measureStart && measureEnd)) {
                        setMeasureStart(pt);
                        setMeasureEnd(null);
                        setMeasureAnalysis(null);
                      } else {
                        setMeasureEnd(pt);
                        computeMeasurement(measureStart, pt);
                      }
                      return;
                    }
                    if (isArch && markerTool === 'delta') return;
                    moveMarker(markerTool, pt);
                  }}
                  onMouseMove={(e) => {
                    const pt = toPercentCoords(e);
                    if (!pt) return;
                    setHoverXY(pt);
                    if (measureDragging === 'start') {
                      setMeasureStart(pt);
                      return;
                    }
                    if (measureDragging === 'end') {
                      setMeasureEnd(pt);
                      return;
                    }
                    if (dragging) moveMarker(dragging, pt);
                  }}
                  onMouseUp={() => {
                    setDragging(null);
                    setMeasureDragging(null);
                  }}
                  onMouseLeave={() => {
                    setDragging(null);
                    setMeasureDragging(null);
                    setHoverXY(null);
                  }}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="relative h-full w-full cursor-crosshair transition-transform duration-150"
                >
                  {displayedSrc ? (
                    <img
                      ref={imgRef}
                      src={displayedSrc}
                      alt={`${fingerCode} live calibration scan`}
                      referrerPolicy="no-referrer"
                      onLoad={() => recomputeLiveRidges(core, farthestDelta, false)}
                      style={{
                        filter: invertPrint ? 'invert(1)' : undefined,
                      }}
                      className="h-full w-full object-contain"
                      draggable={false}
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center bg-[#FAF6EF] p-6 text-center text-[13px] text-[#6E655C]">
                      <Crosshair className="mb-2 h-8 w-8 text-[#6B1E24]/70" />
                      <p className="font-semibold text-[#1A1A1A]">No scan loaded for {fingerCode}</p>
                      <p className="mt-1 max-w-xs text-[12px]">
                        Click &ldquo;Upload All Scans at Once&rdquo; above or load the 10-finger 500-DPI sample set to calibrate Center &amp; Farthest Delta.
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLoadSampleSet();
                        }}
                        className="mt-3 rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519]"
                      >
                        Load 10 Sample Scans
                      </button>
                    </div>
                  )}

                  {/* Real-Time Educational SVG Annotation Overlay */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    {/* Step 1 / Educational Guides: Pattern Area & Type-Line Divergence Visual */}
                    {showOverlayGuides && step === 1 && (
                      <>
                        <ellipse
                          cx={core.x}
                          cy={core.y}
                          rx="24"
                          ry="28"
                          fill="none"
                          stroke="#C9A227"
                          strokeWidth="0.7"
                          strokeDasharray="2 1.5"
                        />
                        <text x="6" y="10" fontSize="3.4" fontWeight="600" fill="#F6ECC9">
                          Pattern Zone ({patternMeta.family})
                        </text>
                      </>
                    )}

                    {/* Target Hint Ring around Core when Step 2 is active */}
                    {showOverlayGuides && step === 2 && (
                      <>
                        <circle
                          cx={core.x}
                          cy={core.y}
                          r="8.5"
                          fill="rgba(107,30,36,0.16)"
                          stroke="#FFFFFF"
                          strokeWidth="0.7"
                          strokeDasharray="1.8 1.2"
                        />
                        <text
                          x={Math.min(72, core.x + 6)}
                          y={Math.max(10, core.y - 6)}
                          fontSize="3.3"
                          fontWeight="700"
                          fill="#FFFFFF"
                        >
                          Center (Core)
                        </text>
                      </>
                    )}

                    {/* Target Hint Wedge around Single Farthest Delta when Step 3 is active */}
                    {showOverlayGuides && !isArch && step === 3 && (
                      <>
                        <polygon
                          points={`${farthestDelta.x},${farthestDelta.y - 8} ${farthestDelta.x - 8},${farthestDelta.y + 6} ${farthestDelta.x + 8},${farthestDelta.y + 6}`}
                          fill="rgba(201,162,39,0.18)"
                          stroke="#F6ECC9"
                          strokeWidth="0.7"
                          strokeDasharray="1.6 1.2"
                        />
                        <text
                          x={Math.min(68, farthestDelta.x + 6)}
                          y={Math.min(92, farthestDelta.y + 8)}
                          fontSize="3.3"
                          fontWeight="700"
                          fill="#F6ECC9"
                        >
                          Farthest Delta
                        </text>
                      </>
                    )}

                    {/* Single Center -> Farthest Delta Counting Line + Ridge Intersection Ticks */}
                    {!isArch && (
                      <>
                        <line
                          x1={core.x}
                          y1={core.y}
                          x2={farthestDelta.x}
                          y2={farthestDelta.y}
                          stroke="#C9A227"
                          strokeWidth={step === 4 ? '1.15' : '0.85'}
                        />
                        {analysis.tickPositions.map((tk, idx) => (
                          <g key={`at1-${idx}`}>
                            <line
                              x1={tk.x1}
                              y1={tk.y1}
                              x2={tk.x2}
                              y2={tk.y2}
                              stroke="#FFFFFF"
                              strokeWidth="0.65"
                            />
                            <circle cx={tk.x} cy={tk.y} r="0.9" fill="#EF4444" />
                          </g>
                        ))}
                      </>
                    )}

                    {/* Custom Measurement Tool Start -> End Line & Ridge Line Ticks */}
                    {measurementMode && measureStart && (
                      <>
                        {(measureEnd || hoverXY) && (
                          <line
                            x1={measureStart.x}
                            y1={measureStart.y}
                            x2={(measureEnd || hoverXY)!.x}
                            y2={(measureEnd || hoverXY)!.y}
                            stroke="#10B981"
                            strokeWidth="1.05"
                            strokeDasharray={measureEnd ? undefined : '1.8 1.2'}
                          />
                        )}
                        {measureAnalysis?.tickPositions.map((tk, idx) => (
                          <g key={`mt-${idx}`}>
                            <line
                              x1={tk.x1}
                              y1={tk.y1}
                              x2={tk.x2}
                              y2={tk.y2}
                              stroke="#FFFFFF"
                              strokeWidth="0.65"
                            />
                            <circle cx={tk.x} cy={tk.y} r="0.95" fill="#10B981" />
                          </g>
                        ))}
                      </>
                    )}
                  </svg>

                  {/* Draggable Center Marker */}
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      if (measurementMode) return;
                      e.stopPropagation();
                      setDragging('core');
                      setMarkerTool('core');
                    }}
                    style={{ left: `${core.x}%`, top: `${core.y}%` }}
                    className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#6B1E24] text-[10px] font-bold text-white shadow-md ${
                      measurementMode ? 'pointer-events-none opacity-65' : 'cursor-grab active:cursor-grabbing'
                    }`}
                    title="Drag Center of Finger (Core ●)"
                  >
                    C
                  </button>

                  {/* Draggable Single Farthest Delta Marker */}
                  {!isArch && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        if (measurementMode) return;
                        e.stopPropagation();
                        setDragging('delta');
                        setMarkerTool('delta');
                      }}
                      style={{ left: `${farthestDelta.x}%`, top: `${farthestDelta.y}%` }}
                      className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border-2 border-white bg-[#C9A227] shadow-md ${
                        measurementMode ? 'pointer-events-none opacity-65' : 'cursor-grab active:cursor-grabbing'
                      }`}
                      title="Drag Single Farthest Delta (▲)"
                    >
                      <span className="-rotate-45 text-[10px] font-bold text-[#1A1A1A]">Δ</span>
                    </button>
                  )}

                  {/* Draggable Measurement Tool Start (S) & End (E) Pins */}
                  {measurementMode && measureStart && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setMeasureDragging('start');
                      }}
                      style={{ left: `${measureStart.x}%`, top: `${measureStart.y}%` }}
                      className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#047857] text-[10px] font-bold text-white shadow-md cursor-grab active:cursor-grabbing"
                      title="Drag Start Ridge Point (S)"
                    >
                      S
                    </button>
                  )}
                  {measurementMode && measureEnd && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setMeasureDragging('end');
                      }}
                      style={{ left: `${measureEnd.x}%`, top: `${measureEnd.y}%` }}
                      className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#047857] text-[10px] font-bold text-white shadow-md cursor-grab active:cursor-grabbing"
                      title="Drag End Ridge Point (E)"
                    >
                      E
                    </button>
                  )}
                </div>

                {/* Bottom Live Coordinate & Distance Strip */}
                <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-md bg-black/80 px-2.5 py-1 font-mono-num text-[11px] text-white tabular-nums">
                  {measurementMode && measureStart && measureEnd && measureAnalysis ? (
                    <>
                      <span>
                        Measure S ({Math.round(measureStart.x)},{Math.round(measureStart.y)}) → E (
                        {Math.round(measureEnd.x)},{Math.round(measureEnd.y)})
                      </span>
                      <span className="font-semibold text-[#6EE7B7]">
                        {measureAnalysis.ridgeCount} lines · {measureAnalysis.pixelDistance}px
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        Center ({Math.round(core.x)},{Math.round(core.y)}) → Δ ({Math.round(farthestDelta.x)},
                        {Math.round(farthestDelta.y)})
                      </span>
                      <span className="font-semibold text-[#F6ECC9]">
                        {isArch
                          ? 'Arch · RC 0'
                          : `${analysis.ridgeCount} lines${
                              analysis.pixelDistance > 0 ? ` · ${analysis.pixelDistance}px` : ''
                            }`}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Zoom & Quick Snap Controls */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E655C]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(1))))}
                    className="rounded border border-[#E7DFCF] p-1 hover:bg-[#FAF6EF]"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={2.8}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-24 accent-[#6B1E24]"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.2).toFixed(1))))}
                    className="rounded border border-[#E7DFCF] p-1 hover:bg-[#FAF6EF]"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num tabular-nums">{zoom.toFixed(1)}×</span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextCore = asset.sampleCore;
                      const nextDelta =
                        pickFarthestDelta(nextCore, asset.sampleDeltas) || { x: 25, y: 72 };
                      onUpdateFinger(fingerCode, {
                        coreXY: nextCore,
                        deltaXY: nextDelta,
                        delta2XY: null,
                      });
                      recomputeLiveRidges(nextCore, nextDelta, true);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[#6B1E24]/30 bg-[#F3E6E4] px-2.5 py-1 text-[11.5px] font-semibold text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white whitespace-nowrap"
                  >
                    <Target className="h-3.5 w-3.5" />
                    Snap Suggested {finger.pattern} Points
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1.2)}
                    className="rounded-md border border-[#E7DFCF] p-1 text-[#6E655C] hover:text-[#1A1A1A]"
                    title="Reset zoom"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Measurement Tool Readout & Action Strip */}
              {measurementMode && (
                <div className="mt-3 rounded-lg border border-[#2E7D4F]/35 bg-[#2E7D4F]/8 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2E7D4F]">
                        Measurement Tool · Point-to-Point Ridge Counter
                      </p>
                      {!measureStart ? (
                        <p className="text-[12.5px] text-[#1A1A1A]">
                          Click a <strong>starting ridge point (S)</strong> anywhere on the scan.
                        </p>
                      ) : !measureEnd ? (
                        <p className="text-[12.5px] text-[#1A1A1A]">
                          Start{' '}
                          <span className="font-mono-num font-semibold">
                            S ({measureStart.x.toFixed(1)}%, {measureStart.y.toFixed(1)}%)
                          </span>{' '}
                          marked — click an <strong>ending ridge point (E)</strong> to count lines.
                        </p>
                      ) : (
                        <p className="font-mono-num text-[13px] font-semibold text-[#1A1A1A] tabular-nums">
                          Line Count:{' '}
                          <span className="text-[#2E7D4F]">
                            {measureAnalysis?.ridgeCount ?? 0} lines
                          </span>
                          {measureAnalysis?.pixelDistance
                            ? ` · Distance: ${measureAnalysis.pixelDistance} px`
                            : ''}
                          {measureAnalysis?.avgRidgeSpacingPx
                            ? ` · ~${measureAnalysis.avgRidgeSpacingPx} px/line`
                            : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {measureStart && measureEnd && measureAnalysis && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateFinger(fingerCode, { rc: measureAnalysis.ridgeCount })
                            }
                            className="rounded-md bg-[#2E7D4F] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#246640] whitespace-nowrap"
                          >
                            Apply {measureAnalysis.ridgeCount} to {fingerCode} RC
                          </button>
                          {!isArch && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateFinger(fingerCode, {
                                  coreXY: measureStart,
                                  deltaXY: measureEnd,
                                  delta2XY: null,
                                  rc: measureAnalysis.ridgeCount,
                                });
                                recomputeLiveRidges(measureStart, measureEnd, true);
                              }}
                              className="rounded-md border border-[#6B1E24]/35 bg-[#F3E6E4] px-2.5 py-1 text-[11.5px] font-semibold text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white whitespace-nowrap"
                            >
                              Set S→E as Center→Delta
                            </button>
                          )}
                        </>
                      )}
                      {(measureStart || measureEnd) && (
                        <button
                          type="button"
                          onClick={() => {
                            setMeasureStart(null);
                            setMeasureEnd(null);
                            setMeasureAnalysis(null);
                          }}
                          className="rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#6E655C] hover:text-[#1A1A1A]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Visual Zoom & Precision 3.5x Segment Loupe */}
            {precisionMode && displayedSrc && (
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-lg border-2 border-[#6B1E24] bg-[#0F0F12]">
                    <canvas
                      ref={loupeCanvasRef}
                      width={196}
                      height={196}
                      className="h-full w-full"
                    />
                    <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[#F6ECC9]">
                      3.5× LOUPE
                    </span>
                  </div>

                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                        Zoom &amp; Precision Mode · Active Reticle
                      </p>
                      <p className="text-[13px] font-semibold text-[#1A1A1A]">
                        {loupeStatusLabel}
                      </p>
                      <p className="font-mono-num text-[12px] text-[#6E655C] tabular-nums">
                        Focus Coordinates: X {loupeTarget.x.toFixed(1)}% · Y {loupeTarget.y.toFixed(1)}%
                      </p>
                    </div>

                    <p className="text-[11.5px] leading-snug text-[#6E655C]">
                      Move cursor over the scan or drag <strong className="font-mono-num text-[#1A1A1A]">C</strong> /{' '}
                      <strong className="font-mono-num text-[#1A1A1A]">Δ</strong> to inspect ridge endings and Y-splits at 3.5× magnification.
                    </p>

                    {/* Micro-Nudge Controls (0.5% precision step) */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11.5px] font-medium text-[#6E655C]">
                        Nudge {markerTool === 'core' ? 'Center' : 'Farthest Delta'} (±0.5%):
                      </span>
                      <button
                        type="button"
                        onClick={() => nudgeActiveMarker(-0.5, 0)}
                        className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 font-mono-num text-[11.5px] font-semibold text-[#1A1A1A] hover:border-[#6B1E24]"
                        title="Nudge Left 0.5%"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeActiveMarker(0, -0.5)}
                        className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 font-mono-num text-[11.5px] font-semibold text-[#1A1A1A] hover:border-[#6B1E24]"
                        title="Nudge Up 0.5%"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeActiveMarker(0, 0.5)}
                        className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 font-mono-num text-[11.5px] font-semibold text-[#1A1A1A] hover:border-[#6B1E24]"
                        title="Nudge Down 0.5%"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeActiveMarker(0.5, 0)}
                        className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 font-mono-num text-[11.5px] font-semibold text-[#1A1A1A] hover:border-[#6B1E24]"
                        title="Nudge Right 0.5%"
                      >
                        →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Live Waveform Strip */}
            {analysis.waveform.length > 0 && !isArch && (
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-[12px] text-[#6E655C]">
                  <span>Detrended Ridge Crossing Profile (Center → Farthest Delta)</span>
                  <span className="font-mono-num font-semibold text-[#6B1E24] tabular-nums">
                    {analysis.ridgeCount} ridge lines
                    {analysis.avgRidgeSpacingPx ? ` · ~${analysis.avgRidgeSpacingPx} px/line` : ''}
                  </span>
                </div>
                <svg viewBox="0 0 140 30" preserveAspectRatio="none" className="h-8 w-full">
                  <polyline
                    fill="none"
                    stroke="#6B1E24"
                    strokeWidth="1.3"
                    points={analysis.waveform
                      .map((v, i) => {
                        const maxV = Math.max(...analysis.waveform, 1);
                        const minV = Math.min(...analysis.waveform);
                        const norm = maxV > minV ? (v - minV) / (maxV - minV) : 0.5;
                        return `${i},${(27 - norm * 23).toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                </svg>
              </div>
            )}
          </div>

          {/* RIGHT: Real-Time Step-by-Step Guide & Reference Plate */}
          <div className="space-y-4 lg:col-span-6">
            {/* Live Calibration Diagnostic Banner */}
            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 ${
                diagnosticFeedback.tone === 'ok'
                  ? 'border-[#2E7D4F]/35 bg-[#2E7D4F]/10 text-[#1A1A1A]'
                  : diagnosticFeedback.tone === 'warn'
                  ? 'border-[#B7791F]/45 bg-[#F6ECC9]/60 text-[#4F1519]'
                  : 'border-[#E7DFCF] bg-white text-[#1A1A1A]'
              }`}
            >
              {diagnosticFeedback.tone === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D4F]" />
              ) : diagnosticFeedback.tone === 'warn' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F]" />
              ) : (
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#6B1E24]" />
              )}
              <div className="text-[12.5px]">
                <p className="font-semibold">{diagnosticFeedback.headline}</p>
                <p className="mt-0.5 text-[#6E655C]">{diagnosticFeedback.detail}</p>
              </div>
            </div>

            {/* Active Step Interactive Explanation Card */}
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#E7DFCF] pb-2.5">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                    Step {step} of 4 · {STEP_META[step - 1].subtitle}
                  </p>
                  <h4 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                    {step === 1 && `Inspect ${finger.pattern} Ridge Flow & Type Lines`}
                    {step === 2 && 'How to Locate & Mark the Center of Finger (Core)'}
                    {step === 3 && 'How to Locate & Mark the Delta (Triradius)'}
                    {step === 4 && 'Counting Ridges Along the Center → Delta Line'}
                  </h4>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() => setStep((s) => (s > 1 ? ((s - 1) as GuideStep) : s))}
                    className="rounded-md border border-[#E7DFCF] p-1.5 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
                    aria-label="Previous step"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={step === 4}
                    onClick={() => setStep((s) => (s < 4 ? ((s + 1) as GuideStep) : s))}
                    className="rounded-md border border-[#E7DFCF] p-1.5 text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-40"
                    aria-label="Next step"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {step === 1 && (
                <div className="space-y-2.5 text-[13px] text-[#1A1A1A]">
                  <p className="text-[#6E655C]">
                    Before placing points, trace the two outermost diverging ridges (<strong>Type Lines</strong>) that surround the core pattern:
                  </p>
                  <ul className="space-y-1.5 text-[12.5px]">
                    <li>
                      <strong className="text-[#6B1E24]">Loops (L, R, L1, R1):</strong> Ridges enter one side, curve around a central hairpin, and exit the same side.{' '}
                      <span className="font-mono-num font-semibold">1 Core + 1 Delta</span>.
                    </li>
                    <li>
                      <strong className="text-[#6B1E24]">Whorls (W1–W11, W):</strong> Closed circular, spiral, or twin-loop ridges enclosed on both sides.{' '}
                      <span className="font-mono-num font-semibold">1–2 Cores + 2 Deltas</span>.
                    </li>
                    <li>
                      <strong className="text-[#6B1E24]">Arches (X1, X2):</strong> Smooth waves or a central vertical tent spine with no recurving loop.{' '}
                      <span className="font-mono-num font-semibold">0 Deltas · RC = 0</span>.
                    </li>
                  </ul>
                  <p className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5 text-[12px] text-[#4F1519]">
                    <strong>{isLeftHand ? 'Left Hand Rule:' : 'Right Hand Rule:'}</strong>{' '}
                    {isLeftHand
                      ? 'Loops opening toward the Left (pinky) = Ulnar (L). Loops opening toward the Right (thumb) = Radial (R).'
                      : 'Loops opening toward the Right (pinky) = Ulnar (L). Loops opening toward the Left (thumb) = Radial (R).'}
                  </p>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-2.5 text-[13px] text-[#1A1A1A]">
                  <p className="text-[#6E655C]">
                    Select <strong className="text-[#6B1E24]">● Place Center (Core)</strong> and click the innermost focal point of the fingertip print:
                  </p>
                  <ul className="space-y-1.5 text-[12.5px]">
                    <li>
                      <strong>1. Concentric / Target Whorl (W1, W3, W8):</strong> Mark the exact center of the smallest closed ring or bullseye dot.
                    </li>
                    <li>
                      <strong>2. Spiral Whorl (W2, W4, W9):</strong> Mark the inner starting tip where the spiral begins unwinding outward.
                    </li>
                    <li>
                      <strong>3. Loop (L, R, L1, R1):</strong> Mark the top shoulder of the innermost recurving ridge (or tip of the central rod inside it).
                    </li>
                    <li>
                      <strong>4. Double / Composite Whorl (W5–W7):</strong> Mark the central S-junction or the inner core nearest to your chosen Delta.
                    </li>
                  </ul>
                  <p className="font-mono-num text-[12px] text-[#6B1E24]">
                    Current Core Position: ({Math.round(core.x)}%, {Math.round(core.y)}%) · {asset.coreCountLabel}
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-2.5 text-[13px] text-[#1A1A1A]">
                  <p className="text-[#6E655C]">
                    Look outside the central rings/hairpin toward the lower left or right corner where ridges split in three directions (a tiny <strong>&ldquo;Y&rdquo; or triangular triradius</strong>):
                  </p>
                  <ul className="space-y-1.5 text-[12.5px]">
                    <li>
                      <strong>1. Single Farthest Delta Rule:</strong> Only the <strong>one Delta farthest from Center</strong> is calculated with the Center of Finger.
                    </li>
                    <li>
                      <strong>2. Opposite Exit Side (Loops):</strong> If ridges open toward the right margin, your single Delta sits on the lower-left flank (and vice-versa).
                    </li>
                    <li>
                      <strong>3. Whorls (2 Deltas):</strong> Even when a Whorl shows two triradii, place <strong>▲ Farthest Delta</strong> on whichever triradius is farther from Center (●).
                    </li>
                  </ul>
                  <p className="font-mono-num text-[12px] text-[#B7791F] tabular-nums">
                    Current Farthest Delta: ({Math.round(farthestDelta.x)}%, {Math.round(farthestDelta.y)}%)
                  </p>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-2.5 text-[13px] text-[#1A1A1A]">
                  <p className="text-[#6E655C]">
                    Ridge Count measures the <strong>straight-line distance as the number of ridge lines</strong> between <strong>Center (●)</strong> and the <strong>single Farthest Delta (▲)</strong>:
                  </p>
                  <ul className="space-y-1.5 text-[12.5px]">
                    <li>
                      <strong>Rule 1 (Exclude Endpoints):</strong> Do <em>not</em> count the Core dot/rod itself or the Delta triradius point itself.
                    </li>
                    <li>
                      <strong>Rule 2 (Every Crossing Counts):</strong> Count every friction ridge line—including islands, short ridges, or bifurcations—crossing the straight segment.
                    </li>
                    <li>
                      <strong>Rule 3 (Confirm &amp; Lock):</strong> Fine-tune with the 3.5× Zoom &amp; Precision loupe or nudge buttons, then apply to the workbench.
                    </li>
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[12.5px]">
                    <span>
                      Workbench Ridge Count:{' '}
                      <strong className="font-mono-num text-[#6B1E24]">{finger.rc}</strong>
                      {!isArch && (
                        <span className="ml-2 font-mono-num text-[#6E655C] tabular-nums">
                          (Detected: {analysis.ridgeCount} lines
                          {analysis.pixelDistance > 0 ? ` · ${analysis.pixelDistance}px` : ''})
                        </span>
                      )}
                    </span>
                    {!isArch && finger.rc !== analysis.ridgeCount && (
                      <button
                        type="button"
                        onClick={() => onUpdateFinger(fingerCode, { rc: analysis.ridgeCount })}
                        className="rounded bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519]"
                      >
                        Use {analysis.ridgeCount}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Side-by-Side Anatomical Reference Plate */}
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-[15px] font-semibold text-[#1A1A1A]">
                    Reference Blueprint: {finger.pattern} · {patternMeta.name}
                  </h4>
                  <p className="text-[11.5px] text-[#6E655C]">{asset.pptSlideRef}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReferenceSideBySide((s) => !s)}
                  className="rounded-md border border-[#E7DFCF] px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                >
                  {showReferenceSideBySide ? 'Hide Plate' : 'Show Plate'}
                </button>
              </div>

              {showReferenceSideBySide && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="relative h-36 w-36 shrink-0 overflow-hidden rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]">
                    <img
                      src={asset.imageUrl}
                      alt={`${finger.pattern} anatomical reference`}
                      referrerPolicy="no-referrer"
                      style={asset.transformCss ? { transform: asset.transformCss } : undefined}
                      className="h-full w-full object-cover contrast-125"
                    />
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {asset.sampleDeltas.map((d, i) => (
                        <React.Fragment key={i}>
                          <line
                            x1={asset.sampleCore.x}
                            y1={asset.sampleCore.y}
                            x2={d.x}
                            y2={d.y}
                            stroke="#C9A227"
                            strokeWidth="1.5"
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
                        cx={asset.sampleCore.x}
                        cy={asset.sampleCore.y}
                        r="3.4"
                        fill="#6B1E24"
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                    </svg>
                  </div>

                  <ul className="flex-1 space-y-1.5 text-[12px] text-[#1A1A1A]">
                    {asset.howToIdentify.map((cue, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="font-mono-num font-bold text-[#6B1E24]">{i + 1}.</span>
                        <span>{cue}</span>
                      </li>
                    ))}
                    <li className="pt-1 text-[11.5px] text-[#6E655C]">
                      {asset.handOrientationNote}
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DFCF] bg-white px-5 py-3">
          <p className="text-[12px] text-[#6E655C]">
            Changes sync live with the RidgeCounter Workbench for{' '}
            <strong className="font-mono-num text-[#1A1A1A]">{fingerCode}</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdateFinger(fingerCode, { operatorConfirmed: true });
                if (activeFingerIdx < 9) {
                  onSelectFingerIdx(activeFingerIdx + 1);
                } else {
                  onClose();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E7D4F]/40 bg-[#2E7D4F]/10 px-3.5 py-2 text-[12.5px] font-semibold text-[#2E7D4F] hover:bg-[#2E7D4F] hover:text-white whitespace-nowrap transition"
            >
              <Check className="h-4 w-4" />
              Confirm {fingerCode} &amp; {activeFingerIdx < 9 ? 'Next Finger' : 'Finish'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
            >
              Done &amp; Return to Workbench
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
