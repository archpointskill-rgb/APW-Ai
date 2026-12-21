import React, { useEffect, useMemo, useState } from 'react';
import type {
  ActivityItem,
  Assessment,
  CounsellingSession,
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
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { ThreeBrainExplorer } from './ThreeBrainExplorer.tsx';
import { apiFetch, downloadAuthenticatedBlob } from '../lib/apiClient.ts';
import { hasCapability } from '../lib/permissions.ts';

interface MemberDetailDrawerProps {
  member: Member | null;
  assessment?: Assessment;
  report?: ReportRecord;
  activities: ActivityItem[];
  payments: PaymentRecord[];
  counsellingSessions?: CounsellingSession[];
  role: UserRole;
  onClose: () => void;
  onOpenAssessment: (memberId: string) => void;
  onOpenReport: (memberId: string) => void;
  onSendEmailConfirm: (member: Member, report?: ReportRecord) => void;
  onCreateCalendarConfirm: (member: Member, title: string, dateIso: string) => void;
  onOpenGoogleMeetModal?: (opts: { member?: Member; session?: CounsellingSession }) => void;
  onToggleActivityDone: (activityId: string) => void;
  onMemberUpdated: (member: Member, updatedActivities?: ActivityItem[]) => void;
  onMemberErased: (member: Member) => void;
}

type ProfileTab =
  | 'overview'
  | 'assessment'
  | 'holistic'
  | 'reports'
  | 'counselling'
  | 'timeline'
  | 'payments'
  | 'privacy';

export const MemberDetailDrawer: React.FC<MemberDetailDrawerProps> = ({
  member,
  assessment,
  report,
  activities,
  payments,
  counsellingSessions = [],
  role,
  onClose,
  onOpenAssessment,
  onOpenReport,
  onSendEmailConfirm,
  onCreateCalendarConfirm,
  onOpenGoogleMeetModal,
  onToggleActivityDone,
  onMemberUpdated,
  onMemberErased,
}) => {
  const [tab, setTab] = useState<ProfileTab>('overview');
  const [notesDraft, setNotesDraft] = useState(member?.notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    name: member?.name || '',
    gender: (member?.gender || 'Male') as 'Male' | 'Female' | 'Other',
    dob: member?.dob || '',
    mobile: member?.mobile || '',
    email: member?.email || '',
    fatherName: member?.fatherName || '',
    motherName: member?.motherName || '',
    address: member?.address || member?.pob || '',
    counsellor: member?.counsellor || '',
    centre: member?.centre || '',
  });
  const [togglingClosed, setTogglingClosed] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);

  useEffect(() => {
    setNotesDraft(member?.notes || '');
    setEditingProfile(false);
    setProfileDraft({
      name: member?.name || '',
      gender: (member?.gender || 'Male') as 'Male' | 'Female' | 'Other',
      dob: member?.dob || '',
      mobile: member?.mobile || '',
      email: member?.email || '',
      fatherName: member?.fatherName || '',
      motherName: member?.motherName || '',
      address: member?.address || member?.pob || '',
      counsellor: member?.counsellor || '',
      centre: member?.centre || '',
    });
  }, [member?.id]);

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

  const memberSessions = useMemo(() => {
    if (!member) return [];
    return counsellingSessions
      .filter((s) => s.memberId === member.id)
      .sort((a, b) => `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`));
  }, [counsellingSessions, member]);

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
      const res = await apiFetch(`/api/members/${member.id}`, {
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

  const handleSaveProfileDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileDraft.name.trim()) return;
    setSavingProfile(true);
    try {
      const addr = profileDraft.address.trim();
      const res = await apiFetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileDraft.name.trim(),
          gender: profileDraft.gender,
          dob: profileDraft.dob || undefined,
          mobile: profileDraft.mobile.trim(),
          email: profileDraft.email.trim(),
          fatherName: profileDraft.fatherName.trim() || undefined,
          motherName: profileDraft.motherName.trim() || undefined,
          address: addr || undefined,
          pob: addr || member.pob,
          city: addr ? addr.split(',')[0].trim() || member.city : member.city,
          counsellor: profileDraft.counsellor.trim() || undefined,
          centre: profileDraft.centre.trim() || undefined,
          actor: role,
          actorRole: role,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onMemberUpdated(json.member);
        setEditingProfile(false);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDpdpExport = async () => {
    try {
      await downloadAuthenticatedBlob(
        `/api/members/${member.id}/export`,
        `${member.memberNo.replace(/[^a-zA-Z0-9_-]/g, '_')}_dpdp_export.json`
      );
    } catch {
      // ignore failed download safely
    }
  };

  const handleToggleClosed = async () => {
    setTogglingClosed(true);
    try {
      const nextClosed = !member.isClosed;
      const res = await apiFetch(`/api/members/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isClosed: nextClosed,
          closedReason: nextClosed
            ? 'Marked Closed (no enquiry, action, or update needed)'
            : undefined,
          actor: role,
          actorRole: role,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onMemberUpdated(json.member, json.activities);
      }
    } finally {
      setTogglingClosed(false);
    }
  };

  const handleDpdpErase = async () => {
    const res = await apiFetch(`/api/members/${member.id}`, { method: 'DELETE' });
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
              {hasCapability(role, 'assessment.read') ? (
                <button
                  type="button"
                  onClick={() => onOpenAssessment(member.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {assessment ? 'Open Assessment' : 'Start Assessment'}
                </button>
              ) : (
                hasCapability(role, 'scan.submit') && (
                  <button
                    type="button"
                    onClick={() => onOpenAssessment(member.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Submit / View Scans
                  </button>
                )
              )}
              {hasCapability(role, 'report.read') && (role !== 'Franchisee' || Boolean(member.sharedWithFranchiseAt)) && (
                <button
                  type="button"
                  onClick={() => onOpenReport(member.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {role === 'Franchisee' ? 'Open Shared Report' : report ? 'Open Report' : 'Report Studio'}
                </button>
              )}
              {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
                <button
                  type="button"
                  onClick={() => onOpenGoogleMeetModal({ member })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E7D4F] bg-[#2E7D4F]/10 px-3 py-1.5 text-[12.5px] font-medium text-[#2E7D4F] hover:bg-[#2E7D4F] hover:text-white"
                >
                  <Video className="h-3.5 w-3.5" />
                  Schedule Google Meet
                </button>
              )}
              {hasCapability(role, 'report.draft') && (
                <button
                  type="button"
                  onClick={() => onSendEmailConfirm(member, report)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#6B1E24]" />
                  Send via Gmail
                </button>
              )}
              {whatsappUrl && hasCapability(role, 'member.edit') && (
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
              {hasCapability(role, 'member.edit') && (
                <button
                  type="button"
                  disabled={togglingClosed}
                  onClick={handleToggleClosed}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap ${
                    member.isClosed
                      ? 'border-[#2E7D4F]/40 bg-[#2E7D4F]/10 text-[#2E7D4F] hover:bg-[#2E7D4F] hover:text-white'
                      : 'border-[#E7DFCF] bg-white text-[#6E655C] hover:border-[#6B1E24] hover:text-[#6B1E24]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {togglingClosed
                    ? 'Updating…'
                    : member.isClosed
                    ? 'Reopen Client'
                    : 'Close Client'}
                </button>
              )}
            </div>

            <div className="text-[12.5px] font-medium text-[#6E655C]">
              TAT:{' '}
              <span
                className={
                  tat.bucket === 'CLOSED'
                    ? 'text-[#6E655C]'
                    : tat.bucket === 'OVERDUE' || tat.bucket === 'DELAYED'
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

          {member.isClosed && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[12.5px] text-[#4F1519]">
              <span>
                <strong>Closed Client Record</strong> ·{' '}
                {member.closedReason || 'No enquiry needed, no action needed, and no pending updates.'}
              </span>
              <span className="font-mono-num text-[11.5px] text-[#6E655C]">0 active alerts</span>
            </div>
          )}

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
              ['overview', 'Overview', true],
              ['assessment', 'DMIT & 3D Brain', hasCapability(role, 'assessment.read')],
              ['holistic', 'Astro & Numero', hasCapability(role, 'assessment.read')],
              ['reports', 'Reports', hasCapability(role, 'report.read') && (role !== 'Franchisee' || Boolean(member.sharedWithFranchiseAt))],
              ['counselling', `Online Meet (${memberSessions.length})`, hasCapability(role, 'counselling.read')],
              ['timeline', `Timeline (${memberActivities.length})`, hasCapability(role, 'activity.read')],
              ['payments', 'Payments', hasCapability(role, 'payment.read')],
              ['privacy', 'DPDP Privacy', hasCapability(role, 'member.erase') || hasCapability(role, 'member.export')],
            ] as const
          )
            .filter(([, , allowed]) => allowed)
            .map(([id, label]) => (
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
              <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-[15px] font-semibold text-[#1A1A1A]">
                    Client Details
                  </h4>
                  {hasCapability(role, 'member.edit') && (
                    <button
                      type="button"
                      onClick={() => setEditingProfile((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {editingProfile ? 'Cancel' : 'Edit Details'}
                    </button>
                  )}
                </div>

                {editingProfile ? (
                  <form onSubmit={handleSaveProfileDetails} className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[13px]">
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={profileDraft.name}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, name: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Gender</label>
                      <select
                        value={profileDraft.gender}
                        onChange={(e) =>
                          setProfileDraft((p) => ({
                            ...p,
                            gender: e.target.value as 'Male' | 'Female' | 'Other',
                          }))
                        }
                        className="w-full rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Date of Birth</label>
                      <input
                        type="date"
                        value={profileDraft.dob}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, dob: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Mobile</label>
                      <input
                        type="tel"
                        value={profileDraft.mobile}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, mobile: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Email</label>
                      <input
                        type="email"
                        value={profileDraft.email}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, email: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Address / City</label>
                      <input
                        type="text"
                        value={profileDraft.address}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, address: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Father&apos;s Name</label>
                      <input
                        type="text"
                        value={profileDraft.fatherName}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, fatherName: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Mother&apos;s Name</label>
                      <input
                        type="text"
                        value={profileDraft.motherName}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, motherName: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Counsellor</label>
                      <input
                        type="text"
                        value={profileDraft.counsellor}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, counsellor: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11.5px] text-[#6E655C]">Centre</label>
                      <input
                        type="text"
                        value={profileDraft.centre}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, centre: e.target.value }))}
                        className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5"
                      />
                    </div>
                    <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="rounded-lg bg-[#6B1E24] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
                      >
                        {savingProfile ? 'Saving…' : 'Save Details'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div>
                      <p className="text-[12px] text-[#6E655C]">Date of Birth</p>
                      <p className="font-medium text-[#1A1A1A]">{formatDateIN(member.dob)}</p>
                    </div>
                    <div>
                      <p className="text-[12px] text-[#6E655C]">Place of Birth / Address</p>
                      <p className="font-medium text-[#1A1A1A]">{member.address || member.pob || member.city || '—'}</p>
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
                )}
              </div>

              {member.testimonial && (
                <div className="rounded-xl border border-[#E7DFCF] bg-[#F6ECC9]/45 p-4">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                    Client Testimonial
                  </p>
                  <p className="mt-1 text-[13.5px] italic text-[#1A1A1A]">{member.testimonial}</p>
                </div>
              )}

              {hasCapability(role, 'member.edit') && (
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
              )}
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

          {tab === 'counselling' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-[#6E655C]">
                  Integrated Google Meet online counselling sessions for {member.name}
                </p>
                {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
                  <button
                    type="button"
                    onClick={() => onOpenGoogleMeetModal({ member })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Schedule Google Meet
                  </button>
                )}
              </div>

              {memberSessions.length === 0 ? (
                <div className="rounded-xl border border-[#E7DFCF] bg-white p-6 text-center text-[13px] text-[#6E655C]">
                  No Google Meet counselling sessions scheduled yet for {member.name}.
                </div>
              ) : (
                <div className="space-y-3">
                  {memberSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[14px] text-[#1A1A1A]">
                            Session #{sess.sessionNumber} · {formatDateIN(sess.scheduledDate)} at {sess.scheduledTime} IST
                          </p>
                          <p className="text-[12px] text-[#6E655C]">
                            Counsellor: {sess.counsellorName} · Duration: {sess.durationMinutes} min · Status:{' '}
                            <strong
                              className={
                                sess.status === 'Completed'
                                  ? 'text-[#2E7D4F]'
                                  : sess.status === 'Cancelled'
                                  ? 'text-[#B42318]'
                                  : 'text-[#6B1E24]'
                              }
                            >
                              {sess.status}
                            </strong>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {sess.meetUrl && (
                            <a
                              href={sess.meetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640]"
                            >
                              Join Meet
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
                            <button
                              type="button"
                              onClick={() => onOpenGoogleMeetModal({ member, session: sess })}
                              className="rounded-lg border border-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
                            >
                              Open Studio
                            </button>
                          )}
                        </div>
                      </div>
                      {sess.notes && (
                        <p className="rounded-lg bg-[#FAF6EF] p-2.5 text-[12.5px] text-[#4F1519]">
                          {sess.notes}
                        </p>
                      )}
                    </div>
                  ))}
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
                {hasCapability(role, 'member.export') && (
                  <button
                    type="button"
                    onClick={handleDpdpExport}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#8A7F72] px-4 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
                  >
                    <Download className="h-4 w-4" />
                    Export Member Data JSON
                  </button>
                )}

                {hasCapability(role, 'member.erase') && (!confirmErase ? (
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
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
