import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Lightbulb,
  Lock,
  PanelLeftOpen,
  PenTool,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type {
  Assessment,
  AtdInput,
  DmitEngineInputPayload,
  FingerAngle,
  FingerCode,
  FingerInput,
  HandwritingResult,
  Member,
  PatternCode,
  ReportRecord,
  SettingsConfig,
  UserRole,
} from '../types/ekasa.ts';
import { PATTERN_CATALOG, PATTERN_CODES } from '../lib/patternData.ts';
import { PATTERN_GUIDANCE_ASSETS, pickFarthestDelta } from '../lib/patternGuidanceAssets.ts';
import {
  finalizeStagedScansIntoFingers,
  processBatchFingerprintFiles,
  stageBatchFingerprintFiles,
  type StagedBatchScan,
} from '../lib/fingerprintBatchParser.ts';
import { PatternGuidancePanel } from '../components/PatternGuidancePanel.tsx';
import { PatternGalleryModal } from '../components/PatternGalleryModal.tsx';
import { AssessmentAssistanceModal } from '../components/AssessmentAssistanceModal.tsx';
import { RidgeCounterViewer } from '../components/RidgeCounterViewer.tsx';
import { DmitFullAnalysisView } from '../components/DmitFullAnalysisView.tsx';
import { DmitRecommendationsView } from '../components/DmitRecommendationsView.tsx';
import { FingerprintSidePanel } from '../components/FingerprintSidePanel.tsx';
import { NewDmitAssessmentForm } from '../components/NewDmitAssessmentForm.tsx';
import { FranchiseScanPortal } from '../components/FranchiseScanPortal.tsx';
import { SkeletonBlock } from '../components/LoadingSkeletons.tsx';
import { computeDMIT } from '../lib/dmitEngineBridge.ts';
import { computeAstrology, computeNumerology } from '../lib/astroNumeroEngine.ts';
import { formatDateIN } from '../lib/formatters.ts';
import { hasCapability } from '../lib/permissions.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface AssessmentsPageProps {
  members: Member[];
  assessments: Assessment[];
  settings: SettingsConfig;
  selectedMemberId?: string;
  role: UserRole;
  franchiseCentre?: string;
  onAssessmentSaved: (
    assessment: Assessment,
    updatedMember: Member,
    updatedReport?: ReportRecord
  ) => void;
  onOpenReportForMember: (memberId: string) => void;
  onOpenNewClient?: () => void;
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
    const farthest =
      pickFarthestDelta(asset.sampleCore, asset.sampleDeltas) || { x: 24, y: 72 };
    rec[code] = {
      finger: code,
      pattern: pat,
      rc: pat.startsWith('X') ? 0 : 14 + (idx % 5),
      coreXY: asset.sampleCore,
      deltaXY: farthest,
      delta2XY: null,
      operatorConfirmed: false,
    };
  });
  return rec;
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

function extractDataUrlMime(dataUrl: string): string {
  const m = dataUrl.match(/^data:(image\/[^;]+);base64,/i);
  return m?.[1] || 'image/png';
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
  franchiseCentre,
  onAssessmentSaved,
  onOpenReportForMember,
  onOpenNewClient,
}) => {
  const isFranchiseScanOnly =
    role === 'Franchisee' ||
    (!hasCapability(role, 'assessment.write') && hasCapability(role, 'scan.submit'));
  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);
  const [memberId, setMemberId] = useState<string>(selectedMemberId || '');

  useEffect(() => {
    if (selectedMemberId !== undefined) {
      setMemberId(selectedMemberId);
    }
  }, [selectedMemberId]);

  const [subTab, setSubTab] = useState<'new_dmit' | 'scans' | 'analysis' | 'recommendations'>('new_dmit');

  const currentMember = useMemo(() => {
    if (memberId) {
      return activeMembers.find((m) => m.id === memberId);
    }
    return subTab === 'new_dmit' ? undefined : activeMembers[0];
  }, [activeMembers, memberId, subTab]);

  const existingAssessment = useMemo(
    () => (currentMember ? assessments.find((a) => a.memberId === currentMember.id) : undefined),
    [assessments, currentMember]
  );

  const [analysisSection, setAnalysisSection] = useState<'dmit' | 'astro' | 'handwriting'>('dmit');
  const [sidePanelOpen, setSidePanelOpen] = useState(true);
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
  const [patternGalleryOpen, setPatternGalleryOpen] = useState(false);
  const [assistanceOpen, setAssistanceOpen] = useState(false);
  const [expanded3Angles, setExpanded3Angles] = useState<Partial<Record<FingerCode, boolean>>>({});
  const [batchBusy, setBatchBusy] = useState(false);
  const [stagedScans, setStagedScans] = useState<StagedBatchScan[]>([]);
  const [carouselIdx, setCarouselIdx] = useState(0);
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
  const [showAutoDetectPanel, setShowAutoDetectPanel] = useState(false);
  const [hwBusy, setHwBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!currentMember) {
      setFingers(createDefaultFingers());
      setAtd({ leftDeg: 41, rightDeg: 40 });
      setHandwriting(undefined);
      return;
    }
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
  }, [currentMember?.id, existingAssessment?.updatedAt, settings.cqAqMode]);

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
    if (subTab !== 'scans') return;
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

  const handleBatchUploadFiles = async (
    fileList: FileList | File[] | null,
    opts?: { immediate?: boolean }
  ) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setBatchBusy(true);
    setErrorBanner(null);
    setStatusMsg(`Reading ${files.length} fingerprint image(s) for verification…`);
    try {
      if (opts?.immediate) {
        const result = await processBatchFingerprintFiles(files, fingers, 'best');
        setFingers(result.updatedFingers);
        setScanViewMode('best');
        setExpanded3Angles({});
        setShow10FingerTracker(true);
        if (result.mappedCount === 0) {
          setErrorBanner(
            'No valid image files found. Select PNG, JPG, or BMP fingerprint scans.'
          );
        } else {
          setStatusMsg(
            `Loaded ${result.mappedCount} scans across ${result.fingerCount} fingers.${
              result.unmatchedFiles.length > 0
                ? ` (${result.unmatchedFiles.length} skipped)`
                : ''
            }`
          );
        }
        return;
      }

      const { staged, unmatchedFiles } = await stageBatchFingerprintFiles(files);
      if (staged.length === 0) {
        setErrorBanner(
          'No readable fingerprint images found. Drag & drop PNG, JPG, or BMP files for your 10 fingers.'
        );
        return;
      }
      setStagedScans(staged);
      setCarouselIdx(0);
      setStatusMsg(
        `Staged ${staged.length} scan(s) in the verification carousel. Verify or reassign any finger slot below, then click Finalize.${
          unmatchedFiles.length > 0 ? ` (${unmatchedFiles.length} skipped)` : ''
        }`
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Batch upload failed');
    } finally {
      setBatchBusy(false);
    }
  };

  const stagedSummary = useMemo(() => {
    const slotCounts = new Map<string, number>();
    const fingerSet = new Set<FingerCode>();
    let unverifiedCount = 0;
    stagedScans.forEach((s) => {
      fingerSet.add(s.assignedFinger);
      if (!s.verified) unverifiedCount += 1;
      const key = `${s.assignedFinger}-${s.assignedAngle}`;
      slotCounts.set(key, (slotCounts.get(key) || 0) + 1);
    });
    let duplicateCount = 0;
    slotCounts.forEach((count) => {
      if (count > 1) duplicateCount += 1;
    });
    return {
      fingerCount: fingerSet.size,
      unverifiedCount,
      duplicateCount,
      slotCounts,
    };
  }, [stagedScans]);

  const updateStagedScan = (scanId: string, patch: Partial<StagedBatchScan>) => {
    setStagedScans((prev) =>
      prev.map((item) => (item.id === scanId ? { ...item, ...patch } : item))
    );
  };

  const removeStagedScan = (scanId: string) => {
    setStagedScans((prev) => {
      const next = prev.filter((item) => item.id !== scanId);
      setCarouselIdx((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
  };

  const finalizeStagedBatch = () => {
    if (stagedScans.length === 0) return;
    const finalized = finalizeStagedScansIntoFingers(stagedScans, fingers, 'best');
    setFingers(finalized.updatedFingers);
    setScanViewMode('best');
    setExpanded3Angles({});
    setShow10FingerTracker(true);
    setStagedScans([]);
    setCarouselIdx(0);
    setStatusMsg(
      `Finalized ${finalized.mappedCount} verified scan(s) across ${finalized.fingerCount} fingers and opened best-clarity previews.`
    );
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
        deltaXY:
          pickFarthestDelta(asset.sampleCore, asset.sampleDeltas) || { x: 26, y: 72 },
        delta2XY: null,
        quality,
      };
    }
    setFingers(updated);
    setShow10FingerTracker(true);
    setStatusMsg('Loaded 10 realistic biometric scans with Center of Finger & single Farthest Delta landmarks.');
  };

  const analyzeSingleFingerGemini = async (
    code: FingerCode,
    opts?: { silentStatus?: boolean }
  ): Promise<boolean> => {
    const f = fingers[code];
    const imgData = useEnhanced ? f.enhancedImageDataUrl || f.imageDataUrl : f.imageDataUrl;
    if (!imgData) {
      setErrorBanner(`Please upload or load a scan for ${code} before running Auto-Detect.`);
      return false;
    }
    setAiBusy(true);
    setErrorBanner(null);
    try {
      const extraAngles = (['C', 'L', 'R'] as FingerAngle[])
        .map((ang) => {
          const scan = f.angles?.[ang];
          if (!scan) return null;
          const src = useEnhanced ? scan.enhancedImageDataUrl || scan.imageDataUrl : scan.imageDataUrl;
          return src ? { angle: ang, imageBase64: src, mimeType: extractDataUrlMime(src) } : null;
        })
        .filter((x): x is { angle: FingerAngle; imageBase64: string; mimeType: string } => Boolean(x));

      const res = await apiFetch('/api/ai/fingerprint-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgData,
          mimeType: extractDataUrlMime(imgData),
          fingerCode: code,
          ruleHint: f.aiRuleHint,
          angles: extraAngles,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'AI fingerprint auto-detection failed');
        return false;
      }
      const top3: Array<{ code: PatternCode; confidence: number; reason: string }> = (data.top3 || []).map(
        (t: { code: string; confidence: number; reason: string }) => ({
          code: (PATTERN_CATALOG[t.code as PatternCode] ? t.code : 'L') as PatternCode,
          confidence: Number(t.confidence || 0.7),
          reason: t.reason || '',
        })
      );
      const best = top3[0];
      const suggestedPattern: PatternCode = best?.code || f.pattern;
      const suggestedFamily = PATTERN_CATALOG[suggestedPattern]?.family || 'Loop';
      const resolvedRc =
        suggestedPattern === 'X1' || suggestedPattern === 'X2'
          ? 0
          : Number(data.suggestedRc ?? f.rc);
      updateFinger(code, {
        aiTop3: top3,
        aiConfidence: best?.confidence ?? 0.75,
        aiRuleHint: data.detectedRuleHint || f.aiRuleHint,
        aiSuggestedRc: resolvedRc,
        pattern: suggestedPattern,
        rc: resolvedRc,
        coreXY: data.coreXY || f.coreXY,
        deltaXY: data.deltaXY || f.deltaXY,
        delta2XY: null,
        operatorConfirmed: false,
      });
      setShowAutoDetectPanel(true);
      if (!opts?.silentStatus) {
        setStatusMsg(
          `AI Auto-Detect for ${code}: ${suggestedFamily} (${suggestedPattern} · ${Math.round(
            (best?.confidence ?? 0.75) * 100
          )}% confidence, RC ${resolvedRc}). Confirm or edit below.`
        );
      }
      return true;
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Network error calling AI fingerprint detector.');
      return false;
    } finally {
      setAiBusy(false);
    }
  };

  const analyzeAllWithGemini = async () => {
    setErrorBanner(null);
    const withImages = FINGER_LIST.filter(({ code }) => Boolean(fingers[code].imageDataUrl));
    if (withImages.length === 0) {
      setErrorBanner('Upload fingerprint scans (or click Load 10 Samples) before running Auto-Detect Fingerprint Type.');
      return;
    }
    setShowAutoDetectPanel(true);
    let successCount = 0;
    for (let i = 0; i < withImages.length; i++) {
      const { code } = withImages[i];
      setAiProgress(`Auto-Detecting ${code} (${i + 1}/${withImages.length})…`);
      const ok = await analyzeSingleFingerGemini(code, { silentStatus: true });
      if (!ok) break;
      successCount += 1;
    }
    setAiProgress(null);
    if (successCount > 0) {
      setStatusMsg(
        `AI Auto-Detect suggested pattern types for ${successCount} finger(s). Review, edit if needed, and confirm each finger below.`
      );
    }
  };

  const confirmAllAiSuggestions = () => {
    setFingers((prev) => {
      const next = { ...prev };
      FINGER_LIST.forEach(({ code }) => {
        if (next[code].imageDataUrl || (next[code].aiTop3 && next[code].aiTop3.length > 0)) {
          next[code] = { ...next[code], operatorConfirmed: true };
        }
      });
      return next;
    });
    setStatusMsg('Confirmed AI pattern suggestions across all scanned fingers.');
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
      const engineFingers = {} as DmitEngineInputPayload['fingers'];
      FINGER_LIST.forEach(({ code }) => {
        const f = fingers[code];
        engineFingers[code] = {
          pattern: (f?.pattern || 'L') as PatternCode,
          rc: Number(f?.rc ?? 14),
        };
      });
      const engineInput: DmitEngineInputPayload = {
        name: currentMember.name,
        gender: currentMember.gender === 'Female' ? 'Female' : 'Male',
        dob: currentMember.dob || '',
        reportDate: currentMember.reportDate || new Date().toISOString().slice(0, 10),
        clientCode: currentMember.memberNo || '',
        fatherName: currentMember.fatherName || '',
        motherName: currentMember.motherName || '',
        mobile: currentMember.mobile || '',
        email: currentMember.email || '',
        address: currentMember.address || currentMember.pob || currentMember.city || '',
        counsellor: currentMember.counsellor || '',
        centre: currentMember.centre || 'Arch Point Wellness',
        atdLeft: Number(atd?.leftDeg ?? 40),
        atdRight: Number(atd?.rightDeg ?? 40),
        fingers: engineFingers,
      };
      const computedReport = computeDMIT(engineInput);

      const res = await apiFetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: currentMember.id,
          fingers,
          atd,
          dmitOptions: { cqAqMode },
          dmitInput: engineInput,
          dmitReport: computedReport,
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
      onAssessmentSaved(json.assessment, json.member, json.report);
      setStatusMsg(
        lock
          ? `Assessment locked & DMIT report computed for ${currentMember.name}.`
          : `Draft assessment saved for ${currentMember.name}.`
      );
      if (lock) setSubTab('analysis');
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
      const res = await apiFetch('/api/ai/handwriting-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: handwriting.imageDataUrl,
          mimeType: extractDataUrlMime(handwriting.imageDataUrl),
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

  const totalTfrcPreview = FINGER_LIST.reduce((sum, { code }) => sum + (fingers[code]?.rc || 0), 0);
  const uploadedScanCount = FINGER_LIST.filter(({ code }) => Boolean(fingers[code]?.imageDataUrl)).length;
  const hasAnyAiResults = FINGER_LIST.some(({ code }) => Boolean(fingers[code].aiTop3?.length));

  const dmit = existingAssessment?.dmitResults;

  if (isFranchiseScanOnly) {
    return (
      <FranchiseScanPortal
        members={activeMembers}
        assessments={assessments}
        selectedMemberId={selectedMemberId}
        franchiseCentre={franchiseCentre}
        onAssessmentSaved={(savedAssessment, updatedMember) =>
          onAssessmentSaved(savedAssessment, updatedMember)
        }
        onOpenNewClient={() => onOpenNewClient?.()}
        onOpenReports={onOpenReportForMember}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Clean Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h1 className="font-display text-[26px] font-semibold leading-tight text-[#1A1A1A]">
              Assessments
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12.5px] text-[#6E655C]">
              <span>{currentMember ? `${currentMember.memberNo || 'Client'} · ${currentMember.name}` : 'New / Custom Client'}</span>
              {subTab !== 'new_dmit' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num tabular-nums">
                    TFRC <strong className="text-[#1A1A1A]">{totalTfrcPreview}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num tabular-nums">
                    Confirmed <strong className="text-[#2E7D4F]">{aiAgreementStats.confirmed}/10</strong>
                  </span>
                </>
              )}
            </p>
          </div>

          {subTab !== 'new_dmit' && (
            <select
              value={currentMember?.id || ''}
              onChange={(e) => setMemberId(e.target.value)}
              aria-label="Select Client"
              className="min-w-[240px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium text-[#1A1A1A]"
            >
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNo || 'No ID'} — {m.name}
                  {m.franchiseCentre ? ` [Franchise: ${m.franchiseCentre}]` : ''}
                </option>
              ))}
            </select>
          )}
          {subTab !== 'new_dmit' && currentMember?.franchiseCentre && (
            <span className="rounded-md border border-[#C9A227]/60 bg-[#F6ECC9]/60 px-2.5 py-1 text-[12px] font-medium text-[#4F1519]">
              Franchise Scan Intake: {currentMember.franchiseCentre}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {subTab !== 'new_dmit' && (
            <button
              type="button"
              onClick={() => setSubTab('new_dmit')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#F3E6E4] px-3.5 py-2 text-[13px] font-medium text-[#6B1E24] hover:bg-[#EBDBD8] whitespace-nowrap"
            >
              <Calculator className="h-4 w-4" />
              New DMIT Assessment
            </button>
          )}
          {subTab !== 'new_dmit' && !sidePanelOpen && (
            <button
              type="button"
              onClick={() => setSidePanelOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3.5 py-2 text-[13px] font-medium text-[#6B1E24] hover:border-[#6B1E24] whitespace-nowrap"
            >
              <PanelLeftOpen className="h-4 w-4" />
              Fingerprint Controls
            </button>
          )}
          {subTab !== 'new_dmit' && (
            <>
              <button
                type="button"
                disabled={saving || !currentMember}
                onClick={() => handleSaveOrLock(false)}
                className="rounded-lg border border-[#E7DFCF] bg-white px-4 py-2 text-[13px] font-medium text-[#1A1A1A] hover:border-[#8A7F72] disabled:opacity-50 whitespace-nowrap"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSaveOrLock(true)}
                disabled={saving || !currentMember}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50 whitespace-nowrap"
              >
                <Lock className="h-4 w-4" />
                {saving ? 'Computing…' : 'Lock & Compute'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabbed Navigation: New DMIT Assessment · Scans · Analysis · Recommendations */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF]">
        <div className="flex gap-1 overflow-x-auto">
          {(
            [
              ['new_dmit', 'New DMIT Assessment', Calculator],
              ['scans', 'Scans', Sparkles],
              ['analysis', 'Analysis', BarChart3],
              ['recommendations', 'Recommendations', Lightbulb],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-2 border-b-2 px-5 py-2.5 text-[13.5px] font-medium whitespace-nowrap transition ${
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

        {subTab !== 'new_dmit' && (
          <button
            type="button"
            onClick={() => setSidePanelOpen((o) => !o)}
            className={`mb-1.5 inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-[12px] font-medium whitespace-nowrap ${
              sidePanelOpen
                ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                : 'border-[#E7DFCF] bg-white text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {sidePanelOpen ? 'Hide Finger Panel' : 'Show Finger Panel'}
          </button>
        )}
      </div>

      {errorBanner && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2 text-[12.5px] text-[#2E7D4F]">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss notice">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE: Dedicated Fingerprint Side-Panel + Pure Phase Stage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {subTab !== 'new_dmit' && sidePanelOpen && (
          <div className="lg:col-span-4 lg:sticky lg:top-4">
            <FingerprintSidePanel
              fingerList={FINGER_LIST}
              leftHandOrder={LEFT_HAND_ORDER}
              rightHandOrder={RIGHT_HAND_ORDER}
              fingers={fingers}
              activeFingerIdx={activeFingerIdx}
              onSelectFingerIdx={(idx) => {
                setActiveFingerIdx(idx);
                if (subTab !== 'scans') setSubTab('scans');
              }}
              onUpdateFinger={updateFinger}
              flaggedReview={flaggedReview}
              onToggleFlag={(code) =>
                setFlaggedReview((prev) => ({ ...prev, [code]: !prev[code] }))
              }
              uploadedScanCount={uploadedScanCount}
              batchBusy={batchBusy}
              scanViewMode={scanViewMode}
              onSwitchScanViewMode={handleSwitchScanViewMode}
              onBatchUploadFiles={(files) => {
                setSubTab('scans');
                handleBatchUploadFiles(files);
              }}
              onLoadSampleSet={() => {
                setSubTab('scans');
                handleLoadSampleSet();
              }}
              show10FingerTracker={show10FingerTracker}
              onToggle10FingerTracker={() => {
                setSubTab('scans');
                setShow10FingerTracker((s) => !s);
              }}
              aiBusy={aiBusy}
              aiProgress={aiProgress}
              onAnalyzeSingleFinger={(code) => {
                setSubTab('scans');
                analyzeSingleFingerGemini(code);
              }}
              onAnalyzeAllFingers={() => {
                setSubTab('scans');
                analyzeAllWithGemini();
              }}
              hasAnyAiResults={hasAnyAiResults}
              showAutoDetectPanel={showAutoDetectPanel}
              onToggleAutoDetectPanel={() => {
                setSubTab('scans');
                setShowAutoDetectPanel((v) => !v);
              }}
              cqAqMode={cqAqMode}
              onChangeCqAqMode={setCqAqMode}
              atd={atd}
              onChangeAtd={setAtd}
              atdActiveHand={atdActiveHand}
              atdNextPt={atdNextPt}
              onSelectAtdHand={(hand) => {
                setAtdActiveHand(hand);
                setAtdNextPt('a');
              }}
              onAtdCanvasClick={handleAtdClick}
              onOpenAssistance={() => setAssistanceOpen(true)}
              onOpenPatternGallery={() => setPatternGalleryOpen(true)}
              onCollapsePanel={() => setSidePanelOpen(false)}
            />
          </div>
        )}

        {/* MAIN ASSESSMENT STAGE */}
        <div
          className={
            subTab !== 'new_dmit' && sidePanelOpen
              ? 'lg:col-span-8 space-y-5'
              : 'lg:col-span-12 space-y-5'
          }
        >
          {/* PHASE 0: NEW DMIT ASSESSMENT */}
          {subTab === 'new_dmit' && (
            <NewDmitAssessmentForm
              members={members}
              assessments={assessments}
              selectedMemberId={memberId}
              actorRole={role}
              onSelectMemberId={(id) => setMemberId(id)}
              onAssessmentSaved={onAssessmentSaved}
              onOpenAnalysis={() => setSubTab('analysis')}
              onOpenReport={hasCapability(role, 'report.read') ? onOpenReportForMember : undefined}
            />
          )}

          {/* PHASE 1: SCANS */}
          {subTab === 'scans' && (
            <div className="space-y-5">
              {batchBusy && (
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div key={idx} className="space-y-2 rounded-lg border border-[#E7DFCF] p-2.5">
                      <SkeletonBlock className="h-3.5 w-20" />
                      <SkeletonBlock className="h-24 w-full rounded" />
                    </div>
                  ))}
                </div>
              )}

              {/* Staged Batch Verification Carousel */}
              {stagedScans.length > 0 && !batchBusy && (() => {
                const safeIdx = Math.max(0, Math.min(carouselIdx, stagedScans.length - 1));
                const currentScan = stagedScans[safeIdx];
                const slotKey = `${currentScan.assignedFinger}-${currentScan.assignedAngle}`;
                const hasCollision = (stagedSummary.slotCounts.get(slotKey) || 0) > 1;
                const assignedMeta = FINGER_LIST.find((f) => f.code === currentScan.assignedFinger);

                return (
                  <div className="rounded-xl border border-[#6B1E24]/35 bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] pb-3">
                      <div>
                        <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                          Verify Uploaded Scans ({stagedScans.length} Staged · {stagedSummary.fingerCount}/10 Fingers)
                        </h3>
                        <p className="text-[12.5px] text-[#6E655C]">
                          {stagedSummary.unverifiedCount > 0
                            ? `${stagedSummary.unverifiedCount} awaiting confirmation`
                            : 'All scans verified'}
                          {stagedSummary.duplicateCount > 0
                            ? ` · ${stagedSummary.duplicateCount} duplicate slot(s)`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setStagedScans((prev) => prev.map((s) => ({ ...s, verified: true })))
                          }
                          className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                        >
                          Verify All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStagedScans([]);
                            setCarouselIdx(0);
                          }}
                          className="rounded-lg border border-[#E7DFCF] px-3 py-1.5 text-[12px] font-medium text-[#6E655C] hover:text-[#B42318] whitespace-nowrap"
                        >
                          Discard
                        </button>
                        <button
                          type="button"
                          onClick={finalizeStagedBatch}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D4F] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#246640] whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Finalize &amp; Load ({stagedScans.length})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                      <div className="flex flex-col items-center justify-between rounded-xl bg-[#FAF6EF] p-4 lg:col-span-5">
                        <div className="mb-2 flex w-full items-center justify-between text-[12px]">
                          <span className="font-mono-num font-semibold text-[#6B1E24] tabular-nums">
                            {safeIdx + 1} / {stagedScans.length}
                          </span>
                          <span className="max-w-[180px] truncate font-mono-num text-[#6E655C]">
                            {currentScan.filename}
                          </span>
                        </div>

                        <div className="flex w-full items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setCarouselIdx((i) => (i - 1 + stagedScans.length) % stagedScans.length)
                            }
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E7DFCF] bg-white text-[#1A1A1A] hover:border-[#6B1E24]"
                            aria-label="Previous scan"
                          >
                            <ChevronLeft className="h-5 w-5" />
                          </button>

                          <div className="h-52 w-52 overflow-hidden rounded-lg border border-[#E7DFCF] bg-[#0F0F12]">
                            <img
                              src={useEnhanced ? currentScan.enhancedImageDataUrl : currentScan.imageDataUrl}
                              alt={currentScan.filename}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={() => setCarouselIdx((i) => (i + 1) % stagedScans.length)}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E7DFCF] bg-white text-[#1A1A1A] hover:border-[#6B1E24]"
                            aria-label="Next scan"
                          >
                            <ChevronRight className="h-5 w-5" />
                          </button>
                        </div>

                        <div className="mt-2.5 flex w-full items-center justify-between text-[12px] text-[#6E655C]">
                          <span className="font-mono-num tabular-nums">
                            Clarity {currentScan.quality.score}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setUseEnhanced((u) => !u)}
                            className="font-medium text-[#6B1E24] hover:underline"
                          >
                            {useEnhanced ? 'Show Raw' : 'Enhance'}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
                        <div className="space-y-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[12px] text-[#6E655C]">Assigned Slot</p>
                              <h4 className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                                {assignedMeta?.shortName || currentScan.assignedFinger} ·{' '}
                                <span className="text-[#6B1E24]">
                                  {currentScan.assignedAngle === 'C'
                                    ? 'Center (C)'
                                    : currentScan.assignedAngle === 'L'
                                    ? 'Left (L)'
                                    : 'Right (R)'}
                                </span>
                              </h4>
                            </div>
                            <span
                              className={`font-mono-num text-[12px] font-medium ${
                                currentScan.autoDetectedFinger ? 'text-[#2E7D4F]' : 'text-[#B7791F]'
                              }`}
                            >
                              {currentScan.autoDetectedFinger
                                ? `Matched ${currentScan.autoDetectedFinger}·${currentScan.autoDetectedAngle}`
                                : 'Verify finger slot'}
                            </span>
                          </div>

                          {hasCollision && (
                            <div className="flex items-center gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B42318]">
                              <AlertTriangle className="h-4 w-4 shrink-0" />
                              <span>
                                Duplicate scan in{' '}
                                <strong className="font-mono-num">
                                  {currentScan.assignedFinger}·{currentScan.assignedAngle}
                                </strong>
                                .
                              </span>
                            </div>
                          )}

                          <div>
                            <p className="mb-1.5 text-[12px] font-medium text-[#6E655C]">Finger Slot</p>
                            <div className="grid grid-cols-5 gap-1.5">
                              {[...LEFT_HAND_ORDER, ...RIGHT_HAND_ORDER].map((code) => (
                                <button
                                  key={`reassign-${code}`}
                                  type="button"
                                  onClick={() =>
                                    updateStagedScan(currentScan.id, {
                                      assignedFinger: code,
                                      verified: true,
                                    })
                                  }
                                  className={`rounded-md border px-2 py-1.5 font-mono-num text-[12px] font-semibold transition ${
                                    currentScan.assignedFinger === code
                                      ? 'border-[#6B1E24] bg-[#6B1E24] text-white'
                                      : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
                                  }`}
                                >
                                  {code}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[12px] font-medium text-[#6E655C]">Angle:</span>
                            {(
                              [
                                ['C', 'Center (C)'],
                                ['L', 'Left (L)'],
                                ['R', 'Right (R)'],
                              ] as const
                            ).map(([ang, label]) => (
                              <button
                                key={ang}
                                type="button"
                                onClick={() =>
                                  updateStagedScan(currentScan.id, {
                                    assignedAngle: ang,
                                    verified: true,
                                  })
                                }
                                className={`rounded-md border px-3 py-1 text-[12px] font-medium transition ${
                                  currentScan.assignedAngle === ang
                                    ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                                    : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E7DFCF] pt-3">
                          <button
                            type="button"
                            onClick={() => removeStagedScan(currentScan.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] px-3 py-1.5 text-[12px] font-medium text-[#B42318] hover:bg-[#FEF2F2] whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateStagedScan(currentScan.id, { verified: true });
                              if (safeIdx < stagedScans.length - 1) {
                                setCarouselIdx(safeIdx + 1);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                          >
                            <Check className="h-4 w-4" />
                            {safeIdx < stagedScans.length - 1 ? 'Verify & Next →' : 'Mark Verified'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pt-1">
                      {stagedScans.map((item, idx) => {
                        const isActive = idx === safeIdx;
                        const dup =
                          (stagedSummary.slotCounts.get(
                            `${item.assignedFinger}-${item.assignedAngle}`
                          ) || 0) > 1;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setCarouselIdx(idx)}
                            className={`flex w-20 shrink-0 flex-col rounded-lg border p-1 text-left transition ${
                              isActive
                                ? 'border-[#6B1E24] bg-[#F3E6E4]'
                                : dup
                                ? 'border-[#B42318]/60 bg-[#FEF2F2]'
                                : item.verified
                                ? 'border-[#2E7D4F]/40 bg-white'
                                : 'border-[#B7791F] bg-[#F6ECC9]/40'
                            }`}
                          >
                            <div className="h-12 w-full overflow-hidden rounded bg-[#0F0F12]">
                              <img
                                src={useEnhanced ? item.enhancedImageDataUrl : item.imageDataUrl}
                                alt={item.filename}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-contain"
                              />
                            </div>
                            <div className="mt-1 flex items-center justify-between font-mono-num text-[10px] font-semibold">
                              <span className="text-[#6B1E24]">
                                {item.assignedFinger}·{item.assignedAngle}
                              </span>
                              {dup ? (
                                <AlertTriangle className="h-2.5 w-2.5 text-[#B42318]" />
                              ) : item.verified ? (
                                <Check className="h-2.5 w-2.5 text-[#2E7D4F]" />
                              ) : (
                                <span className="text-[#B7791F]">?</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Optional AI Auto-Detect Review Matrix */}
              {showAutoDetectPanel && stagedScans.length === 0 && (
                <div className="rounded-xl border border-[#C9A227]/45 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-2.5">
                    <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                      AI Pattern Suggestions
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={confirmAllAiSuggestions}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640] whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm All
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAutoDetectPanel(false)}
                        className="rounded-lg p-1 text-[#6E655C] hover:bg-[#FAF6EF]"
                        aria-label="Close AI Suggestions"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {FINGER_LIST.map(({ code }, idx) => {
                      const f = fingers[code];
                      const activeCat = PATTERN_CATALOG[f.pattern] || PATTERN_CATALOG.L;
                      const confPct =
                        typeof f.aiConfidence === 'number'
                          ? Math.round(f.aiConfidence * 100)
                          : f.aiTop3?.[0]
                          ? Math.round(f.aiTop3[0].confidence * 100)
                          : null;

                      return (
                        <div
                          key={`ai-row-${code}`}
                          className={`rounded-lg border p-2.5 space-y-2 ${
                            f.operatorConfirmed
                              ? 'border-[#2E7D4F]/45 bg-[#2E7D4F]/5'
                              : 'border-[#E7DFCF] bg-[#FAF6EF]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11.5px]">
                            <button
                              type="button"
                              onClick={() => setActiveFingerIdx(idx)}
                              className="font-mono-num font-bold text-[#6B1E24] hover:underline"
                            >
                              {code} · {activeCat.family}
                            </button>
                            {confPct !== null && (
                              <span className="font-mono-num text-[#6E655C] tabular-nums">{confPct}%</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Edit pattern for ${code}`}
                              value={f.pattern}
                              onChange={(e) => {
                                const nextPat = e.target.value as PatternCode;
                                updateFinger(code, {
                                  pattern: nextPat,
                                  rc: nextPat === 'X1' || nextPat === 'X2' ? 0 : f.rc,
                                  operatorConfirmed: false,
                                });
                              }}
                              className="min-w-0 flex-1 rounded border border-[#E7DFCF] bg-white px-1.5 py-1 text-[11.5px]"
                            >
                              {PATTERN_CODES.map((c) => (
                                <option key={c} value={c}>
                                  {c} · {PATTERN_CATALOG[c].name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => updateFinger(code, { operatorConfirmed: !f.operatorConfirmed })}
                              className={`rounded px-2 py-1 text-[11px] font-medium ${
                                f.operatorConfirmed
                                  ? 'bg-[#2E7D4F] text-white'
                                  : 'bg-[#6B1E24] text-white'
                              }`}
                            >
                              {f.operatorConfirmed ? 'OK' : 'Confirm'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional 10-Finger 3-Angle Sheet */}
              {show10FingerTracker && !batchBusy && stagedScans.length === 0 && (
                <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] pb-2.5">
                    <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                      10-Finger Scan Sheet ({scanViewMode === 'best' ? 'Best Clarity' : 'Center C'})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShow10FingerTracker(false)}
                      className="rounded-lg p-1 text-[#6E655C] hover:bg-[#FAF6EF]"
                      aria-label="Close 10-finger sheet"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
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
                          className={`flex flex-col rounded-lg border p-2.5 ${
                            activeFingerIdx === idx
                              ? 'border-[#6B1E24] bg-[#F3E6E4]/35'
                              : 'border-[#E7DFCF] bg-[#FAF6EF]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11.5px]">
                            <button
                              type="button"
                              onClick={() => setActiveFingerIdx(idx)}
                              className="font-semibold text-[#6B1E24] hover:underline"
                            >
                              {shortName}
                            </button>
                            <span className="font-mono-num text-[#6E655C]">
                              {activeAng} {f.quality ? `${f.quality.score}%` : ''}
                            </span>
                          </div>

                          {!isExp ? (
                            <button
                              type="button"
                              onClick={() => setActiveFingerIdx(idx)}
                              className="mt-1.5 h-24 w-full overflow-hidden rounded border border-[#E7DFCF] bg-[#0F0F12]"
                            >
                              {displayedImg ? (
                                <img
                                  src={displayedImg}
                                  alt={`${code} scan`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <span className="flex h-full items-center justify-center text-[11px] text-[#8A7F72]">
                                  No scan
                                </span>
                              )}
                            </button>
                          ) : (
                            <div className="mt-1.5 grid grid-cols-3 gap-1">
                              {(['C', 'L', 'R'] as FingerAngle[]).map((ang) => {
                                const scan = f.angles?.[ang];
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
                                    className={`flex flex-col items-center rounded border p-0.5 ${
                                      activeAng === ang ? 'border-[#6B1E24] bg-white' : 'border-[#E7DFCF]'
                                    } disabled:opacity-40`}
                                  >
                                    <div className="h-16 w-full overflow-hidden rounded bg-[#0F0F12]">
                                      {scan && (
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
                                      )}
                                    </div>
                                    <span className="font-mono-num text-[10px] font-semibold">{ang}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="mt-2 flex items-center justify-between text-[11px]">
                            <span className="font-mono-num font-semibold text-[#1A1A1A]">
                              {f.pattern} · RC {f.rc}
                            </span>
                            {hasMulti && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpanded3Angles((prev) => ({ ...prev, [code]: !isExp }))
                                }
                                className="font-medium text-[#6B1E24] hover:underline"
                              >
                                {isExp ? '1 View' : '3 Angles'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Focused Scan Canvas + Pattern Reference */}
              {stagedScans.length === 0 && (
                <div className="space-y-4">
                  <RidgeCounterViewer
                    fingerCode={activeFingerCode}
                    fingerLabel={FINGER_LIST[activeFingerIdx].label}
                    finger={activeFinger}
                    useEnhanced={useEnhanced}
                    onToggleEnhanced={() => setUseEnhanced((u) => !u)}
                    onUpdateFinger={(patch) => updateFinger(activeFingerCode, patch)}
                    onBatchUploadFiles={handleBatchUploadFiles}
                    onOpenAssistance={() => setAssistanceOpen(true)}
                  />
                  <div className="rounded-xl border border-[#E7DFCF] bg-white px-5 pb-5">
                    <PatternGuidancePanel
                      activeFingerCode={activeFingerCode}
                      selectedPattern={activeFinger.pattern}
                      onOpenPatternGallery={() => setPatternGalleryOpen(true)}
                      onSelectPattern={(code) =>
                        updateFinger(activeFingerCode, {
                          pattern: code,
                          rc: code === 'X1' || code === 'X2' ? 0 : activeFinger.rc,
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PHASE 2: ANALYSIS (DMIT · Astrology & Lo Shu · Handwriting) */}
          {subTab === 'analysis' && (
            <div className="space-y-5">
              {/* Clean Lens Switcher inside Analysis */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-[#E7DFCF] bg-white p-1">
                  {(
                    [
                      ['dmit', 'DMIT & 3D Brain', Brain],
                      ['astro', 'Astrology & Lo Shu', Compass],
                      ['handwriting', 'Handwriting', PenTool],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAnalysisSection(id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition ${
                        analysisSection === id
                          ? 'bg-[#6B1E24] text-white'
                          : 'text-[#6E655C] hover:text-[#1A1A1A]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                {dmit && (
                  <button
                    type="button"
                    onClick={() => setSubTab('recommendations')}
                    className="text-[12.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap"
                  >
                    View Recommendations →
                  </button>
                )}
              </div>

              {/* Analysis Lens 1: DMIT & 3D Brain (Complete Arch Point Wellness Profile) */}
              {analysisSection === 'dmit' && (
                <>
                  {!dmit ? (
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-10 text-center space-y-3">
                      <p className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                        No DMIT Analysis Computed Yet
                      </p>
                      <p className="mx-auto max-w-md text-[13.5px] text-[#6E655C]">
                        Verify fingerprint patterns and ridge counts in the side-panel, then compute the cortical lobe, MI, DISC, SWOT, RIASEC, and quotient matrices.
                      </p>
                      <button
                        type="button"
                        disabled={saving || !currentMember}
                        onClick={() => handleSaveOrLock(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                      >
                        <Lock className="h-4 w-4" />
                        Lock &amp; Compute Analysis
                      </button>
                    </div>
                  ) : (
                    <DmitFullAnalysisView
                      dmit={dmit}
                      fingers={fingers}
                      onJumpToRecommendations={() => setSubTab('recommendations')}
                    />
                  )}
                </>
              )}

              {/* Analysis Lens 2: Astrology & Lo Shu Grid */}
              {analysisSection === 'astro' && liveAstro && liveNumero && currentMember && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
                    <p className="text-[12px] text-[#6E655C]">
                      {formatDateIN(currentMember.dob)} · {currentMember.tob || '12:00'} ·{' '}
                      {currentMember.pob || currentMember.city || 'Jaipur'}
                    </p>
                    <h3 className="mt-0.5 font-display text-[19px] font-semibold text-[#1A1A1A]">
                      Vedic Kundli &amp; Mahadasha
                    </h3>

                    <dl className="mt-4 divide-y divide-[#E7DFCF] text-[13.5px]">
                      <div className="flex justify-between py-2">
                        <dt className="text-[#6E655C]">Moon Rashi</dt>
                        <dd className="font-semibold text-[#1A1A1A]">{liveAstro.rashi}</dd>
                      </div>
                      <div className="flex justify-between py-2">
                        <dt className="text-[#6E655C]">Janma Nakshatra</dt>
                        <dd className="font-semibold text-[#1A1A1A]">
                          {liveAstro.nakshatra} (Pada {liveAstro.pada})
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
                        <dt className="text-[#6E655C]">Sade Sati</dt>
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
                    <h3 className="font-display text-[19px] font-semibold text-[#1A1A1A]">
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

                    <div className="mx-auto mt-4 grid max-w-[240px] grid-cols-3 gap-2">
                      {[4, 9, 2, 3, 5, 7, 8, 1, 6].map((digit) => {
                        const count = liveNumero.loshuCounts[digit] || 0;
                        return (
                          <div
                            key={digit}
                            className={`flex h-14 flex-col items-center justify-center rounded-lg border ${
                              count > 0
                                ? 'border-[#6B1E24]/40 bg-[#F3E6E4]'
                                : 'border-dashed border-[#E7DFCF] bg-[#FAF6EF]'
                            }`}
                          >
                            <span className="font-mono-num text-[16px] font-bold text-[#6B1E24]">
                              {count > 0 ? String(digit).repeat(Math.min(count, 4)) : '—'}
                            </span>
                            <span className="text-[10px] text-[#6E655C]">Pos {digit}</span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 space-y-1 text-[13px] text-[#6E655C]">
                      <p>
                        <strong className="text-[#1A1A1A]">Missing Numbers:</strong>{' '}
                        {liveNumero.missingNumbers.length
                          ? liveNumero.missingNumbers.join(', ')
                          : 'None'}
                      </p>
                      <p>
                        <strong className="text-[#1A1A1A]">Arrows of Strength:</strong>{' '}
                        {liveNumero.arrowsOfStrength.length
                          ? liveNumero.arrowsOfStrength.join(' · ')
                          : 'Balanced distribution'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Analysis Lens 3: Handwriting Graphology */}
              {analysisSection === 'handwriting' && (
                <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#E7DFCF] bg-white p-5 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-5">
                    <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                      Handwriting Sample
                    </h3>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#8A7F72] bg-[#FAF6EF] p-5 text-center hover:border-[#6B1E24]">
                      <span className="text-[13px] font-medium text-[#1A1A1A]">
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
                        className="max-h-56 w-full rounded-lg border border-[#E7DFCF] object-contain"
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
                      Graphology Observations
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

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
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
                        <span>Include in final report</span>
                      </label>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveOrLock(Boolean(existingAssessment?.locked))}
                        className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PHASE 3: RECOMMENDATIONS & REPORTING */}
          {subTab === 'recommendations' && (
            <div className="space-y-5">
              {!dmit || !currentMember ? (
                <div className="rounded-xl border border-[#E7DFCF] bg-white p-10 text-center space-y-3">
                  <p className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                    Compute Assessment to View Recommendations
                  </p>
                  <p className="mx-auto max-w-md text-[13.5px] text-[#6E655C]">
                    Stream fit, 17-domain career guide, VAK study habits, acquiring methods, leadership style, and holistic counselling remedies are generated once you run Lock &amp; Compute.
                  </p>
                  <button
                    type="button"
                    disabled={saving || !currentMember}
                    onClick={() => handleSaveOrLock(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    <Lock className="h-4 w-4" />
                    Lock &amp; Compute Assessment
                  </button>
                </div>
              ) : (
                <DmitRecommendationsView
                  dmit={dmit}
                  currentMember={currentMember}
                  liveAstro={liveAstro}
                  liveNumero={liveNumero}
                  onOpenReportForMember={hasCapability(role, 'report.read') ? onOpenReportForMember : undefined}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <PatternGalleryModal
        open={patternGalleryOpen}
        onClose={() => setPatternGalleryOpen(false)}
        activeFingerCode={activeFingerCode}
        selectedPattern={activeFinger.pattern}
        onSelectPattern={(code) =>
          updateFinger(activeFingerCode, {
            pattern: code,
            rc: code === 'X1' || code === 'X2' ? 0 : activeFinger.rc,
          })
        }
      />

      <AssessmentAssistanceModal
        open={assistanceOpen}
        onClose={() => setAssistanceOpen(false)}
        fingerList={FINGER_LIST}
        activeFingerIdx={activeFingerIdx}
        onSelectFingerIdx={setActiveFingerIdx}
        fingers={fingers}
        useEnhanced={useEnhanced}
        onToggleEnhanced={() => setUseEnhanced((u) => !u)}
        onUpdateFinger={updateFinger}
        onBatchUploadFiles={(files) => handleBatchUploadFiles(files, { immediate: true })}
        onLoadSampleSet={handleLoadSampleSet}
      />
    </div>
  );
};
