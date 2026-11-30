import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flag,
  HelpCircle,
  Layers,
  Lock,
  PenTool,
  RotateCw,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Assessment,
  AtdInput,
  FingerAngle,
  FingerCode,
  FingerInput,
  HandwritingResult,
  Member,
  PatternCode,
  SettingsConfig,
  UserRole,
} from '../types/ekasa.ts';
import { PATTERN_CATALOG, PATTERN_CODES } from '../lib/patternData.ts';
import { PATTERN_GUIDANCE_ASSETS } from '../lib/patternGuidanceAssets.ts';
import { processBatchFingerprintFiles } from '../lib/fingerprintBatchParser.ts';
import { PatternGuidancePanel } from '../components/PatternGuidancePanel.tsx';
import { RidgeCounterViewer } from '../components/RidgeCounterViewer.tsx';
import { ThreeBrainExplorer } from '../components/ThreeBrainExplorer.tsx';
import { SkeletonBlock, WorkbenchAnalysisSkeleton } from '../components/LoadingSkeletons.tsx';
import { computeAstrology, computeNumerology } from '../lib/astroNumeroEngine.ts';
import { formatDateIN } from '../lib/formatters.ts';

interface AssessmentsPageProps {
  members: Member[];
  assessments: Assessment[];
  settings: SettingsConfig;
  selectedMemberId?: string;
  role: UserRole;
  onAssessmentSaved: (assessment: Assessment, updatedMember: Member) => void;
  onOpenReportForMember: (memberId: string) => void;
}

const FINGER_LIST: Array<{ code: FingerCode; label: string; shortName: string }> = [
  { code: 'L1', label: 'Left Thumb (L1 · Interpersonal)', shortName: 'L1 Thumb' },
  { code: 'L2', label: 'Left Index (L2 · Imagination)', shortName: 'L2 Index' },
  { code: 'L3', label: 'Left Middle (L3 · Gross Motor)', shortName: 'L3 Middle' },
  { code: 'L4', label: 'Left Ring (L4 · Music)', shortName: 'L4 Ring' },
  { code: 'L5', label: 'Left Little (L5 · Visual)', shortName: 'L5 Little' },
  { code: 'R1', label: 'Right Thumb (R1 · Intrapersonal)', shortName: 'R1 Thumb' },
  { code: 'R2', label: 'Right Index (R2 · Logic)', shortName: 'R2 Index' },
  { code: 'R3', label: 'Right Middle (R3 · Fine Motor)', shortName: 'R3 Middle' },
  { code: 'R4', label: 'Right Ring (R4 · Linguistic)', shortName: 'R4 Ring' },
  { code: 'R5', label: 'Right Little (R5 · Naturalist)', shortName: 'R5 Little' },
];

const LEFT_HAND_ORDER: FingerCode[] = ['L5', 'L4', 'L3', 'L2', 'L1'];
const RIGHT_HAND_ORDER: FingerCode[] = ['R1', 'R2', 'R3', 'R4', 'R5'];

const DEFAULT_PATTERN_CYCLE: PatternCode[] = [
  'W1',
  'W2',
  'L',
  'L',
  'W8',
  'W5',
  'R',
  'L',
  'W2',
  'X2',
];

function createDefaultFingers(): Record<FingerCode, FingerInput> {
  const rec = {} as Record<FingerCode, FingerInput>;
  FINGER_LIST.forEach(({ code }, idx) => {
    const pat = DEFAULT_PATTERN_CYCLE[idx];
    const asset = PATTERN_GUIDANCE_ASSETS[pat];
    rec[code] = {
      finger: code,
      pattern: pat,
      rc: pat.startsWith('X') ? 0 : 14 + (idx % 5),
      coreXY: asset.sampleCore,
      deltaXY: asset.sampleDeltas[0] || { x: 24, y: 72 },
      delta2XY: asset.sampleDeltas[1] || null,
      operatorConfirmed: false,
    };
  });
  return rec;
}

function computeImageQuality(imgEl: HTMLImageElement): FingerInput['quality'] {
  const resolutionOk = imgEl.naturalWidth >= 180 && imgEl.naturalHeight >= 180;
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 120;
  const ctx = c.getContext('2d');
  if (!ctx) {
    return { resolutionOk, contrastOk: true, sharpnessOk: true, score: 86, note: 'Acceptable clarity' };
  }
  ctx.drawImage(imgEl, 0, 0, 120, 120);
  const data = ctx.getImageData(0, 0, 120, 120).data;
  let minL = 255;
  let maxL = 0;
  let lapSum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum < minL) minL = lum;
    if (lum > maxL) maxL = lum;
    if (i >= 4 && i + 4 < data.length) {
      const prev = 0.299 * data[i - 4] + 0.587 * data[i - 3] + 0.114 * data[i - 2];
      lapSum += Math.abs(lum - prev);
    }
  }
  const contrast = maxL - minL;
  const avgEdge = lapSum / (data.length / 4);
  const contrastOk = contrast >= 45;
  const sharpnessOk = avgEdge >= 4;
  const score = Math.min(
    100,
    Math.round((contrast / 255) * 55 + Math.min(avgEdge, 25) * 1.8 + (resolutionOk ? 15 : 0))
  );
  const note = !resolutionOk
    ? 'Low resolution — retake scan'
    : !contrastOk
    ? 'Low contrast — apply Enhance (E)'
    : !sharpnessOk
    ? 'Soft ridges — Enhance (E) recommended'
    : 'Crisp ridge clarity';
  return { resolutionOk, contrastOk, sharpnessOk, score, note };
}

function enhanceImageDataUrl(srcUrl: string, transformCss?: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.min(480, img.naturalWidth || 360);
      c.height = Math.min(480, img.naturalHeight || 360);
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(srcUrl);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.save();
      if (transformCss?.includes('scaleX(-1)')) {
        ctx.translate(c.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      ctx.restore();

      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const stretched = Math.max(0, Math.min(255, (gray - 128) * 1.75 + 128));
        d[i] = stretched;
        d[i + 1] = stretched;
        d[i + 2] = stretched;
      }
      ctx.putImageData(imgData, 0, 0);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(srcUrl);
    img.src = srcUrl;
  });
}

function loadOriginalScanDataUrl(srcUrl: string, transformCss?: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.min(480, img.naturalWidth || 360);
      c.height = Math.min(480, img.naturalHeight || 360);
      const ctx = c.getContext('2d');
      if (!ctx) return resolve(srcUrl);
      ctx.fillStyle = '#FAF6EF';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.save();
      if (transformCss?.includes('scaleX(-1)')) {
        ctx.translate(c.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      ctx.restore();
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(srcUrl);
    img.src = srcUrl;
  });
}

function angleFromThreePoints(
  a: { x: number; y: number },
  t: { x: number; y: number },
  d: { x: number; y: number }
): number {
  const v1x = a.x - t.x;
  const v1y = a.y - t.y;
  const v2x = d.x - t.x;
  const v2y = d.y - t.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (!mag1 || !mag2) return 40;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return Math.round(((Math.acos(cos) * 180) / Math.PI) * 10) / 10;
}

export const AssessmentsPage: React.FC<AssessmentsPageProps> = ({
  members,
  assessments,
  settings,
  selectedMemberId,
  role,
  onAssessmentSaved,
  onOpenReportForMember,
}) => {
  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);
  const [memberId, setMemberId] = useState<string>(
    selectedMemberId || activeMembers[0]?.id || ''
  );

  useEffect(() => {
    if (selectedMemberId) setMemberId(selectedMemberId);
  }, [selectedMemberId]);

  const currentMember = useMemo(
    () => activeMembers.find((m) => m.id === memberId) || activeMembers[0],
    [activeMembers, memberId]
  );

  const existingAssessment = useMemo(
    () => assessments.find((a) => a.memberId === currentMember?.id),
    [assessments, currentMember]
  );

  const [subTab, setSubTab] = useState<'dmit' | 'results' | 'handwriting' | 'astro'>('dmit');
  const [activeFingerIdx, setActiveFingerIdx] = useState(0);
  const [fingers, setFingers] = useState<Record<FingerCode, FingerInput>>(() =>
    existingAssessment?.fingers ? existingAssessment.fingers : createDefaultFingers()
  );
  const [atd, setAtd] = useState<AtdInput>(() =>
    existingAssessment?.atd ? existingAssessment.atd : { leftDeg: 41, rightDeg: 40 }
  );
  const [cqAqMode, setCqAqMode] = useState<'calculation' | 'values_tab'>(
    existingAssessment?.dmitOptions?.cqAqMode || settings.cqAqMode
  );
  const [handwriting, setHandwriting] = useState<HandwritingResult | undefined>(
    existingAssessment?.handwriting
  );

  const [useEnhanced, setUseEnhanced] = useState(false);
  const [scanViewMode, setScanViewMode] = useState<'center' | 'best'>('center');
  const [show10FingerTracker, setShow10FingerTracker] = useState(false);
  const [expanded3Angles, setExpanded3Angles] = useState<Partial<Record<FingerCode, boolean>>>({});
  const [batchBusy, setBatchBusy] = useState(false);
  const [dragOverBatch, setDragOverBatch] = useState(false);
  const [flaggedReview, setFlaggedReview] = useState<Record<FingerCode, boolean>>({
    L1: false,
    L2: false,
    L3: false,
    L4: false,
    L5: false,
    R1: false,
    R2: false,
    R3: false,
    R4: false,
    R5: false,
  });
  const [atdActiveHand, setAtdActiveHand] = useState<'left' | 'right'>('left');
  const [atdNextPt, setAtdNextPt] = useState<'a' | 't' | 'd'>('a');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState<string | null>(null);
  const [hwBusy, setHwBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!currentMember) return;
    const found = assessments.find((a) => a.memberId === currentMember.id);
    if (found) {
      setFingers(found.fingers);
      setAtd(found.atd);
      setCqAqMode(found.dmitOptions?.cqAqMode || settings.cqAqMode);
      setHandwriting(found.handwriting);
    } else {
      setFingers(createDefaultFingers());
      setAtd({ leftDeg: 41, rightDeg: 40 });
      setHandwriting(undefined);
    }
    setErrorBanner(null);
    setStatusMsg(null);
  }, [currentMember?.id, assessments, settings.cqAqMode]);

  const activeFingerCode = FINGER_LIST[activeFingerIdx].code;
  const activeFinger = fingers[activeFingerCode];

  const updateFinger = useCallback(
    (code: FingerCode, patch: Partial<FingerInput>) => {
      setFingers((prev) => ({
        ...prev,
        [code]: {
          ...prev[code],
          ...patch,
        },
      }));
    },
    []
  );

  // Keyboard shortcuts: ← → Enter 1–3 E
  useEffect(() => {
    if (subTab !== 'dmit') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveFingerIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveFingerIdx((i) => Math.min(9, i + 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        updateFinger(activeFingerCode, { operatorConfirmed: true });
        setActiveFingerIdx((i) => Math.min(9, i + 1));
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        const cand = activeFinger?.aiTop3?.[Number(e.key) - 1];
        if (cand) {
          updateFinger(activeFingerCode, { pattern: cand.code });
        }
      } else if (e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setUseEnhanced((u) => !u);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [subTab, activeFingerCode, activeFinger, updateFinger]);

  const handleUploadFingerImage = async (code: FingerCode, file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = async () => {
        const quality = computeImageQuality(img);
        const enhancedImageDataUrl = await enhanceImageDataUrl(dataUrl);
        const targetAng: FingerAngle = fingers[code].activeAngle || 'C';
        updateFinger(code, {
          activeAngle: targetAng,
          imageDataUrl: dataUrl,
          enhancedImageDataUrl,
          quality,
          angles: {
            ...(fingers[code].angles || {}),
            [targetAng]: {
              angle: targetAng,
              filename: file.name,
              imageDataUrl: dataUrl,
              enhancedImageDataUrl,
              quality,
            },
          },
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleBatchUploadFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setBatchBusy(true);
    setErrorBanner(null);
    setStatusMsg(`Processing ${files.length} fingerprint image(s) (L1ThumbC/L/R … R5LittleC/L/R)…`);
    try {
      const result = await processBatchFingerprintFiles(files, fingers, 'best');
      setFingers(result.updatedFingers);
      setScanViewMode('best');
      setExpanded3Angles({});
      setShow10FingerTracker(true);
      if (result.mappedCount === 0) {
        setErrorBanner(
          'No valid image files matched L1ThumbC/L/R…R5LittleR pattern. Select PNG/JPG/BMP scanner prints.'
        );
      } else {
        setStatusMsg(
          `Loaded ${result.mappedCount} scans across ${result.fingerCount} fingers and opened best-clarity images for all 10 fingers.${
            result.unmatchedFiles.length > 0
              ? ` (${result.unmatchedFiles.length} skipped)`
              : ''
          }`
        );
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Batch upload failed');
    } finally {
      setBatchBusy(false);
    }
  };

  const handleSwitchScanViewMode = (mode: 'center' | 'best') => {
    setScanViewMode(mode);
    if (mode === 'center') {
      setExpanded3Angles({});
    }
    setFingers((prev) => {
      const next = { ...prev };
      FINGER_LIST.forEach(({ code }) => {
        const cur = next[code];
        if (!cur.angles) return;
        const targetAng: FingerAngle =
          mode === 'center' && cur.angles.C
            ? 'C'
            : cur.bestAngle || (cur.angles.C ? 'C' : cur.angles.L ? 'L' : 'R');
        const scan = cur.angles[targetAng];
        if (scan) {
          next[code] = {
            ...cur,
            activeAngle: targetAng,
            imageDataUrl: scan.imageDataUrl,
            enhancedImageDataUrl: scan.enhancedImageDataUrl,
            quality: scan.quality,
          };
        }
      });
      return next;
    });
  };

  const handleLoadSampleSet = async () => {
    setErrorBanner(null);
    setStatusMsg('Loading 10 realistic 500-DPI reference scans into hand slots…');
    const updated = { ...fingers };
    for (const { code } of FINGER_LIST) {
      const pat = updated[code].pattern;
      const asset = PATTERN_GUIDANCE_ASSETS[pat] || PATTERN_GUIDANCE_ASSETS.L;
      const originalDataUrl = await loadOriginalScanDataUrl(asset.imageUrl, asset.transformCss);
      const enhancedDataUrl = await enhanceImageDataUrl(asset.imageUrl, asset.transformCss);
      const quality = {
        resolutionOk: true,
        contrastOk: true,
        sharpnessOk: true,
        score: 94,
        note: 'Crisp 500-DPI ridge clarity (sample)',
      };
      updated[code] = {
        ...updated[code],
        activeAngle: 'C',
        bestAngle: 'C',
        imageDataUrl: originalDataUrl,
        enhancedImageDataUrl: enhancedDataUrl,
        angles: {
          C: {
            angle: 'C',
            filename: `${code}Center.png`,
            imageDataUrl: originalDataUrl,
            enhancedImageDataUrl: enhancedDataUrl,
            quality,
          },
        },
        coreXY: asset.sampleCore,
        deltaXY: asset.sampleDeltas[0] || { x: 26, y: 72 },
        delta2XY: asset.sampleDeltas[1] || null,
        quality,
      };
    }
    setFingers(updated);
    setShow10FingerTracker(true);
    setStatusMsg('Loaded 10 realistic biometric scans with Center of Finger & Delta landmarks.');
  };

  const analyzeSingleFingerGemini = async (code: FingerCode) => {
    const f = fingers[code];
    const imgData = useEnhanced ? f.enhancedImageDataUrl || f.imageDataUrl : f.imageDataUrl;
    if (!imgData) {
      setErrorBanner(`Please upload or load a scan for ${code} before Gemini analysis.`);
      return;
    }
    setAiBusy(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/ai/fingerprint-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgData,
          mimeType: 'image/png',
          fingerCode: code,
          ruleHint: f.aiRuleHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Gemini analysis failed');
        return;
      }
      const top3 = (data.top3 || []).map((t: { code: string; confidence: number; reason: string }) => ({
        code: (PATTERN_CATALOG[t.code as PatternCode] ? t.code : 'L') as PatternCode,
        confidence: Number(t.confidence || 0.7),
        reason: t.reason || '',
      }));
      const best = top3[0];
      updateFinger(code, {
        aiTop3: top3,
        aiConfidence: best?.confidence ?? 0.75,
        aiRuleHint: data.detectedRuleHint || f.aiRuleHint,
        aiSuggestedRc: Number(data.suggestedRc ?? f.rc),
        pattern: best?.code || f.pattern,
        rc: Number(data.suggestedRc ?? f.rc),
        coreXY: data.coreXY || f.coreXY,
        deltaXY: data.deltaXY || f.deltaXY,
      });
      setStatusMsg(`Gemini analysed ${code}: suggested ${best?.code || 'L'} (Ridge Count ${data.suggestedRc}).`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error calling Gemini.');
    } finally {
      setAiBusy(false);
    }
  };

  const analyzeAllWithGemini = async () => {
    setErrorBanner(null);
    const withImages = FINGER_LIST.filter(({ code }) => Boolean(fingers[code].imageDataUrl));
    if (withImages.length === 0) {
      setErrorBanner('Upload fingerprint scans (or click Load Sample Scan Set) before running Gemini.');
      return;
    }
    for (let i = 0; i < withImages.length; i++) {
      const { code } = withImages[i];
      setAiProgress(`Analysing ${code} (${i + 1}/${withImages.length})…`);
      await analyzeSingleFingerGemini(code);
    }
    setAiProgress(null);
  };

  const aiAgreementStats = useMemo(() => {
    let confirmed = 0;
    let matched = 0;
    FINGER_LIST.forEach(({ code }) => {
      const f = fingers[code];
      if (f.operatorConfirmed) {
        confirmed += 1;
        if (f.aiTop3?.[0]?.code === f.pattern || !f.aiTop3?.length) {
          matched += 1;
        }
      }
    });
    return {
      confirmed,
      pct: confirmed > 0 ? Math.round((matched / confirmed) * 100) : 100,
    };
  }, [fingers]);

  const handleAtdClick = (ev: React.MouseEvent<HTMLDivElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const x = Math.round(((ev.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((ev.clientY - rect.top) / rect.height) * 100);

    const key = atdActiveHand === 'left' ? 'leftPoints' : 'rightPoints';
    const currentPts = atd[key] || {
      a: { x: 28, y: 24 },
      t: { x: 50, y: 82 },
      d: { x: 74, y: 26 },
    };
    const nextPts = { ...currentPts, [atdNextPt]: { x, y } };
    const deg = angleFromThreePoints(nextPts.a, nextPts.t, nextPts.d);
    setAtd((prev) => ({
      ...prev,
      [key]: nextPts,
      [atdActiveHand === 'left' ? 'leftDeg' : 'rightDeg']: deg,
    }));
    setAtdNextPt((p) => (p === 'a' ? 't' : p === 't' ? 'd' : 'a'));
  };

  const handleSaveOrLock = async (lock: boolean) => {
    if (!currentMember) return;
    setSaving(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: currentMember.id,
          fingers,
          atd,
          dmitOptions: { cqAqMode },
          lock,
          handwriting,
          actor: role,
          actorRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json.error || 'Could not save assessment');
        return;
      }
      onAssessmentSaved(json.assessment, json.member);
      setStatusMsg(
        lock
          ? `Assessment locked & DMIT engine computed for ${currentMember.name}.`
          : `Draft assessment saved for ${currentMember.name}.`
      );
      if (lock) setSubTab('results');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error saving assessment');
    } finally {
      setSaving(false);
    }
  };

  const handleHandwritingUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setHandwriting((prev) => ({
        pressure: prev?.pressure || 'Medium',
        slant: prev?.slant || 'Vertical',
        baseline: prev?.baseline || 'Level',
        zoneBalance: prev?.zoneBalance || 'Balanced middle zone',
        spacing: prev?.spacing || 'Even word & line spacing',
        counsellorDraft: prev?.counsellorDraft || '',
        confirmed: false,
        imageDataUrl: dataUrl,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeHandwriting = async () => {
    if (!handwriting?.imageDataUrl) {
      setErrorBanner('Upload a handwriting sample image first.');
      return;
    }
    setHwBusy(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/ai/handwriting-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: handwriting.imageDataUrl,
          mimeType: 'image/png',
          memberName: currentMember?.name,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json.error || 'Handwriting analysis failed');
        return;
      }
      setHandwriting((prev) => ({
        ...prev,
        ...json,
        confirmed: false,
        analyzedAt: new Date().toISOString(),
      }));
      setStatusMsg('Gemini drafted handwriting observations — review and confirm below.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error analyzing handwriting.');
    } finally {
      setHwBusy(false);
    }
  };

  const liveAstro = useMemo(() => {
    if (!currentMember) return undefined;
    return (
      existingAssessment?.astroResults ||
      computeAstrology(
        currentMember.dob,
        currentMember.tob,
        currentMember.pob || currentMember.city,
        currentMember.pobLat ?? 26.9124,
        currentMember.pobLng ?? 75.7873
      )
    );
  }, [currentMember, existingAssessment]);

  const liveNumero = useMemo(() => {
    if (!currentMember) return undefined;
    return existingAssessment?.numerologyResults || computeNumerology(currentMember.name, currentMember.dob);
  }, [currentMember, existingAssessment]);

  const lowConfidence = (activeFinger?.aiConfidence ?? 1) < 0.7;
  const totalTfrcPreview = FINGER_LIST.reduce((sum, { code }) => sum + (fingers[code]?.rc || 0), 0);

  const renderHandStripCard = (code: FingerCode) => {
    const idx = FINGER_LIST.findIndex((f) => f.code === code);
    const metaInfo = FINGER_LIST[idx];
    const f = fingers[code];
    const active = idx === activeFingerIdx;
    const needsCheck =
      flaggedReview[code] || (typeof f.aiConfidence === 'number' && f.aiConfidence < 0.7);

    return (
      <button
        key={code}
        type="button"
        onClick={() => setActiveFingerIdx(idx)}
        className={`flex flex-col rounded-lg border p-2 text-left transition ${
          active
            ? 'border-[#6B1E24] bg-[#F3E6E4]'
            : f.operatorConfirmed
            ? 'border-[#2E7D4F]/60 bg-white hover:bg-[#FAF6EF]'
            : needsCheck
            ? 'border-[#B7791F] bg-[#F6ECC9]/50'
            : 'border-[#E7DFCF] bg-white hover:bg-[#FAF6EF]'
        }`}
      >
        <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
          <span className="font-mono-num text-[#6B1E24]">{metaInfo.shortName}</span>
          {f.operatorConfirmed ? (
            <Check className="h-3.5 w-3.5 text-[#2E7D4F]" />
          ) : needsCheck ? (
            <AlertTriangle className="h-3.5 w-3.5 text-[#B7791F]" />
          ) : null}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-8 w-8 shrink-0 overflow-hidden rounded border border-[#E7DFCF] bg-[#FAF6EF]">
            {f.imageDataUrl ? (
              <img
                src={f.imageDataUrl}
                alt={code}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-mono-num text-[10px] text-[#8A7F72]">
                {code}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-mono-num text-[12.5px] font-bold text-[#1A1A1A]">{f.pattern}</p>
            <p className="font-mono-num text-[11px] text-[#6E655C]">RC {f.rc}</p>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Biometric Capture · RidgeCounter (Center &amp; Delta) · PPT Pattern Guidance
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Assessments Workbench
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={currentMember?.id || ''}
            onChange={(e) => setMemberId(e.target.value)}
            className="min-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium text-[#1A1A1A]"
          >
            {activeMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberNo || 'No ID'} — {m.name} ({m.gender})
              </option>
            ))}
          </select>

          <select
            value={cqAqMode}
            onChange={(e) => setCqAqMode(e.target.value as 'calculation' | 'values_tab')}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[12.5px] text-[#1A1A1A]"
            title="SoftInput CQ/AQ Formula Mode"
          >
            <option value="calculation">CQ/AQ: Calculation Tab</option>
            <option value="values_tab">CQ/AQ: Values Tab (L3/R5)</option>
          </select>

          <button
            type="button"
            onClick={() => handleSaveOrLock(true)}
            disabled={saving || !currentMember}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {saving ? 'Computing…' : 'Lock & Run DMIT Engine'}
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF]">
        <div className="flex gap-1 overflow-x-auto">
          {(
            [
              ['dmit', '1. Finger Review & Ridge Counter', Sparkles],
              ['results', '2. Results Preview & 3D Brain', Brain],
              ['handwriting', '3. Handwriting Graphology', PenTool],
              ['astro', '4. Astrology & Lo Shu Grid', Compass],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-[13px] font-medium whitespace-nowrap transition ${
                subTab === id
                  ? 'border-[#6B1E24] text-[#6B1E24]'
                  : 'border-transparent text-[#6E655C] hover:text-[#1A1A1A]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pb-2 text-[12.5px] text-[#6E655C]">
          <span>
            Live TFRC: <strong className="font-mono-num text-[#1A1A1A]">{totalTfrcPreview}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Confirmed:{' '}
            <strong className="font-mono-num text-[#1A1A1A]">
              {aiAgreementStats.confirmed}/10
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            AI Agreement:{' '}
            <strong className="font-mono-num text-[#2E7D4F]">{aiAgreementStats.pct}%</strong>
          </span>
        </div>
      </div>

      {errorBanner && (
        <div className="flex items-center gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {statusMsg && (
        <div className="rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] text-[#2E7D4F]">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: BILATERAL CAPTURE + 3-COLUMN RIDGE COUNTER & PPT GUIDANCE */}
      {subTab === 'dmit' && (
        <div className="space-y-4">
          {/* Batch 30-Image Upload & Action Strip */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverBatch(true);
            }}
            onDragLeave={() => setDragOverBatch(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverBatch(false);
              handleBatchUploadFiles(e.dataTransfer.files);
            }}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
              dragOverBatch
                ? 'border-dashed border-[#6B1E24] bg-[#F3E6E4]/60'
                : 'border-[#E7DFCF] bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                {batchBusy ? 'Reading 30 Scans…' : 'Upload 30 Finger Images (C/L/R)'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleBatchUploadFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setShow10FingerTracker((s) => !s)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${
                  show10FingerTracker
                    ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                    : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                {show10FingerTracker ? 'Hide 10-Finger Grid' : 'All 10 Fingers Grid'}
              </button>

              {/* Center Only vs Best Clarity Switcher */}
              <div className="flex rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => handleSwitchScanViewMode('center')}
                  className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap ${
                    scanViewMode === 'center'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#6E655C] hover:text-[#1A1A1A]'
                  }`}
                  title="Show only Center (C) images across all 10 fingers"
                >
                  Center (C) Only
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchScanViewMode('best')}
                  className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap ${
                    scanViewMode === 'best'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#6E655C] hover:text-[#1A1A1A]'
                  }`}
                  title="Auto-select best quality scan among C / L / R per finger"
                >
                  Best Clarity (All 10)
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadSampleSet}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF] whitespace-nowrap"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Load 10 Samples
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={analyzeAllWithGemini}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#1A1A1A] hover:bg-[#b8911e] disabled:opacity-50 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {aiProgress || (aiBusy ? 'Analysing…' : 'Analyse All with Gemini')}
              </button>
            </div>
            <p className="text-[12px] text-[#6E655C]">
              Drop 30 scans (<span className="font-mono-num">L1ThumbC/L/R…R5LittleR</span>) · Keys:{' '}
              <strong className="font-mono-num">← →</strong> ·{' '}
              <strong className="font-mono-num">1–3</strong> ·{' '}
              <strong className="font-mono-num">Enter</strong> ·{' '}
              <strong className="font-mono-num">E</strong>
            </p>
          </div>

          {/* Batch Processing Skeleton */}
          {batchBusy && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="space-y-2 rounded-lg border border-[#E7DFCF] p-2.5">
                  <SkeletonBlock className="h-3.5 w-20" />
                  <SkeletonBlock className="h-28 w-full rounded" />
                  <SkeletonBlock className="h-7 w-full rounded" />
                </div>
              ))}
            </div>
          )}

          {/* ALL 10 FINGERS — BEST SCAN & 3-ANGLE PATTERN TRACKER */}
          {show10FingerTracker && !batchBusy && (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-3">
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                    All 10 Fingers — {scanViewMode === 'best' ? 'Best Quality Scans' : 'Center (C) Scans'} &amp; Pattern Tracker
                  </h3>
                  <p className="text-[12px] text-[#6E655C]">
                    Showing 1 image per finger by default ({scanViewMode === 'best' ? 'highest clarity among C/L/R' : 'Center C only'}) · Click &ldquo;See All 3&rdquo; on any finger to inspect Center, Left &amp; Right rolls
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchScanViewMode(scanViewMode === 'best' ? 'center' : 'best')}
                    className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                  >
                    {scanViewMode === 'best' ? 'Switch to Center (C) Only' : 'Switch to Best Clarity ★'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShow10FingerTracker(false)}
                    className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#FAF6EF]"
                    aria-label="Close 10-finger grid"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {FINGER_LIST.map(({ code, shortName }, idx) => {
                  const f = fingers[code];
                  const isExp = Boolean(expanded3Angles[code]);
                  const hasMulti =
                    (['C', 'L', 'R'] as FingerAngle[]).filter((a) => Boolean(f.angles?.[a])).length > 1;
                  const activeAng = f.activeAngle || 'C';
                  const displayedImg = useEnhanced
                    ? f.enhancedImageDataUrl || f.imageDataUrl
                    : f.imageDataUrl;

                  return (
                    <div
                      key={code}
                      className={`flex flex-col rounded-xl border p-3 transition ${
                        activeFingerIdx === idx
                          ? 'border-[#6B1E24] bg-[#F3E6E4]/40'
                          : 'border-[#E7DFCF] bg-[#FAF6EF]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[12px]">
                        <button
                          type="button"
                          onClick={() => setActiveFingerIdx(idx)}
                          className="font-semibold text-[#6B1E24] hover:underline"
                        >
                          {shortName}
                        </button>
                        <span className="font-mono-num text-[11px] text-[#6E655C]">
                          {activeAng}
                          {f.bestAngle === activeAng && hasMulti ? ' ★' : ''}
                          {f.quality ? ` · ${f.quality.score}%` : ''}
                        </span>
                      </div>

                      {/* Default Single Image (Center or Best) OR Expanded All 3 Angles (C / L / R) */}
                      {!isExp ? (
                        <button
                          type="button"
                          onClick={() => setActiveFingerIdx(idx)}
                          className="mt-2 h-32 w-full overflow-hidden rounded-lg border border-[#E7DFCF] bg-[#0F0F12]"
                        >
                          {displayedImg ? (
                            <img
                              src={displayedImg}
                              alt={`${code} ${activeAng} scan`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11.5px] text-[#8A7F72]">
                              No scan uploaded
                            </div>
                          )}
                        </button>
                      ) : (
                        <div className="mt-2 grid grid-cols-3 gap-1">
                          {(['C', 'L', 'R'] as FingerAngle[]).map((ang) => {
                            const scan = f.angles?.[ang];
                            const selectedAng = activeAng === ang;
                            return (
                              <button
                                key={ang}
                                type="button"
                                disabled={!scan}
                                onClick={() => {
                                  if (!scan) return;
                                  updateFinger(code, {
                                    activeAngle: ang,
                                    imageDataUrl: scan.imageDataUrl,
                                    enhancedImageDataUrl: scan.enhancedImageDataUrl,
                                    quality: scan.quality,
                                  });
                                  setActiveFingerIdx(idx);
                                }}
                                className={`flex flex-col items-center rounded border p-1 transition ${
                                  selectedAng
                                    ? 'border-[#6B1E24] bg-white'
                                    : 'border-[#E7DFCF] bg-white/70 hover:border-[#8A7F72]'
                                } disabled:opacity-40`}
                              >
                                <div className="h-20 w-full overflow-hidden rounded bg-[#0F0F12]">
                                  {scan ? (
                                    <img
                                      src={
                                        useEnhanced
                                          ? scan.enhancedImageDataUrl || scan.imageDataUrl
                                          : scan.imageDataUrl
                                      }
                                      alt={`${code} ${ang}`}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-contain"
                                    />
                                  ) : (
                                    <span className="flex h-full items-center justify-center text-[10px] text-[#8A7F72]">
                                      —
                                    </span>
                                  )}
                                </div>
                                <span className="mt-0.5 font-mono-num text-[10px] font-semibold text-[#1A1A1A]">
                                  {ang}
                                  {f.bestAngle === ang ? '★' : ''}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Quick Pattern & RC Tracking */}
                      <div className="mt-2 flex items-center gap-1.5">
                        <select
                          value={f.pattern}
                          onChange={(e) => {
                            const p = e.target.value as PatternCode;
                            updateFinger(code, {
                              pattern: p,
                              rc: p === 'X1' || p === 'X2' ? 0 : f.rc,
                            });
                          }}
                          className="min-w-0 flex-1 rounded border border-[#E7DFCF] bg-white px-1.5 py-1 text-[11.5px] font-medium"
                        >
                          {PATTERN_CODES.map((c) => (
                            <option key={c} value={c}>
                              {c} · {PATTERN_CATALOG[c].name}
                            </option>
                          ))}
                        </select>
                        <span className="font-mono-num text-[11.5px] font-semibold text-[#6B1E24]">
                          RC {f.rc}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-1">
                        {hasMulti ? (
                          <button
                            type="button"
                            onClick={() => {
                              const nextExp = !isExp;
                              if (!nextExp && f.angles?.C && activeAng !== 'C') {
                                const cScan = f.angles.C;
                                updateFinger(code, {
                                  activeAngle: 'C',
                                  imageDataUrl: cScan.imageDataUrl,
                                  enhancedImageDataUrl: cScan.enhancedImageDataUrl,
                                  quality: cScan.quality,
                                });
                              }
                              setExpanded3Angles((prev) => ({ ...prev, [code]: nextExp }));
                            }}
                            className="text-[11px] font-medium text-[#6B1E24] hover:underline"
                          >
                            {isExp ? 'Center Only' : 'See All 3 (C/L/R)'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#6E655C]">Single scan</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveFingerIdx(idx)}
                          className="rounded border border-[#E7DFCF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                        >
                          Ridge Count
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Anatomical Left Hand & Right Hand Strip */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-3">
              <p className="mb-2 text-[12px] font-semibold text-[#6B1E24]">
                Left Hand (Little L5 → Thumb L1) · Right-Brain Contralateral
              </p>
              <div className="grid grid-cols-5 gap-2">
                {LEFT_HAND_ORDER.map((code) => renderHandStripCard(code))}
              </div>
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-white p-3">
              <p className="mb-2 text-[12px] font-semibold text-[#6B1E24]">
                Right Hand (Thumb R1 → Little R5) · Left-Brain Contralateral
              </p>
              <div className="grid grid-cols-5 gap-2">
                {RIGHT_HAND_ORDER.map((code) => renderHandStripCard(code))}
              </div>
            </div>
          </div>

          {/* 3-Column Operator Verification Desk */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* LEFT COLUMN: Dedicated RidgeCounter Viewer */}
            <div className="lg:col-span-4">
              <RidgeCounterViewer
                fingerCode={activeFingerCode}
                fingerLabel={FINGER_LIST[activeFingerIdx].label}
                finger={activeFinger}
                useEnhanced={useEnhanced}
                onToggleEnhanced={() => setUseEnhanced((u) => !u)}
                onUpdateFinger={(patch) => updateFinger(activeFingerCode, patch)}
                onUploadImage={(file) => handleUploadFingerImage(activeFingerCode, file)}
              />
            </div>

            {/* MIDDLE COLUMN: AI Candidates + Pattern Code + Ridge Count Stepper */}
            <div className="space-y-4 rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                  Pattern &amp; Ridge Count Confirmation
                </h3>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => analyzeSingleFingerGemini(activeFingerCode)}
                  className="rounded-md bg-[#F3E6E4] px-2.5 py-1 text-[12px] font-semibold text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white"
                >
                  Analyse {activeFingerCode}
                </button>
              </div>

              {lowConfidence && (
                <div className="flex items-start gap-2 rounded-lg border border-[#B7791F]/50 bg-[#F6ECC9]/60 p-2.5 text-[12.5px] text-[#4F1519]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F]" />
                  <span>
                    Please check this finger carefully — AI confidence is{' '}
                    {Math.round((activeFinger.aiConfidence || 0) * 100)}%. Compare with the PPT reference scans on the right.
                  </span>
                </div>
              )}

              {/* Gemini Top-3 Candidates with realistic thumbnail previews */}
              {aiBusy ? (
                <WorkbenchAnalysisSkeleton fingerLabel={FINGER_LIST[activeFingerIdx].label} />
              ) : (
                activeFinger.aiTop3 &&
                activeFinger.aiTop3.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[12px] font-semibold text-[#6E655C]">
                      Gemini Top-3 Predictions (Keys 1–3)
                    </p>
                  {activeFinger.aiTop3.slice(0, 3).map((cand, idx) => {
                    const candAsset = PATTERN_GUIDANCE_ASSETS[cand.code];
                    return (
                      <button
                        key={`${cand.code}-${idx}`}
                        type="button"
                        onClick={() => updateFinger(activeFingerCode, { pattern: cand.code })}
                        className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                          activeFinger.pattern === cand.code
                            ? 'border-[#6B1E24] bg-[#F3E6E4]'
                            : 'border-[#E7DFCF] bg-[#FAF6EF] hover:border-[#8A7F72]'
                        }`}
                      >
                        {candAsset && (
                          <img
                            src={candAsset.imageUrl}
                            alt={cand.code}
                            referrerPolicy="no-referrer"
                            style={
                              candAsset.transformCss ? { transform: candAsset.transformCss } : undefined
                            }
                            className="h-10 w-10 shrink-0 rounded border border-[#E7DFCF] object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between text-[12.5px] font-semibold">
                            <span className="truncate">
                              [{idx + 1}] {cand.code} · {PATTERN_CATALOG[cand.code]?.name}
                            </span>
                            <span className="ml-2 font-mono-num text-[#6B1E24]">
                              {Math.round(cand.confidence * 100)}%
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-[#E7DFCF]">
                            <div
                              className="h-full bg-[#6B1E24]"
                              style={{ width: `${Math.round(cand.confidence * 100)}%` }}
                            />
                          </div>
                          <p className="mt-1 line-clamp-1 text-[11.5px] text-[#6E655C]">{cand.reason}</p>
                        </div>
                      </button>
                    );
                  })}
                  </div>
                )
              )}

              {/* Manual Pattern Override */}
              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                  Pattern Classification (20 Codes)
                </label>
                <select
                  value={activeFinger.pattern}
                  onChange={(e) => {
                    const nextPat = e.target.value as PatternCode;
                    updateFinger(activeFingerCode, {
                      pattern: nextPat,
                      rc: nextPat === 'X1' || nextPat === 'X2' ? 0 : activeFinger.rc,
                    });
                  }}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium"
                >
                  {PATTERN_CODES.map((code) => (
                    <option key={code} value={code}>
                      {code} — {PATTERN_CATALOG[code].name} (×{PATTERN_CATALOG[code].multiplier})
                    </option>
                  ))}
                </select>
              </div>

              {/* Ridge Count Stepper with plain-language tooltip */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-[12.5px] font-medium text-[#1A1A1A]">
                    Ridge Count (Center to Delta)
                  </label>
                  <span
                    className="inline-flex items-center gap-1 text-[11.5px] text-[#6E655C]"
                    title="Count friction ridges crossing the straight line from Center of Finger (Core) to Delta, excluding the Core and Delta points themselves. Arches use 0."
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    0 = Arch fallback
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateFinger(activeFingerCode, { rc: Math.max(0, activeFinger.rc - 1) })
                    }
                    className="h-11 w-11 rounded-lg border border-[#8A7F72] text-[18px] font-semibold hover:bg-[#FAF6EF]"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={activeFinger.rc}
                    onChange={(e) =>
                      updateFinger(activeFingerCode, {
                        rc: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="h-11 w-24 rounded-lg border border-[#8A7F72] px-3 text-center font-mono-num text-[18px] font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => updateFinger(activeFingerCode, { rc: activeFinger.rc + 1 })}
                    className="h-11 w-11 rounded-lg border border-[#8A7F72] text-[18px] font-semibold hover:bg-[#FAF6EF]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                  Operator Observation Note
                </label>
                <input
                  type="text"
                  value={activeFinger.aiRuleHint || ''}
                  onChange={(e) => updateFinger(activeFingerCode, { aiRuleHint: e.target.value })}
                  placeholder="e.g. 2 deltas + spiral core, or steep ulnar slant…"
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13px]"
                />
              </div>

              <div className="space-y-2 border-t border-[#E7DFCF] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveFingerIdx((i) => Math.max(0, i - 1))}
                    disabled={activeFingerIdx === 0}
                    className="inline-flex h-11 items-center gap-1 rounded-lg border border-[#8A7F72] px-3 text-[12.5px] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateFinger(activeFingerCode, { operatorConfirmed: true });
                      setFlaggedReview((prev) => ({ ...prev, [activeFingerCode]: false }));
                      setActiveFingerIdx((i) => Math.min(9, i + 1));
                    }}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    <Check className="h-4 w-4" />
                    Confirm {activeFingerCode} &amp; Next (Enter)
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFingerIdx((i) => Math.min(9, i + 1))}
                    disabled={activeFingerIdx === 9}
                    className="inline-flex h-11 items-center gap-1 rounded-lg border border-[#8A7F72] px-3 text-[12.5px] disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFlaggedReview((prev) => ({
                      ...prev,
                      [activeFingerCode]: !prev[activeFingerCode],
                    }))
                  }
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-[12px] font-medium ${
                    flaggedReview[activeFingerCode]
                      ? 'bg-[#F6ECC9] text-[#4F1519]'
                      : 'text-[#6E655C] hover:text-[#6B1E24]'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {flaggedReview[activeFingerCode]
                    ? 'Marked for Senior Counsellor Review'
                    : 'Mark for Expert Review'}
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: Realistic PPT Pattern Reference Guidance */}
            <div className="lg:col-span-4">
              <PatternGuidancePanel
                activeFingerCode={activeFingerCode}
                selectedPattern={activeFinger.pattern}
                onSelectPattern={(code) =>
                  updateFinger(activeFingerCode, {
                    pattern: code,
                    rc: code === 'X1' || code === 'X2' ? 0 : activeFinger.rc,
                  })
                }
              />
            </div>
          </div>

          {/* Interactive ATD 3-Point Palm Angle Tool */}
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                  Palm ATD Angle Measurement (a–t–d Triradius Tool)
                </h3>
                <p className="text-[12.5px] text-[#6E655C]">
                  Click 3 points (<strong className="font-mono-num">a → t → d</strong>) on the palm grid or enter degrees manually
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['left', 'right'] as const).map((hand) => (
                  <button
                    key={hand}
                    type="button"
                    onClick={() => {
                      setAtdActiveHand(hand);
                      setAtdNextPt('a');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium capitalize ${
                      atdActiveHand === hand ? 'bg-[#6B1E24] text-white' : 'bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    {hand} Palm ({hand === 'left' ? atd.leftDeg : atd.rightDeg}°)
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div
                onClick={handleAtdClick}
                className="relative h-56 cursor-crosshair overflow-hidden rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] md:col-span-6"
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
                              r="2.6"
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
                <span className="absolute bottom-2 left-3 text-[11.5px] font-medium text-[#6B1E24]">
                  Next click places triradius &ldquo;{atdNextPt}&rdquo;
                </span>
              </div>

              <div className="flex flex-col justify-center space-y-3 md:col-span-6">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                      Left Palm ATD (°)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={atd.leftDeg}
                      onChange={(e) => setAtd((p) => ({ ...p, leftDeg: Number(e.target.value) || 0 }))}
                      className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 font-mono-num text-[15px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                      Right Palm ATD (°)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={atd.rightDeg}
                      onChange={(e) => setAtd((p) => ({ ...p, rightDeg: Number(e.target.value) || 0 }))}
                      className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 font-mono-num text-[15px]"
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3 text-[13px] text-[#6E655C]">
                  Final ATD ={' '}
                  <strong className="font-mono-num text-[#6B1E24]">
                    {Math.min(atd.leftDeg, atd.rightDeg)}°
                  </strong>{' '}
                  (&lt;35° Very High · 35–40° High · 41–45° Quick · &gt;45° Slow)
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveOrLock(false)}
                    className="rounded-lg border border-[#8A7F72] px-4 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveOrLock(true)}
                    className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    Lock &amp; Compute Results
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DMIT RESULTS PREVIEW & 3D BRAIN */}
      {subTab === 'results' && (
        <div className="space-y-5">
          {!existingAssessment?.dmitResults ? (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-8 text-center">
              <p className="text-[14px] text-[#6E655C]">
                Click <strong>Lock &amp; Run DMIT Engine</strong> above to compute full lobe, MI, quotient, VAK, DISC, Holland RIASEC, stream, and career matrices.
              </p>
            </div>
          ) : (
            (() => {
              const d = existingAssessment.dmitResults;
              const lobeChartData = [
                { name: 'Prefrontal', pct: d.lobes.prefrontal },
                { name: 'Frontal', pct: d.lobes.frontal },
                { name: 'Parietal', pct: d.lobes.parietal },
                { name: 'Temporal', pct: d.lobes.temporal },
                { name: 'Occipital', pct: d.lobes.occipital },
              ];
              return (
                <>
                  {/* Summary Strip */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">DISC Profile</p>
                      <p className="font-display text-[19px] font-semibold text-[#6B1E24]">{d.disc.label}</p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">Left / Right Brain</p>
                      <p className="font-mono-num text-[17px] font-semibold text-[#1A1A1A]">
                        {d.leftBrainPct}% / {d.rightBrainPct}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">TFRC · Band</p>
                      <p className="font-mono-num text-[17px] font-semibold text-[#1A1A1A]">{d.tfrc}</p>
                      <p className="text-[11.5px] text-[#6E655C]">{d.tfrcBand}</p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">ATD Perception</p>
                      <p className="font-mono-num text-[17px] font-semibold text-[#1A1A1A]">
                        {d.atd.finalDeg}°
                      </p>
                      <p className="text-[11.5px] text-[#6E655C]">{d.atd.band}</p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">VAK Primary</p>
                      <p className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                        {d.vak.primary}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#6E655C]">
                        V{d.vak.visual} · A{d.vak.auditory} · K{d.vak.kinesthetic}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">Stream · Holland</p>
                      <p className="font-display text-[19px] font-semibold text-[#2E7D4F]">
                        {d.streams.recommended}
                      </p>
                      <p className="font-mono-num text-[11.5px] text-[#6E655C]">
                        RIASEC: {d.holland.top3Code}
                      </p>
                    </div>
                  </div>

                  {/* Interactive 3D Brain + 5-Lobe Chart */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <ThreeBrainExplorer dmit={d} />
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-5">
                      <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                        5 Cortical Lobes Distribution (%)
                      </h4>
                      <p className="mb-3 text-[12px] text-[#6E655C]">
                        Prefrontal · Frontal · Parietal · Temporal · Occipital
                      </p>
                      <div className="h-[310px] w-full">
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

                  {/* Quotients + Multiple Intelligences + Career Stars */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                      <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                        IQ · EQ · CQ · AQ
                      </h4>
                      <div className="mt-3 space-y-2.5">
                        {(
                          [
                            ['IQ (Logical & Linguistic)', d.quotients.iq],
                            ['EQ (Inter & Intrapersonal)', d.quotients.eq],
                            ['CQ (Imagination & Visual)', d.quotients.cq],
                            ['AQ (Kinesthetic Resilience)', d.quotients.aq],
                          ] as const
                        ).map(([lbl, val]) => (
                          <div key={lbl}>
                            <div className="flex justify-between text-[13px]">
                              <span>{lbl}</span>
                              <span className="font-mono-num font-semibold">{val}%</span>
                            </div>
                            <div className="mt-1 h-2 rounded bg-[#F3ECDD]">
                              <div
                                className="h-full rounded bg-[#6B1E24]"
                                style={{ width: `${Math.min(100, val)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                      <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                        8 Multiple Intelligences
                      </h4>
                      <div className="mt-3 space-y-1.5 text-[13px]">
                        {[...d.multipleIntelligences]
                          .sort((a, b) => a.rank - b.rank)
                          .map((mi) => (
                            <div
                              key={mi.key}
                              className="flex items-center justify-between border-b border-[#F3ECDD] py-1"
                            >
                              <span>
                                <strong className="font-mono-num text-[#6B1E24]">#{mi.rank}</strong> {mi.label}
                              </span>
                              <span className="font-mono-num font-semibold">{mi.pct}%</span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                      <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                        Top Career Domains (1–5★)
                      </h4>
                      <div className="mt-3 space-y-2 text-[13px]">
                        {[...d.careerDomains]
                          .sort((a, b) => b.score - a.score)
                          .slice(0, 7)
                          .map((c) => (
                            <div key={c.name} className="flex items-center justify-between gap-2">
                              <span className="truncate">{c.name}</span>
                              <span className="shrink-0 font-mono-num text-[#C9A227]">
                                {'★'.repeat(c.stars)}
                                <span className="text-[#E7DFCF]">{'★'.repeat(5 - c.stars)}</span>
                              </span>
                            </div>
                          ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenReportForMember(currentMember.id)}
                        className="mt-4 w-full rounded-lg bg-[#6B1E24] py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                      >
                        Open in Report Studio
                      </button>
                    </div>
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* TAB 3: HANDWRITING GRAPHOLOGY */}
      {subTab === 'handwriting' && (
        <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#E7DFCF] bg-white p-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
              Handwriting Sample Upload
            </h3>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#8A7F72] bg-[#FAF6EF] p-6 text-center hover:border-[#6B1E24]">
              <span className="text-[13.5px] font-medium text-[#1A1A1A]">
                Upload Cursive / Natural Writing Sample
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleHandwritingUpload(file);
                }}
              />
            </label>
            {handwriting?.imageDataUrl && (
              <img
                src={handwriting.imageDataUrl}
                alt="Handwriting sample"
                referrerPolicy="no-referrer"
                className="max-h-64 w-full rounded-lg border border-[#E7DFCF] object-contain"
              />
            )}
            <button
              type="button"
              disabled={hwBusy || !handwriting?.imageDataUrl}
              onClick={handleAnalyzeHandwriting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] py-2 text-[13px] font-semibold text-[#1A1A1A] disabled:opacity-50"
            >
              <Wand2 className="h-4 w-4" />
              {hwBusy ? 'Analysing Handwriting…' : 'Draft Graphology with Gemini'}
            </button>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
              Counsellor-Confirmed Observations
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[12px] text-[#6E655C]">Pen Pressure</label>
                <select
                  value={handwriting?.pressure || 'Medium'}
                  onChange={(e) =>
                    setHandwriting((prev) => ({
                      ...(prev || {
                        slant: 'Vertical',
                        baseline: 'Level',
                        zoneBalance: '',
                        spacing: '',
                        counsellorDraft: '',
                        confirmed: false,
                      }),
                      pressure: e.target.value as HandwritingResult['pressure'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="Light">Light</option>
                  <option value="Medium">Medium</option>
                  <option value="Heavy">Heavy</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#6E655C]">Slant</label>
                <select
                  value={handwriting?.slant || 'Vertical'}
                  onChange={(e) =>
                    setHandwriting((prev) => ({
                      ...(prev || {
                        pressure: 'Medium',
                        baseline: 'Level',
                        zoneBalance: '',
                        spacing: '',
                        counsellorDraft: '',
                        confirmed: false,
                      }),
                      slant: e.target.value as HandwritingResult['slant'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="Leftward">Leftward</option>
                  <option value="Vertical">Vertical</option>
                  <option value="Rightward">Rightward</option>
                  <option value="Variable">Variable</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] text-[#6E655C]">Baseline</label>
                <select
                  value={handwriting?.baseline || 'Level'}
                  onChange={(e) =>
                    setHandwriting((prev) => ({
                      ...(prev || {
                        pressure: 'Medium',
                        slant: 'Vertical',
                        zoneBalance: '',
                        spacing: '',
                        counsellorDraft: '',
                        confirmed: false,
                      }),
                      baseline: e.target.value as HandwritingResult['baseline'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="Ascending">Ascending</option>
                  <option value="Level">Level</option>
                  <option value="Descending">Descending</option>
                  <option value="Wavy">Wavy</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                Counsellor Graphology Summary
              </label>
              <textarea
                rows={4}
                value={handwriting?.counsellorDraft || ''}
                onChange={(e) =>
                  setHandwriting((prev) => ({
                    ...(prev || {
                      pressure: 'Medium',
                      slant: 'Vertical',
                      baseline: 'Level',
                      zoneBalance: '',
                      spacing: '',
                      confirmed: false,
                    }),
                    counsellorDraft: e.target.value,
                  }))
                }
                placeholder="Edit or write supportive handwriting observations…"
                className="w-full rounded-lg border border-[#E7DFCF] p-3 text-[13.5px]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={Boolean(handwriting?.confirmed)}
                  onChange={(e) =>
                    setHandwriting((prev) =>
                      prev ? { ...prev, confirmed: e.target.checked } : prev
                    )
                  }
                  className="accent-[#6B1E24]"
                />
                <span>Counsellor confirmed for report inclusion</span>
              </label>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrLock(Boolean(existingAssessment?.locked))}
                className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white"
              >
                Save Handwriting Notes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ASTROLOGY & NUMEROLOGY LO SHU GRID */}
      {subTab === 'astro' && liveAstro && liveNumero && currentMember && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              Birth Inputs: {formatDateIN(currentMember.dob)} · {currentMember.tob || '12:00'} ·{' '}
              {currentMember.pob || currentMember.city || 'Jaipur'}
            </p>
            <h3 className="mt-1 font-display text-[20px] font-semibold text-[#1A1A1A]">
              Vedic Kundli &amp; Vimshottari Mahadasha
            </h3>

            <dl className="mt-4 divide-y divide-[#E7DFCF] text-[13.5px]">
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Moon Rashi (Sign)</dt>
                <dd className="font-semibold text-[#1A1A1A]">{liveAstro.rashi}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Janma Nakshatra</dt>
                <dd className="font-semibold text-[#1A1A1A]">
                  {liveAstro.nakshatra} (Pada {liveAstro.pada} · Lord {liveAstro.nakshatraLord})
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Current Mahadasha</dt>
                <dd className="font-semibold text-[#6B1E24]">
                  {liveAstro.currentMahadasha} (until {liveAstro.dashaEndYear})
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Lagna &amp; Element</dt>
                <dd className="font-medium text-[#1A1A1A]">
                  {liveAstro.lagnaHint} · {liveAstro.element}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Sade Sati Phase</dt>
                <dd className="font-medium text-[#1A1A1A]">{liveAstro.sadeSatiStatus}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-[#6E655C]">Lucky Colour · Gem</dt>
                <dd className="text-right font-medium text-[#1A1A1A]">
                  {liveAstro.luckyColour} · {liveAstro.luckyGemGuidance}
                </dd>
              </div>
            </dl>
            <p className="mt-4 rounded-lg bg-[#FAF6EF] p-3 text-[13px] text-[#6E655C]">
              {liveAstro.summary}
            </p>
          </div>

          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
            <h3 className="font-display text-[20px] font-semibold text-[#1A1A1A]">
              Numerology &amp; 3×3 Lo Shu Grid
            </h3>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[11px] text-[#6E655C]">Moolank</p>
                <p className="font-display text-[22px] font-semibold text-[#6B1E24]">
                  {liveNumero.moolank}
                </p>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[11px] text-[#6E655C]">Bhagyank</p>
                <p className="font-display text-[22px] font-semibold text-[#6B1E24]">
                  {liveNumero.bhagyank}
                </p>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[11px] text-[#6E655C]">Chaldean</p>
                <p className="font-display text-[22px] font-semibold text-[#1A1A1A]">
                  {liveNumero.naamankChaldean}
                </p>
              </div>
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-2.5">
                <p className="text-[11px] text-[#6E655C]">Personal Yr</p>
                <p className="font-display text-[22px] font-semibold text-[#2E7D4F]">
                  {liveNumero.personalYear}
                </p>
              </div>
            </div>

            <div className="mx-auto mt-4 grid max-w-[260px] grid-cols-3 gap-2">
              {[4, 9, 2, 3, 5, 7, 8, 1, 6].map((digit) => {
                const count = liveNumero.loshuCounts[digit] || 0;
                return (
                  <div
                    key={digit}
                    className={`flex h-16 flex-col items-center justify-center rounded-lg border ${
                      count > 0
                        ? 'border-[#6B1E24]/40 bg-[#F3E6E4]'
                        : 'border-dashed border-[#E7DFCF] bg-[#FAF6EF]'
                    }`}
                  >
                    <span className="font-mono-num text-[17px] font-bold text-[#6B1E24]">
                      {count > 0 ? String(digit).repeat(Math.min(count, 4)) : '—'}
                    </span>
                    <span className="text-[10.5px] text-[#6E655C]">Pos {digit}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 space-y-1 text-[13px] text-[#6E655C]">
              <p>
                <strong className="text-[#1A1A1A]">Missing Numbers:</strong>{' '}
                {liveNumero.missingNumbers.length
                  ? liveNumero.missingNumbers.join(', ')
                  : 'None (Complete Grid)'}
              </p>
              <p>
                <strong className="text-[#1A1A1A]">Arrows of Strength:</strong>{' '}
                {liveNumero.arrowsOfStrength.length
                  ? liveNumero.arrowsOfStrength.join(' · ')
                  : 'Balanced distribution'}
              </p>
              <p className="pt-1">{liveNumero.summary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
