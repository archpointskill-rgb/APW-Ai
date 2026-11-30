import React, { useMemo, useState } from 'react';
import type {
  ActivityItem,
  Assessment,
  Member,
  PaymentRecord,
  ReportRecord,
  UserRole,
} from '../types/ekasa.ts';
import {
  addDaysISO,
  computeTatMetrics,
  formatCurrencyINR,
  formatDateIN,
  toIsoDate,
} from '../lib/formatters.ts';
import {
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ThreeBrainExplorer } from './ThreeBrainExplorer.tsx';

interface MemberDetailDrawerProps {
  member: Member | null;
  assessment?: Assessment;
  report?: ReportRecord;
  activities: ActivityItem[];
  payments: PaymentRecord[];
  role: UserRole;
  onClose: () => void;
  onOpenAssessment: (memberId: string) => void;
  onOpenReport: (memberId: string) => void;
  onSendEmailConfirm: (member: Member, report?: ReportRecord) => void;
  onCreateCalendarConfirm: (member: Member, title: string, dateIso: string) => void;
  onToggleActivityDone: (activityId: string) => void;
  onMemberUpdated: (member: Member) => void;
  onMemberErased: (member: Member) => void;
}

type ProfileTab = 'overview' | 'assessment' | 'reports' | 'timeline' | 'holistic' | 'payments' | 'privacy';

export const MemberDetailDrawer: React.FC<MemberDetailDrawerProps> = ({
  member,
  assessment,
  report,
  activities,
  payments,
  role,
  onClose,
  onOpenAssessment,
  onOpenReport,
  onSendEmailConfirm,
  onCreateCalendarConfirm,
  onToggleActivityDone,
  onMemberUpdated,
  onMemberErased,
}) => {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [notesDraft, setNotesDraft] = useState(member?.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

  const memberActivities = useMemo(() => {
    if (!member) return [];
    return activities
      .filter((a) => a.memberId === member.id || (member.memberNo && a.memberNo === member.memberNo))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [activities, member]);

  const memberPayments = useMemo(() => {
    if (!member) return [];
    return payments.filter(
      (p) => p.memberNo === member.memberNo || p.memberName.toLowerCase() === member.name.toLowerCase()
    );
  }, [payments, member]);

  if (!member) return null;

  const tat = computeTatMetrics(member);
  const digits = (member.mobile || '').replace(/\D/g, '').slice(-10);
  const whatsappUrl = digits
    ? `https://wa.me/91${digits}?text=${encodeURIComponent(
        `Namaste ${member.name}, greetings from EKASA (Arch Point Wellness). ${
          report ? `Your ${report.templateType} (${report.reportNo}) is ready.` : 'Following up on your EKASA session.'
        }`
      )}`
    : undefined;

  const journeySteps = [
    { label: 'Intake', done: true },
    { label: 'Inputs', done: Boolean(member.firstSessionDate || assessment) },
    { label: 'Locked', done: Boolean(assessment?.locked) },
    { label: 'Report', done: Boolean(member.reportGivenDate || report?.status === 'Sent') },
    { label: 'Counselling', done: member.counsellingCount > 0 },
    { label: 'BrainTap', done: member.brainTapCount > 0 },
    {
      label: 'Follow-ups',
      done: memberActivities.some((a) => a.type.startsWith('Follow-up') && a.status === 'Done'),
    },
    { label: 'Testimonial', done: Boolean(member.testimonial && member.testimonial.length > 2) },
  ];

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notesDraft, actor: role, actorRole: role }),
      });
      if (res.ok) {
        const json = await res.json();
        onMemberUpdated(json.member);
      }
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDpdpExport = () => {
    window.location.href = `/api/members/${member.id}/export`;
  };

  const handleDpdpErase = async () => {
    const res = await fetch(`/api/members/${member.id}`, { method: 'DELETE' });
    if (res.ok) {
      const json = await res.json();
      setConfirmErase(false);
      onMemberErased(json.member);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-[#E7DFCF] bg-[#FAF6EF] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E7DFCF] bg-white px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#6E655C]">
              <span className="font-mono-num font-semibold text-[#6B1E24]">{member.memberNo}</span>
              <span>·</span>
              <span>{member.serviceTaken || 'EKASA Assessment'}</span>
              <span>·</span>
              <span>{member.personalityType || assessment?.dmitResults?.disc.label || 'Profile pending'}</span>
            </div>
            <h2 className="mt-0.5 font-display text-[22px] font-semibold text-[#1A1A1A]">
              {member.name}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6E655C]">
              {member.mobileNormalized || 'No mobile'} · {member.email || 'No email'} · {member.city || 'Jaipur'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#F3ECDD]"
            aria-label="Close member profile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Strip & Journey Stepper */}
        <div className="border-b border-[#E7DFCF] bg-white px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAssessment(member.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {assessment ? 'Open Assessment' : 'Start Assessment'}
              </button>
              <button
                type="button"
                onClick={() => onOpenReport(member.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
              >
                <FileText className="h-3.5 w-3.5" />
                {report ? 'Open Report' : 'Report Studio'}
              </button>
              <button
                type="button"
                onClick={() => onSendEmailConfirm(member, report)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
              >
                <Mail className="h-3.5 w-3.5 text-[#6B1E24]" />
                Send via Gmail
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12.5px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              )}
              {digits && (
                <a
                  href={`tel:+91${digits}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#6E655C]" />
                  Call
                </a>
              )}
            </div>

            <div className="text-[12.5px] font-medium text-[#6E655C]">
              TAT:{' '}
              <span
                className={
                  tat.bucket === 'OVERDUE' || tat.bucket === 'DELAYED'
                    ? 'text-[#B42318]'
                    : tat.bucket === 'BEFORE' || tat.bucket === 'ON_TIME'
                    ? 'text-[#2E7D4F]'
                    : 'text-[#6B1E24]'
                }
              >
                {tat.label}
              </span>
            </div>
          </div>

          {/* 8-Step Journey Stepper */}
          <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {journeySteps.map((st, idx) => (
              <div
                key={st.label}
                className={`flex items-center gap-1 rounded border px-2 py-1 text-[11.5px] ${
                  st.done
                    ? 'border-[#2E7D4F]/30 bg-[#2E7D4F]/10 font-medium text-[#2E7D4F]'
                    : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#6E655C]'
                }`}
              >
                <span>{idx + 1}.</span>
                <span className="truncate">{st.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1 overflow-x-auto border-b border-[#E7DFCF] bg-white px-6">
          {(
            [
              ['overview', 'Overview'],
              ['assessment', 'DMIT & 3D Brain'],
              ['holistic', 'Astro & Numero'],
              ['reports', 'Reports'],
              ['timeline', `Timeline (${memberActivities.length})`],
              ['payments', 'Payments'],
              ['privacy', 'DPDP Privacy'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-[13px] font-medium transition ${
                tab === id
                  ? 'border-[#6B1E24] text-[#6B1E24]'
                  : 'border-transparent text-[#6E655C] hover:text-[#1A1A1A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[12px] text-[#6E655C]">Date of Birth</p>
                  <p className="font-medium text-[#1A1A1A]">{formatDateIN(member.dob)}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#6E655C]">Place of Birth</p>
                  <p className="font-medium text-[#1A1A1A]">{member.pob || member.city || '—'}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#6E655C]">Referred By</p>
                  <p className="font-medium text-[#1A1A1A]">{member.referredBy || '—'}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#6E655C]">First Session</p>
                  <p className="font-medium text-[#1A1A1A]">{formatDateIN(member.firstSessionDate)}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#6E655C]">Report Given</p>
                  <p className="font-medium text-[#1A1A1A]">{formatDateIN(member.reportGivenDate)}</p>
                </div>
                <div>
                  <p className="text-[12px] text-[#6E655C]">Counselling · BrainTap</p>
                  <p className="font-mono-num font-medium text-[#1A1A1A]">
                    {member.counsellingCount} · {member.brainTapCount}
                  </p>
                </div>
              </div>

              {member.testimonial && (
                <div className="rounded-xl border border-[#E7DFCF] bg-[#F6ECC9]/45 p-4">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                    Client Testimonial
                  </p>
                  <p className="mt-1 text-[13.5px] italic text-[#1A1A1A]">{member.testimonial}</p>
                </div>
              )}

              <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-[15px] font-semibold text-[#1A1A1A]">
                    Session &amp; Follow-up Notes
                  </h4>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="rounded-md bg-[#6B1E24] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    {savingNotes ? 'Saving…' : 'Save Notes'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Record counselling reflections, family observations, or follow-up context…"
                  className="mt-2.5 w-full rounded-lg border border-[#E7DFCF] p-3 text-[13.5px] outline-none focus:border-[#6B1E24]"
                />
                {member.followUpRemarks && (
                  <p className="mt-2 text-[12.5px] text-[#6E655C]">
                    Tracker Follow-up Note: {member.followUpRemarks}
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'assessment' && (
            <div className="space-y-4">
              {assessment?.dmitResults ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">DISC Profile</p>
                      <p className="font-display text-[18px] font-semibold text-[#6B1E24]">
                        {assessment.dmitResults.disc.label}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">TFRC · ATD</p>
                      <p className="font-mono-num text-[17px] font-semibold text-[#1A1A1A]">
                        {assessment.dmitResults.tfrc} · {assessment.dmitResults.atd.finalDeg}°
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">Primary VAK</p>
                      <p className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                        {assessment.dmitResults.vak.primary}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3.5">
                      <p className="text-[12px] text-[#6E655C]">Stream Affinity</p>
                      <p className="font-display text-[18px] font-semibold text-[#2E7D4F]">
                        {assessment.dmitResults.streams.recommended}
                      </p>
                    </div>
                  </div>
                  <ThreeBrainExplorer dmit={assessment.dmitResults} />
                </>
              ) : (
                <div className="rounded-xl border border-[#E7DFCF] bg-white p-6 text-center">
                  <p className="text-[14px] text-[#6E655C]">
                    No locked DMIT assessment recorded yet for {member.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAssessment(member.id)}
                    className="mt-3 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white"
                  >
                    Open Biometric Workbench
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'holistic' && (
            <div className="space-y-4">
              {assessment?.astroResults && assessment?.numerologyResults ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                    <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                      Vedic Astrology Profile
                    </h4>
                    <dl className="mt-3 space-y-1.5 text-[13px]">
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Moon Rashi</dt>
                        <dd className="font-medium">{assessment.astroResults.rashi}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Nakshatra</dt>
                        <dd className="font-medium">
                          {assessment.astroResults.nakshatra} (Pada {assessment.astroResults.pada})
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Mahadasha</dt>
                        <dd className="font-medium">
                          {assessment.astroResults.currentMahadasha} (until {assessment.astroResults.dashaEndYear})
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Sade Sati</dt>
                        <dd className="font-medium">{assessment.astroResults.sadeSatiStatus}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Lucky Colour</dt>
                        <dd className="font-medium">{assessment.astroResults.luckyColour}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
                    <h4 className="font-display text-[16px] font-semibold text-[#6B1E24]">
                      Numerology &amp; Lo Shu Grid
                    </h4>
                    <dl className="mt-3 space-y-1.5 text-[13px]">
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Moolank / Bhagyank</dt>
                        <dd className="font-mono-num font-semibold">
                          {assessment.numerologyResults.moolank} / {assessment.numerologyResults.bhagyank}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Chaldean Naamank</dt>
                        <dd className="font-mono-num font-medium">
                          {assessment.numerologyResults.naamankChaldean} ({assessment.numerologyResults.chaldeanCompound})
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6E655C]">Personal Year (2026)</dt>
                        <dd className="font-mono-num font-medium">{assessment.numerologyResults.personalYear}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-[12.5px] text-[#6E655C]">
                      {assessment.numerologyResults.summary}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E7DFCF] bg-white p-6 text-center text-[13.5px] text-[#6E655C]">
                  Lock or compute an assessment in the Workbench to populate Kundli, Mahadasha, and Lo Shu Grid insights.
                </div>
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
              {report ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono-num text-[13px] font-semibold text-[#6B1E24]">
                        {report.reportNo} · {report.templateType}
                      </p>
                      <p className="text-[13px] text-[#6E655C]">
                        Status: {report.status} · Updated {formatDateIN(report.updatedAt.slice(0, 10))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenReport(member.id)}
                      className="rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                    >
                      Open in Report Studio
                    </button>
                  </div>
                  <p className="text-[13.5px] text-[#1A1A1A]">{report.counsellorNotes}</p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-[13.5px] text-[#6E655C]">No report created yet.</p>
                  <button
                    type="button"
                    onClick={() => onOpenReport(member.id)}
                    className="mt-3 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white"
                  >
                    Create Report in Studio
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'timeline' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[13px] text-[#6E655C]">
                  Sessions &amp; 7/15/21/30/60/90/120-day follow-up milestones
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onCreateCalendarConfirm(
                      member,
                      `EKASA Follow-up · ${member.name} (${member.memberNo})`,
                      addDaysISO(toIsoDate(new Date()), 2)
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Add to Google Calendar
                </button>
              </div>

              <div className="divide-y divide-[#E7DFCF] rounded-xl border border-[#E7DFCF] bg-white">
                {memberActivities.length === 0 ? (
                  <p className="p-4 text-[13px] text-[#6E655C]">No scheduled follow-up tasks yet.</p>
                ) : (
                  memberActivities.map((act) => (
                    <div key={act.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div>
                        <p className="text-[13.5px] font-medium text-[#1A1A1A]">
                          {act.type} ·{' '}
                          <span className="font-mono-num text-[12.5px] text-[#6E655C]">
                            {formatDateIN(act.dueDate)}
                          </span>
                        </p>
                        {act.remark && (
                          <p className="text-[12.5px] text-[#6E655C]">{act.remark}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleActivityDone(act.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                          act.status === 'Done'
                            ? 'bg-[#2E7D4F]/15 text-[#2E7D4F]'
                            : act.status === 'Overdue'
                            ? 'bg-[#FEF2F2] text-[#B42318]'
                            : 'bg-[#FAF6EF] text-[#1A1A1A]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {act.status}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="divide-y divide-[#E7DFCF] rounded-xl border border-[#E7DFCF] bg-white">
              {memberPayments.length === 0 ? (
                <p className="p-4 text-[13px] text-[#6E655C]">
                  Tracker Payment Field: {member.paymentRaw || 'Not recorded'}
                </p>
              ) : (
                memberPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-4 py-3 text-[13.5px]">
                    <div>
                      <p className="font-medium text-[#1A1A1A]">
                        {p.serviceTaken} · {formatDateIN(p.date)}
                      </p>
                      <p className="text-[12.5px] text-[#6E655C]">
                        {p.modeOfPayment} · {p.remark}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono-num font-semibold text-[#6B1E24]">
                        {formatCurrencyINR(p.amount)}
                      </p>
                      <p className="text-[12px] text-[#6E655C]">{p.paymentStatus}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4 rounded-xl border border-[#E7DFCF] bg-white p-5">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 h-5 w-5 text-[#6B1E24]" />
                <div>
                  <h4 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                    DPDP Act (India, 2023) Data Governance
                  </h4>
                  <p className="mt-1 text-[13px] text-[#6E655C]">
                    Consent recorded: {member.consentSigned ? 'Yes' : 'Pending'}
                    {member.guardianName ? ` · Guardian: ${member.guardianName}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDpdpExport}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#8A7F72] px-4 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
                >
                  <Download className="h-4 w-4" />
                  Export Member Data JSON
                </button>

                {!confirmErase ? (
                  <button
                    type="button"
                    onClick={() => setConfirmErase(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#B42318] px-4 py-2 text-[13px] font-medium text-[#B42318] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-4 w-4" />
                    Request DPDP Erasure
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-[#B42318] bg-[#FEF2F2] px-3 py-2">
                    <span className="text-[12.5px] font-medium text-[#B42318]">
                      Confirm irreversible erasure of PII &amp; raw scans?
                    </span>
                    <button
                      type="button"
                      onClick={handleDpdpErase}
                      className="rounded bg-[#B42318] px-2.5 py-1 text-[12px] font-medium text-white"
                    >
                      Yes, Erase
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmErase(false)}
                      className="rounded border border-[#8A7F72] bg-white px-2.5 py-1 text-[12px]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
