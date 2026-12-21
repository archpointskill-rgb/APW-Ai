import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Layers,
  LogOut,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import type { AuthSessionUser, ClientPortalPayload, Member, SlotBookingRequest } from '../types/ekasa.ts';
import { addDaysISO, formatDateIN, toIsoDate } from '../lib/formatters.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { generateVerificationQrSvg } from '../lib/reportTemplates.ts';
import { buildDmitSavedPrintHtml } from '../lib/dmitReportPrint.ts';
import {
  buildEkasa28PagesInnerHtml,
  buildEkasaGeneratedPrintHtml,
  EKASA_28_PAGE_CSS,
  EKASA_28_PAGE_LABELS,
} from '../lib/ekasaReportPrint.ts';
import { downloadHtmlAsPdf } from '../lib/pdfDownload.ts';
import { ApwLogo } from './ApwLogo.tsx';
import { DmitPrintableReport } from './DmitPrintableReport.tsx';

interface ClientPortalViewProps {
  user: AuthSessionUser;
  portal: ClientPortalPayload;
  onRefresh: () => Promise<void>;
  onPortalUpdated?: (nextPortal: ClientPortalPayload) => void;
  onSignOut: () => void;
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  user,
  portal,
  onRefresh,
  onPortalUpdated,
  onSignOut,
}) => {
  const hasEkasa = Boolean(portal.ready && portal.member.ekasaReport);
  const hasDmit = Boolean(portal.ready && portal.member.dmitReport);

  const [activeView, setActiveView] = useState<'ekasa' | 'dmit' | 'summary'>(() =>
    hasEkasa ? 'ekasa' : hasDmit ? 'dmit' : 'summary'
  );
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState('');
  const [scale, setScale] = useState(0.8);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const todayIso = toIsoDate(new Date());
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingService, setBookingService] =
    useState<SlotBookingRequest['serviceType']>('Counselling');
  const [bookingMode, setBookingMode] =
    useState<SlotBookingRequest['mode']>('Online (Google Meet)');
  const [bookingDate, setBookingDate] = useState(() => addDaysISO(todayIso, 1));
  const [bookingTime, setBookingTime] = useState('11:30 AM');
  const [bookingNotes, setBookingNotes] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  useEffect(() => {
    if (hasEkasa && activeView === 'summary' && !portal.report?.counsellorNotes) {
      setActiveView('ekasa');
    } else if (!hasEkasa && hasDmit && activeView === 'ekasa') {
      setActiveView('dmit');
    }
  }, [hasEkasa, hasDmit]);

  const activeReportNo =
    portal.report?.reportNo ||
    portal.member.ekasaReport?.reportNo ||
    `EK-2026-${(portal.member.memberNo?.replace(/[^0-9]/g, '') || '0001').padStart(4, '0')}`;

  useEffect(() => {
    if (!portal.ready) return;
    generateVerificationQrSvg(`${window.location.origin}/verify/${activeReportNo}`).then(setQrSvg);
  }, [portal.ready, activeReportNo]);

  useEffect(() => {
    const updateScale = () => {
      const w = viewportRef.current?.clientWidth || 794;
      setScale(Math.min(1, Number((Math.max(300, w - 24) / 794).toFixed(3))));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [activeView, portal.ready]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  const memberAsReportSubject: Member = useMemo(
    () => ({
      id: portal.member.id,
      sno: 1,
      memberNo: portal.member.memberNo,
      name: portal.member.name,
      gender: portal.member.gender,
      dob: portal.member.dob,
      city: portal.member.city,
      serviceTaken: portal.member.serviceTaken,
      firstSessionDate: portal.member.firstSessionDate,
      reportGivenDate: portal.member.reportGivenDate,
      counsellor: portal.member.counsellor,
      centre: portal.member.centre,
      dmitInput: portal.member.dmitInput,
      dmitReport: portal.member.dmitReport,
      ekasaReport: portal.member.ekasaReport,
      photoDataUrl: portal.member.photoDataUrl,
      counsellingCount: 0,
      brainTapCount: 0,
      consentSigned: true,
      createdAt: portal.report?.updatedAt || new Date().toISOString(),
      updatedAt: portal.report?.updatedAt || new Date().toISOString(),
    }),
    [portal]
  );

  const handleDownloadEkasaPdf = async () => {
    if (!portal.member.ekasaReport) return;
    setDownloading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const html = buildEkasaGeneratedPrintHtml(portal.member.ekasaReport, qrSvg);
      const saved = await downloadHtmlAsPdf(
        html,
        `EKASA_Report_${portal.member.name}_${activeReportNo}`
      );
      setStatusMsg(`Downloaded ${saved}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadDmitPdf = async () => {
    if (!portal.member.dmitReport) return;
    setDownloading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const html = buildDmitSavedPrintHtml({
        dmitReport: portal.member.dmitReport,
        dmitInput: portal.member.dmitInput,
        member: memberAsReportSubject,
        reportNo: activeReportNo,
        qrSvg,
        counsellorNotes: portal.report?.counsellorNotes || '',
        parentNote: portal.report?.parentNote || '',
        remedialPlan: portal.report?.remedialPlan || [],
        statusLabel: portal.report?.status || 'Approved',
        approvedBy: portal.report?.approvedBy,
        coverPhotoUrl: portal.member.photoDataUrl,
      });
      const saved = await downloadHtmlAsPdf(
        html,
        `DMIT_Report_${portal.member.name}_${activeReportNo}`
      );
      setStatusMsg(`Downloaded ${saved}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const ekasaPagesHtml = useMemo(
    () =>
      portal.member.ekasaReport
        ? buildEkasa28PagesInnerHtml(portal.member.ekasaReport, qrSvg)
        : '',
    [portal.member.ekasaReport, qrSvg]
  );

  const previewCss = useMemo(
    () => `
      ${EKASA_28_PAGE_CSS}
      .ekasa-client-stage {
        width: ${Math.round(794 * scale)}px;
        margin: 0 auto;
      }
      .ekasa-client-scaler {
        width: 794px;
        transform: scale(${scale});
        transform-origin: top left;
      }
      .ekasa-client-scaler .ekasa-cover,
      .ekasa-client-scaler .ekasa-page,
      .ekasa-client-scaler .ekasa-back {
        margin-bottom: 18px;
        box-shadow: 0 8px 24px rgba(38, 26, 23, 0.14);
      }
    `,
    [scale]
  );

  const stageSteps = [
    { label: 'Intake & Consent', done: portal.stage.intakeDone },
    { label: 'Biometric Capture', done: portal.stage.assessmentDone },
    { label: 'Counsellor Review', done: portal.stage.reviewDone },
    { label: 'Final Report Ready', done: portal.stage.reportReady },
  ];

  const activeSessions = useMemo(
    () =>
      (portal.counsellingSessions || [])
        .filter((s) => s.status !== 'Cancelled' && s.status !== 'Completed')
        .sort((a, b) => `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`)),
    [portal.counsellingSessions]
  );

  const slotRequests = portal.slotRequests || [];

  const handleSubmitSlotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingSuccess(null);
    setBookingSubmitting(true);
    try {
      const res = await apiFetch('/api/client/slot-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType: bookingService,
          mode: bookingMode,
          preferredDate: bookingDate,
          preferredTime: bookingTime,
          notes: bookingNotes.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        portal?: ClientPortalPayload;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not submit slot booking request.');
      }
      if (json.portal && onPortalUpdated) {
        onPortalUpdated(json.portal);
      } else {
        await onRefresh();
      }
      setBookingSuccess(
        `Request sent for ${bookingService} (${bookingMode}) on ${formatDateIN(bookingDate)} at ${bookingTime} IST.`
      );
      setBookingNotes('');
      setBookingOpen(false);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Could not submit booking request.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF6EF] text-[#1A1A1A]">
      {/* Client Portal Top Navigation */}
      <header className="no-print border-b border-[#4F1519]/20 bg-[#4F1519] px-6 py-3.5 text-[#FAF6EF]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <ApwLogo variant="dark" className="h-10 w-auto" />
            <div className="border-l border-white/15 pl-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C9A227]">
                Client Report Portal · {portal.member.memberNo}
              </p>
              <p className="text-[14px] font-semibold text-white">{user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh Status
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227]/50 bg-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-[#FAF6EF] hover:bg-[#82262E]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-5">
        {activeSessions.length > 0 && (
          <div className="no-print rounded-2xl border border-[#2E7D4F]/35 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E7D4F]/10 text-[#2E7D4F]">
                  <Video className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#2E7D4F]">
                    Online Google Meet Counselling · Session #{activeSessions[0].sessionNumber}
                  </p>
                  <p className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                    {formatDateIN(activeSessions[0].scheduledDate)} at {activeSessions[0].scheduledTime} IST · Counsellor: {activeSessions[0].counsellorName}
                  </p>
                </div>
              </div>
              {activeSessions[0].meetUrl && (
                <a
                  href={activeSessions[0].meetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D4F] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#246640]"
                >
                  Join Google Meet
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Client Self-Service Counselling & BrainTap Slot Booking */}
        <section className="no-print rounded-2xl border border-[#E7DFCF] bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E6E4] text-[#6B1E24]">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                  Book Counselling or BrainTap Session
                </p>
                <p className="text-[13.5px] text-[#6E655C]">
                  Request your preferred Online (Google Meet) or Mansarovar Jaipur Centre slot. Our counselling desk confirms directly here.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBookingOpen((open) => !open);
                setBookingError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#4F1519]"
            >
              <Calendar className="h-4 w-4" />
              {bookingOpen ? 'Close Booking Form' : 'Request a Slot'}
            </button>
          </div>

          {bookingSuccess && (
            <div className="rounded-lg border border-[#2E7D4F]/35 bg-[#2E7D4F]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#2E7D4F]">
              {bookingSuccess}
            </div>
          )}
          {bookingError && (
            <div className="rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B42318]">
              {bookingError}
            </div>
          )}

          {bookingOpen && (
            <form
              onSubmit={handleSubmitSlotRequest}
              className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                    Session Type
                  </label>
                  <select
                    value={bookingService}
                    onChange={(e) =>
                      setBookingService(e.target.value as SlotBookingRequest['serviceType'])
                    }
                    className="mt-1 w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                  >
                    <option value="Counselling">Counselling Session</option>
                    <option value="BrainTap">BrainTap Neural Session</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                    Preferred Mode
                  </label>
                  <select
                    value={bookingMode}
                    onChange={(e) =>
                      setBookingMode(e.target.value as SlotBookingRequest['mode'])
                    }
                    className="mt-1 w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                  >
                    <option value="Online (Google Meet)">Online (Google Meet)</option>
                    <option value="Offline (Jaipur Centre)">Offline (Jaipur Centre)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                    Preferred Date
                  </label>
                  <input
                    type="date"
                    min={todayIso}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                    Preferred Time (IST)
                  </label>
                  <select
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                  >
                    <option value="10:00 AM">10:00 AM IST</option>
                    <option value="11:30 AM">11:30 AM IST</option>
                    <option value="02:00 PM">02:00 PM IST</option>
                    <option value="04:00 PM">04:00 PM IST</option>
                    <option value="06:00 PM">06:00 PM IST</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Optional note (e.g. parent joining call, school subject discussion, evening preference)"
                  className="min-w-[240px] flex-1 rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
                />
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {bookingSubmitting ? 'Sending Request…' : 'Submit Slot Request'}
                </button>
              </div>
            </form>
          )}

          {slotRequests.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                Your Slot Requests ({slotRequests.length})
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {slotRequests.slice(0, 6).map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3 text-[12.5px]"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#1A1A1A]">
                        {req.serviceType} · {req.mode}
                      </p>
                      <p className="text-[#6E655C]">
                        {formatDateIN(req.preferredDate)} at {req.preferredTime} IST
                      </p>
                      {req.notes && <p className="text-[12px] text-[#4F1519]">Note: {req.notes}</p>}
                      {req.staffNote && (
                        <p className="text-[12px] font-medium text-[#2E7D4F]">
                          Desk update: {req.staffNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                          req.status === 'Confirmed'
                            ? 'bg-[#2E7D4F]/15 text-[#2E7D4F]'
                            : req.status === 'Declined'
                            ? 'bg-[#B42318]/15 text-[#B42318]'
                            : 'bg-[#B7791F]/15 text-[#B7791F]'
                        }`}
                      >
                        {req.status}
                      </span>
                      {req.linkedMeetUrl && (
                        <a
                          href={req.linkedMeetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#2E7D4F] underline"
                        >
                          Join Meet
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {!portal.ready ? (
          /* GATED HOLDING VIEW: Zero assessment numbers or drafts leaked until Approved/Sent */
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#E7DFCF] bg-white p-6 shadow-sm sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3E6E4] text-[#6B1E24]">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                  {portal.stage.statusLabel}
                </p>
                <h1 className="mt-0.5 font-display text-[24px] font-semibold text-[#1A1A1A]">
                  Namaste {portal.member.name}, your report is in progress
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6E655C]">
                  Our counselling and assessment specialists at{' '}
                  <strong>{portal.member.centre || 'Arch Point Wellness'}</strong> are carefully reviewing your profile. Your complete report and PDF downloads will appear here automatically as soon as your report is finalized and approved.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              {stageSteps.map((s, idx) => (
                <div
                  key={s.label}
                  className={`rounded-xl border p-3 text-center ${
                    s.done
                      ? 'border-[#2E7D4F]/35 bg-[#2E7D4F]/10 text-[#2E7D4F]'
                      : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#6E655C]'
                  }`}
                >
                  <p className="font-mono-num text-[11px] font-semibold uppercase">
                    Step {idx + 1}
                  </p>
                  <p className="mt-1 text-[12.5px] font-semibold">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
              <div>
                <p className="text-[11.5px] text-[#6E655C]">Member ID</p>
                <p className="font-mono-num font-semibold text-[#6B1E24]">{portal.member.memberNo}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#6E655C]">Program</p>
                <p className="font-medium text-[#1A1A1A]">{portal.member.serviceTaken || 'EKASA Assessment'}</p>
              </div>
              <div>
                <p className="text-[11.5px] text-[#6E655C]">Session Date</p>
                <p className="font-medium text-[#1A1A1A]">
                  {portal.member.firstSessionDate ? formatDateIN(portal.member.firstSessionDate) : 'Scheduled'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E7DFCF] pt-4 text-[12px] text-[#6E655C]">
              <span>Need assistance? Call +91 96943 00555</span>
              <span>{portal.officeAddress}</span>
            </div>
          </div>
        ) : (
          /* FINALIZED CLIENT REPORT PORTAL */
          <div className="space-y-5">
            <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7DFCF] bg-white p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#2E7D4F]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {portal.report?.status || 'Ready'} · {activeReportNo}
                  </span>
                </div>
                <h1 className="mt-1 font-display text-[25px] font-semibold text-[#1A1A1A]">
                  Your EKASA &amp; DMIT Reports
                </h1>
                <p className="text-[13px] text-[#6E655C]">
                  Member {portal.member.memberNo} · {portal.member.serviceTaken || 'EKASA Assessment'}
                  {portal.member.counsellor ? ` · Counsellor: ${portal.member.counsellor}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {hasEkasa && (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadEkasaPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    {downloading ? 'Preparing PDF…' : 'Download EKASA Report PDF'}
                  </button>
                )}
                {hasDmit && (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadDmitPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-4 py-2 text-[13px] font-semibold text-[#6B1E24] hover:bg-[#F3E6E4] disabled:opacity-50"
                  >
                    <Download className="h-4 w-4" />
                    Download DMIT Report PDF
                  </button>
                )}
              </div>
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

            {/* Report View Switcher */}
            <div className="no-print flex flex-wrap gap-2">
              {hasEkasa && (
                <button
                  type="button"
                  onClick={() => setActiveView('ekasa')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
                    activeView === 'ekasa'
                      ? 'bg-[#6B1E24] text-white'
                      : 'border border-[#E7DFCF] bg-white text-[#1A1A1A]'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  EKASA Flower Report ({EKASA_28_PAGE_LABELS.length} Pages)
                </button>
              )}
              {hasDmit && (
                <button
                  type="button"
                  onClick={() => setActiveView('dmit')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
                    activeView === 'dmit'
                      ? 'bg-[#6B1E24] text-white'
                      : 'border border-[#E7DFCF] bg-white text-[#1A1A1A]'
                  }`}
                >
                  <Layers className="h-4 w-4" />
                  Detailed DMIT Report
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveView('summary')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
                  activeView === 'summary'
                    ? 'bg-[#6B1E24] text-white'
                    : 'border border-[#E7DFCF] bg-white text-[#1A1A1A]'
                }`}
              >
                <FileText className="h-4 w-4" />
                Counsellor Summary &amp; Action Plan
              </button>
            </div>

            {activeView === 'ekasa' && hasEkasa && (
              <div
                ref={viewportRef}
                className="overflow-x-auto rounded-2xl border border-[#E7DFCF] bg-[#E8DFD1] p-4"
              >
                <style>{previewCss}</style>
                <div className="ekasa-client-stage">
                  <div
                    className="ekasa-client-scaler"
                    dangerouslySetInnerHTML={{ __html: ekasaPagesHtml }}
                  />
                </div>
              </div>
            )}

            {activeView === 'dmit' && portal.member.dmitReport && (
              <DmitPrintableReport
                dmitReport={portal.member.dmitReport}
                dmitInput={portal.member.dmitInput}
                member={memberAsReportSubject}
                reportNo={activeReportNo}
                qrSvg={qrSvg}
                counsellorNotes={portal.report?.counsellorNotes || ''}
                parentNote={portal.report?.parentNote || ''}
                remedialPlan={portal.report?.remedialPlan || []}
                statusLabel={portal.report?.status || 'Approved'}
                approvedBy={portal.report?.approvedBy}
                coverPhotoUrl={portal.member.photoDataUrl}
              />
            )}

            {activeView === 'summary' && (
              <div className="grid grid-cols-1 gap-5 rounded-2xl border border-[#E7DFCF] bg-white p-6 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[#6B1E24]">
                    <ShieldCheck className="h-5 w-5" />
                    <h2 className="font-display text-[19px] font-semibold">
                      Counsellor Guidance
                    </h2>
                  </div>
                  <p className="whitespace-pre-line text-[14px] leading-relaxed text-[#1A1A1A]">
                    {portal.report?.counsellorNotes ||
                      'Your personalized insights have been prepared in your full DMIT & EKASA Flower report tabs.'}
                  </p>
                  {portal.report?.parentNote && (
                    <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3.5">
                      <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                        Family &amp; Environment Reflection
                      </p>
                      <p className="mt-1 text-[13.5px] text-[#1A1A1A]">{portal.report.parentNote}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h2 className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                    Practical Integration Highlights
                  </h2>
                  {portal.report?.remedialPlan && portal.report.remedialPlan.length > 0 ? (
                    <ul className="space-y-2 text-[13.5px] text-[#1A1A1A]">
                      {portal.report.remedialPlan.map((step, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2"
                        >
                          <span className="font-mono-num font-semibold text-[#6B1E24]">
                            {i + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13.5px] text-[#6E655C]">
                      Refer to your EKASA Flower &amp; DMIT reports for detailed habits and strengths.
                    </p>
                  )}
                  <p className="pt-2 text-[12px] text-[#6E655C]">{portal.disclaimerText}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
