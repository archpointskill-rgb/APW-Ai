import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Crosshair, Layers, RefreshCw, RotateCcw, Sparkles, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import type { FingerAngle, FingerCode, FingerInput } from '../types/ekasa.ts';
import { PATTERN_CATALOG } from '../lib/patternData.ts';
import { pickFarthestDelta } from '../lib/patternGuidanceAssets.ts';

interface RidgeCounterViewerProps {
  fingerCode: FingerCode;
  fingerLabel: string;
  finger: FingerInput;
  useEnhanced: boolean;
  onToggleEnhanced: () => void;
  onUpdateFinger: (patch: Partial<FingerInput>) => void;
  onBatchUploadFiles: (files: FileList | File[] | null) => void;
  onOpenAssistance?: () => void;
}

type PlacementTarget = 'core' | 'delta';

export interface RidgeAnalysisResult {
  ridgeCount: number;
  pixelDistance: number;
  avgRidgeSpacingPx: number | null;
  tickPositions: Array<{ x: number; y: number; x1: number; y1: number; x2: number; y2: number }>;
  waveform: number[];
}

function sampleBilinearLuminance(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  fx: number,
  fy: number
): number {
  const cx = Math.max(0, Math.min(w - 1, fx));
  const cy = Math.max(0, Math.min(h - 1, fy));
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = cx - x0;
  const ty = cy - y0;

  const lumAt = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  };

  const l00 = lumAt(x0, y0);
  const l10 = lumAt(x1, y0);
  const l01 = lumAt(x0, y1);
  const l11 = lumAt(x1, y1);

  const top = l00 * (1 - tx) + l10 * tx;
  const bot = l01 * (1 - tx) + l11 * tx;
  return top * (1 - ty) + bot * ty;
}

/**
 * High-accuracy biometric ridge-line counter between Center of Finger (Core)
 * and the single Farthest Delta (Triradius):
 * 1. Maps container % accurately into natural image pixels (object-contain safe).
 * 2. Samples at ~2 samples/pixel with bilinear interpolation across a 3-point perpendicular micro-band.
 * 3. Removes uneven scanner platen illumination via local moving-average detrending.
 * 4. Counts true ridge crossings using local-RMS adaptive hysteresis (peak + valley confirmation),
 *    excluding the Core and Delta endpoints per standard Henry ridge-counting rules.
 */
export function detectRidgeCrossingsOnImage(
  imgEl: HTMLImageElement | null,
  core: { x: number; y: number },
  delta: { x: number; y: number },
  isArch: boolean,
  options?: {
    containerSize?: { width: number; height: number } | null;
    invertPrint?: boolean;
  }
): RidgeAnalysisResult {
  if (isArch) {
    return { ridgeCount: 0, pixelDistance: 0, avgRidgeSpacingPx: null, tickPositions: [], waveform: [] };
  }

  const dx = delta.x - core.x;
  const dy = delta.y - core.y;
  const pctLen = Math.hypot(dx, dy);
  if (pctLen < 2) {
    return { ridgeCount: 0, pixelDistance: 0, avgRidgeSpacingPx: null, tickPositions: [], waveform: [] };
  }

  const nxPct = (-dy / pctLen) * 2.2;
  const nyPct = (dx / pctLen) * 2.2;

  // Fallback geometric estimation only when no scan bitmap is loaded yet
  if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
    const est = Math.max(1, Math.min(30, Math.round(pctLen * 0.36)));
    const estPx = Math.round(pctLen * 4);
    const ticks = Array.from({ length: est }).map((_, i) => {
      const t = (i + 1) / (est + 1);
      const px = core.x + dx * t;
      const py = core.y + dy * t;
      return { x: px, y: py, x1: px - nxPct, y1: py - nyPct, x2: px + nxPct, y2: py + nyPct };
    });
    return {
      ridgeCount: est,
      pixelDistance: estPx,
      avgRidgeSpacingPx: est > 0 ? Math.round((estPx / est) * 10) / 10 : null,
      tickPositions: ticks,
      waveform: [],
    };
  }

  const w = imgEl.naturalWidth;
  const h = imgEl.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      ridgeCount: Math.round(pctLen * 0.36),
      pixelDistance: Math.round(pctLen * 4),
      avgRidgeSpacingPx: null,
      tickPositions: [],
      waveform: [],
    };
  }
  ctx.drawImage(imgEl, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h).data;

  // Map container percentages -> natural image pixels accounting for object-contain letterboxing
  const boxW = options?.containerSize?.width || w;
  const boxH = options?.containerSize?.height || h;
  const scaleContain = Math.min(boxW / w, boxH / h);
  const drawnW = w * scaleContain;
  const drawnH = h * scaleContain;
  const offsetX = (boxW - drawnW) / 2;
  const offsetY = (boxH - drawnH) / 2;

  const pctToNaturalPx = (pt: { x: number; y: number }) => ({
    x: ((pt.x / 100) * boxW - offsetX) / scaleContain,
    y: ((pt.y / 100) * boxH - offsetY) / scaleContain,
  });

  const naturalPxToPct = (px: { x: number; y: number }) => ({
    x: ((px.x * scaleContain + offsetX) / boxW) * 100,
    y: ((px.y * scaleContain + offsetY) / boxH) * 100,
  });

  const pCore = pctToNaturalPx(core);
  const pDelta = pctToNaturalPx(delta);
  const dxPx = pDelta.x - pCore.x;
  const dyPx = pDelta.y - pCore.y;
  const pixelLen = Math.hypot(dxPx, dyPx);

  if (pixelLen < 6) {
    return { ridgeCount: 0, pixelDistance: Math.round(pixelLen), avgRidgeSpacingPx: null, tickPositions: [], waveform: [] };
  }

  // Unit perpendicular vector in natural pixel space
  const perpX = -dyPx / pixelLen;
  const perpY = dxPx / pixelLen;

  // Detect ridge polarity: optical black-background prints have bright ridges; inked scans have dark ridges
  const cornerCoords = [
    [2, 2],
    [w - 3, 2],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  let borderLumSum = 0;
  for (const [cx, cy] of cornerCoords) {
    const idx = (Math.max(0, cy) * w + Math.max(0, cx)) * 4;
    borderLumSum += 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
  }
  const opticalDarkBg = borderLumSum / cornerCoords.length < 100;
  const ridgesAreBright = options?.invertPrint ? !opticalDarkBg : opticalDarkBg;

  // Exclude Core & Delta endpoints (~2.5px inset at each end, clamped 3%..7%)
  const tInset = Math.max(0.03, Math.min(0.075, 2.5 / pixelLen));
  const tSpan = 1 - 2 * tInset;
  const samplesCount = Math.max(120, Math.min(900, Math.round(pixelLen * 2.2)));

  const rawSignal: number[] = new Array(samplesCount);
  for (let i = 0; i < samplesCount; i++) {
    const t = tInset + (i / (samplesCount - 1)) * tSpan;
    const fx = pCore.x + dxPx * t;
    const fy = pCore.y + dyPx * t;

    // 3-sample perpendicular micro-band (-0.85px, 0, +0.85px) to reject sweat-pore specks
    const l0 = sampleBilinearLuminance(imgData, w, h, fx, fy);
    const lA = sampleBilinearLuminance(imgData, w, h, fx + perpX * 0.85, fy + perpY * 0.85);
    const lB = sampleBilinearLuminance(imgData, w, h, fx - perpX * 0.85, fy - perpY * 0.85);
    const avgLum = 0.5 * l0 + 0.25 * (lA + lB);
    rawSignal[i] = ridgesAreBright ? avgLum : 255 - avgLum;
  }

  // Zero-phase 3-tap Gaussian smoothing [0.25, 0.5, 0.25]
  const smoothRaw = rawSignal.map((_, i) => {
    const a = rawSignal[Math.max(0, i - 1)];
    const b = rawSignal[i];
    const c = rawSignal[Math.min(samplesCount - 1, i + 1)];
    return 0.25 * a + 0.5 * b + 0.25 * c;
  });

  // Local moving-average baseline subtraction removes platen vignette / brightness gradient
  const samplesPerPx = samplesCount / (pixelLen * tSpan);
  const baselineHalfWin = Math.max(8, Math.min(34, Math.round(6.5 * samplesPerPx)));
  const prefix = new Float64Array(samplesCount + 1);
  for (let i = 0; i < samplesCount; i++) {
    prefix[i + 1] = prefix[i] + smoothRaw[i];
  }

  const detrended: number[] = new Array(samplesCount);
  let rmsSum = 0;
  for (let i = 0; i < samplesCount; i++) {
    const lo = Math.max(0, i - baselineHalfWin);
    const hi = Math.min(samplesCount - 1, i + baselineHalfWin);
    const mean = (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
    const val = smoothRaw[i] - mean;
    detrended[i] = val;
    rmsSum += val * val;
  }

  const globalRms = Math.sqrt(rmsSum / samplesCount);

  // If image segment has virtually no ridge modulation, fall back cleanly
  if (globalRms < 2.2) {
    const est = Math.max(1, Math.min(30, Math.round(pctLen * 0.36)));
    const ticks = Array.from({ length: est }).map((_, i) => {
      const t = (i + 1) / (est + 1);
      const px = core.x + dx * t;
      const py = core.y + dy * t;
      return { x: px, y: py, x1: px - nxPct, y1: py - nyPct, x2: px + nxPct, y2: py + nyPct };
    });
    return {
      ridgeCount: est,
      pixelDistance: Math.round(pixelLen),
      avgRidgeSpacingPx: est > 0 ? Math.round((pixelLen / est) * 10) / 10 : null,
      tickPositions: ticks,
      waveform: detrended.filter((_, idx) => idx % Math.max(1, Math.floor(samplesCount / 140)) === 0).slice(0, 140),
    };
  }

  // Local RMS envelope so low-contrast outer ridges near Delta still trigger accurately
  const envHalfWin = Math.max(18, Math.min(70, Math.round(16 * samplesPerPx)));
  const sqPrefix = new Float64Array(samplesCount + 1);
  for (let i = 0; i < samplesCount; i++) {
    sqPrefix[i + 1] = sqPrefix[i] + detrended[i] * detrended[i];
  }
  const localRms = new Array<number>(samplesCount);
  for (let i = 0; i < samplesCount; i++) {
    const lo = Math.max(0, i - envHalfWin);
    const hi = Math.min(samplesCount - 1, i + envHalfWin);
    const rms = Math.sqrt((sqPrefix[hi + 1] - sqPrefix[lo]) / (hi - lo + 1));
    localRms[i] = Math.max(globalRms * 0.45, rms);
  }

  // Schmitt-trigger hysteresis ridge peak & valley state machine
  const minPeakDistSamples = Math.max(4, Math.round(3.8 * samplesPerPx));
  const peakIndices: number[] = [];
  let inRidge = false;
  let bestIdx = -1;
  let bestVal = -Infinity;

  for (let i = 1; i < samplesCount - 1; i++) {
    const v = detrended[i];
    const enterThresh = Math.max(3.0, localRms[i] * 0.34);
    const exitThresh = -Math.max(1.8, localRms[i] * 0.18);

    if (!inRidge) {
      if (v >= enterThresh && v >= detrended[i - 1]) {
        inRidge = true;
        bestIdx = i;
        bestVal = v;
      }
    } else {
      if (v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
      if (v <= exitThresh) {
        if (
          bestIdx >= 0 &&
          (peakIndices.length === 0 || bestIdx - peakIndices[peakIndices.length - 1] >= minPeakDistSamples)
        ) {
          peakIndices.push(bestIdx);
        }
        inRidge = false;
        bestIdx = -1;
        bestVal = -Infinity;
      }
    }
  }

  // Commit trailing ridge if it peaked cleanly and began descending before the Delta endpoint
  if (
    inRidge &&
    bestIdx >= 0 &&
    detrended[samplesCount - 1] < bestVal * 0.55 &&
    (peakIndices.length === 0 || bestIdx - peakIndices[peakIndices.length - 1] >= minPeakDistSamples)
  ) {
    peakIndices.push(bestIdx);
  }

  const ticks = peakIndices.map((idx) => {
    const t = tInset + (idx / (samplesCount - 1)) * tSpan;
    const pxNat = { x: pCore.x + dxPx * t, y: pCore.y + dyPx * t };
    const pt = naturalPxToPct(pxNat);
    return {
      x: pt.x,
      y: pt.y,
      x1: pt.x - nxPct,
      y1: pt.y - nyPct,
      x2: pt.x + nxPct,
      y2: pt.y + nyPct,
    };
  });

  // Downsample detrended waveform to 140 points for crisp SVG sparkline display
  const waveform: number[] = [];
  const wfLen = 140;
  for (let i = 0; i < wfLen; i++) {
    const srcIdx = Math.min(samplesCount - 1, Math.round((i / (wfLen - 1)) * (samplesCount - 1)));
    waveform.push(detrended[srcIdx]);
  }

  const roundedPx = Math.round(pixelLen);
  const avgSpacing =
    peakIndices.length > 0 ? Math.round((pixelLen / peakIndices.length) * 10) / 10 : null;

  return {
    ridgeCount: peakIndices.length,
    pixelDistance: roundedPx,
    avgRidgeSpacingPx: avgSpacing,
    tickPositions: ticks,
    waveform,
  };
}

export const RidgeCounterViewer: React.FC<RidgeCounterViewerProps> = ({
  fingerCode,
  fingerLabel,
  finger,
  useEnhanced,
  onToggleEnhanced,
  onUpdateFinger,
  onBatchUploadFiles,
  onOpenAssistance,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [invertPrint, setInvertPrint] = useState(false);
  const [showAll3Angles, setShowAll3Angles] = useState(false);
  const [showSignal, setShowSignal] = useState(false);
  const [placingTarget, setPlacingTarget] = useState<PlacementTarget>('core');
  const [draggingTarget, setDraggingTarget] = useState<PlacementTarget | null>(null);
  const [analysis, setAnalysis] = useState<RidgeAnalysisResult>({
    ridgeCount: finger.rc || 0,
    pixelDistance: 0,
    avgRidgeSpacingPx: null,
    tickPositions: [],
    waveform: [],
  });

  const angleKeys = (['C', 'L', 'R'] as FingerAngle[]).filter((a) => Boolean(finger.angles?.[a]));
  const hasMultipleAngles = angleKeys.length > 1;

  const patternMeta = PATTERN_CATALOG[finger.pattern] || PATTERN_CATALOG.L;
  const isWhorl = patternMeta.family === 'Whorl';
  const isArch = finger.pattern === 'X1' || finger.pattern === 'X2';

  const core = finger.coreXY || { x: 50, y: 47 };
  const farthestDelta =
    pickFarthestDelta(core, [finger.deltaXY, finger.delta2XY]) || { x: 24, y: 72 };

  const recomputeRidges = useCallback(
    (
      nextCore: { x: number; y: number },
      nextDelta: { x: number; y: number },
      updateRcState: boolean
    ) => {
      const stage = stageRef.current;
      const containerSize = stage
        ? { width: stage.clientWidth || 340, height: stage.clientHeight || 380 }
        : null;
      const res = detectRidgeCrossingsOnImage(imgRef.current, nextCore, nextDelta, isArch, {
        containerSize,
        invertPrint,
      });
      setAnalysis(res);
      if (updateRcState) {
        onUpdateFinger({ rc: res.ridgeCount });
      }
    },
    [invertPrint, isArch, onUpdateFinger]
  );

  useEffect(() => {
    recomputeRidges(core, farthestDelta, false);
  }, [
    fingerCode,
    finger.imageDataUrl,
    useEnhanced,
    finger.pattern,
    invertPrint,
    core.x,
    core.y,
    farthestDelta.x,
    farthestDelta.y,
  ]);

  const toPercentCoords = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.max(0, Math.min(100, Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10));
    const y = Math.max(0, Math.min(100, Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10));
    return { x, y };
  };

  const applyMarkerMove = (target: PlacementTarget, pt: { x: number; y: number }) => {
    const nextCore = target === 'core' ? pt : core;
    const nextDelta = target === 'delta' ? pt : farthestDelta;
    onUpdateFinger({
      coreXY: nextCore,
      deltaXY: nextDelta,
      delta2XY: null,
    });
    recomputeRidges(nextCore, nextDelta, true);
  };

  const displayedSrc = useEnhanced
    ? finger.enhancedImageDataUrl || finger.imageDataUrl
    : finger.imageDataUrl;

  return (
    <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-3.5">
      {/* Clean Viewer Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
            {fingerLabel}
          </h3>
          <p className="text-[12px] text-[#6E655C]">
            {finger.activeAngle
              ? `${finger.activeAngle === 'C' ? 'Center' : finger.activeAngle === 'L' ? 'Left Roll' : 'Right Roll'} scan`
              : 'No scan loaded'}
            {finger.quality ? ` · Clarity ${finger.quality.score}%` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {hasMultipleAngles && (
            <button
              type="button"
              onClick={() => {
                if (showAll3Angles && finger.angles?.C && finger.activeAngle !== 'C') {
                  const centerScan = finger.angles.C;
                  onUpdateFinger({
                    activeAngle: 'C',
                    imageDataUrl: centerScan.imageDataUrl,
                    enhancedImageDataUrl: centerScan.enhancedImageDataUrl,
                    quality: centerScan.quality,
                  });
                }
                setShowAll3Angles((s) => !s);
              }}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition whitespace-nowrap ${
                showAll3Angles
                  ? 'border-[#6B1E24] bg-[#6B1E24] text-white'
                  : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {showAll3Angles ? 'Center' : '3 Angles'}
            </button>
          )}
          {onOpenAssistance && (
            <button
              type="button"
              onClick={onOpenAssistance}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12px] font-medium text-[#6B1E24] hover:border-[#6B1E24] transition whitespace-nowrap"
              title="Open Zoom & Measurement Guide"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Guide
            </button>
          )}
        </div>
      </div>

      {/* Expandable 3-Angle Comparison Strip (Center C / Left L / Right R) */}
      {hasMultipleAngles && showAll3Angles && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2">
          {(['C', 'L', 'R'] as FingerAngle[]).map((ang) => {
            const scan = finger.angles?.[ang];
            const isSelected = (finger.activeAngle || 'C') === ang;
            const isBest = finger.bestAngle === ang;
            const angleLabel = ang === 'C' ? 'Center' : ang === 'L' ? 'Left' : 'Right';
            if (!scan) {
              return (
                <div
                  key={ang}
                  className="flex flex-col items-center justify-center rounded border border-dashed border-[#E7DFCF] bg-white/60 p-2 text-center text-[11px] text-[#8A7F72]"
                >
                  <span>{angleLabel}</span>
                </div>
              );
            }
            return (
              <button
                key={ang}
                type="button"
                onClick={() =>
                  onUpdateFinger({
                    activeAngle: ang,
                    imageDataUrl: scan.imageDataUrl,
                    enhancedImageDataUrl: scan.enhancedImageDataUrl,
                    quality: scan.quality,
                  })
                }
                className={`flex flex-col items-center rounded-md border p-1.5 text-center transition ${
                  isSelected
                    ? 'border-[#6B1E24] bg-white'
                    : 'border-[#E7DFCF] bg-white/70 hover:border-[#8A7F72]'
                }`}
              >
                <img
                  src={useEnhanced ? scan.enhancedImageDataUrl || scan.imageDataUrl : scan.imageDataUrl}
                  alt={`${fingerCode} ${angleLabel}`}
                  referrerPolicy="no-referrer"
                  className="h-14 w-full rounded bg-[#0F0F12] object-contain"
                />
                <span className="mt-1 font-mono-num text-[11px] font-semibold text-[#1A1A1A]">
                  {angleLabel}
                  {isBest ? ' ★' : ''}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Placement Mode & Image Adjustments Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-0.5">
          <button
            type="button"
            onClick={() => setPlacingTarget('core')}
            className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition whitespace-nowrap ${
              placingTarget === 'core'
                ? 'bg-[#6B1E24] text-white'
                : 'text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
          >
            ● Center
          </button>
          {!isArch && (
            <button
              type="button"
              onClick={() => setPlacingTarget('delta')}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition whitespace-nowrap ${
                placingTarget === 'delta'
                  ? 'bg-[#C9A227] text-[#1A1A1A] font-semibold'
                  : 'text-[#6E655C] hover:text-[#1A1A1A]'
              }`}
              title="Mark only the single Delta farthest from Center"
            >
              ▲ Farthest Delta
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleEnhanced}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
              useEnhanced
                ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                : 'border-[#E7DFCF] bg-white text-[#1A1A1A] hover:border-[#8A7F72]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Enhance
          </button>
          <button
            type="button"
            onClick={() => setInvertPrint((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
              invertPrint
                ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white'
                : 'border-[#E7DFCF] bg-white text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
            title="Invert dark/light ridges for optical glass scans"
          >
            Invert
          </button>
        </div>
      </div>

      {/* Main Interactive Scan Canvas */}
      <div className="relative mx-auto aspect-[4/4.4] w-full max-w-[360px] overflow-hidden rounded-xl border border-[#E7DFCF] bg-[#0F0F12] select-none">
        <div
          ref={stageRef}
          onClick={(e) => {
            if (draggingTarget) return;
            if (isArch && placingTarget === 'delta') return;
            const pt = toPercentCoords(e);
            if (pt) applyMarkerMove(placingTarget, pt);
          }}
          onMouseMove={(e) => {
            if (!draggingTarget) return;
            const pt = toPercentCoords(e);
            if (pt) applyMarkerMove(draggingTarget, pt);
          }}
          onMouseUp={() => setDraggingTarget(null)}
          onMouseLeave={() => setDraggingTarget(null)}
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
              alt={`${fingerCode} biometric scan`}
              referrerPolicy="no-referrer"
              onLoad={() => recomputeRidges(core, farthestDelta, false)}
              style={{
                filter: invertPrint ? 'invert(1)' : undefined,
              }}
              className="h-full w-full object-contain"
              draggable={false}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-[#FAF6EF] p-6 text-center text-[13px] text-[#6E655C]">
              <Crosshair className="mb-2 h-7 w-7 text-[#8A7F72]" />
              <p className="font-medium text-[#1A1A1A]">No scan for {fingerCode}</p>
              <p className="mt-1 text-[12px]">
                Upload all 10/30 scans together or load sample prints.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519]">
                <Upload className="h-3.5 w-3.5" />
                Upload All Scans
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
            </div>
          )}

          {/* Single Vector Center -> Farthest Delta Counting Line & Ridge Ticks */}
          {!isArch && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <line
                x1={core.x}
                y1={core.y}
                x2={farthestDelta.x}
                y2={farthestDelta.y}
                stroke="#C9A227"
                strokeWidth="0.9"
              />
              {analysis.tickPositions.map((tk, idx) => (
                <g key={`t1-${idx}`}>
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
            </svg>
          )}

          {/* Draggable Center of Finger (Core ●) */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.stopPropagation();
              setDraggingTarget('core');
              setPlacingTarget('core');
            }}
            style={{ left: `${core.x}%`, top: `${core.y}%` }}
            className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#6B1E24] text-[9px] font-bold text-white shadow-md cursor-grab active:cursor-grabbing"
            title="Drag Center of Finger (●)"
          >
            C
          </button>

          {/* Draggable Single Farthest Delta (▲) */}
          {!isArch && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.stopPropagation();
                setDraggingTarget('delta');
                setPlacingTarget('delta');
              }}
              style={{ left: `${farthestDelta.x}%`, top: `${farthestDelta.y}%` }}
              className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border-2 border-white bg-[#C9A227] shadow-md cursor-grab active:cursor-grabbing"
              title="Drag Single Farthest Delta (▲)"
            >
              <span className="-rotate-45 text-[9px] font-bold text-[#1A1A1A]">Δ</span>
            </button>
          )}
        </div>

        {/* Minimal Bottom Readout */}
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-md bg-black/75 px-2.5 py-1 font-mono-num text-[11px] text-white tabular-nums">
          <span>
            {isWhorl ? 'Farthest Delta Only' : 'Center → Delta'}
          </span>
          <span className="font-semibold text-[#F6ECC9]">
            {isArch ? 'Arch (0)' : `${analysis.ridgeCount} lines`}
          </span>
        </div>
      </div>

      {/* Compact Zoom & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6E655C]">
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

        <div className="flex items-center gap-1.5">
          {!isArch && analysis.waveform.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSignal((s) => !s)}
              className="rounded border border-[#E7DFCF] px-2 py-1 text-[11.5px] text-[#6E655C] hover:text-[#1A1A1A]"
            >
              {showSignal ? 'Hide Waveform' : 'Waveform'}
            </button>
          )}
          <button
            type="button"
            onClick={() => recomputeRidges(core, farthestDelta, true)}
            className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
          >
            <RefreshCw className="h-3 w-3" />
            Recount
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              applyMarkerMove('core', { x: 50, y: 47 });
            }}
            className="rounded border border-[#E7DFCF] p-1 text-[#6E655C] hover:text-[#1A1A1A]"
            title="Reset zoom & center"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Optional Expandable 1D Ridge Profile */}
      {showSignal && analysis.waveform.length > 0 && !isArch && (
        <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px] text-[#6E655C]">
            <span>Ridge Signal (Center → Farthest Delta)</span>
            <span className="font-mono-num font-semibold text-[#6B1E24] tabular-nums">
              {analysis.ridgeCount} lines
              {analysis.avgRidgeSpacingPx ? ` · ${analysis.avgRidgeSpacingPx} px/line` : ''}
            </span>
          </div>
          <svg viewBox="0 0 140 28" preserveAspectRatio="none" className="h-7 w-full">
            <polyline
              fill="none"
              stroke="#6B1E24"
              strokeWidth="1.2"
              points={analysis.waveform
                .map((v, i) => {
                  const maxV = Math.max(...analysis.waveform, 1);
                  const minV = Math.min(...analysis.waveform);
                  const norm = maxV > minV ? (v - minV) / (maxV - minV) : 0.5;
                  return `${i},${(25 - norm * 22).toFixed(1)}`;
                })
                .join(' ')}
            />
          </svg>
        </div>
      )}
    </div>
  );
};
