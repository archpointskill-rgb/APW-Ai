import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FileCheck2,
  History,
  Mail,
  MessageCircle,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  Assessment,
  DmitEngineInputPayload,
  FingerCode,
  GeneratedEkasaReport,
  Member,
  PatternCode,
  ReportRecord,
  ReportTemplateType,
  ReportWorkflowStatus,
  SettingsConfig,
  UserRole,
} from '../types/ekasa.ts';
import {
  EKASA_DISCLAIMER_TEXT,
  EKASA_FOOTER_LINE,
  broadDirectionForCareer,
  buildDefaultRemedialPlan,
  buildReportPrintHtml,
  generateVerificationQrSvg,
  lintReportBannedTerms,
  recommendTemplateForMember,
} from '../lib/reportTemplates.ts';
import { formatDateIN } from '../lib/formatters.ts';
import { buildDmitSavedPrintHtml } from '../lib/dmitReportPrint.ts';
import { buildEkasaGeneratedPrintHtml } from '../lib/ekasaReportPrint.ts';
import { downloadHtmlAsPdf } from '../lib/pdfDownload.ts';
import { computeDMIT } from '../lib/dmitEngineBridge.ts';
import { ApwLogo } from '../components/ApwLogo.tsx';
import { DmitPrintableReport } from '../components/DmitPrintableReport.tsx';
import { EkasaReportEditor } from '../components/EkasaReportEditor.tsx';
import { hasCapability, isClientReportDone } from '../lib/permissions.ts';
import { apiFetch } from '../lib/apiClient.ts';

interface ReportsStudioPageProps {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  settings: SettingsConfig;
  selectedMemberId?: string;
  role: UserRole;
  onReportSaved: (report: ReportRecord, updatedMember?: Member) => void;
  onMemberUpdated?: (
    updatedMember: Member,
    updatedAssessment?: Assessment,
    updatedReport?: ReportRecord
  ) => void;
  onSendEmailConfirm: (member: Member, report: ReportRecord) => void;
}

export const ReportsStudioPage: React.FC<ReportsStudioPageProps> = ({
  members,
  assessments,
  reports,
  settings,
  selectedMemberId,
  role,
  onReportSaved,
  onMemberUpdated,
  onSendEmailConfirm,
}) => {
  const isFranchisee = role === 'Franchisee';
  const activeMembers = useMemo(() => {
    const list = members.filter((m) => !m.dpdpDeleted && (!isFranchisee || Boolean(m.sharedWithFranchiseAt)));
    const hasDmit = (m: Member) =>
      Boolean(m.dmitReport || assessments.some((a) => a.memberId === m.id && a.dmitReport));
    const hasCustomRecord = (m: Member) =>
      m.sno > 277 ||
      assessments.some((a) => a.memberId === m.id) ||
      reports.some((r) => r.memberId === m.id);
    return [...list].sort((a, b) => {
      const aScore = (a.ekasaReport ? 4 : 0) + (hasDmit(a) ? 2 : 0) + (hasCustomRecord(a) ? 1 : 0);
      const bScore = (b.ekasaReport ? 4 : 0) + (hasDmit(b) ? 2 : 0) + (hasCustomRecord(b) ? 1 : 0);
      if (aScore !== bScore) return bScore - aScore;
      if (aScore > 0) {
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      }
      return 0;
    });
  }, [members, assessments, reports, isFranchisee]);

  const defaultMemberId = useMemo(() => {
    const withDmit =
      activeMembers.find((m) => m.dmitReport) ||
      activeMembers.find((m) => assessments.some((a) => a.memberId === m.id && a.dmitReport));
    return (
      selectedMemberId ||
      withDmit?.id ||
      reports[0]?.memberId ||
      activeMembers[0]?.id ||
      ''
    );
  }, [selectedMemberId, activeMembers, assessments, reports]);

  const [memberId, setMemberId] = useState<string>(defaultMemberId);

  useEffect(() => {
    if (selectedMemberId) {
      setMemberId(selectedMemberId);
    } else if ((!memberId || !activeMembers.some((m) => m.id === memberId)) && defaultMemberId) {
      setMemberId(defaultMemberId);
    }
  }, [selectedMemberId, defaultMemberId, memberId, activeMembers]);

  const member = useMemo(
    () => activeMembers.find((m) => m.id === memberId) || activeMembers[0],
    [activeMembers, memberId]
  );

  const assessment = useMemo(
    () => assessments.find((a) => a.memberId === member?.id),
    [assessments, member]
  );

  const existingReport = useMemo(
    () => reports.find((r) => r.memberId === member?.id),
    [reports, member]
  );

  const savedDmitReport = assessment?.dmitReport || member?.dmitReport;
  const savedDmitInput = assessment?.dmitInput || member?.dmitInput;

  const [templateType, setTemplateType] = useState<ReportTemplateType>('DMIT Report');
  const [counsellorNotes, setCounsellorNotes] = useState('');
  const [parentNote, setParentNote] = useState('');
  const [remedialText, setRemedialText] = useState('');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState<string | undefined>(undefined);
  const [qrSvg, setQrSvg] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [ekasaGenerating, setEkasaGenerating] = useState(false);
  const [manualScaffolding, setManualScaffolding] = useState(false);
  const [ekasaEditorTab, setEkasaEditorTab] = useState<'preview' | 'edit'>('preview');
  const [quotaFallbackSuggested, setQuotaFallbackSuggested] = useState(false);
  const [ekasaSaving, setEkasaSaving] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [computingDmit, setComputingDmit] = useState(false);
  const [sharingFranchise, setSharingFranchise] = useState(false);
  const [activeOutputTab, setActiveOutputTab] = useState<'dmit_or_template' | 'ekasa'>('dmit_or_template');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Public verification lookup drawer
  const [showVerifier, setShowVerifier] = useState(false);
  const [verifyCode, setVerifyCode] = useState('EK-2026-0322');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState<Record<string, unknown> | null>(null);

  // Sync template/notes when member, assessment, or saved report changes
  useEffect(() => {
    if (!member) return;
    if (existingReport) {
      const reportIsOlderThanDmit =
        Boolean(savedDmitReport) &&
        Boolean(assessment?.updatedAt) &&
        (!existingReport.updatedAt || existingReport.updatedAt < assessment!.updatedAt);
      setTemplateType(reportIsOlderThanDmit ? 'DMIT Report' : existingReport.templateType);
      setCounsellorNotes(existingReport.counsellorNotes);
      setParentNote(existingReport.parentNote);
      setRemedialText(existingReport.remedialPlan.join('\n'));
      setCoverPhotoUrl(existingReport.coverPhotoUrl || member.photoDataUrl);
    } else {
      setTemplateType(savedDmitReport ? 'DMIT Report' : recommendTemplateForMember(member));
      setCounsellorNotes(
        assessment?.dmitResults
          ? `Holistic assessment reflects ${assessment.dmitResults.disc.label} temperament with ${assessment.dmitResults.vak.primary} learning preference and strong ${assessment.dmitResults.streams.recommended} orientation.`
          : `Personalized EKASA guidance session notes for ${member.name}.`
      );
      setParentNote('Support consistent daily rhythms, encouraging dialogue, and unhurried reflection.');
      setRemedialText(buildDefaultRemedialPlan(assessment?.dmitResults).join('\n'));
      setCoverPhotoUrl(member.photoDataUrl);
    }
  }, [member?.id, member?.updatedAt, existingReport?.updatedAt, assessment?.updatedAt, savedDmitReport]);

  // Reset transient banners & tab only when user switches to a different member
  useEffect(() => {
    setActiveOutputTab('dmit_or_template');
    setEkasaEditorTab('preview');
    setQuotaFallbackSuggested(false);
    setErrorMsg(null);
    setStatusMsg(null);
  }, [member?.id]);

  const activeReportNo =
    existingReport?.reportNo ||
    `EK-2026-${(member?.memberNo?.replace(/[^0-9]/g, '') || String(member?.sno || 1)).padStart(4, '0')}`;

  useEffect(() => {
    const origin = window.location.origin;
    generateVerificationQrSvg(`${origin}/verify/${activeReportNo}`).then(setQrSvg);
  }, [activeReportNo]);

  const remedialPlan = useMemo(
    () =>
      remedialText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [remedialText]
  );

  const bannedWarnings = useMemo(() => {
    return lintReportBannedTerms(
      `${counsellorNotes} ${parentNote} ${remedialPlan.join(' ')}`,
      settings.bannedTerms
    );
  }, [counsellorNotes, parentNote, remedialPlan, settings.bannedTerms]);

  const saveReportWorkflow = async (nextStatus: ReportWorkflowStatus, sentVia?: ReportRecord['sentVia']) => {
    if (!member) return;
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: member.id,
          templateType,
          counsellorNotes,
          parentNote,
          remedialPlan,
          coverPhotoUrl,
          status: nextStatus,
          sentVia,
          actor: role,
          actorRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not save report');
        return;
      }
      onReportSaved(json.report, json.member);
      setStatusMsg(
        nextStatus === 'Sent'
          ? `Report ${json.report.reportNo} marked Sent — 7/15/21/30/60/90/120d follow-up cadence scheduled.`
          : `Report ${json.report.reportNo} saved as ${nextStatus}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error saving report');
    } finally {
      setSaving(false);
    }
  };

  const handleDraftWithGemini = async () => {
    if (!member) return;
    setAiDrafting(true);
    setErrorMsg(null);
    try {
      const d = assessment?.dmitResults;
      const topMi = d
        ? [...d.multipleIntelligences]
            .sort((a, b) => a.rank - b.rank)
            .slice(0, 3)
            .map((m) => `${m.label} (${m.pct}%)`)
        : [];
      const res = await apiFetch('/api/ai/notes-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberName: member.name,
          templateType,
          discLabel: d?.disc.label || member.personalityType,
          vakPrimary: d?.vak.primary,
          topMi,
          stream: d?.streams.recommended,
          bannedTerms: settings.bannedTerms,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Gemini notes assist failed');
        return;
      }
      if (json.counsellorNotes) setCounsellorNotes(json.counsellorNotes);
      if (json.parentNote) setParentNote(json.parentNote);
      if (Array.isArray(json.remedialPlan)) setRemedialText(json.remedialPlan.join('\n'));
      setStatusMsg('Gemini drafted personalized guidance notes aligned with EKASA tone.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error calling Gemini notes assist');
    } finally {
      setAiDrafting(false);
    }
  };

  const triggerPdfDownload = async (html: string, filenameBase: string) => {
    setPdfDownloading(true);
    setErrorMsg(null);
    try {
      const savedFile = await downloadHtmlAsPdf(html, filenameBase);
      setStatusMsg(`Downloaded PDF: ${savedFile}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `PDF generation failed: ${err.message}` : 'Could not download PDF.'
      );
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleComputeDmitFromSavedFingers = async () => {
    if (!member || !assessment?.fingers) return;
    setComputingDmit(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const fingerCodes: FingerCode[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'R1', 'R2', 'R3', 'R4', 'R5'];
      const engineFingers = {} as DmitEngineInputPayload['fingers'];
      for (const code of fingerCodes) {
        const f = assessment.fingers[code];
        engineFingers[code] = {
          pattern: (f?.pattern || 'L') as PatternCode,
          rc: Number(f?.rc ?? 14),
        };
      }
      const engineInput: DmitEngineInputPayload = {
        name: member.name,
        gender: member.gender === 'Female' ? 'Female' : 'Male',
        dob: member.dob || '',
        reportDate: member.reportDate || new Date().toISOString().slice(0, 10),
        clientCode: member.memberNo || '',
        fatherName: member.fatherName || '',
        motherName: member.motherName || '',
        mobile: member.mobile || '',
        email: member.email || '',
        address: member.address || member.city || '',
        counsellor: member.counsellor || '',
        centre: member.centre || 'Arch Point Wellness',
        atdLeft: Number(assessment.atd?.leftDeg ?? 40),
        atdRight: Number(assessment.atd?.rightDeg ?? 40),
        fingers: engineFingers,
      };
      const computed = computeDMIT(engineInput);
      const res = await apiFetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: member.id,
          fingers: assessment.fingers,
          atd: assessment.atd,
          dmitInput: engineInput,
          dmitReport: computed,
          lock: assessment.locked,
          actor: role,
          actorRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not compute DMIT report.');
        return;
      }
      if (json.member && onMemberUpdated) {
        onMemberUpdated(json.member, json.assessment, json.report);
      }
      setTemplateType('DMIT Report');
      setStatusMsg(`Calculated and saved the 439-row DMIT Report for ${member.name}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to compute DMIT report.');
    } finally {
      setComputingDmit(false);
    }
  };

  const handleGenerateEkasaReport = async () => {
    if (!member || !savedDmitReport) return;
    setEkasaGenerating(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setQuotaFallbackSuggested(false);
    try {
      const res = await apiFetch('/api/ai/generate-ekasa-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: member.id,
          reportNo: activeReportNo,
          actor: role,
          actorRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = String(json.error || 'Could not generate EKASA report.');
        setErrorMsg(msg);
        if (
          json.code === 'GEMINI_QUOTA_EXCEEDED' ||
          res.status === 429 ||
          /quota|rate[- ]limit|429|resource_exhausted/i.test(msg)
        ) {
          setQuotaFallbackSuggested(true);
        }
        return;
      }
      if (json.member && onMemberUpdated) {
        onMemberUpdated(json.member);
      }
      setEkasaEditorTab('preview');
      setActiveOutputTab('ekasa');
      setStatusMsg(`Generated editable EKASA report for ${member.name} and saved it to their member record.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error generating EKASA report.');
    } finally {
      setEkasaGenerating(false);
    }
  };

  const handleOpenManualEkasaEditor = async () => {
    if (!member) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setQuotaFallbackSuggested(false);

    if (member.ekasaReport) {
      setEkasaEditorTab('edit');
      setActiveOutputTab('ekasa');
      setStatusMsg(`Opened manual section-by-section EKASA editor for ${member.name} (no AI required).`);
      return;
    }

    setManualScaffolding(true);
    try {
      const res = await apiFetch(`/api/members/${encodeURIComponent(member.id)}/ekasa-report/manual-scaffold`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportNo: activeReportNo }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not initialize manual EKASA report editor.');
        return;
      }
      if (json.member && onMemberUpdated) {
        onMemberUpdated(json.member);
      }
      setEkasaEditorTab('edit');
      setActiveOutputTab('ekasa');
      setStatusMsg(
        `Initialized editable 28-page EKASA report from ${member.name}'s DMIT, Astrology & Numerology metrics. Edit any section below and click Save Changes.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error opening manual EKASA editor.');
    } finally {
      setManualScaffolding(false);
    }
  };

  const handleSaveEkasaEdits = async (updatedEkasa: GeneratedEkasaReport) => {
    if (!member) return;
    setEkasaSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiFetch(`/api/members/${encodeURIComponent(member.id)}/ekasa-report`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ekasaReport: updatedEkasa,
          actor: role,
          actorRole: role,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not save EKASA report edits.');
        return;
      }
      if (json.member && onMemberUpdated) {
        onMemberUpdated(json.member);
      }
      setStatusMsg(`Saved EKASA report changes to ${member.name}'s member record.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error saving EKASA report.');
    } finally {
      setEkasaSaving(false);
    }
  };

  const handleDownloadEkasaPdf = async (draftEkasa: GeneratedEkasaReport) => {
    const html = buildEkasaGeneratedPrintHtml(draftEkasa, qrSvg);
    await triggerPdfDownload(html, `EKASA_Report_${draftEkasa.fullName || member?.name || 'Client'}_${activeReportNo}`);
  };

  const handlePrintPdf = async () => {
    if (!member) return;
    if (activeOutputTab === 'ekasa' && member.ekasaReport) {
      await handleDownloadEkasaPdf(member.ekasaReport);
      return;
    }
    const html =
      templateType === 'DMIT Report' && savedDmitReport
        ? buildDmitSavedPrintHtml({
            dmitReport: savedDmitReport,
            dmitInput: savedDmitInput,
            member,
            reportNo: activeReportNo,
            qrSvg,
            counsellorNotes,
            parentNote,
            remedialPlan,
            statusLabel: existingReport?.status || 'Draft',
            approvedBy: existingReport?.approvedBy,
            coverPhotoUrl,
          })
        : buildReportPrintHtml(
            member,
            existingReport || {
              id: 'preview',
              reportNo: activeReportNo,
              memberId: member.id,
              memberNo: member.memberNo,
              memberName: member.name,
              templateType,
              status: 'Draft',
              counsellorNotes,
              parentNote,
              remedialPlan,
              bannedTermWarnings: bannedWarnings,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              versions: [],
            },
            assessment?.dmitResults,
            qrSvg,
            assessment?.fingers
          );
    const prefix = templateType === 'DMIT Report' ? 'DMIT_Report' : templateType.replace(/\s+/g, '_');
    await triggerPdfDownload(html, `${prefix}_${member.name}_${activeReportNo}`);
  };

  const handleVerifyLookup = async (codeOverride?: string) => {
    const code = (codeOverride || verifyCode).trim();
    if (!code) return;
    setVerifyLoading(true);
    setVerifyResult(null);
    try {
      const res = await apiFetch(`/api/verify/${encodeURIComponent(code)}`);
      const json = await res.json();
      setVerifyResult(json);
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleToggleShareFranchise = async () => {
    if (!member) return;
    setSharingFranchise(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const nextShared = !member.sharedWithFranchiseAt;
      const res = await apiFetch(`/api/members/${encodeURIComponent(member.id)}/share-franchise`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shared: nextShared }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not update Franchise sharing status.');
        return;
      }
      if (json.member && onMemberUpdated) {
        onMemberUpdated(json.member);
      }
      setStatusMsg(
        nextShared
          ? `Shared finalized reports for ${member.name} with ${member.franchiseCentre || 'Franchise Partner'}.`
          : `Revoked Franchise report visibility for ${member.name}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error updating Franchise sharing.');
    } finally {
      setSharingFranchise(false);
    }
  };

  const digits = (member?.mobile || '').replace(/\D/g, '').slice(-10);
  const whatsappLink = digits
    ? `https://wa.me/91${digits}?text=${encodeURIComponent(
        `Namaste ${member?.name || ''}, your EKASA ${templateType} (${activeReportNo}) is ready. Verify authenticity via ${window.location.origin}/verify/${activeReportNo}. Warm regards, Arch Point Wellness (EKASA).`
      )}`
    : undefined;

  const dmit = assessment?.dmitResults;

  if (isFranchisee) {
    return (
      <div className="space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              Franchise Shared Reports Vault · Read-Only
            </p>
            <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
              Shared DMIT &amp; EKASA Reports
            </h1>
          </div>

          {activeMembers.length > 0 && member && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={member.id}
                onChange={(e) => setMemberId(e.target.value)}
                className="min-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium"
              >
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberNo || 'No ID'} — {m.name}
                    {m.ekasaReport ? ' ★ DMIT + EKASA' : m.dmitReport ? ' ★ DMIT Ready' : ''}
                  </option>
                ))}
              </select>

              {member.ekasaReport && (
                <button
                  type="button"
                  disabled={pdfDownloading}
                  onClick={() => handleDownloadEkasaPdf(member.ekasaReport!)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Download EKASA PDF
                </button>
              )}
              {savedDmitReport && (
                <button
                  type="button"
                  disabled={pdfDownloading}
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  Download DMIT PDF
                </button>
              )}
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] text-[#2E7D4F]">
            {statusMsg}
          </div>
        )}

        {activeMembers.length === 0 || !member ? (
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-10 text-center space-y-2">
            <p className="font-display text-[20px] font-semibold text-[#1A1A1A]">
              No Shared Reports Yet
            </p>
            <p className="mx-auto max-w-lg text-[13.5px] text-[#6E655C]">
              Once you submit your client&apos;s biometric scans, the EKASA HQ team calculates the DMIT engine, generates the 28-page EKASA report, and shares it here for preview &amp; PDF download.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFCF] bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                {member.ekasaReport && (
                  <button
                    type="button"
                    onClick={() => setActiveOutputTab('ekasa')}
                    className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium ${
                      activeOutputTab === 'ekasa'
                        ? 'bg-[#6B1E24] text-white'
                        : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    EKASA Flower Report (28 Pages)
                  </button>
                )}
                {savedDmitReport && (
                  <button
                    type="button"
                    onClick={() => {
                      setTemplateType('DMIT Report');
                      setActiveOutputTab('dmit_or_template');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium ${
                      activeOutputTab === 'dmit_or_template'
                        ? 'bg-[#6B1E24] text-white'
                        : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    DMIT Report (439 Values)
                  </button>
                )}
              </div>
              <span className="text-[12px] font-medium text-[#2E7D4F]">
                Shared by HQ {member.sharedWithFranchiseAt ? `on ${formatDateIN(member.sharedWithFranchiseAt.slice(0, 10))}` : ''}
              </span>
            </div>

            {activeOutputTab === 'ekasa' && member.ekasaReport ? (
              <EkasaReportEditor
                ekasaReport={member.ekasaReport}
                qrSvg={qrSvg}
                saving={false}
                regenerating={false}
                downloadingPdf={pdfDownloading}
                onSaveToMember={async () => {}}
                onDownloadPdf={handleDownloadEkasaPdf}
                onRegenerate={async () => {}}
                readOnly
              />
            ) : savedDmitReport ? (
              <div className="print-only-sheet">
                <DmitPrintableReport
                  dmitReport={savedDmitReport}
                  dmitInput={savedDmitInput}
                  member={member}
                  reportNo={activeReportNo}
                  qrSvg={qrSvg}
                  counsellorNotes={counsellorNotes}
                  parentNote={parentNote}
                  remedialPlan={remedialPlan}
                  statusLabel={existingReport?.status || 'Approved'}
                  approvedBy={existingReport?.approvedBy}
                  coverPhotoUrl={coverPhotoUrl}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-8 text-center text-[13.5px] text-[#6E655C]">
                Summary shared by HQ: {counsellorNotes || 'DMIT/EKASA attachment pending.'}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            EKASA Seed · EKASA Flower · DMIT Report Studio
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Reports Studio &amp; QR Verification
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={member?.id || ''}
            onChange={(e) => setMemberId(e.target.value)}
            className="min-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium"
          >
            {activeMembers.map((m) => {
              const hasDmit = Boolean(
                m.dmitReport || assessments.some((a) => a.memberId === m.id && a.dmitReport)
              );
              const badge = m.ekasaReport
                ? ' ★ DMIT + EKASA'
                : hasDmit
                  ? ' ★ DMIT Ready'
                  : '';
              return (
                <option key={m.id} value={m.id}>
                  {m.memberNo || 'No ID'} — {m.name}
                  {badge}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={() => {
              setVerifyCode(activeReportNo);
              setShowVerifier(true);
              handleVerifyLookup(activeReportNo);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-white px-3 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
          >
            <QrCode className="h-4 w-4 text-[#6B1E24]" />
            Verify Report No
          </button>

          {savedDmitReport && hasCapability(role, 'report.ekasa_generate') && (
            <button
              type="button"
              disabled={ekasaGenerating}
              onClick={handleGenerateEkasaReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-2 text-[12.5px] font-semibold text-[#1A1A1A] hover:bg-[#B8921D] disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-[#4F1519]" />
              {ekasaGenerating
                ? 'Generating EKASA Report…'
                : member?.ekasaReport
                  ? 'Regenerate EKASA Report'
                  : 'Generate EKASA Report'}
            </button>
          )}

          {member && hasCapability(role, 'report.draft') && (
            <button
              type="button"
              disabled={manualScaffolding}
              onClick={handleOpenManualEkasaEditor}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#FAF3E3] px-3 py-2 text-[12.5px] font-semibold text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
            >
              <Edit3 className="h-4 w-4" />
              {manualScaffolding
                ? 'Opening Editor…'
                : member.ekasaReport
                  ? 'Edit EKASA Manually'
                  : 'Draft Manually (No AI)'}
            </button>
          )}

          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={
              pdfDownloading ||
              (activeOutputTab === 'ekasa'
                ? !member?.ekasaReport
                : templateType === 'DMIT Report' && !savedDmitReport)
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {pdfDownloading ? 'Creating PDF…' : 'Download PDF'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="no-print rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#B42318] space-y-2">
          <p>{errorMsg}</p>
          {(quotaFallbackSuggested || /quota|rate[- ]limit|429|resource_exhausted/i.test(errorMsg)) &&
            member &&
            hasCapability(role, 'report.draft') && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#C9A227]/60 bg-[#FAF3E3] px-3 py-2 text-[#4F1519]">
                <span className="text-[12.5px]">
                  <strong>AI daily quota limit reached:</strong> You can still build and edit all 28 EKASA sections manually right now using {member.name}&apos;s computed DMIT, Astrology &amp; Numerology data.
                </span>
                <button
                  type="button"
                  disabled={manualScaffolding}
                  onClick={handleOpenManualEkasaEditor}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#6B1E24] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {manualScaffolding ? 'Preparing…' : 'Open Manual Section Editor (No AI)'}
                </button>
              </div>
            )}
        </div>
      )}
      {statusMsg && (
        <div className="no-print rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] text-[#2E7D4F]">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT EDITOR PANEL */}
        <div className="no-print space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono-num text-[12.5px] font-semibold text-[#6B1E24]">
                  {activeReportNo}
                </p>
                <p className="text-[13px] text-[#6E655C]">
                  Workflow Status:{' '}
                  <strong className="text-[#1A1A1A]">{existingReport?.status || 'Draft'}</strong>
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12px] font-medium">
                <Upload className="h-3.5 w-3.5" />
                Cover Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setCoverPhotoUrl(String(reader.result || ''));
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>

            {/* Template Selector (Polished EKASA Seed vs EKASA Flower vs DMIT Report) */}
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#1A1A1A]">
                Report Plan &amp; Template
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { tpl: 'EKASA Seed', sub: 'Core summary' },
                    { tpl: 'EKASA Flower', sub: '28-page holistic' },
                    { tpl: 'DMIT Report', sub: '439-row sheet' },
                  ] as const
                ).map(({ tpl, sub }) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => {
                      setTemplateType(tpl);
                      if (tpl === 'EKASA Flower' && member?.ekasaReport) {
                        setActiveOutputTab('ekasa');
                      } else {
                        setActiveOutputTab('dmit_or_template');
                      }
                    }}
                    className={`rounded-lg border px-2.5 py-2 text-left transition ${
                      (tpl === 'EKASA Flower' && activeOutputTab === 'ekasa') ||
                      (activeOutputTab === 'dmit_or_template' && templateType === tpl)
                        ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                        : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#C9A227]'
                    }`}
                  >
                    <p className="text-[12.5px] font-semibold leading-tight">{tpl}</p>
                    <p className="mt-0.5 text-[10.5px] opacity-75">{sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Banned Terms Linter */}
            {bannedWarnings.length > 0 && (
              <div className="rounded-lg border border-[#B7791F]/50 bg-[#F6ECC9]/70 p-3 text-[12.5px] text-[#4F1519]">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-[#B7791F]" />
                  <span>Banned Exam / Job Title Warning</span>
                </div>
                <p className="mt-1">
                  Replace prescriptive terms (<strong>{bannedWarnings.join(', ')}</strong>) with broad exploratory directions before counsellor approval.
                </p>
              </div>
            )}

            {/* Counsellor Notes + Gemini Assist */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[12.5px] font-medium text-[#1A1A1A]">
                  Counsellor Guidance Notes
                </label>
                <button
                  type="button"
                  disabled={aiDrafting}
                  onClick={handleDraftWithGemini}
                  className="inline-flex items-center gap-1 rounded bg-[#C9A227] px-2.5 py-1 text-[11.5px] font-semibold text-[#1A1A1A] disabled:opacity-50"
                >
                  <Wand2 className="h-3 w-3" />
                  {aiDrafting ? 'Drafting…' : 'Draft with Gemini'}
                </button>
              </div>
              <textarea
                rows={4}
                value={counsellorNotes}
                onChange={(e) => setCounsellorNotes(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] p-2.5 text-[13px] outline-none focus:border-[#6B1E24]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                Family &amp; Environment Note
              </label>
              <textarea
                rows={2}
                value={parentNote}
                onChange={(e) => setParentNote(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] p-2.5 text-[13px] outline-none focus:border-[#6B1E24]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-[#1A1A1A]">
                Practical Integration Plan (one line per bullet)
              </label>
              <textarea
                rows={3}
                value={remedialText}
                onChange={(e) => setRemedialText(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] p-2.5 text-[13px] outline-none focus:border-[#6B1E24]"
              />
            </div>

            {/* Franchise Visibility Indicator */}
            {member &&
              hasCapability(role, 'report.share_franchise') &&
              (member.franchiseCentre || member.createdByRole === 'Franchisee' || member.sharedWithFranchiseAt) && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#C9A227]/50 bg-[#F6ECC9]/45 px-3 py-2 text-[12px] text-[#4F1519]">
                      <div>
                        <strong>Franchise Partner ({member.franchiseCentre || 'Partner'}):</strong>{' '}
                        {member.sharedWithFranchiseAt
                          ? `Shared on ${formatDateIN(member.sharedWithFranchiseAt.slice(0, 10))}`
                          : 'Not yet shared with franchisee'}
                      </div>
                      <button
                        type="button"
                        disabled={sharingFranchise}
                        onClick={handleToggleShareFranchise}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-semibold ${
                          member.sharedWithFranchiseAt
                            ? 'border border-[#B42318]/40 bg-white text-[#B42318] hover:bg-[#FEF2F2]'
                            : 'bg-[#6B1E24] text-white hover:bg-[#4F1519]'
                        }`}
                      >
                        <Share2 className="h-3 w-3" />
                        {sharingFranchise
                          ? 'Updating…'
                          : member.sharedWithFranchiseAt
                          ? 'Revoke Share'
                          : 'Share Report with Franchisee'}
                      </button>
                    </div>
                </div>
              )}

            {/* Workflow Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveReportWorkflow('Draft')}
                className="rounded-lg border border-[#8A7F72] px-3 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveReportWorkflow('In review')}
                className="rounded-lg border border-[#6B1E24] px-3 py-2 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
              >
                Mark In Review
              </button>
              {hasCapability(role, 'report.approve') && (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveReportWorkflow('Approved')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2E7D4F] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#246640]"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    Approve Sign-off
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveReportWorkflow('Sent', 'In Person')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Sent (Start Follow-ups)
                  </button>
                </>
              )}
            </div>

            {/* Delivery Channels */}
            {member && (
              <div className="flex flex-wrap gap-2 border-t border-[#E7DFCF] pt-3">
                <button
                  type="button"
                  onClick={() =>
                    onSendEmailConfirm(
                      member,
                      existingReport || {
                        id: 'draft',
                        reportNo: activeReportNo,
                        memberId: member.id,
                        memberNo: member.memberNo,
                        memberName: member.name,
                        templateType,
                        status: 'Draft',
                        counsellorNotes,
                        parentNote,
                        remedialPlan,
                        bannedTermWarnings: bannedWarnings,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        versions: [],
                      }
                    )
                  }
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#FAF6EF] px-3 py-2 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
                >
                  <Mail className="h-4 w-4" />
                  Send Summary via Gmail
                </button>
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#2E7D4F] bg-[#2E7D4F]/10 px-3 py-2 text-[12.5px] font-medium text-[#2E7D4F]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Send via WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Version History */}
          {existingReport && existingReport.versions.length > 0 && (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[#1A1A1A]">
                <History className="h-4 w-4 text-[#6B1E24]" />
                <span>Version History ({existingReport.versions.length})</span>
              </div>
              <div className="max-h-40 divide-y divide-[#E7DFCF] overflow-y-auto text-[12.5px]">
                {[...existingReport.versions].reverse().map((v) => (
                  <div key={v.version} className="py-2">
                    <div className="flex justify-between font-medium">
                      <span>
                        v{v.version} · {v.status}
                      </span>
                      <span className="font-mono-num text-[#6E655C]">
                        {formatDateIN(v.createdAt.slice(0, 10))}
                      </span>
                    </div>
                    <p className="text-[#6E655C]">
                      By {v.author}
                      {v.approvedBy ? ` · Approved by ${v.approvedBy}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT A4 PRINTABLE PREVIEW */}
        <div className="lg:col-span-7 space-y-4">
          {/* Output View Toggle & Generate EKASA Banner on Finished DMIT Report */}
          {savedDmitReport && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFCF] bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTemplateType('DMIT Report');
                    setActiveOutputTab('dmit_or_template');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition ${
                    activeOutputTab === 'dmit_or_template' && templateType === 'DMIT Report'
                      ? 'bg-[#6B1E24] text-white'
                      : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                  }`}
                >
                  DMIT Report (439 Values)
                </button>
                <button
                  type="button"
                  disabled={!member?.ekasaReport}
                  onClick={() => setActiveOutputTab('ekasa')}
                  className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition disabled:opacity-50 ${
                    activeOutputTab === 'ekasa'
                      ? 'bg-[#6B1E24] text-white'
                      : 'border border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                  }`}
                >
                  EKASA Flower Report (28 Pages){member?.ekasaReport ? ' ✓' : ''}
                </button>
                {activeOutputTab === 'dmit_or_template' && templateType !== 'DMIT Report' && (
                  <span className="rounded-md bg-[#F3E6E4] px-2.5 py-1 text-[11.5px] font-medium text-[#6B1E24]">
                    Summary View: {templateType}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {hasCapability(role, 'report.draft') && (
                  <button
                    type="button"
                    disabled={manualScaffolding}
                    onClick={handleOpenManualEkasaEditor}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#FAF3E3] px-3 py-1.5 text-[12.5px] font-semibold text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {manualScaffolding ? 'Opening…' : 'Edit Sections Manually'}
                  </button>
                )}
                {hasCapability(role, 'report.ekasa_generate') && (
                  <button
                    type="button"
                    disabled={ekasaGenerating}
                    onClick={handleGenerateEkasaReport}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#1A1A1A] hover:bg-[#B8921D] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4 text-[#4F1519]" />
                    {ekasaGenerating
                      ? 'Writing EKASA Report with Gemini…'
                      : member?.ekasaReport
                        ? 'Regenerate EKASA Report'
                        : 'Generate EKASA Report'}
                  </button>
                )}
              </div>
            </div>
          )}

          {activeOutputTab === 'ekasa' && member?.ekasaReport ? (
            <EkasaReportEditor
              ekasaReport={member.ekasaReport}
              qrSvg={qrSvg}
              saving={ekasaSaving}
              regenerating={ekasaGenerating}
              downloadingPdf={pdfDownloading}
              initialTab={ekasaEditorTab}
              onSaveToMember={handleSaveEkasaEdits}
              onDownloadPdf={handleDownloadEkasaPdf}
              onRegenerate={handleGenerateEkasaReport}
            />
          ) : templateType === 'DMIT Report' ? (
            savedDmitReport ? (
              <div className="print-only-sheet">
                <DmitPrintableReport
                  dmitReport={savedDmitReport}
                  dmitInput={savedDmitInput}
                  member={member}
                  reportNo={activeReportNo}
                  qrSvg={qrSvg}
                  counsellorNotes={counsellorNotes}
                  parentNote={parentNote}
                  remedialPlan={remedialPlan}
                  statusLabel={existingReport?.status || 'Draft'}
                  approvedBy={existingReport?.approvedBy}
                  coverPhotoUrl={coverPhotoUrl}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-10 text-center space-y-3">
                <p className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                  No Saved DMIT Engine Report for {member?.name || 'This Client'}
                </p>
                <p className="mx-auto max-w-md text-[13px] text-[#6E655C]">
                  Open Assessments → New DMIT Assessment, enter the client&apos;s fingerprint patterns and ridge counts, and click Calculate to generate the 439-row DMIT report.
                </p>
                {assessment?.fingers && (
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={computingDmit}
                      onClick={handleComputeDmitFromSavedFingers}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
                    >
                      <Wand2 className="h-4 w-4" />
                      {computingDmit
                        ? 'Calculating DMIT Report…'
                        : 'Compute DMIT Report from Saved Fingers'}
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            <div className="print-only-sheet rounded-xl border border-[#E7DFCF] bg-white p-8 shadow-sm">
            {/* Brand Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#6B1E24] pb-4">
              <div className="flex flex-wrap items-center gap-4">
                <ApwLogo variant="light" className="h-12 w-auto" />
                <div>
                  <h2 className="font-display text-[24px] font-semibold text-[#4F1519]">
                    EKASA · {templateType}
                  </h2>
                  <p className="text-[12px] text-[#6E655C]">
                    Science, Soul &amp; Self in Harmony · Sabka apna path, sabki apni manzil
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-[14px] font-bold text-[#6B1E24]">{activeReportNo}</p>
                <p className="text-[12px] text-[#6E655C]">
                  Member {member?.memberNo || '—'} · {formatDateIN(new Date().toISOString().slice(0, 10))}
                </p>
              </div>
            </div>

            {/* Cover Profile + QR */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4">
              <div className="flex items-center gap-4">
                {coverPhotoUrl && (
                  <img
                    src={coverPhotoUrl}
                    alt={member?.name}
                    className="h-16 w-16 rounded-lg border border-[#E7DFCF] object-cover"
                  />
                )}
                <div>
                  <h3 className="font-display text-[20px] font-semibold text-[#1A1A1A]">
                    {member?.name || 'Member'}
                  </h3>
                  <p className="text-[12.5px] text-[#6E655C]">
                    DOB: {formatDateIN(member?.dob)} · {member?.city || 'Jaipur'} · DISC:{' '}
                    {dmit?.disc.label || member?.personalityType || 'Profile pending'}
                  </p>
                  <p className="text-[12px] font-medium text-[#6B1E24]">
                    Status: {existingReport?.status || 'Draft'}
                    {existingReport?.approvedBy ? ` · Signed off by ${existingReport.approvedBy}` : ''}
                  </p>
                </div>
              </div>

              {qrSvg && (
                <div className="text-center">
                  <div
                    className="inline-block rounded border border-[#E7DFCF] bg-white p-1"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                  <p className="mt-1 font-mono-num text-[10px] text-[#6E655C]">Scan to verify</p>
                </div>
              )}
            </div>

            {/* Neural Snapshot & Full DMIT Report Preview */}
            {dmit && (
              <div className="mt-5 space-y-4">
                <h4 className="text-[12.5px] font-semibold uppercase tracking-wider text-[#4F1519]">
                  Cortical &amp; Multiple Intelligence Synopsis
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">Left / Right Brain</p>
                    <p className="font-mono-num text-[16px] font-bold text-[#6B1E24] tabular-nums">
                      {dmit.leftBrainPct}% / {dmit.rightBrainPct}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">TFRC · ATD</p>
                    <p className="font-mono-num text-[16px] font-bold text-[#1A1A1A] tabular-nums">
                      {dmit.tfrc} · {dmit.atd.finalDeg}°
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">Learning Modality</p>
                    <p className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                      {dmit.vak.primary}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">Stream · RIASEC</p>
                    <p className="font-display text-[16px] font-semibold text-[#2E7D4F]">
                      {dmit.streams.recommended} · {dmit.holland.top3Code}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E7DFCF] p-3.5 text-[13px]">
                  <p>
                    <strong>Top Intelligences:</strong>{' '}
                    {[...dmit.multipleIntelligences]
                      .sort((a, b) => a.rank - b.rank)
                      .slice(0, 4)
                      .map((m) => `${m.label} (${m.pct}%)`)
                      .join(' · ')}
                  </p>
                  <p className="mt-1.5">
                    <strong>Broad Exploratory Directions:</strong>{' '}
                    {[...dmit.careerDomains]
                      .sort((a, b) => b.score - a.score)
                      .slice(0, 4)
                      .map((c) => broadDirectionForCareer(c.name))
                      .join(' · ')}
                  </p>
                </div>
              </div>
            )}

            {/* Counsellor Notes */}
            <div className="mt-5 rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[12.5px] font-semibold uppercase tracking-wider text-[#4F1519]">
                Counsellor Reflections
              </h4>
              <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-[#1A1A1A]">
                {counsellorNotes}
              </p>
              {parentNote && (
                <p className="mt-3 border-t border-[#E7DFCF] pt-2.5 text-[13px] text-[#6E655C]">
                  <strong className="text-[#1A1A1A]">Family &amp; Environment Note:</strong> {parentNote}
                </p>
              )}
            </div>

            {/* Practical Integration Plan */}
            <div className="mt-5 rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[12.5px] font-semibold uppercase tracking-wider text-[#4F1519]">
                Practical Integration &amp; BrainTap Cadence
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] text-[#1A1A1A]">
                {remedialPlan.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>

            {/* Mandatory Disclaimer & Contact Footer */}
            <div className="mt-6 border-t border-[#E7DFCF] pt-3 text-[11.5px] text-[#6E655C]">
              <p>{EKASA_DISCLAIMER_TEXT}</p>
              <p className="mt-1.5 font-semibold text-[#4F1519]">{EKASA_FOOTER_LINE}</p>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Public Report Verification Lookup Modal */}
      {showVerifier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E7DFCF] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7DFCF] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#6B1E24]" />
                <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                  EKASA Public Report Verifier
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVerifier(false)}
                className="rounded p-1 text-[#6E655C] hover:bg-[#FAF6EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="e.g. EK-2026-0322"
                className="flex-1 rounded-lg border border-[#E7DFCF] px-3 py-2 font-mono-num text-[13.5px]"
              />
              <button
                type="button"
                disabled={verifyLoading}
                onClick={() => handleVerifyLookup()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white"
              >
                <Search className="h-4 w-4" />
                Verify
              </button>
            </div>

            {verifyResult && (
              <div className="mt-4 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[13px]">
                {verifyResult.valid ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#2E7D4F]">✓ Verified EKASA Certificate</p>
                    <p>
                      <strong>Report:</strong> {String(verifyResult.reportNo)} · {String(verifyResult.templateType)}
                    </p>
                    <p>
                      <strong>Member:</strong> {String(verifyResult.memberName)} ({String(verifyResult.memberNo)})
                    </p>
                    <p>
                      <strong>Status:</strong> {String(verifyResult.status)} · {String(verifyResult.approvedBy)}
                    </p>
                    <p className="pt-1 text-[11.5px] text-[#6E655C]">{String(verifyResult.issuer)}</p>
                  </div>
                ) : (
                  <p className="font-medium text-[#B42318]">
                    {String(verifyResult.message || 'Not found in EKASA registry.')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
