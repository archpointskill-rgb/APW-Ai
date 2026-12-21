import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileCheck2,
  FolderUp,
  Hand,
  Lock,
  PenTool,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
} from 'lucide-react';
import type {
  Assessment,
  FingerAngle,
  FingerCode,
  FingerInput,
  Member,
} from '../types/ekasa.ts';
import {
  extractFilesFromDataTransfer,
  finalizeStagedScansIntoFingers,
  stageBatchFingerprintFiles,
} from '../lib/fingerprintBatchParser.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { formatDateIN } from '../lib/formatters.ts';

interface FranchiseScanPortalProps {
  members: Member[];
  assessments: Assessment[];
  selectedMemberId?: string;
  franchiseCentre?: string;
  onAssessmentSaved: (assessment: Assessment, updatedMember: Member) => void;
  onOpenNewClient: () => void;
  onOpenReports: (memberId: string) => void;
}

const FINGERS_ORDER: Array<{ code: FingerCode; label: string }> = [
  { code: 'L1', label: 'Left Thumb (L1)' },
  { code: 'L2', label: 'Left Index (L2)' },
  { code: 'L3', label: 'Left Middle (L3)' },
  { code: 'L4', label: 'Left Ring (L4)' },
  { code: 'L5', label: 'Left Little (L5)' },
  { code: 'R1', label: 'Right Thumb (R1)' },
  { code: 'R2', label: 'Right Index (R2)' },
  { code: 'R3', label: 'Right Middle (R3)' },
  { code: 'R4', label: 'Right Ring (R4)' },
  { code: 'R5', label: 'Right Little (R5)' },
];

function createEmptyScanFingers(): Record<FingerCode, FingerInput> {
  const rec = {} as Record<FingerCode, FingerInput>;
  FINGERS_ORDER.forEach(({ code }) => {
    rec[code] = {
      finger: code,
      pattern: 'L',
      rc: 0,
    };
  });
  return rec;
}

function readFileAsImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(`Invalid image format: ${file.name}`));
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 800, img.naturalHeight || 800));
        const w = Math.max(120, Math.round((img.naturalWidth || 640) * scale));
        const h = Math.max(120, Math.round((img.naturalHeight || 640) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const FranchiseScanPortal: React.FC<FranchiseScanPortalProps> = ({
  members,
  assessments,
  selectedMemberId,
  franchiseCentre,
  onAssessmentSaved,
  onOpenNewClient,
  onOpenReports,
}) => {
  const activeMembers = useMemo(
    () => members.filter((m) => !m.dpdpDeleted),
    [members]
  );

  const [memberId, setMemberId] = useState<string>(
    selectedMemberId || activeMembers[0]?.id || ''
  );
  const [fingers, setFingers] = useState<Record<FingerCode, FingerInput>>(createEmptyScanFingers);
  const [leftPalmUrl, setLeftPalmUrl] = useState<string>('');
  const [rightPalmUrl, setRightPalmUrl] = useState<string>('');
  const [handwritingUrl, setHandwritingUrl] = useState<string>('');
  const [draggingBatch, setDraggingBatch] = useState(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const batchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (selectedMemberId && activeMembers.some((m) => m.id === selectedMemberId)) {
      setMemberId(selectedMemberId);
    } else if (!memberId && activeMembers.length > 0) {
      setMemberId(activeMembers[0].id);
    }
  }, [selectedMemberId, activeMembers, memberId]);

  const currentMember = useMemo(
    () => activeMembers.find((m) => m.id === memberId) || null,
    [activeMembers, memberId]
  );

  const currentAssessment = useMemo(
    () => assessments.find((a) => a.memberId === memberId) || null,
    [assessments, memberId]
  );

  useEffect(() => {
    setError(null);
    setSubmittedNotice(null);
    setBatchMessage(null);
    if (currentAssessment) {
      const merged = createEmptyScanFingers();
      FINGERS_ORDER.forEach(({ code }) => {
        if (currentAssessment.fingers?.[code]) {
          merged[code] = {
            ...currentAssessment.fingers[code],
            finger: code,
          };
        }
      });
      setFingers(merged);
      setLeftPalmUrl(currentAssessment.atd?.leftImageDataUrl || '');
      setRightPalmUrl(currentAssessment.atd?.rightImageDataUrl || '');
      setHandwritingUrl(currentAssessment.handwriting?.imageDataUrl || '');
    } else {
      setFingers(createEmptyScanFingers());
      setLeftPalmUrl('');
      setRightPalmUrl('');
      setHandwritingUrl('');
    }
  }, [currentAssessment, memberId]);

  const uploadedFingersCount = useMemo(
    () =>
      FINGERS_ORDER.filter(
        ({ code }) => Boolean(fingers[code]?.imageDataUrl || fingers[code]?.angles?.C?.imageDataUrl)
      ).length,
    [fingers]
  );

  const isLockedByHq = Boolean(currentAssessment?.locked);
  const isSharedWithFranchise = Boolean(currentMember?.sharedWithFranchiseAt);

  const handleBatchFiles = async (files: File[]) => {
    if (!files.length || isLockedByHq) return;
    setError(null);
    setBatchMessage('Processing biometric scan files…');
    try {
      const { staged, unmatchedFiles } = await stageBatchFingerprintFiles(files);
      if (staged.length === 0) {
        setBatchMessage(null);
        setError('No readable fingerprint image files were detected in the selection.');
        return;
      }
      const finalized = finalizeStagedScansIntoFingers(staged, fingers, 'center');
      setFingers(finalized.updatedFingers);
      const extra =
        unmatchedFiles.length > 0
          ? ` (${unmatchedFiles.length} file${unmatchedFiles.length > 1 ? 's' : ''} skipped)`
          : '';
      setBatchMessage(
        `Mapped ${finalized.mappedCount} scan image${finalized.mappedCount > 1 ? 's' : ''} across ${finalized.fingerCount} fingers.${extra}`
      );
    } catch (err) {
      setBatchMessage(null);
      setError(err instanceof Error ? err.message : 'Failed to process batch fingerprint scans.');
    }
  };

  const handleSingleFingerUpload = async (code: FingerCode, file: File) => {
    if (isLockedByHq) return;
    setError(null);
    try {
      const { staged } = await stageBatchFingerprintFiles([file]);
      const first = staged[0];
      if (first) {
        setFingers((prev) => ({
          ...prev,
          [code]: {
            ...prev[code],
            finger: code,
            imageDataUrl: first.imageDataUrl,
            enhancedImageDataUrl: first.enhancedImageDataUrl,
            quality: first.quality,
            activeAngle: 'C' as FingerAngle,
            angles: {
              ...(prev[code]?.angles || {}),
              C: {
                angle: 'C',
                filename: file.name,
                imageDataUrl: first.imageDataUrl,
                enhancedImageDataUrl: first.enhancedImageDataUrl,
                quality: first.quality,
              },
            },
          },
        }));
      } else {
        const dataUrl = await readFileAsImageDataUrl(file);
        setFingers((prev) => ({
          ...prev,
          [code]: {
            ...prev[code],
            finger: code,
            imageDataUrl: dataUrl,
          },
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to upload ${code} image.`);
    }
  };

  const handleSubmitScansToHq = async () => {
    if (!currentMember || isLockedByHq) return;
    if (uploadedFingersCount === 0 && !leftPalmUrl && !rightPalmUrl && !handwritingUrl) {
      setError('Please upload at least fingerprint scans before submitting to HQ.');
      return;
    }
    setError(null);
    setSubmittedNotice(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: currentMember.id,
          fingers,
          atd: {
            leftDeg: 0,
            rightDeg: 0,
            leftImageDataUrl: leftPalmUrl || undefined,
            rightImageDataUrl: rightPalmUrl || undefined,
          },
          handwriting: handwritingUrl
            ? {
                imageDataUrl: handwritingUrl,
                pressure: 'Medium',
                slant: 'Vertical',
                baseline: 'Level',
                zoneBalance: '',
                spacing: '',
                counsellorDraft: '',
                confirmed: false,
              }
            : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not submit scans to HQ.');
        return;
      }
      onAssessmentSaved(json.assessment, json.member);
      setSubmittedNotice(
        `Scans submitted to EKASA HQ for ${currentMember.name} (${currentMember.memberNo}). HQ will compute DMIT & EKASA reports and share them with ${
          franchiseCentre || 'your centre'
        }.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error submitting scans.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[#E7DFCF] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              Franchise Partner Scan Intake · {franchiseCentre || 'Partner Centre'}
            </p>
            <h1 className="mt-0.5 font-display text-[24px] font-semibold text-[#1A1A1A]">
              Client Scan Upload to EKASA HQ
            </h1>
            <p className="mt-1 text-[13px] text-[#6E655C]">
              Register your client and upload their 10-finger biometric scans, palm ATD images, and handwriting sample. All DMIT calculations and EKASA narrative reports are generated centrally at HQ.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenNewClient}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
          >
            <UserPlus className="h-4 w-4" />
            Register New Client
          </button>
        </div>

        {/* Client Picker */}
        <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 md:grid-cols-12 md:items-center">
          <div className="md:col-span-6">
            <label className="mb-1 block text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              Select Franchise Client ({activeMembers.length})
            </label>
            {activeMembers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#8A7F72] bg-white px-3 py-2 text-[13px] text-[#6E655C]">
                No clients registered yet. Click &ldquo;Register New Client&rdquo; above to begin.
              </div>
            ) : (
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium text-[#1A1A1A]"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.memberNo}) · {m.serviceTaken || 'EKASA'}
                  </option>
                ))}
              </select>
            )}
          </div>

          {currentMember && (
            <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-6">
              <div className="text-[12.5px] text-[#6E655C]">
                <p>
                  <span className="font-semibold text-[#1A1A1A]">Mobile:</span>{' '}
                  {currentMember.mobileNormalized || currentMember.mobile || '—'}
                </p>
                <p>
                  <span className="font-semibold text-[#1A1A1A]">Scans uploaded:</span>{' '}
                  <span className="font-mono-num font-semibold text-[#6B1E24]">
                    {uploadedFingersCount} / 10 fingers
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isSharedWithFranchise ? (
                  <button
                    type="button"
                    onClick={() => onOpenReports(currentMember.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D4F] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#23633E]"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    Report Shared · Open Vault
                  </button>
                ) : isLockedByHq ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227]/50 bg-[#F6ECC9]/60 px-3 py-1.5 text-[12px] font-semibold text-[#4F1519]">
                    <Lock className="h-3.5 w-3.5" />
                    HQ Processing in Progress
                  </span>
                ) : currentAssessment ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-3 py-1.5 text-[12px] font-semibold text-[#2E7D4F]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Scans Sent · {formatDateIN(currentAssessment.updatedAt.slice(0, 10))}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#6E655C]">
                    Awaiting Scan Upload
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B42318]">
          {error}
        </div>
      )}

      {submittedNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#2E7D4F]/35 bg-[#2E7D4F]/10 px-4 py-3 text-[13px] text-[#2E7D4F]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submittedNotice}</span>
        </div>
      )}

      {batchMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C9A227]/45 bg-[#F6ECC9]/50 px-4 py-2.5 text-[12.5px] text-[#4F1519]">
          <Sparkles className="h-4 w-4 text-[#6B1E24]" />
          <span>{batchMessage}</span>
        </div>
      )}

      {currentMember && (
        <>
          {/* Batch Drag & Drop Scanner Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isLockedByHq) setDraggingBatch(true);
            }}
            onDragLeave={() => setDraggingBatch(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setDraggingBatch(false);
              if (isLockedByHq) return;
              const dropped = await extractFilesFromDataTransfer(e.dataTransfer);
              await handleBatchFiles(dropped);
            }}
            className={`rounded-2xl border-2 border-dashed p-5 transition ${
              isLockedByHq
                ? 'border-[#E7DFCF] bg-[#FAF6EF] opacity-75'
                : draggingBatch
                ? 'border-[#6B1E24] bg-[#F3E6E4]/50'
                : 'border-[#C9A227]/60 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E6E4] text-[#6B1E24]">
                  <FolderUp className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1A1A1A]">
                    Batch Scanner Folder / Multi-File Drop (L1–L5, R1–R5)
                  </h2>
                  <p className="text-[12.5px] text-[#6E655C]">
                    Drop all 10–30 biometric scanner images (<span className="font-mono-num">.bmp, .png, .jpg</span>) at once or click to browse. Files like <span className="font-mono-num">L1ThumbC.bmp</span> auto-map to the matching finger slot.
                  </p>
                </div>
              </div>

              <div>
                <input
                  ref={batchInputRef}
                  type="file"
                  multiple
                  accept="image/*,.bmp"
                  disabled={isLockedByHq}
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    await handleBatchFiles(files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isLockedByHq}
                  onClick={() => batchInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#6B1E24] bg-white px-4 py-2 text-[13px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" />
                  Select Scan Files
                </button>
              </div>
            </div>
          </div>

          {/* 10 Finger Cards (Images Only — Zero DMIT Pattern/RC Calculation) */}
          <div className="rounded-2xl border border-[#E7DFCF] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                10-Finger Biometric Scans ({uploadedFingersCount}/10)
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6E655C]">
                <ShieldCheck className="h-4 w-4 text-[#2E7D4F]" />
                Raw images securely encrypted &amp; routed to HQ
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-5">
              {FINGERS_ORDER.map(({ code, label }) => {
                const f = fingers[code];
                const preview = f?.imageDataUrl || f?.angles?.C?.imageDataUrl;
                const score = f?.quality?.score;
                return (
                  <div
                    key={code}
                    className="flex flex-col justify-between rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12px] font-semibold text-[#1A1A1A]">{label}</span>
                        {preview && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E7D4F]" />
                        )}
                      </div>
                      <div className="mt-2 flex h-28 items-center justify-center overflow-hidden rounded-lg border border-[#E7DFCF] bg-white">
                        {preview ? (
                          <img
                            src={preview}
                            alt={label}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="text-center text-[11px] text-[#8A7F72]">
                            <Camera className="mx-auto mb-1 h-5 w-5 opacity-60" />
                            No scan
                          </div>
                        )}
                      </div>
                      {score !== undefined && (
                        <p className="mt-1.5 text-[11px] text-[#6E655C]">
                          Clarity: <span className="font-mono-num font-semibold text-[#1A1A1A]">{score}%</span>
                        </p>
                      )}
                    </div>

                    <label
                      className={`mt-2.5 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#4F1519] hover:bg-[#F3ECDD] ${
                        isLockedByHq ? 'pointer-events-none opacity-50' : ''
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {preview ? 'Replace' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*,.bmp"
                        disabled={isLockedByHq}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleSingleFingerUpload(code, file);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Palm ATD Images + Handwriting Sample Image */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {[
              {
                title: 'Left Palm Scan (ATD)',
                url: leftPalmUrl,
                icon: Hand,
                onUpload: async (file: File) => setLeftPalmUrl(await readFileAsImageDataUrl(file)),
              },
              {
                title: 'Right Palm Scan (ATD)',
                url: rightPalmUrl,
                icon: Hand,
                onUpload: async (file: File) => setRightPalmUrl(await readFileAsImageDataUrl(file)),
              },
              {
                title: 'Handwriting Sample Photo',
                url: handwritingUrl,
                icon: PenTool,
                onUpload: async (file: File) => setHandwritingUrl(await readFileAsImageDataUrl(file)),
              },
            ].map((slot) => {
              const Icon = slot.icon;
              return (
                <div
                  key={slot.title}
                  className="flex flex-col justify-between rounded-2xl border border-[#E7DFCF] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#1A1A1A]">
                        <Icon className="h-4 w-4 text-[#6B1E24]" />
                        {slot.title}
                      </span>
                      {slot.url && <CheckCircle2 className="h-4 w-4 text-[#2E7D4F]" />}
                    </div>
                    <div className="mt-3 flex h-36 items-center justify-center overflow-hidden rounded-xl border border-[#E7DFCF] bg-[#FAF6EF]">
                      {slot.url ? (
                        <img
                          src={slot.url}
                          alt={slot.title}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-[12px] text-[#8A7F72]">Optional · Not uploaded</span>
                      )}
                    </div>
                  </div>

                  <label
                    className={`mt-3 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[12.5px] font-medium text-[#4F1519] hover:bg-[#F3ECDD] ${
                      isLockedByHq ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {slot.url ? 'Replace Image' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*,.bmp"
                      disabled={isLockedByHq}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) await slot.onUpload(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              );
            })}
          </div>

          {/* Submit Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7DFCF] bg-[#4F1519] px-5 py-4 text-[#FAF6EF]">
            <div>
              <p className="text-[14px] font-semibold">
                Ready to send {currentMember.name}&rsquo;s scans to EKASA HQ?
              </p>
              <p className="text-[12.5px] text-[#FAF6EF]/80">
                Once HQ completes DMIT analysis and approves the 28-page EKASA report, it unlocks automatically in your Shared Reports vault.
              </p>
            </div>

            <button
              type="button"
              disabled={submitting || isLockedByHq}
              onClick={() => void handleSubmitScansToHq()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-5 py-2.5 text-[13.5px] font-semibold text-[#1A1A1A] hover:bg-[#DFB943] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {isLockedByHq
                ? 'Locked at HQ'
                : submitting
                ? 'Submitting Scans…'
                : 'Submit Scans to HQ'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
