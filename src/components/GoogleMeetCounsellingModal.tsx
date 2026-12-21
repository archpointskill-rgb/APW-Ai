import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { Assessment, CounsellingSession, Member } from '../types/ekasa.ts';
import type { WorkspaceConfirmAction } from './WorkspaceConfirmModal.tsx';
import {
  createGoogleMeetCalendarEvent,
  createInstantGoogleMeetSpace,
  sendGmailReportSummary,
} from '../lib/workspaceApi.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { formatDateIN, toIsoDate } from '../lib/formatters.ts';

interface GoogleMeetCounsellingModalProps {
  open: boolean;
  members: Member[];
  assessments: Assessment[];
  initialMember?: Member | null;
  initialSession?: CounsellingSession | null;
  defaultCounsellorName: string;
  defaultCounsellorEmail?: string;
  onClose: () => void;
  onRequestWorkspaceConfirm: (action: WorkspaceConfirmAction) => void;
  onSessionSaved: (
    session: CounsellingSession,
    updatedMember?: Member,
    activities?: any[]
  ) => void;
}

export const GoogleMeetCounsellingModal: React.FC<GoogleMeetCounsellingModalProps> = ({
  open,
  members,
  assessments,
  initialMember,
  initialSession,
  defaultCounsellorName,
  defaultCounsellorEmail,
  onClose,
  onRequestWorkspaceConfirm,
  onSessionSaved,
}) => {
  const activeMembers = useMemo(
    () => members.filter((m) => !m.dpdpDeleted && !m.isClosed),
    [members]
  );

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [sessionNumber, setSessionNumber] = useState<1 | 2 | 3>(1);
  const [scheduledDate, setScheduledDate] = useState<string>(toIsoDate(new Date()));
  const [scheduledTime, setScheduledTime] = useState<string>('11:00');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [counsellorName, setCounsellorName] = useState<string>(defaultCounsellorName);
  const [manualMeetUrl, setManualMeetUrl] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [activeSession, setActiveSession] = useState<CounsellingSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setStatusMsg(null);
    setCopied(false);

    if (initialSession) {
      setActiveSession(initialSession);
      setSelectedMemberId(initialSession.memberId);
      setSessionNumber(initialSession.sessionNumber || 1);
      setScheduledDate(initialSession.scheduledDate);
      setScheduledTime(initialSession.scheduledTime);
      setDurationMinutes(initialSession.durationMinutes);
      setCounsellorName(initialSession.counsellorName);
      setNotes(initialSession.notes || '');
      return;
    }

    setActiveSession(null);
    const target = initialMember || activeMembers[0] || null;
    if (target) {
      setSelectedMemberId(target.id);
      setSessionNumber(Math.min(3, Math.max(1, (target.counsellingCount || 0) + 1)) as 1 | 2 | 3);
      setCounsellorName(target.counsellor || defaultCounsellorName);
    } else {
      setCounsellorName(defaultCounsellorName);
    }
    setScheduledDate(toIsoDate(new Date()));
    setScheduledTime('11:00');
    setDurationMinutes(45);
    setManualMeetUrl('');
    setNotes('');
  }, [open, initialMember, initialSession, activeMembers, defaultCounsellorName]);

  const targetMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const targetAssessment = useMemo(
    () => assessments.find((a) => a.memberId === selectedMemberId) || null,
    [assessments, selectedMemberId]
  );

  const waInviteHref = useMemo(() => {
    if (!activeSession) return '#';
    const rawDigits = String(targetMember?.mobile || activeSession.clientMobile || '').replace(/\D/g, '');
    const waDigits = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
    const text = encodeURIComponent(
      `Namaste ${activeSession.memberName} Ji! Your EKASA Online Counselling Session #${
        activeSession.sessionNumber || 1
      } with ${activeSession.counsellorName} is scheduled for ${formatDateIN(
        activeSession.scheduledDate
      )} at ${activeSession.scheduledTime} IST.\n\nJoin Google Meet: ${activeSession.meetUrl}`
    );
    return waDigits ? `https://wa.me/${waDigits}?text=${text}` : `https://wa.me/?text=${text}`;
  }, [activeSession, targetMember]);

  if (!open) return null;

  const persistSessionToBackend = async (payload: {
    memberId: string;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    counsellorName: string;
    meetUrl: string;
    meetingCode?: string;
    meetSpaceName?: string;
    calendarEventId?: string;
    calendarHtmlLink?: string;
    sessionNumber: 1 | 2 | 3;
    notes?: string;
    status?: CounsellingSession['status'];
  }) => {
    const res = await apiFetch('/api/counselling-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        counsellorEmail: defaultCounsellorEmail,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || 'Could not save Google Meet session.');
    }
    setActiveSession(json.session);
    onSessionSaved(json.session, json.member, json.activities);
    return json.session as CounsellingSession;
  };

  const handleScheduleCalendarMeet = () => {
    if (!targetMember) {
      setError('Please select a client first.');
      return;
    }
    setError(null);
    const attendees = [targetMember.email, targetMember.franchiseEmail].filter(
      (e): e is string => Boolean(e && e.includes('@'))
    );

    onRequestWorkspaceConfirm({
      service: 'Meet',
      title: 'Create Google Meet + Calendar Invite',
      description: `Schedule Online Counselling #${sessionNumber} for ${targetMember.name} (${targetMember.memberNo}) with an auto-generated Google Meet room and Calendar invite.`,
      details: [
        { label: 'Client', value: `${targetMember.name} (${targetMember.memberNo})` },
        { label: 'Date & Time', value: `${scheduledDate} at ${scheduledTime} IST (${durationMinutes} min)` },
        { label: 'Counsellor', value: counsellorName },
        {
          label: 'Attendees Invited',
          value: attendees.length > 0 ? attendees.join(', ') : 'Organizer calendar (no client email on profile)',
        },
        ...(targetMember.franchiseCentre
          ? [{ label: 'Franchise Partner', value: targetMember.franchiseCentre }]
          : []),
      ],
      confirmLabel: 'Create Google Meet & Save',
      onConfirm: async () => {
        const calResult = await createGoogleMeetCalendarEvent({
          summary: `EKASA Counselling #${sessionNumber} · ${targetMember.name} (${targetMember.memberNo})`,
          description: [
            `Online EKASA Holistic Counselling Session #${sessionNumber}`,
            `Client: ${targetMember.name} (${targetMember.memberNo})`,
            targetMember.franchiseCentre ? `Franchise Centre: ${targetMember.franchiseCentre}` : '',
            `Counsellor: ${counsellorName}`,
            notes ? `Session Agenda: ${notes}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
          dateIso: scheduledDate,
          startTime: scheduledTime,
          durationMinutes,
          attendeeEmails: attendees,
        });

        await persistSessionToBackend({
          memberId: targetMember.id,
          scheduledDate,
          scheduledTime,
          durationMinutes,
          counsellorName,
          meetUrl: calResult.meetUrl,
          meetingCode: calResult.meetingCode,
          calendarEventId: calResult.id,
          calendarHtmlLink: calResult.htmlLink,
          sessionNumber,
          notes,
          status: 'Scheduled',
        });
        setStatusMsg('Google Meet room & Calendar invite created. You can launch the call below.');
      },
    });
  };

  const handleCreateInstantMeet = () => {
    if (!targetMember) {
      setError('Please select a client first.');
      return;
    }
    setError(null);
    const nowDate = toIsoDate(new Date());
    const nowTime = `${String(new Date().getHours()).padStart(2, '0')}:${String(
      new Date().getMinutes()
    ).padStart(2, '0')}`;

    onRequestWorkspaceConfirm({
      service: 'Meet',
      title: 'Create Instant Google Meet Room',
      description: `Provision a live Google Meet space right now via Google Meet API for ${targetMember.name} (${targetMember.memberNo}).`,
      details: [
        { label: 'Client', value: `${targetMember.name} (${targetMember.memberNo})` },
        { label: 'Counsellor', value: counsellorName },
        { label: 'Session Type', value: `Instant Online Counselling #${sessionNumber}` },
      ],
      confirmLabel: 'Launch Instant Meet Room',
      onConfirm: async () => {
        const space = await createInstantGoogleMeetSpace();
        await persistSessionToBackend({
          memberId: targetMember.id,
          scheduledDate: nowDate,
          scheduledTime: nowTime,
          durationMinutes,
          counsellorName,
          meetUrl: space.meetingUri,
          meetingCode: space.meetingCode,
          meetSpaceName: space.name,
          sessionNumber,
          notes,
          status: 'In Progress',
        });
        setStatusMsg('Instant Google Meet space is ready! Click Join Google Meet to enter.');
      },
    });
  };

  const handleSaveManualMeetUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMember) return;
    if (!/^https:\/\/meet\.google\.com\//i.test(manualMeetUrl.trim())) {
      setError('Please enter a valid https://meet.google.com/... link or use Google Meet provisioning above.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await persistSessionToBackend({
        memberId: targetMember.id,
        scheduledDate,
        scheduledTime,
        durationMinutes,
        counsellorName,
        meetUrl: manualMeetUrl.trim(),
        sessionNumber,
        notes,
        status: 'Scheduled',
      });
      setStatusMsg('Google Meet session saved to client schedule.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Meet link.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSessionStatus = async (
    nextStatus: CounsellingSession['status'],
    incrementMilestone = true
  ) => {
    if (!activeSession) return;
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch(`/api/counselling-sessions/${encodeURIComponent(activeSession.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          notes,
          incrementMilestone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not update session.');
        return;
      }
      setActiveSession(json.session);
      onSessionSaved(json.session, json.member, json.activities);
      setStatusMsg(
        nextStatus === 'Completed'
          ? 'Session marked Completed and counselling notes recorded.'
          : `Session status updated to ${nextStatus}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error updating session.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyMeetLink = async () => {
    if (!activeSession?.meetUrl) return;
    try {
      await navigator.clipboard.writeText(activeSession.meetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleSendGmailMeetInvite = () => {
    if (!activeSession) return;
    const recipient = targetMember?.email || activeSession.clientEmail || activeSession.franchiseEmail;
    if (!recipient) {
      setError('No email address found on client or franchise profile to send Gmail invite.');
      return;
    }
    onRequestWorkspaceConfirm({
      service: 'Gmail',
      title: 'Email Google Meet Counselling Invite',
      description: `Send the Google Meet joining link and appointment timing to ${recipient}.`,
      details: [
        { label: 'To', value: recipient },
        { label: 'Client', value: `${activeSession.memberName} (${activeSession.memberNo})` },
        { label: 'Date & Time', value: `${activeSession.scheduledDate} at ${activeSession.scheduledTime} IST` },
        { label: 'Meet URL', value: activeSession.meetUrl },
      ],
      confirmLabel: 'Send Gmail Invite',
      onConfirm: async () => {
        await sendGmailReportSummary({
          to: recipient,
          subject: `EKASA Online Counselling Invite · ${activeSession.memberName} (${activeSession.scheduledDate})`,
          bodyText: [
            `Namaste ${activeSession.memberName} Ji,`,
            '',
            `Your EKASA Online Counselling Session #${activeSession.sessionNumber || 1} has been scheduled via Google Meet.`,
            '',
            `Date: ${formatDateIN(activeSession.scheduledDate)}`,
            `Time: ${activeSession.scheduledTime} IST (${activeSession.durationMinutes} mins)`,
            `Counsellor: ${activeSession.counsellorName}`,
            `Join Google Meet: ${activeSession.meetUrl}`,
            '',
            'Warm regards,',
            'EKASA · Arch Point Wellness, Mansarovar, Jaipur',
          ].join('\n'),
        });
        setStatusMsg(`Gmail invite sent to ${recipient}.`);
      },
    });
  };

  const dmitSummary = targetAssessment?.dmitResults;
  const ekasaSummary = targetMember?.ekasaReport;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div className="my-6 w-full max-w-4xl overflow-hidden rounded-2xl border border-[#E7DFCF] bg-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E7DFCF] bg-[#4F1519] px-6 py-4 text-[#FAF6EF]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#C9A227]">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C9A227]">
                Integrated Online Counselling Studio
              </p>
              <h2 className="font-display text-[19px] font-semibold">
                {activeSession
                  ? `Google Meet · ${activeSession.memberName} (${activeSession.memberNo})`
                  : 'Schedule or Launch Google Meet Counselling'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#FAF6EF]/80 hover:bg-white/10 hover:text-white"
            aria-label="Close Google Meet modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[82vh] overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
              {error}
            </div>
          )}
          {statusMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-[#2E7D4F]/35 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] text-[#2E7D4F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {!activeSession ? (
            /* CREATE / SCHEDULE VIEW */
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                    Client Profile
                  </label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedMemberId(nextId);
                      const m = members.find((x) => x.id === nextId);
                      if (m) {
                        setSessionNumber(Math.min(3, Math.max(1, (m.counsellingCount || 0) + 1)) as 1 | 2 | 3);
                      }
                    }}
                    className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13.5px]"
                  >
                    {activeMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.memberNo})
                        {m.franchiseCentre ? ` · ${m.franchiseCentre}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                    Counselling Milestone &amp; Counsellor
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={sessionNumber}
                      onChange={(e) => setSessionNumber(Number(e.target.value) as 1 | 2 | 3)}
                      className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-2 text-[13px]"
                    >
                      <option value={1}>Session 1</option>
                      <option value={2}>Session 2</option>
                      <option value={3}>Session 3</option>
                    </select>
                    <input
                      value={counsellorName}
                      onChange={(e) => setCounsellorName(e.target.value)}
                      placeholder="Counsellor Name"
                      className="col-span-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                    Session Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13.5px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                      Start Time (IST)
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                      className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                      Duration
                    </label>
                    <select
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                      className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13.5px]"
                    >
                      <option value={30}>30 mins</option>
                      <option value={45}>45 mins</option>
                      <option value={60}>60 mins</option>
                      <option value={90}>90 mins</option>
                    </select>
                  </div>
                </div>
              </div>

              {targetMember && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] px-4 py-2.5 text-[12.5px] text-[#6E655C]">
                  <span>
                    <strong className="text-[#1A1A1A]">Email:</strong> {targetMember.email || 'Not set'}
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-[#1A1A1A]">Mobile:</strong>{' '}
                    {targetMember.mobileNormalized || targetMember.mobile || '—'}
                  </span>
                  {targetMember.franchiseCentre && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-[#6B1E24]">
                        Franchise: {targetMember.franchiseCentre}
                      </span>
                    </>
                  )}
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#1A1A1A]">
                  Session Focus / Pre-Call Counselling Agenda
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key report themes, parent questions, career/VAK guidance focus…"
                  className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13px]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleScheduleCalendarMeet}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B1E24] px-4 py-3 text-[13.5px] font-semibold text-white hover:bg-[#4F1519]"
                >
                  <Calendar className="h-4 w-4" />
                  Create Google Meet + Calendar Invite
                </button>
                <button
                  type="button"
                  onClick={handleCreateInstantMeet}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#6B1E24] bg-[#F3E6E4] px-4 py-3 text-[13.5px] font-semibold text-[#6B1E24] hover:bg-[#EAD4D0]"
                >
                  <Sparkles className="h-4 w-4" />
                  Launch Instant Google Meet Room
                </button>
              </div>

              <form
                onSubmit={handleSaveManualMeetUrl}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3"
              >
                <input
                  type="url"
                  value={manualMeetUrl}
                  onChange={(e) => setManualMeetUrl(e.target.value)}
                  placeholder="Or paste an existing Google Meet URL (https://meet.google.com/...)"
                  className="min-w-[240px] flex-1 rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg border border-[#8A7F72] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD] disabled:opacity-50"
                >
                  Save Existing Meet Link
                </button>
              </form>
            </div>
          ) : (
            /* ACTIVE COUNSELLING STUDIO VIEW */
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                {/* Live Meet Room Card */}
                <div className="rounded-2xl border border-[#C9A227]/50 bg-gradient-to-br from-[#FAF6EF] to-[#F3E6E4]/55 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                      <Video className="h-3.5 w-3.5" />
                      Counselling #{activeSession.sessionNumber || 1} · {activeSession.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#4F1519]">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDateIN(activeSession.scheduledDate)} · {activeSession.scheduledTime} IST
                    </span>
                  </div>

                  <p className="mt-3 text-[13px] text-[#6E655C]">
                    Google Meet Room Link
                    {activeSession.meetingCode ? ` (${activeSession.meetingCode})` : ''}:
                  </p>
                  <p className="mt-0.5 break-all font-mono-num text-[13.5px] font-semibold text-[#1A1A1A]">
                    {activeSession.meetUrl}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <a
                      href={activeSession.meetUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => {
                        if (activeSession.status === 'Scheduled') {
                          void handleUpdateSessionStatus('In Progress', false);
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2E7D4F] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#23633E]"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Join Google Meet Room
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleCopyMeetLink()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DFCF] bg-white px-3.5 py-2.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
                    >
                      {copied ? <Check className="h-4 w-4 text-[#2E7D4F]" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Copied' : 'Copy Link'}
                    </button>

                    <button
                      type="button"
                      onClick={handleSendGmailMeetInvite}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DFCF] bg-white px-3.5 py-2.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
                    >
                      <Mail className="h-4 w-4 text-[#6B1E24]" />
                      Email Invite
                    </button>

                    <a
                      href={waInviteHref}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2E7D4F]/35 bg-[#2E7D4F]/10 px-3.5 py-2.5 text-[12.5px] font-medium text-[#2E7D4F] hover:bg-[#2E7D4F]/20"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp Invite
                    </a>
                  </div>
                </div>

                {/* Live Session Notes & Completion */}
                <div className="space-y-3 rounded-2xl border border-[#E7DFCF] bg-white p-4">
                  <label className="block text-[13px] font-semibold text-[#1A1A1A]">
                    Counselling Observations &amp; Action Notes
                  </label>
                  <textarea
                    rows={5}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record parent/client takeaways, recommended BrainTap cadence, 21-day follow-up commitments…"
                    className="w-full rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3 text-[13px]"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpdateSessionStatus(activeSession.status, false)}
                      className="rounded-lg border border-[#E7DFCF] px-3.5 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF] disabled:opacity-50"
                    >
                      Save Notes
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeSession.status !== 'Completed' && activeSession.status !== 'Cancelled' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateSessionStatus('Cancelled', false)}
                            className="rounded-lg border border-[#B42318]/30 px-3 py-2 text-[12.5px] font-medium text-[#B42318] hover:bg-[#FEF2F2] disabled:opacity-50"
                          >
                            Cancel Session
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleUpdateSessionStatus('Completed', true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Complete Session &amp; Update Milestone
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Companion Reference Panel */}
              <div className="space-y-3 rounded-2xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 lg:col-span-5">
                <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                  Client Brief During Call
                </h3>
                {targetMember ? (
                  <div className="space-y-3 text-[12.5px]">
                    <div className="rounded-xl border border-[#E7DFCF] bg-white p-3">
                      <p className="font-semibold text-[#1A1A1A]">
                        {targetMember.name} · {targetMember.memberNo}
                      </p>
                      <p className="text-[#6E655C]">
                        {targetMember.serviceTaken || 'EKASA'} · Counselling done:{' '}
                        {targetMember.counsellingCount}/3
                      </p>
                      {targetMember.franchiseCentre && (
                        <p className="mt-1 font-medium text-[#6B1E24]">
                          Franchise: {targetMember.franchiseCentre}
                        </p>
                      )}
                    </div>

                    {(ekasaSummary || dmitSummary) && (
                      <div className="space-y-2 rounded-xl border border-[#E7DFCF] bg-white p-3">
                        <p className="font-semibold text-[#1A1A1A]">DMIT &amp; Personality</p>
                        <p className="text-[#4F1519]">
                          <strong>Combo:</strong>{' '}
                          {ekasaSummary?.personalityComboTitle ||
                            dmitSummary?.disc.label ||
                            targetMember.personalityType ||
                            '—'}
                        </p>
                        <p className="text-[#4F1519]">
                          <strong>VAK:</strong>{' '}
                          {ekasaSummary?.vakPrimaryStyle || dmitSummary?.vak.primary || '—'} ·{' '}
                          <strong>Brain:</strong> L{' '}
                          {ekasaSummary?.leftBrainPct || `${dmitSummary?.leftBrainPct ?? '—'}%`} / R{' '}
                          {ekasaSummary?.rightBrainPct || `${dmitSummary?.rightBrainPct ?? '—'}%`}
                        </p>
                        {ekasaSummary?.ieacqOrder && (
                          <p className="text-[#4F1519]">
                            <strong>Quotient Order:</strong> {ekasaSummary.ieacqOrder}
                          </p>
                        )}
                      </div>
                    )}

                    {(targetAssessment?.astroResults || ekasaSummary?.astrologyAwareness) && (
                      <div className="space-y-1 rounded-xl border border-[#E7DFCF] bg-white p-3">
                        <p className="font-semibold text-[#1A1A1A]">Astro &amp; Numerology Highlights</p>
                        <p className="text-[#6E655C]">
                          <strong>Rashi:</strong>{' '}
                          {ekasaSummary?.astrologyAwareness?.rashi ||
                            targetAssessment?.astroResults?.rashi}
                        </p>
                        <p className="text-[#6E655C]">
                          <strong>Nakshatra:</strong>{' '}
                          {ekasaSummary?.astrologyAwareness?.nakshatra ||
                            targetAssessment?.astroResults?.nakshatra}
                        </p>
                        {targetAssessment?.numerologyResults && (
                          <p className="text-[#6E655C]">
                            <strong>Moolank / Bhagyank:</strong>{' '}
                            {targetAssessment.numerologyResults.moolank} /{' '}
                            {targetAssessment.numerologyResults.bhagyank}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#6E655C]">Client brief unavailable.</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
