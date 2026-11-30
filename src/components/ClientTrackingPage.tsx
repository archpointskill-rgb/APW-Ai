import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  ActivityItem,
  ActivityType,
  Assessment,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  UserRole,
} from '../types/ekasa.ts';
import {
  buildClientJourneyRows,
  type NotificationCategory,
  type TrackingNotificationItem,
} from '../lib/trackingNotifications.ts';
import { addDaysISO, formatDateIN, toIsoDate } from '../lib/formatters.ts';

interface ClientTrackingPageProps {
  members: Member[];
  activities: ActivityItem[];
  prospects: ProspectRecord[];
  assessments: Assessment[];
  reports: ReportRecord[];
  payments: PaymentRecord[];
  settings: SettingsConfig;
  notifications: TrackingNotificationItem[];
  role: UserRole;
  onSelectMember: (member: Member) => void;
  onToggleActivityDone: (activityId: string) => void;
  onActivityCreated: (activity: ActivityItem) => void;
  onActivityUpdated: (activity: ActivityItem) => void;
  onMemberUpdated: (member: Member) => void;
  onProspectUpdated: (prospect: ProspectRecord) => void;
  onProspectConverted: (member: Member, prospect: ProspectRecord) => void;
  onScheduleCalendar: (member: Member, summary: string, dateIso: string) => void;
  onOpenAssessment: (memberId: string) => void;
  onOpenReport: (memberId: string) => void;
}

type TrackingTab = 'alerts' | 'journey' | 'prospects';
type AlertFilter = 'ALL' | 'overdue' | 'today' | NotificationCategory;

const ACTIVITY_TYPES: ActivityType[] = [
  'Counselling 1',
  'Counselling 2',
  'Counselling 3',
  'BrainTap 1',
  'BrainTap 2',
  'BrainTap 3',
  'Follow-up 7d',
  'Follow-up 15d',
  'Follow-up 21d',
  'Follow-up 30d',
  'Follow-up 60d',
  'Follow-up 90d',
  'Follow-up 120d',
  'Testimonial',
  'Prospect Follow-up',
];

export const ClientTrackingPage: React.FC<ClientTrackingPageProps> = ({
  members,
  activities,
  prospects,
  assessments,
  reports,
  payments,
  settings,
  notifications,
  role,
  onSelectMember,
  onToggleActivityDone,
  onActivityCreated,
  onActivityUpdated,
  onMemberUpdated,
  onProspectUpdated,
  onProspectConverted,
  onScheduleCalendar,
  onOpenAssessment,
  onOpenReport,
}) => {
  const todayIso = toIsoDate(new Date());
  const [tab, setTab] = useState<TrackingTab>('alerts');
  const [alertFilter, setAlertFilter] = useState<AlertFilter>('ALL');
  const [search, setSearch] = useState('');
  const [showAddFollowUp, setShowAddFollowUp] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // New follow-up form state
  const activeMembers = useMemo(
    () => members.filter((m) => !m.dpdpDeleted).sort((a, b) => b.sno - a.sno),
    [members]
  );
  const [formMemberId, setFormMemberId] = useState(activeMembers[0]?.id || '');
  const [formType, setFormType] = useState<ActivityType>('Follow-up 7d');
  const [formDueDate, setFormDueDate] = useState(addDaysISO(todayIso, 1));
  const [formMode, setFormMode] = useState<ActivityItem['mode']>('Call');
  const [formAssignedTo, setFormAssignedTo] = useState('Himanshi');
  const [formRemark, setFormRemark] = useState('');

  const summary = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let prospectsDue = 0;
    let counsellingDue = 0;
    let slaAlerts = 0;
    notifications.forEach((n) => {
      if (n.urgency === 'overdue') overdue += 1;
      if (n.urgency === 'today') today += 1;
      if (n.category === 'prospect') prospectsDue += 1;
      if (n.category === 'counselling') counsellingDue += 1;
      if (n.category === 'report-sla') slaAlerts += 1;
    });
    return { overdue, today, prospectsDue, counsellingDue, slaAlerts };
  }, [notifications]);

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (alertFilter === 'overdue' && n.urgency !== 'overdue') return false;
      if (alertFilter === 'today' && n.urgency !== 'today') return false;
      if (
        alertFilter !== 'ALL' &&
        alertFilter !== 'overdue' &&
        alertFilter !== 'today' &&
        n.category !== alertFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${n.title} ${n.subtitle} ${n.mobile || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, alertFilter, search]);

  const journeyRows = useMemo(() => {
    const all = buildClientJourneyRows({
      members,
      assessments,
      reports,
      activities,
      payments,
      settings,
      todayIso,
    });
    const q = search.trim().toLowerCase();
    return all
      .filter((row) => {
        if (!q) return true;
        return (
          row.member.name.toLowerCase().includes(q) ||
          row.member.memberNo.toLowerCase().includes(q) ||
          (row.member.mobileNormalized || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [members, assessments, reports, activities, payments, settings, todayIso, search]);

  const activeProspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prospects.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.location || ''} ${p.mobile || ''} ${p.interestedIn || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [prospects, search]);

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = activeMembers.find((x) => x.id === formMemberId);
    if (!m) return;
    setBusyId('create-act');
    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: m.id,
          memberNo: m.memberNo,
          memberName: m.name,
          mobile: m.mobileNormalized || m.mobile,
          type: formType,
          status: 'Pending',
          dueDate: formDueDate,
          mode: formMode,
          assignedTo: formAssignedTo,
          remark: formRemark,
          actor: role,
          actorRole: role,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onActivityCreated(json.activity);
        setShowAddFollowUp(false);
        setFormRemark('');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleReschedule = async (item: TrackingNotificationItem, newDate: string) => {
    if (!newDate) return;
    setBusyId(item.id);
    try {
      if (item.sourceType === 'activity') {
        const res = await fetch(`/api/activities/${item.sourceId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dueDate: newDate, actor: role, actorRole: role }),
        });
        if (res.ok) {
          const json = await res.json();
          onActivityUpdated(json.activity);
        }
      } else if (item.sourceType === 'prospect') {
        const res = await fetch(`/api/prospects/${item.sourceId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nextFollowUp: newDate, status: 'Follow-up' }),
        });
        if (res.ok) {
          const json = await res.json();
          onProspectUpdated(json.prospect);
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleIncrementMilestone = async (
    m: Member,
    field: 'counsellingCount' | 'brainTapCount'
  ) => {
    setBusyId(`${m.id}-${field}`);
    try {
      const nextVal = Math.min(3, (m[field] || 0) + 1);
      const patch: Partial<Member> = { [field]: nextVal };
      if (field === 'counsellingCount') {
        if (nextVal === 1) {
          patch.counselling1Status = 'Done';
          patch.counselling1Date = todayIso;
        } else if (nextVal === 2) {
          patch.counselling2Status = 'Done';
          patch.counselling2Date = todayIso;
        } else if (nextVal === 3) {
          patch.counselling3Status = 'Done';
          patch.counselling3Date = todayIso;
        }
      } else {
        if (nextVal === 1) patch.brainTap1 = todayIso;
        if (nextVal === 2) patch.brainTap2 = todayIso;
        if (nextVal === 3) patch.brainTap3 = todayIso;
      }

      const res = await fetch(`/api/members/${m.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...patch, actor: role, actorRole: role }),
      });
      if (res.ok) {
        const json = await res.json();
        onMemberUpdated(json.member);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleProspectStatus = async (p: ProspectRecord, status: ProspectRecord['status']) => {
    const res = await fetch(`/api/prospects/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const json = await res.json();
      onProspectUpdated(json.prospect);
    }
  };

  const handleConvertProspect = async (p: ProspectRecord) => {
    setBusyId(p.id);
    try {
      const res = await fetch(`/api/prospects/${p.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceTaken: p.interestedIn || 'EKASA Seed',
          actor: role,
          actorRole: role,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onProspectConverted(json.member, json.prospect);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Client Lifecycle · Prospect Outreach · Daily Notifications
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Client Tracking &amp; Daily Follow-up Hub
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#E7DFCF] bg-white p-1">
            {(
              [
                ['alerts', `Daily Alerts (${notifications.length})`],
                ['journey', 'Client Journey Tracker'],
                ['prospects', `Prospects (${prospects.filter((p) => p.status !== 'Converted').length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[12.5px] font-medium transition ${
                  tab === id ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddFollowUp((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Schedule Follow-up
          </button>
        </div>
      </div>

      {/* Morning Digest Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {(
          [
            ['overdue', 'Overdue Follow-ups', summary.overdue, 'text-[#B42318]'],
            ['today', 'Due Today', summary.today, 'text-[#B7791F]'],
            ['prospect', 'Prospect Calls', summary.prospectsDue, 'text-[#6B1E24]'],
            ['counselling', 'Counselling & BrainTap', summary.counsellingDue, 'text-[#1A1A1A]'],
            ['report-sla', 'Report SLA Alerts', summary.slaAlerts, 'text-[#6B1E24]'],
          ] as const
        ).map(([filterKey, label, value, colorClass]) => {
          const active = tab === 'alerts' && alertFilter === filterKey;
          return (
            <button
              key={filterKey}
              type="button"
              onClick={() => {
                setTab('alerts');
                setAlertFilter(active ? 'ALL' : filterKey);
              }}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-[#6B1E24] bg-[#F3E6E4]/50'
                  : 'border-[#E7DFCF] bg-white hover:border-[#8A7F72]'
              }`}
            >
              <p className="text-[12px] font-medium text-[#6E655C]">{label}</p>
              <p className={`mt-1 font-display text-[26px] font-semibold leading-none tabular-nums ${colorClass}`}>
                {value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Add Follow-up Form */}
      {showAddFollowUp && (
        <form
          onSubmit={handleCreateActivity}
          className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
              Schedule Client Follow-up / Counselling Milestone
            </h3>
            <button
              type="button"
              onClick={() => setShowAddFollowUp(false)}
              className="rounded p-1 text-[#6E655C] hover:bg-[#FAF6EF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
            <select
              value={formMemberId}
              onChange={(e) => setFormMemberId(e.target.value)}
              className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px] sm:col-span-2"
            >
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.memberNo || 'No ID'} — {m.name}
                </option>
              ))}
            </select>
            <select
              value={formType}
              onChange={(e) => setFormType(e.target.value as ActivityType)}
              className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
            >
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={formDueDate}
              onChange={(e) => setFormDueDate(e.target.value)}
              className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13px]"
            />
            <select
              value={formMode}
              onChange={(e) => setFormMode(e.target.value as ActivityItem['mode'])}
              className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
            >
              <option value="Call">Phone Call</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Online">Online Session</option>
              <option value="Offline">In-Centre Visit</option>
            </select>
            <input
              value={formAssignedTo}
              onChange={(e) => setFormAssignedTo(e.target.value)}
              placeholder="Assigned Counsellor"
              className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              value={formRemark}
              onChange={(e) => setFormRemark(e.target.value)}
              placeholder="Purpose or counselling remark (e.g. Check school routine & BrainTap progress)"
              className="min-w-[240px] flex-1 rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13px]"
            />
            <button
              type="submit"
              disabled={busyId === 'create-act'}
              className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
            >
              {busyId === 'create-act' ? 'Saving…' : 'Add to Queue'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Sub-filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6E655C]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client name, APG/####, prospect, or mobile…"
            className="w-full rounded-lg border border-[#E7DFCF] bg-white py-2 pl-9 pr-3 text-[13px] outline-none focus:border-[#6B1E24]"
          />
        </div>

        {tab === 'alerts' && (
          <div className="flex flex-wrap gap-1 rounded-lg border border-[#E7DFCF] bg-white p-1">
            {(
              [
                ['ALL', 'All'],
                ['overdue', 'Overdue'],
                ['today', 'Today'],
                ['follow-up', '7–120d'],
                ['prospect', 'Prospects'],
                ['counselling', 'Counselling'],
                ['report-sla', 'Report SLA'],
                ['payment', 'Payments'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setAlertFilter(k)}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
                  alertFilter === k ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: UNIFIED DAILY NOTIFICATIONS & FOLLOW-UP QUEUE */}
      {tab === 'alerts' && (
        <div className="divide-y divide-[#E7DFCF] rounded-xl border border-[#E7DFCF] bg-white">
          {filteredAlerts.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-[#6E655C]">
              No pending alerts match this view. Click &ldquo;Schedule Follow-up&rdquo; above to plan a check-in.
            </div>
          ) : (
            filteredAlerts.map((item) => {
              const matchedMember = item.memberId
                ? members.find((m) => m.id === item.memberId)
                : undefined;
              const digits = (item.mobile || '').replace(/\D/g, '').slice(-10);
              const waUrl =
                digits && item.whatsappText
                  ? `https://wa.me/91${digits}?text=${encodeURIComponent(item.whatsappText)}`
                  : undefined;

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[#FAF6EF]/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6E655C]">
                      <span
                        className={
                          item.urgency === 'overdue'
                            ? 'font-semibold text-[#B42318]'
                            : item.urgency === 'today'
                            ? 'font-semibold text-[#B7791F]'
                            : 'font-medium text-[#2E7D4F]'
                        }
                      >
                        {item.urgency === 'overdue'
                          ? 'Overdue'
                          : item.urgency === 'today'
                          ? 'Due Today'
                          : 'Upcoming'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatDateIN(item.dueDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{item.category.replace('-', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.actionHint}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => matchedMember && onSelectMember(matchedMember)}
                      className="mt-0.5 text-left text-[14.5px] font-semibold text-[#1A1A1A] hover:text-[#6B1E24]"
                    >
                      {item.title}
                    </button>
                    <p className="text-[12.5px] text-[#6E655C]">{item.subtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                    {digits && (
                      <a
                        href={`tel:+91${digits}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#6E655C]" />
                        Call
                      </a>
                    )}
                    {matchedMember && (
                      <button
                        type="button"
                        onClick={() =>
                          onScheduleCalendar(
                            matchedMember,
                            item.title,
                            item.dueDate >= todayIso ? item.dueDate : addDaysISO(todayIso, 1)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                      >
                        <Calendar className="h-3.5 w-3.5 text-[#6B1E24]" />
                        Calendar
                      </button>
                    )}
                    {item.canSnooze && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleReschedule(item, addDaysISO(todayIso, 2))}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                      >
                        <Clock className="h-3.5 w-3.5 text-[#6E655C]" />
                        Snooze +2d
                      </button>
                    )}
                    {item.canMarkDone && (
                      <button
                        type="button"
                        onClick={() => onToggleActivityDone(item.sourceId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640] whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Done
                      </button>
                    )}
                    {item.sourceType === 'member-counselling' && matchedMember && (
                      <button
                        type="button"
                        onClick={() => handleIncrementMilestone(matchedMember, 'counsellingCount')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Log Counselling 1
                      </button>
                    )}
                    {item.sourceType === 'member-sla' && matchedMember && (
                      <button
                        type="button"
                        onClick={() => onOpenReport(matchedMember.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                      >
                        Open Report
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: CLIENT JOURNEY TRACKER MATRIX */}
      {tab === 'journey' && (
        <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                <tr>
                  <th className="px-4 py-2.5">Client</th>
                  <th className="px-4 py-2.5">Journey Progress</th>
                  <th className="px-4 py-2.5">Biometrics / Report</th>
                  <th className="px-4 py-2.5">Counselling (1–3)</th>
                  <th className="px-4 py-2.5">BrainTap (1–3)</th>
                  <th className="px-4 py-2.5">7–120d Follow-ups</th>
                  <th className="px-4 py-2.5">Next Step</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFCF]">
                {journeyRows.map((row) => {
                  const pct = Math.round((row.completedStages / 8) * 100);
                  return (
                    <tr key={row.member.id} className="hover:bg-[#FAF6EF]/60">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => onSelectMember(row.member)}
                          className="text-left"
                        >
                          <p className="font-semibold text-[#1A1A1A] hover:text-[#6B1E24]">
                            {row.member.name}
                          </p>
                          <p className="font-mono-num text-[12px] text-[#6E655C]">
                            {row.member.memberNo || 'Pending ID'} · {row.member.serviceTaken || 'EKASA'}
                          </p>
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-[11.5px] text-[#6E655C] tabular-nums">
                            <span>{row.completedStages}/8 stages</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#EFE8D8]">
                            <div
                              className="h-full rounded-full bg-[#6B1E24]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-[12.5px]">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenAssessment(row.member.id)}
                            className="font-medium text-[#6B1E24] hover:underline"
                          >
                            {row.assessmentLocked
                              ? 'Locked'
                              : row.hasAssessment
                              ? 'Draft Scan'
                              : 'Scan'}
                          </button>
                          <span className="text-[#8A7F72]">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenReport(row.member.id)}
                            className="font-medium text-[#1A1A1A] hover:underline"
                          >
                            {row.reportStatus}
                          </button>
                        </div>
                        <p className="text-[11.5px] text-[#6E655C]">{row.tatLabel}</p>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num font-semibold text-[#1A1A1A]">
                            {row.counsellingCount}/3
                          </span>
                          {row.counsellingCount < 3 && (
                            <button
                              type="button"
                              disabled={busyId === `${row.member.id}-counsellingCount`}
                              onClick={() =>
                                handleIncrementMilestone(row.member, 'counsellingCount')
                              }
                              className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
                            >
                              +C{row.counsellingCount + 1}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num font-semibold text-[#1A1A1A]">
                            {row.brainTapCount}/3
                          </span>
                          {row.brainTapCount < 3 && (
                            <button
                              type="button"
                              disabled={busyId === `${row.member.id}-brainTapCount`}
                              onClick={() => handleIncrementMilestone(row.member, 'brainTapCount')}
                              className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-0.5 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
                            >
                              +BT{row.brainTapCount + 1}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono-num text-[12.5px] text-[#6E655C]">
                        {row.followUpsTotal > 0
                          ? `${row.followUpsDone}/${row.followUpsTotal} done`
                          : row.member.followUpRemarks
                          ? 'Logged in tracker'
                          : 'Not started'}
                      </td>

                      <td className="px-4 py-3">
                        <p className="text-[12.5px] font-medium text-[#6B1E24]">
                          {row.nextMilestoneLabel}
                        </p>
                        {row.nextDueActivity?.dueDate && (
                          <p className="font-mono-num text-[11.5px] text-[#6E655C]">
                            Due {formatDateIN(row.nextDueActivity.dueDate)}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PROSPECT FOLLOW-UP OUTREACH TRACKER */}
      {tab === 'prospects' && (
        <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                <tr>
                  <th className="px-4 py-2.5">Prospect / School</th>
                  <th className="px-4 py-2.5">Mobile</th>
                  <th className="px-4 py-2.5">Interest &amp; Notes</th>
                  <th className="px-4 py-2.5">Next Follow-up</th>
                  <th className="px-4 py-2.5">Stage</th>
                  <th className="px-4 py-2.5">Outreach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFCF]">
                {activeProspects.map((p) => {
                  const digits = (p.mobile || '').replace(/\D/g, '').slice(-10);
                  const waUrl = digits
                    ? `https://wa.me/91${digits}?text=${encodeURIComponent(
                        `Namaste ${p.name}, warm greetings from EKASA · Arch Point Wellness, Jaipur. Checking in regarding ${
                          p.interestedIn || 'your EKASA enquiry'
                        }.`
                      )}`
                    : undefined;
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF6EF]/60">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1A1A1A]">{p.name}</p>
                        <p className="text-[12px] text-[#6E655C]">
                          {p.type || 'Prospect'} · {p.location || 'Jaipur'}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono-num text-[#6E655C]">
                        {p.mobileNormalized || p.mobile || '—'}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[12.5px] text-[#6E655C]">
                        <p className="font-medium text-[#1A1A1A]">{p.interestedIn || 'EKASA'}</p>
                        {p.notes && <p className="truncate">{p.notes}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="date"
                          value={p.nextFollowUp || ''}
                          disabled={p.status === 'Converted'}
                          onChange={async (e) => {
                            const val = e.target.value;
                            const res = await fetch(`/api/prospects/${p.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ nextFollowUp: val, status: 'Follow-up' }),
                            });
                            if (res.ok) {
                              const json = await res.json();
                              onProspectUpdated(json.prospect);
                            }
                          }}
                          className="rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2 py-1 font-mono-num text-[12px]"
                        />
                      </td>
                      <td className="px-4 py-3">
                        {p.status === 'Converted' ? (
                          <span className="font-medium text-[#2E7D4F]">
                            Converted ({p.convertedMemberNo})
                          </span>
                        ) : (
                          <select
                            value={p.status}
                            onChange={(e) =>
                              handleProspectStatus(p, e.target.value as ProspectRecord['status'])
                            }
                            className="rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[12px]"
                          >
                            <option value="Active">Active</option>
                            <option value="Follow-up">Follow-up</option>
                            <option value="Cold">Cold</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F]"
                            >
                              <MessageCircle className="h-3 w-3" />
                              WA
                            </a>
                          )}
                          {digits && (
                            <a
                              href={`tel:+91${digits}`}
                              className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                            >
                              <Phone className="h-3 w-3" />
                            </a>
                          )}
                          {p.status !== 'Converted' && (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handleConvertProspect(p)}
                              className="inline-flex items-center gap-1 rounded border border-[#6B1E24] px-2 py-1 text-[11.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4] whitespace-nowrap"
                            >
                              <UserPlus className="h-3 w-3" />
                              Convert
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
