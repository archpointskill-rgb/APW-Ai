import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Layers, RefreshCw, RotateCcw, Sparkles, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import type { FingerAngle, FingerCode, FingerInput } from '../types/ekasa.ts';
import { PATTERN_CATALOG } from '../lib/patternData.ts';

interface RidgeCounterViewerProps {
  fingerCode: FingerCode;
  fingerLabel: string;
  finger: FingerInput;
  useEnhanced: boolean;
  onToggleEnhanced: () => void;
  onUpdateFinger: (patch: Partial<FingerInput>) => void;
  onUploadImage: (file: File) => void;
}

type PlacementTarget = 'core' | 'delta1' | 'delta2';

interface RidgeAnalysisResult {
  ridgeCount: number;
  tickPositions: Array<{ x: number; y: number; x1: number; y1: number; x2: number; y2: number }>;
  waveform: number[];
}

/**
 * Samples pixel luminance along the straight segment from Center of Finger (Core)
 * to Delta (Triradius), smooths the 1D signal, and counts friction-ridge peaks
 * (dark ridges) excluding the core & delta endpoints.
 */
function detectRidgeCrossingsOnImage(
  imgEl: HTMLImageElement | null,
  core: { x: number; y: number },
  delta: { x: number; y: number },
  isArch: boolean
): RidgeAnalysisResult {
  if (isArch) {
    return { ridgeCount: 0, tickPositions: [], waveform: [] };
  }

  const dx = delta.x - core.x;
  const dy = delta.y - core.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) {
    return { ridgeCount: 0, tickPositions: [], waveform: [] };
  }

  const nx = (-dy / len) * 2.4;
  const ny = (dx / len) * 2.4;

  // If no image is loaded yet, fall back to geometric estimation
  if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
    const est = Math.max(1, Math.min(30, Math.round(len * 0.4)));
    const ticks = Array.from({ length: est }).map((_, i) => {
      const t = (i + 1) / (est + 1);
      const px = core.x + dx * t;
      const py = core.y + dy * t;
      return { x: px, y: py, x1: px - nx, y1: py - ny, x2: px + nx, y2: py + ny };
    });
    return { ridgeCount: est, tickPositions: ticks, waveform: [] };
  }

  const canvas = document.createElement('canvas');
  const w = imgEl.naturalWidth;
  const h = imgEl.naturalHeight;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ridgeCount: Math.round(len * 0.4), tickPositions: [], waveform: [] };
  }
  ctx.drawImage(imgEl, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h).data;

  // Detect optical black-background scans (white ridges on black) vs paper ink scans (dark ridges on white)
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
  const isOpticalDarkBg = borderLumSum / cornerCoords.length < 85;

  // Sample 140 points along the interior 8%..92% of the Core->Delta segment (excluding core & delta)
  const samplesCount = 140;
  const rawDarkness: number[] = [];
  for (let i = 0; i < samplesCount; i++) {
    const t = 0.08 + (i / (samplesCount - 1)) * 0.84;
    const pxPct = core.x + dx * t;
    const pyPct = core.y + dy * t;

    // Average a 3-pixel perpendicular micro-band to suppress isolated pore noise
    let lumSum = 0;
    let lumHits = 0;
    for (let perp = -1; perp <= 1; perp++) {
      const sx = Math.max(0, Math.min(w - 1, Math.round(((pxPct + (nx * perp) / 3) / 100) * w)));
      const sy = Math.max(0, Math.min(h - 1, Math.round(((pyPct + (ny * perp) / 3) / 100) * h)));
      const idx = (sy * w + sx) * 4;
      const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
      lumSum += lum;
      lumHits += 1;
    }
    const avgLum = lumSum / lumHits;
    // On optical scanner prints (like L1ThumbC), friction ridges are bright white; on ink scans, dark.
    rawDarkness.push(isOpticalDarkBg ? avgLum : 255 - avgLum);
  }

  // Smooth with 3-tap box filter
  const smoothed = rawDarkness.map((_, i) => {
    const a = rawDarkness[Math.max(0, i - 1)];
    const b = rawDarkness[i];
    const c = rawDarkness[Math.min(samplesCount - 1, i + 1)];
    return (a + 2 * b + c) / 4;
  });

  const minD = Math.min(...smoothed);
  const maxD = Math.max(...smoothed);
  const dynamicSpan = maxD - minD;

  // If image segment is flat/blank, fall back gracefully to geometric spacing
  if (dynamicSpan < 14) {
    const est = Math.max(1, Math.min(30, Math.round(len * 0.4)));
    const ticks = Array.from({ length: est }).map((_, i) => {
      const t = (i + 1) / (est + 1);
      const px = core.x + dx * t;
      const py = core.y + dy * t;
      return { x: px, y: py, x1: px - nx, y1: py - ny, x2: px + nx, y2: py + ny };
    });
    return { ridgeCount: est, tickPositions: ticks, waveform: smoothed };
  }

  const threshold = minD + dynamicSpan * 0.42;
  const peakIndices: number[] = [];
  let lastPeak = -5;
  for (let i = 1; i < smoothed.length - 1; i++) {
    if (
      smoothed[i] >= threshold &&
      smoothed[i] >= smoothed[i - 1] &&
      smoothed[i] >= smoothed[i + 1] &&
      i - lastPeak >= 3
    ) {
      peakIndices.push(i);
      lastPeak = i;
    }
  }

  const ticks = peakIndices.map((idx) => {
    const t = 0.08 + (idx / (samplesCount - 1)) * 0.84;
    const px = core.x + dx * t;
    const py = core.y + dy * t;
    return { x: px, y: py, x1: px - nx, y1: py - ny, x2: px + nx, y2: py + ny };
  });

  return {
    ridgeCount: peakIndices.length,
    tickPositions: ticks,
    waveform: smoothed,
  };
}

export const RidgeCounterViewer: React.FC<RidgeCounterViewerProps> = ({
  fingerCode,
  fingerLabel,
  finger,
  useEnhanced,
  onToggleEnhanced,
  onUpdateFinger,
  onUploadImage,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const [invertPrint, setInvertPrint] = useState(false);
  const [showAll3Angles, setShowAll3Angles] = useState(false);
  const [placingTarget, setPlacingTarget] = useState<PlacementTarget>('core');
  const [draggingTarget, setDraggingTarget] = useState<PlacementTarget | null>(null);
  const [whorlRule, setWhorlRule] = useState<'higher' | 'delta1' | 'delta2'>('higher');
  const [activeTicks, setActiveTicks] = useState<RidgeAnalysisResult['tickPositions']>([]);
  const [secondaryTicks, setSecondaryTicks] = useState<RidgeAnalysisResult['tickPositions']>([]);
  const [rc1, setRc1] = useState<number>(finger.rc || 0);
  const [rc2, setRc2] = useState<number>(0);
  const [waveform, setWaveform] = useState<number[]>([]);

  const angleKeys = (['C', 'L', 'R'] as FingerAngle[]).filter((a) => Boolean(finger.angles?.[a]));
  const hasMultipleAngles = angleKeys.length > 1;

  const patternMeta = PATTERN_CATALOG[finger.pattern] || PATTERN_CATALOG.L;
  const isWhorl = patternMeta.family === 'Whorl';
  const isArch = finger.pattern === 'X1' || finger.pattern === 'X2';

  const core = finger.coreXY || { x: 50, y: 47 };
  const delta1 = finger.deltaXY || { x: 24, y: 72 };
  const delta2 = finger.delta2XY || null;

  const recomputeRidges = useCallback(
    (
      nextCore: { x: number; y: number },
      nextDelta1: { x: number; y: number },
      nextDelta2: { x: number; y: number } | null,
      updateRcState: boolean
    ) => {
      const res1 = detectRidgeCrossingsOnImage(imgRef.current, nextCore, nextDelta1, isArch);
      setActiveTicks(res1.tickPositions);
      setRc1(res1.ridgeCount);
      setWaveform(res1.waveform);

      if (isWhorl && nextDelta2) {
        const res2 = detectRidgeCrossingsOnImage(imgRef.current, nextCore, nextDelta2, isArch);
        setSecondaryTicks(res2.tickPositions);
        setRc2(res2.ridgeCount);
        const chosen =
          whorlRule === 'delta1'
            ? res1.ridgeCount
            : whorlRule === 'delta2'
            ? res2.ridgeCount
            : Math.max(res1.ridgeCount, res2.ridgeCount);
        if (updateRcState) {
          onUpdateFinger({ rc: chosen });
        }
      } else {
        setSecondaryTicks([]);
        setRc2(0);
        if (updateRcState) {
          onUpdateFinger({ rc: res1.ridgeCount });
        }
      }
    },
    [isArch, isWhorl, onUpdateFinger, whorlRule]
  );

  useEffect(() => {
    recomputeRidges(core, delta1, delta2, false);
  }, [fingerCode, finger.imageDataUrl, useEnhanced, finger.pattern]);

  const toPercentCoords = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.max(0, Math.min(100, Math.round(((ev.clientX - rect.left) / rect.width) * 1000) / 10));
    const y = Math.max(0, Math.min(100, Math.round(((ev.clientY - rect.top) / rect.height) * 1000) / 10));
    return { x, y };
  };

  const applyMarkerMove = (target: PlacementTarget, pt: { x: number; y: number }) => {
    const nextCore = target === 'core' ? pt : core;
    const nextDelta1 = target === 'delta1' ? pt : delta1;
    const nextDelta2 = target === 'delta2' ? pt : delta2;
    onUpdateFinger({
      coreXY: nextCore,
      deltaXY: nextDelta1,
      delta2XY: nextDelta2,
    });
    recomputeRidges(nextCore, nextDelta1, nextDelta2, true);
  };

  const displayedSrc = useEnhanced
    ? finger.enhancedImageDataUrl || finger.imageDataUrl
    : finger.imageDataUrl;

  return (
    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
            {fingerLabel}
          </h3>
          <p className="text-[12px] text-[#6E655C]">
            RidgeCounter · Mark Center of Finger (●) &amp; Delta (▲)
            {finger.activeAngle ? ` · Showing ${finger.activeAngle === 'C' ? 'Center (C)' : finger.activeAngle === 'L' ? 'Left (L)' : 'Right (R)'}` : ''}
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
              {showAll3Angles ? 'Show Center Only' : `All ${angleKeys.length} Types (C/L/R)`}
            </button>
          )}
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-[#FAF6EF] px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap">
            <Upload className="h-3.5 w-3.5 text-[#6B1E24]" />
            Upload Scan
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadImage(file);
              }}
            />
          </label>
        </div>
      </div>

      {/* Expandable 3-Angle Comparison Strip (Center C / Left L / Right R) — hidden unless toggled */}
      {hasMultipleAngles && showAll3Angles && (
        <div className="mb-3 grid grid-cols-3 gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2">
          {(['C', 'L', 'R'] as FingerAngle[]).map((ang) => {
            const scan = finger.angles?.[ang];
            const isSelected = (finger.activeAngle || 'C') === ang;
            const isBest = finger.bestAngle === ang;
            const angleLabel = ang === 'C' ? 'Center (C)' : ang === 'L' ? 'Left (L)' : 'Right (R)';
            if (!scan) {
              return (
                <div
                  key={ang}
                  className="flex flex-col items-center justify-center rounded border border-dashed border-[#E7DFCF] bg-white/60 p-2 text-center text-[11px] text-[#8A7F72]"
                >
                  <span>{angleLabel}</span>
                  <span>Not uploaded</span>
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
                    ? 'border-[#6B1E24] bg-white shadow-sm'
                    : 'border-[#E7DFCF] bg-white/70 hover:border-[#8A7F72]'
                }`}
              >
                <img
                  src={useEnhanced ? scan.enhancedImageDataUrl || scan.imageDataUrl : scan.imageDataUrl}
                  alt={`${fingerCode} ${angleLabel}`}
                  referrerPolicy="no-referrer"
                  className="h-16 w-full rounded object-contain bg-[#0F0F12]"
                />
                <span className="mt-1 text-[11px] font-semibold text-[#1A1A1A]">
                  {angleLabel}
                  {isBest ? ' ★' : ''}
                </span>
                {scan.quality && (
                  <span className="font-mono-num text-[10px] text-[#6E655C]">
                    Clarity {scan.quality.score}%
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Point Placement Toolbar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setPlacingTarget('core')}
            className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
              placingTarget === 'core'
                ? 'bg-[#6B1E24] text-white'
                : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
            }`}
          >
            ● Center of Finger
          </button>
          <button
            type="button"
            onClick={() => setPlacingTarget('delta1')}
            className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
              placingTarget === 'delta1'
                ? 'bg-[#C9A227] text-[#1A1A1A]'
                : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
            }`}
          >
            ▲ Delta {isWhorl ? '1' : ''}
          </button>
          {isWhorl && (
            <button
              type="button"
              onClick={() => setPlacingTarget('delta2')}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                placingTarget === 'delta2'
                  ? 'bg-[#2E7D4F] text-white'
                  : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
              }`}
            >
              ▲ Delta 2
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleEnhanced}
            className={`rounded-md px-2 py-1 text-[11.5px] font-medium ${
              useEnhanced
                ? 'bg-[#4F1519] text-[#C9A227]'
                : 'border border-[#E7DFCF] text-[#1A1A1A]'
            }`}
          >
            <Sparkles className="mr-1 inline h-3 w-3" />
            {useEnhanced ? 'Enhanced (E)' : 'Enhance (E)'}
          </button>
          <button
            type="button"
            onClick={() => setInvertPrint((v) => !v)}
            className={`rounded-md px-2 py-1 text-[11.5px] font-medium ${
              invertPrint ? 'bg-[#1A1A1A] text-white' : 'border border-[#E7DFCF] text-[#6E655C]'
            }`}
            title="Invert dark/light ridges for optical glass scans"
          >
            Invert
          </button>
        </div>
      </div>

      {/* Main Interactive Scan Canvas */}
      <div
        ref={boxRef}
        onClick={(e) => {
          if (draggingTarget) return;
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
        className="relative mx-auto aspect-[7/8] w-full max-w-[330px] cursor-crosshair overflow-hidden rounded-xl border border-[#8A7F72]/60 bg-[#FAF6EF] select-none"
      >
        {displayedSrc ? (
          <img
            ref={imgRef}
            src={displayedSrc}
            alt={`${fingerCode} biometric scan`}
            referrerPolicy="no-referrer"
            onLoad={() => recomputeRidges(core, delta1, delta2, false)}
            style={{
              transform: `scale(${zoom})`,
              filter: invertPrint ? 'invert(1)' : undefined,
            }}
            className="h-full w-full object-contain transition-transform duration-150"
            draggable={false}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[13px] text-[#6E655C]">
            <Crosshair className="mb-2 h-7 w-7 text-[#8A7F72]" />
            <p className="font-medium text-[#1A1A1A]">No scan loaded for {fingerCode}</p>
            <p className="mt-1 text-[12px]">
              Upload a fingerprint scan above or click &ldquo;Load Sample Scan Set (10)&rdquo; to test the live Ridge Counter.
            </p>
          </div>
        )}

        {/* Vector Core-to-Delta Counting Lines & Exact Ridge Intersection Ticks */}
        {!isArch && (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Primary Center -> Delta 1 Line */}
            <line
              x1={core.x}
              y1={core.y}
              x2={delta1.x}
              y2={delta1.y}
              stroke="#C9A227"
              strokeWidth="0.9"
            />
            {activeTicks.map((tk, idx) => (
              <g key={`t1-${idx}`}>
                <line
                  x1={tk.x1}
                  y1={tk.y1}
                  x2={tk.x2}
                  y2={tk.y2}
                  stroke="#6B1E24"
                  strokeWidth="0.7"
                />
                <circle cx={tk.x} cy={tk.y} r="0.85" fill="#B42318" />
              </g>
            ))}

            {/* Secondary Center -> Delta 2 Line (Whorls) */}
            {isWhorl && delta2 && (
              <>
                <line
                  x1={core.x}
                  y1={core.y}
                  x2={delta2.x}
                  y2={delta2.y}
                  stroke="#2E7D4F"
                  strokeWidth="0.85"
                  strokeDasharray="1.8 1.2"
                />
                {secondaryTicks.map((tk, idx) => (
                  <circle key={`t2-${idx}`} cx={tk.x} cy={tk.y} r="0.8" fill="#2E7D4F" />
                ))}
              </>
            )}
          </svg>
        )}

        {/* Draggable Center of Finger (Core ●) */}
        <button
          type="button"
          onMouseDown={(e) => {
            e.stopPropagation();
            setDraggingTarget('core');
          }}
          style={{ left: `${core.x}%`, top: `${core.y}%` }}
          className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#6B1E24] text-[9px] font-bold text-white shadow-md cursor-grab active:cursor-grabbing"
          title="Drag Center of Finger (Core ●)"
        >
          C
        </button>

        {/* Draggable Delta 1 (▲) */}
        {!isArch && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.stopPropagation();
              setDraggingTarget('delta1');
            }}
            style={{ left: `${delta1.x}%`, top: `${delta1.y}%` }}
            className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border-2 border-white bg-[#C9A227] shadow-md cursor-grab active:cursor-grabbing"
            title="Drag Delta 1 (▲)"
          >
            <span className="-rotate-45 text-[9px] font-bold text-[#1A1A1A]">Δ</span>
          </button>
        )}

        {/* Draggable Delta 2 (▲2 for Whorls) */}
        {isWhorl && delta2 && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.stopPropagation();
              setDraggingTarget('delta2');
            }}
            style={{ left: `${delta2.x}%`, top: `${delta2.y}%` }}
            className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center border-2 border-white bg-[#2E7D4F] shadow-md cursor-grab active:cursor-grabbing"
            title="Drag Delta 2 (▲2)"
          >
            <span className="-rotate-45 text-[9px] font-bold text-white">2</span>
          </button>
        )}

        {/* Live HUD readout inside bottom of viewer */}
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-md bg-black/75 px-2.5 py-1 text-[11px] font-mono-num text-white">
          <span>
            Center ({Math.round(core.x)},{Math.round(core.y)}) · Δ1 ({Math.round(delta1.x)},
            {Math.round(delta1.y)})
          </span>
          <span className="font-semibold text-[#F6ECC9]">
            {isArch ? 'Arch (RC 0)' : `Detected: ${rc1}${isWhorl && delta2 ? ` / Δ2:${rc2}` : ''}`}
          </span>
        </div>
      </div>

      {/* Zoom, Recount & 1D Ridge Profile Strip */}
      <div className="mt-3 space-y-2.5">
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
            <span className="font-mono-num">{zoom.toFixed(1)}×</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => recomputeRidges(core, delta1, delta2, true)}
              className="inline-flex items-center gap-1 rounded border border-[#6B1E24]/40 bg-[#F3E6E4] px-2.5 py-1 text-[11.5px] font-semibold text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white"
            >
              <RefreshCw className="h-3 w-3" />
              Recount Ridges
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

        {/* Whorl 2-Delta Policy Selector */}
        {isWhorl && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[12px]">
            <span className="font-medium text-[#1A1A1A]">
              {delta2 ? `Whorl Dual-Delta: Δ1=${rc1} · Δ2=${rc2}` : 'Optional: Click "▲ Delta 2" to measure both whorl sides'}
            </span>
            {delta2 && (
              <div className="flex items-center gap-1">
                {(['higher', 'delta1', 'delta2'] as const).map((rule) => (
                  <button
                    key={rule}
                    type="button"
                    onClick={() => {
                      setWhorlRule(rule);
                      const chosen = rule === 'delta1' ? rc1 : rule === 'delta2' ? rc2 : Math.max(rc1, rc2);
                      onUpdateFinger({ rc: chosen });
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      whorlRule === rule ? 'bg-[#6B1E24] text-white' : 'bg-white text-[#6E655C]'
                    }`}
                  >
                    {rule === 'higher' ? 'Max' : rule === 'delta1' ? 'Δ1' : 'Δ2'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 1D Ridge Cross-Section Waveform */}
        {waveform.length > 0 && !isArch && (
          <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[#6E655C]">
              <span>Ridge Crossing Profile (Center → Delta)</span>
              <span className="font-mono-num font-semibold text-[#6B1E24]">
                {activeTicks.length} ridge peaks
              </span>
            </div>
            <svg viewBox="0 0 140 28" preserveAspectRatio="none" className="h-7 w-full">
              <polyline
                fill="none"
                stroke="#6B1E24"
                strokeWidth="1.2"
                points={waveform
                  .map((v, i) => {
                    const maxV = Math.max(...waveform, 1);
                    const minV = Math.min(...waveform);
                    const norm = maxV > minV ? (v - minV) / (maxV - minV) : 0.5;
                    return `${i},${(25 - norm * 22).toFixed(1)}`;
                  })
                  .join(' ')}
              />
            </svg>
          </div>
        )}

        {finger.quality && (
          <p
            className={`text-[12px] font-medium ${
              finger.quality.contrastOk && finger.quality.resolutionOk
                ? 'text-[#2E7D4F]'
                : 'text-[#B7791F]'
            }`}
          >
            Scan Quality {finger.quality.score}% · {finger.quality.note}
          </p>
        )}
      </div>
    </div>
  );
};
