import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  History,
  Mail,
  MessageCircle,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import type {
  Assessment,
  Member,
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
import { ApwLogo } from '../components/ApwLogo.tsx';

interface ReportsStudioPageProps {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  settings: SettingsConfig;
  selectedMemberId?: string;
  role: UserRole;
  onReportSaved: (report: ReportRecord, updatedMember?: Member) => void;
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
  onSendEmailConfirm,
}) => {
  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);
  const [memberId, setMemberId] = useState<string>(
    selectedMemberId || reports[0]?.memberId || activeMembers[0]?.id || ''
  );

  useEffect(() => {
    if (selectedMemberId) setMemberId(selectedMemberId);
  }, [selectedMemberId]);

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

  const [templateType, setTemplateType] = useState<ReportTemplateType>('EKASA Flower');
  const [counsellorNotes, setCounsellorNotes] = useState('');
  const [parentNote, setParentNote] = useState('');
  const [remedialText, setRemedialText] = useState('');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState<string | undefined>(undefined);
  const [qrSvg, setQrSvg] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiDrafting, setAiDrafting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Public verification lookup drawer
  const [showVerifier, setShowVerifier] = useState(false);
  const [verifyCode, setVerifyCode] = useState('EK-2026-0322');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyResult, setVerifyResult] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!member) return;
    if (existingReport) {
      setTemplateType(existingReport.templateType);
      setCounsellorNotes(existingReport.counsellorNotes);
      setParentNote(existingReport.parentNote);
      setRemedialText(existingReport.remedialPlan.join('\n'));
      setCoverPhotoUrl(existingReport.coverPhotoUrl || member.photoDataUrl);
    } else {
      setTemplateType(recommendTemplateForMember(member));
      setCounsellorNotes(
        assessment?.dmitResults
          ? `Holistic assessment reflects ${assessment.dmitResults.disc.label} temperament with ${assessment.dmitResults.vak.primary} learning preference and strong ${assessment.dmitResults.streams.recommended} orientation.`
          : `Personalized EKASA guidance session notes for ${member.name}.`
      );
      setParentNote('Support consistent daily rhythms, encouraging dialogue, and unhurried reflection.');
      setRemedialText(buildDefaultRemedialPlan(assessment?.dmitResults).join('\n'));
      setCoverPhotoUrl(member.photoDataUrl);
    }
    setErrorMsg(null);
    setStatusMsg(null);
  }, [member?.id, existingReport, assessment?.dmitResults]);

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
      const res = await fetch('/api/reports', {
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
      const res = await fetch('/api/ai/notes-assist', {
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

  const handlePrintPdf = () => {
    if (!member) return;
    const html = buildReportPrintHtml(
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
      qrSvg
    );
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    iframe.contentDocument?.open();
    iframe.contentDocument?.write(html);
    iframe.contentDocument?.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1200);
    }, 250);
  };

  const handleVerifyLookup = async (codeOverride?: string) => {
    const code = (codeOverride || verifyCode).trim();
    if (!code) return;
    setVerifyLoading(true);
    setVerifyResult(null);
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(code)}`);
      const json = await res.json();
      setVerifyResult(json);
    } finally {
      setVerifyLoading(false);
    }
  };

  const digits = (member?.mobile || '').replace(/\D/g, '').slice(-10);
  const whatsappLink = digits
    ? `https://wa.me/91${digits}?text=${encodeURIComponent(
        `Namaste ${member?.name || ''}, your EKASA ${templateType} (${activeReportNo}) is ready. Verify authenticity via ${window.location.origin}/verify/${activeReportNo}. Warm regards, Arch Point Wellness (EKASA).`
      )}`
    : undefined;

  const dmit = assessment?.dmitResults;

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
            className="min-w-[240px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] font-medium"
          >
            {activeMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberNo || 'No ID'} — {m.name}
              </option>
            ))}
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

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
          >
            <Printer className="h-4 w-4" />
            Print / Save A4 PDF
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="no-print rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
          {errorMsg}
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

            {/* Template Selector */}
            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#1A1A1A]">
                Report Template
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['EKASA Seed', 'EKASA Flower', 'DMIT Report'] as const).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setTemplateType(tpl)}
                    className={`rounded-lg border px-2.5 py-2 text-[12.5px] font-medium transition ${
                      templateType === tpl
                        ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                        : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    {tpl}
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
        <div className="lg:col-span-7">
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

            {/* Neural Snapshot */}
            {dmit && (
              <div className="mt-5 space-y-3">
                <h4 className="text-[12.5px] font-semibold uppercase tracking-wider text-[#4F1519]">
                  Cortical &amp; Multiple Intelligence Highlights
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">Left / Right Brain</p>
                    <p className="font-mono-num text-[16px] font-bold text-[#6B1E24]">
                      {dmit.leftBrainPct}% / {dmit.rightBrainPct}%
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E7DFCF] p-3">
                    <p className="text-[11px] text-[#6E655C]">TFRC · ATD</p>
                    <p className="font-mono-num text-[16px] font-bold text-[#1A1A1A]">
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
                    <p className="text-[11px] text-[#6E655C]">Stream Affinity</p>
                    <p className="font-display text-[16px] font-semibold text-[#2E7D4F]">
                      {dmit.streams.recommended}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E7DFCF] p-3.5 text-[13px]">
                  <p>
                    <strong>Top Intelligences:</strong>{' '}
                    {[...dmit.multipleIntelligences]
                      .sort((a, b) => a.rank - b.rank)
                      .slice(0, 3)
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
