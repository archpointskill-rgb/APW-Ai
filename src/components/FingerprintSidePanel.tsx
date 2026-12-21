import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  FolderOpen,
  Images,
  Layers,
  PanelLeftClose,
  RotateCw,
  Target,
  Upload,
  Wand2,
} from 'lucide-react';
import type { AtdInput, FingerCode, FingerInput, PatternCode } from '../types/ekasa.ts';
import { PATTERN_CATALOG, PATTERN_CODES } from '../lib/patternData.ts';
import { extractFilesFromDataTransfer } from '../lib/fingerprintBatchParser.ts';
import { SkeletonBlock } from './LoadingSkeletons.tsx';

export interface FingerListItem {
  code: FingerCode;
  label: string;
  shortName: string;
}

interface FingerprintSidePanelProps {
  fingerList: FingerListItem[];
  leftHandOrder: FingerCode[];
  rightHandOrder: FingerCode[];
  fingers: Record<FingerCode, FingerInput>;
  activeFingerIdx: number;
  onSelectFingerIdx: (idx: number) => void;
  onUpdateFinger: (code: FingerCode, patch: Partial<FingerInput>) => void;
  flaggedReview: Record<FingerCode, boolean>;
  onToggleFlag: (code: FingerCode) => void;
  uploadedScanCount: number;
  batchBusy: boolean;
  scanViewMode: 'center' | 'best';
  onSwitchScanViewMode: (mode: 'center' | 'best') => void;
  onBatchUploadFiles: (files: FileList | File[] | null) => void;
  onLoadSampleSet: () => void;
  show10FingerTracker: boolean;
  onToggle10FingerTracker: () => void;
  aiBusy: boolean;
  aiProgress: string | null;
  onAnalyzeSingleFinger: (code: FingerCode) => void;
  onAnalyzeAllFingers: () => void;
  hasAnyAiResults: boolean;
  showAutoDetectPanel: boolean;
  onToggleAutoDetectPanel: () => void;
  cqAqMode: 'calculation' | 'values_tab';
  onChangeCqAqMode: (mode: 'calculation' | 'values_tab') => void;
  atd: AtdInput;
  onChangeAtd: React.Dispatch<React.SetStateAction<AtdInput>>;
  atdActiveHand: 'left' | 'right';
  atdNextPt: 'a' | 't' | 'd';
  onSelectAtdHand: (hand: 'left' | 'right') => void;
  onAtdCanvasClick: (ev: React.MouseEvent<HTMLDivElement>) => void;
  onOpenAssistance: () => void;
  onOpenPatternGallery: () => void;
  onCollapsePanel: () => void;
}

export const FingerprintSidePanel: React.FC<FingerprintSidePanelProps> = ({
  fingerList,
  leftHandOrder,
  rightHandOrder,
  fingers,
  activeFingerIdx,
  onSelectFingerIdx,
  onUpdateFinger,
  flaggedReview,
  onToggleFlag,
  uploadedScanCount,
  batchBusy,
  scanViewMode,
  onSwitchScanViewMode,
  onBatchUploadFiles,
  onLoadSampleSet,
  show10FingerTracker,
  onToggle10FingerTracker,
  aiBusy,
  aiProgress,
  onAnalyzeSingleFinger,
  onAnalyzeAllFingers,
  hasAnyAiResults,
  showAutoDetectPanel,
  onToggleAutoDetectPanel,
  cqAqMode,
  onChangeCqAqMode,
  atd,
  onChangeAtd,
  atdActiveHand,
  atdNextPt,
  onSelectAtdHand,
  onAtdCanvasClick,
  onOpenAssistance,
  onOpenPatternGallery,
  onCollapsePanel,
}) => {
  const [dragOver, setDragOver] = useState(false);
  const [atdPadOpen, setAtdPadOpen] = useState(false);

  const activeFingerMeta = fingerList[activeFingerIdx];
  const activeFingerCode = activeFingerMeta.code;
  const activeFinger = fingers[activeFingerCode];
  const lowConfidence = (activeFinger?.aiConfidence ?? 1) < 0.7;

  const renderFingerButton = (code: FingerCode) => {
    const idx = fingerList.findIndex((f) => f.code === code);
    const f = fingers[code];
    const active = idx === activeFingerIdx;
    const needsCheck =
      flaggedReview[code] || (typeof f.aiConfidence === 'number' && f.aiConfidence < 0.7);

    return (
      <button
        key={code}
        type="button"
        onClick={() => onSelectFingerIdx(idx)}
        className={`flex flex-col items-center rounded-lg border p-1.5 text-center transition ${
          active
            ? 'border-[#6B1E24] bg-[#F3E6E4]'
            : f.operatorConfirmed
            ? 'border-[#2E7D4F]/50 bg-white hover:bg-[#FAF6EF]'
            : needsCheck
            ? 'border-[#B7791F] bg-[#F6ECC9]/40'
            : 'border-[#E7DFCF] bg-white hover:border-[#8A7F72]'
        }`}
      >
        <div className="flex w-full items-center justify-between text-[10px]">
          <span className="font-mono-num font-bold text-[#6B1E24]">{code}</span>
          {f.operatorConfirmed ? (
            <Check className="h-2.5 w-2.5 text-[#2E7D4F]" />
          ) : needsCheck ? (
            <AlertTriangle className="h-2.5 w-2.5 text-[#B7791F]" />
          ) : null}
        </div>
        <div className="mt-1 h-8 w-full overflow-hidden rounded bg-[#0F0F12]">
          {f.imageDataUrl ? (
            <img
              src={f.imageDataUrl}
              alt={code}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#FAF6EF] font-mono-num text-[9.5px] text-[#8A7F72]">
              —
            </div>
          )}
        </div>
        <span className="mt-1 font-mono-num text-[10px] font-medium text-[#1A1A1A] tabular-nums">
          {f.pattern}·{f.rc}
        </span>
      </button>
    );
  };

  return (
    <aside className="rounded-xl border border-[#E7DFCF] bg-white divide-y divide-[#E7DFCF]">
      {/* Side-Panel Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <h2 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
            Fingerprint Controls
          </h2>
          <p className="font-mono-num text-[11.5px] text-[#6E655C] tabular-nums">
            {uploadedScanCount}/10 scans loaded
          </p>
        </div>
        <button
          type="button"
          onClick={onCollapsePanel}
          className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] px-2 py-1 text-[11.5px] text-[#6E655C] hover:border-[#6B1E24] hover:text-[#6B1E24]"
          title="Collapse fingerprint controls side-panel"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
          Hide
        </button>
      </div>

      {/* 1. Batch Upload & Scan View Settings */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={async (e) => {
          e.preventDefault();
          setDragOver(false);
          const dropped = await extractFilesFromDataTransfer(e.dataTransfer);
          onBatchUploadFiles(dropped);
        }}
        className={`p-4 space-y-2.5 transition ${dragOver ? 'bg-[#F3E6E4]/65' : ''}`}
      >
        <div className="rounded-lg border border-dashed border-[#C8BFA8] bg-[#FAF6EF] p-2.5 text-center">
          <p className="text-[12px] font-medium text-[#1A1A1A]">
            Drop 10 / 30 scans or folder here
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#6B1E24] px-2.5 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap">
              <Upload className="h-3 w-3" />
              {batchBusy ? 'Reading…' : 'Upload Scans'}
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
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap">
              <FolderOpen className="h-3 w-3 text-[#6B1E24]" />
              Folder
              <input
                type="file"
                multiple
                {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                className="hidden"
                onChange={(e) => {
                  onBatchUploadFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              onClick={onLoadSampleSet}
              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#6E655C] hover:text-[#1A1A1A] whitespace-nowrap"
            >
              <RotateCw className="h-3 w-3" />
              Samples
            </button>
          </div>
        </div>

        {/* Angle Mode + Formula Selector */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-md border border-[#E7DFCF] bg-[#FAF6EF] p-0.5 text-[11.5px]">
            <button
              type="button"
              onClick={() => onSwitchScanViewMode('center')}
              className={`rounded px-2 py-1 font-medium whitespace-nowrap ${
                scanViewMode === 'center' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
              }`}
            >
              Center (C)
            </button>
            <button
              type="button"
              onClick={() => onSwitchScanViewMode('best')}
              className={`rounded px-2 py-1 font-medium whitespace-nowrap ${
                scanViewMode === 'best' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
              }`}
            >
              Best Clarity
            </button>
          </div>

          <select
            value={cqAqMode}
            onChange={(e) => onChangeCqAqMode(e.target.value as 'calculation' | 'values_tab')}
            aria-label="CQ/AQ Formula Mode"
            className="rounded-md border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] text-[#6E655C]"
          >
            <option value="calculation">Formula: Calc</option>
            <option value="values_tab">Formula: L3/R5</option>
          </select>
        </div>

        {/* Batch AI + Quick Tools */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={aiBusy}
            onClick={onAnalyzeAllFingers}
            className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C9A227] px-3 py-1.5 text-[12px] font-semibold text-[#1A1A1A] hover:bg-[#b8911e] disabled:opacity-50 whitespace-nowrap"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {aiProgress || (aiBusy ? 'Auto-Detecting…' : 'Auto-Detect All 10 (AI)')}
          </button>

          <button
            type="button"
            onClick={onToggle10FingerTracker}
            className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-[11.5px] font-medium whitespace-nowrap ${
              show10FingerTracker
                ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
            }`}
          >
            <Layers className="h-3 w-3" />
            10-Finger Sheet
          </button>

          <button
            type="button"
            onClick={onOpenAssistance}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-1.5 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
          >
            <Target className="h-3 w-3 text-[#6B1E24]" />
            Zoom &amp; Guide
          </button>

          <button
            type="button"
            onClick={onOpenPatternGallery}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2 py-1.5 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24] whitespace-nowrap"
          >
            <Images className="h-3 w-3" />
            Pattern Gallery
          </button>

          {hasAnyAiResults && (
            <button
              type="button"
              onClick={onToggleAutoDetectPanel}
              className={`rounded-md border px-2 py-1.5 text-[11.5px] font-medium whitespace-nowrap ${
                showAutoDetectPanel
                  ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                  : 'border-[#E7DFCF] bg-white text-[#6B1E24] hover:border-[#6B1E24]'
              }`}
            >
              {showAutoDetectPanel ? 'Hide AI Matrix' : 'AI Review Matrix'}
            </button>
          )}
        </div>
      </div>

      {/* 2. 10-Finger Navigator */}
      <div className="p-4 space-y-2.5">
        <div>
          <p className="mb-1 text-[11px] font-medium text-[#6E655C]">Left Hand (L5 → L1)</p>
          <div className="grid grid-cols-5 gap-1">
            {leftHandOrder.map((code) => renderFingerButton(code))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-medium text-[#6E655C]">Right Hand (R1 → R5)</p>
          <div className="grid grid-cols-5 gap-1">
            {rightHandOrder.map((code) => renderFingerButton(code))}
          </div>
        </div>
      </div>

      {/* 3. Active Finger Editor */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-[#6E655C]">Editing Active Finger</p>
            <h3 className="font-display text-[15.5px] font-semibold text-[#1A1A1A]">
              {activeFingerMeta.shortName}
            </h3>
          </div>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => onAnalyzeSingleFinger(activeFingerCode)}
            className="inline-flex items-center gap-1 rounded-md bg-[#F3E6E4] px-2.5 py-1 text-[11.5px] font-semibold text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white whitespace-nowrap"
          >
            <Wand2 className="h-3 w-3" />
            AI {activeFingerCode}
          </button>
        </div>

        {lowConfidence && (
          <div className="flex items-center gap-1.5 rounded-lg border border-[#B7791F]/40 bg-[#F6ECC9]/50 px-2.5 py-1.5 text-[11.5px] text-[#4F1519]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#B7791F]" />
            <span>
              Low AI confidence ({Math.round((activeFinger.aiConfidence || 0) * 100)}%) — verify pattern
            </span>
          </div>
        )}

        {aiBusy ? (
          <SkeletonBlock className="h-12 w-full rounded-lg" />
        ) : (
          activeFinger.aiTop3 &&
          activeFinger.aiTop3.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5">
              {activeFinger.aiTop3.slice(0, 3).map((cand, idx) => (
                <button
                  key={`${cand.code}-${idx}`}
                  type="button"
                  onClick={() => onUpdateFinger(activeFingerCode, { pattern: cand.code })}
                  className={`rounded-md border px-2 py-1 text-left transition ${
                    activeFinger.pattern === cand.code
                      ? 'border-[#6B1E24] bg-[#F3E6E4]'
                      : 'border-[#E7DFCF] bg-[#FAF6EF] hover:border-[#8A7F72]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono-num text-[11px] font-bold">
                    <span className="text-[#6B1E24]">{cand.code}</span>
                    <span>{Math.round(cand.confidence * 100)}%</span>
                  </div>
                </button>
              ))}
            </div>
          )
        )}

        <div>
          <label className="mb-1 block text-[11.5px] font-medium text-[#6E655C]">
            Pattern Type (20 Codes)
          </label>
          <select
            value={activeFinger.pattern}
            onChange={(e) => {
              const nextPat = e.target.value as PatternCode;
              onUpdateFinger(activeFingerCode, {
                pattern: nextPat,
                rc: nextPat === 'X1' || nextPat === 'X2' ? 0 : activeFinger.rc,
              });
            }}
            className="h-9 w-full rounded-lg border border-[#E7DFCF] bg-white px-2.5 text-[12.5px] font-medium text-[#1A1A1A]"
          >
            {PATTERN_CODES.map((code) => (
              <option key={code} value={code}>
                {code} — {PATTERN_CATALOG[code].name} (×{PATTERN_CATALOG[code].multiplier})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[#6E655C]">Ridge Count</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateFinger(activeFingerCode, { rc: Math.max(0, activeFinger.rc - 1) })
              }
              className="h-8 w-8 rounded-md border border-[#E7DFCF] text-[15px] font-semibold hover:bg-[#FAF6EF]"
            >
              −
            </button>
            <input
              type="number"
              min={0}
              max={40}
              value={activeFinger.rc}
              onChange={(e) =>
                onUpdateFinger(activeFingerCode, { rc: Math.max(0, Number(e.target.value) || 0) })
              }
              className="h-8 w-14 rounded-md border border-[#E7DFCF] text-center font-mono-num text-[14px] font-semibold"
            />
            <button
              type="button"
              onClick={() => onUpdateFinger(activeFingerCode, { rc: activeFinger.rc + 1 })}
              className="h-8 w-8 rounded-md border border-[#E7DFCF] text-[15px] font-semibold hover:bg-[#FAF6EF]"
            >
              +
            </button>
          </div>
        </div>

        <input
          type="text"
          value={activeFinger.aiRuleHint || ''}
          onChange={(e) => onUpdateFinger(activeFingerCode, { aiRuleHint: e.target.value })}
          placeholder="Optional note (spiral core, ulnar slant)…"
          className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[12px]"
        />

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectFingerIdx(Math.max(0, activeFingerIdx - 1))}
            disabled={activeFingerIdx === 0}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7DFCF] hover:bg-[#FAF6EF] disabled:opacity-40"
            aria-label="Previous finger"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateFinger(activeFingerCode, { operatorConfirmed: true });
              onSelectFingerIdx(Math.min(9, activeFingerIdx + 1));
            }}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#6B1E24] px-2.5 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            Confirm {activeFingerCode}
          </button>
          <button
            type="button"
            onClick={() => onSelectFingerIdx(Math.min(9, activeFingerIdx + 1))}
            disabled={activeFingerIdx === 9}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7DFCF] hover:bg-[#FAF6EF] disabled:opacity-40"
            aria-label="Next finger"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFlag(activeFingerCode)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
              flaggedReview[activeFingerCode]
                ? 'border-[#C9A227] bg-[#F6ECC9] text-[#4F1519]'
                : 'border-[#E7DFCF] text-[#6E655C] hover:text-[#6B1E24]'
            }`}
            title="Flag for senior review"
          >
            <Flag className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4. Palm ATD Controls */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold text-[#1A1A1A]">
            Palm ATD ({Math.min(atd.leftDeg, atd.rightDeg)}°)
          </span>
          <button
            type="button"
            onClick={() => setAtdPadOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#6B1E24]"
          >
            {atdPadOpen ? 'Hide Pad' : 'Interactive Pad'}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${atdPadOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-0.5 block text-[11px] text-[#6E655C]">Left (°)</label>
            <input
              type="number"
              step="0.5"
              value={atd.leftDeg}
              onChange={(e) => onChangeAtd((p) => ({ ...p, leftDeg: Number(e.target.value) || 0 }))}
              className="w-full rounded-md border border-[#E7DFCF] px-2.5 py-1.5 font-mono-num text-[13px]"
            />
          </div>
          <div>
            <label className="mb-0.5 block text-[11px] text-[#6E655C]">Right (°)</label>
            <input
              type="number"
              step="0.5"
              value={atd.rightDeg}
              onChange={(e) => onChangeAtd((p) => ({ ...p, rightDeg: Number(e.target.value) || 0 }))}
              className="w-full rounded-md border border-[#E7DFCF] px-2.5 py-1.5 font-mono-num text-[13px]"
            />
          </div>
        </div>

        {atdPadOpen && (
          <div className="space-y-2 pt-1">
            <div className="flex gap-1.5">
              {(['left', 'right'] as const).map((hand) => (
                <button
                  key={hand}
                  type="button"
                  onClick={() => onSelectAtdHand(hand)}
                  className={`flex-1 rounded-md py-1 text-[11px] font-medium capitalize ${
                    atdActiveHand === hand
                      ? 'bg-[#6B1E24] text-white'
                      : 'bg-[#FAF6EF] text-[#1A1A1A]'
                  }`}
                >
                  {hand} ({hand === 'left' ? atd.leftDeg : atd.rightDeg}°)
                </button>
              ))}
            </div>
            <div
              onClick={onAtdCanvasClick}
              className="relative h-40 cursor-crosshair overflow-hidden rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
                <path
                  d="M 24 85 Q 16 55, 22 25 Q 32 10, 44 20 Q 56 8, 68 20 Q 82 26, 76 62 Q 70 85, 50 92 Z"
                  fill="#F3ECDD"
                  stroke="#8A7F72"
                  strokeWidth="1"
                />
                {(() => {
                  const pts = atd[atdActiveHand === 'left' ? 'leftPoints' : 'rightPoints'] || {
                    a: { x: 28, y: 24 },
                    t: { x: 50, y: 82 },
                    d: { x: 74, y: 26 },
                  };
                  return (
                    <>
                      <polyline
                        points={`${pts.a.x},${pts.a.y} ${pts.t.x},${pts.t.y} ${pts.d.x},${pts.d.y}`}
                        fill="none"
                        stroke="#6B1E24"
                        strokeWidth="1.5"
                      />
                      {(['a', 't', 'd'] as const).map((k) => (
                        <g key={k}>
                          <circle
                            cx={pts[k].x}
                            cy={pts[k].y}
                            r="2.8"
                            fill="#C9A227"
                            stroke="#4F1519"
                            strokeWidth="0.8"
                          />
                          <text x={pts[k].x + 3} y={pts[k].y} fontSize="6" fontWeight="700" fill="#4F1519">
                            {k}
                          </text>
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>
              <span className="absolute bottom-1.5 left-2 text-[10.5px] font-medium text-[#6B1E24]">
                Click &ldquo;{atdNextPt}&rdquo;
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
