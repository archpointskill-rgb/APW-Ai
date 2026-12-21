import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Columns3,
  ExternalLink,
  FileText,
  Flame,
  List,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import type {
  ActivityItem,
  ActivityType,
  Assessment,
  CounsellingSession,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  SlotBookingRequest,
  UserRole,
} from '../types/ekasa.ts';
import {
  buildClientJourneyRows,
  type ClientJourneyRow,
  type NotificationCategory,
  type TrackingNotificationItem,
} from '../lib/trackingNotifications.ts';
import { addDaysISO, formatDateIN, toIsoDate } from '../lib/formatters.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { hasCapability } from '../lib/permissions.ts';

interface ClientTrackingPageProps {
  members: Member[];
  activities: ActivityItem[];
  prospects: ProspectRecord[];
  assessments: Assessment[];
  reports: ReportRecord[];
  payments: PaymentRecord[];
  counsellingSessions?: CounsellingSession[];
  slotRequests?: SlotBookingRequest[];
  settings: SettingsConfig;
  notifications: TrackingNotificationItem[];
  role: UserRole;
  onSelectMember: (member: Member) => void;
  onToggleActivityDone: (activityId: string) => void;
  onActivityCreated: (activity: ActivityItem) => void;
  onActivityUpdated: (activity: ActivityItem) => void;
  onMemberUpdated: (member: Member, updatedActivities?: ActivityItem[]) => void;
  onProspectUpdated: (prospect: ProspectRecord) => void;
  onProspectConverted: (member: Member, prospect: ProspectRecord) => void;
  onSlotRequestUpdated?: (req: SlotBookingRequest, updatedActivities?: ActivityItem[]) => void;
  onScheduleCalendar: (member: Member, summary: string, dateIso: string) => void;
  onOpenGoogleMeetModal?: (opts: { member?: Member; session?: CounsellingSession }) => void;
  onOpenAssessment: (memberId: string) => void;
  onOpenReport: (memberId: string) => void;
}

type TrackingTab = 'alerts' | 'counselling' | 'prospects' | 'journey' | 'closed';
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

function diffDaysIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00`);
  const b = new Date(`${toIso}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export const ClientTrackingPage: React.FC<ClientTrackingPageProps> = ({
  members,
  activities,
  prospects,
  assessments,
  reports,
  payments,
  counsellingSessions = [],
  slotRequests = [],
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
  onSlotRequestUpdated,
  onScheduleCalendar,
  onOpenGoogleMeetModal,
  onOpenAssessment,
  onOpenReport,
}) => {
  const todayIso = toIsoDate(new Date());
  const [tab, setTab] = useState<TrackingTab>('alerts');
  const [alertFilter, setAlertFilter] = useState<AlertFilter>('ALL');
  const [alertsLayout, setAlertsLayout] = useState<'kanban' | 'list'>('kanban');
  const [journeyLayout, setJourneyLayout] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [showAddFollowUp, setShowAddFollowUp] = useState(false);
  const [rescheduleOpenId, setRescheduleOpenId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // New follow-up form state (only open / non-closed members)
  const activeMembers = useMemo(
    () => members.filter((m) => !m.dpdpDeleted && !m.isClosed).sort((a, b) => b.sno - a.sno),
    [members]
  );
  const [formMemberId, setFormMemberId] = useState(activeMembers[0]?.id || '');
  const [formType, setFormType] = useState<ActivityType>('Follow-up 7d');
  const [formDueDate, setFormDueDate] = useState(addDaysISO(todayIso, 1));
  const [formMode, setFormMode] = useState<ActivityItem['mode']>('Call');
  const [formAssignedTo, setFormAssignedTo] = useState('Himanshi');
  const [formRemark, setFormRemark] = useState('');

  const memberById = useMemo(() => {
    const map = new Map<string, Member>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const prospectById = useMemo(() => {
    const map = new Map<string, ProspectRecord>();
    prospects.forEach((p) => map.set(p.id, p));
    return map;
  }, [prospects]);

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
        const hay = `${n.title} ${n.subtitle} ${n.mobile || ''} ${n.assignedTo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, alertFilter, search]);

  // 4 Kanban Lanes for Daily Alerts & Priority Outreach
  const alertKanbanColumns = useMemo(() => {
    const urgentOverdue: TrackingNotificationItem[] = [];
    const dueToday: TrackingNotificationItem[] = [];
    const priorityProspects: TrackingNotificationItem[] = [];
    const upcomingFollowUps: TrackingNotificationItem[] = [];

    filteredAlerts.forEach((item) => {
      if (item.urgency === 'overdue') {
        urgentOverdue.push(item);
      } else if (item.category === 'prospect') {
        priorityProspects.push(item);
      } else if (item.urgency === 'today') {
        dueToday.push(item);
      } else {
        upcomingFollowUps.push(item);
      }
    });

    // Prioritize high-priority prospects & SLA items at top of Urgent Overdue
    urgentOverdue.sort((a, b) => {
      const pA = a.category === 'prospect' || a.category === 'report-sla' ? 0 : 1;
      const pB = b.category === 'prospect' || b.category === 'report-sla' ? 0 : 1;
      if (pA !== pB) return pA - pB;
      return a.dueDate.localeCompare(b.dueDate);
    });

    return [
      {
        id: 'overdue',
        title: 'High Priority · Overdue',
        subtitle: 'Immediate calls & overdue SLA items',
        accentText: 'text-[#B42318]',
        headerBg: 'bg-[#FEF2F2]',
        headerBorder: 'border-[#B42318]/25',
        Icon: Flame,
        items: urgentOverdue,
      },
      {
        id: 'today',
        title: 'Due Today',
        subtitle: 'Scheduled check-ins & counselling due',
        accentText: 'text-[#B7791F]',
        headerBg: 'bg-[#F6ECC9]/60',
        headerBorder: 'border-[#B7791F]/30',
        Icon: Clock,
        items: dueToday,
      },
      {
        id: 'prospects',
        title: 'Priority Prospects',
        subtitle: 'Hot leads, unscheduled & due outreach',
        accentText: 'text-[#6B1E24]',
        headerBg: 'bg-[#F3E6E4]/70',
        headerBorder: 'border-[#6B1E24]/25',
        Icon: Sparkles,
        items: priorityProspects,
      },
      {
        id: 'upcoming',
        title: 'Pending Follow-ups (1–3d)',
        subtitle: '7–120d milestones & BrainTap queue',
        accentText: 'text-[#2E7D4F]',
        headerBg: 'bg-[#2E7D4F]/10',
        headerBorder: 'border-[#2E7D4F]/25',
        Icon: CalendarCheck,
        items: upcomingFollowUps,
      },
    ];
  }, [filteredAlerts]);

  const filteredMeetSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...counsellingSessions]
      .filter((s) => {
        if (!q) return true;
        return (
          s.memberName.toLowerCase().includes(q) ||
          s.memberNo.toLowerCase().includes(q) ||
          s.counsellorName.toLowerCase().includes(q) ||
          (s.franchiseCentre || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const score = (st: CounsellingSession['status']) =>
          st === 'In Progress' ? 0 : st === 'Scheduled' ? 1 : st === 'Completed' ? 2 : 3;
        if (score(a.status) !== score(b.status)) return score(a.status) - score(b.status);
        return `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(
          `${b.scheduledDate} ${b.scheduledTime}`
        );
      });
  }, [counsellingSessions, search]);

  const filteredSlotRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...slotRequests]
      .filter((sr) => {
        if (!q) return true;
        return (
          sr.memberName.toLowerCase().includes(q) ||
          sr.memberNo.toLowerCase().includes(q) ||
          sr.serviceType.toLowerCase().includes(q) ||
          sr.mode.toLowerCase().includes(q) ||
          (sr.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = (st: SlotBookingRequest['status']) =>
          st === 'Pending' ? 0 : st === 'Confirmed' ? 1 : 2;
        if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [slotRequests, search]);

  const pendingSlotRequestsCount = useMemo(
    () => slotRequests.filter((sr) => sr.status === 'Pending').length,
    [slotRequests]
  );

  const handleSlotRequestStatus = async (
    req: SlotBookingRequest,
    status: 'Confirmed' | 'Declined',
    launchMeet = false
  ) => {
    setBusyId(req.id);
    try {
      const staffNote =
        status === 'Confirmed'
          ? launchMeet
            ? 'Slot confirmed — scheduling Google Meet invite now.'
            : `Confirmed for ${formatDateIN(req.preferredDate)} at ${req.preferredTime} IST.`
          : 'Slot unavailable — please choose an alternate date or call +91 96943 00555.';
      const res = await apiFetch(`/api/slot-requests/${req.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, staffNote }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          request: SlotBookingRequest;
          activities?: ActivityItem[];
        };
        onSlotRequestUpdated?.(json.request, json.activities);
        if (launchMeet && onOpenGoogleMeetModal) {
          const matched = memberById.get(req.memberId);
          onOpenGoogleMeetModal({ member: matched });
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  const closedMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => !m.dpdpDeleted && Boolean(m.isClosed))
      .filter((m) => {
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.memberNo.toLowerCase().includes(q) ||
          (m.city || '').toLowerCase().includes(q) ||
          (m.closedReason || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.sno - a.sno);
  }, [members, search]);

  const journeyRows = useMemo(() => {
    const all = buildClientJourneyRows({
      members: members.filter((m) => !m.isClosed),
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

  const journeyKanbanColumns = useMemo(() => {
    const scanStage: ClientJourneyRow[] = [];
    const reportStage: ClientJourneyRow[] = [];
    const counsellingStage: ClientJourneyRow[] = [];
    const followUpStage: ClientJourneyRow[] = [];

    journeyRows.forEach((row) => {
      const reportGiven = Boolean(row.member.reportGivenDate || row.reportStatus === 'Sent');
      if (!row.hasAssessment || !row.assessmentLocked) {
        scanStage.push(row);
      } else if (!reportGiven) {
        reportStage.push(row);
      } else if (row.counsellingCount < 3 || row.brainTapCount < 3) {
        counsellingStage.push(row);
      } else {
        followUpStage.push(row);
      }
    });

    return [
      { id: 'scan', title: '1. Biometric Scan & Lock', rows: scanStage },
      { id: 'report', title: '2. Report Review & Dispatch', rows: reportStage },
      { id: 'counselling', title: '3. Counselling & BrainTap (1–3)', rows: counsellingStage },
      { id: 'followup', title: '4. 7–120d Follow-up & Testimonial', rows: followUpStage },
    ];
  }, [journeyRows]);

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

  const prospectKanbanColumns = useMemo(() => {
    const active: ProspectRecord[] = [];
    const followUp: ProspectRecord[] = [];
    const cold: ProspectRecord[] = [];
    const converted: ProspectRecord[] = [];

    activeProspects.forEach((p) => {
      if (p.status === 'Converted') converted.push(p);
      else if (p.status === 'Cold') cold.push(p);
      else if (p.status === 'Follow-up') followUp.push(p);
      else active.push(p);
    });

    const prioritySort = (a: ProspectRecord, b: ProspectRecord) => {
      const da = a.nextFollowUp || '0000-00-00';
      const db = b.nextFollowUp || '0000-00-00';
      return da.localeCompare(db);
    };
    active.sort(prioritySort);
    followUp.sort(prioritySort);

    return [
      {
        id: 'Active',
        title: 'New & Active Leads',
        subtitle: 'Fresh enquiries needing initial call',
        items: active,
      },
      {
        id: 'Follow-up',
        title: 'Follow-up Pipeline',
        subtitle: 'Scheduled & overdue prospect callbacks',
        items: followUp,
      },
      {
        id: 'Cold',
        title: 'Nurture / Cold',
        subtitle: 'Re-engage with seasonal camp offers',
        items: cold,
      },
      {
        id: 'Converted',
        title: 'Converted Members',
        subtitle: 'Onboarded into EKASA registry',
        items: converted,
      },
    ];
  }, [activeProspects]);

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const m = activeMembers.find((x) => x.id === formMemberId);
    if (!m) return;
    setBusyId('create-act');
    try {
      const res = await apiFetch('/api/activities', {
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
        const res = await apiFetch(`/api/activities/${item.sourceId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dueDate: newDate, actor: role, actorRole: role }),
        });
        if (res.ok) {
          const json = await res.json();
          onActivityUpdated(json.activity);
          setRescheduleOpenId(null);
        }
      } else if (item.sourceType === 'prospect') {
        const res = await apiFetch(`/api/prospects/${item.sourceId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nextFollowUp: newDate, status: 'Follow-up' }),
        });
        if (res.ok) {
          const json = await res.json();
          onProspectUpdated(json.prospect);
          setRescheduleOpenId(null);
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

      const res = await apiFetch(`/api/members/${m.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...patch, actor: role, actorRole: role }),
      });
      if (res.ok) {
        const json = await res.json();
        onMemberUpdated(json.member, json.activities);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleMemberClosed = async (m: Member, closeClient: boolean) => {
    setBusyId(`${m.id}-closed`);
    try {
      const res = await apiFetch(`/api/members/${m.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isClosed: closeClient,
          closedReason: closeClient
            ? 'Closed client (no enquiry, action, or update needed)'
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
      setBusyId(null);
    }
  };

  const handleProspectStatus = async (p: ProspectRecord, status: ProspectRecord['status']) => {
    const res = await apiFetch(`/api/prospects/${p.id}`, {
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
      const res = await apiFetch(`/api/prospects/${p.id}/convert`, {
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

  const renderNotificationCard = (item: TrackingNotificationItem) => {
    const matchedMember = item.memberId ? memberById.get(item.memberId) : undefined;
    const matchedProspect = item.prospectId ? prospectById.get(item.prospectId) : undefined;
    const digits = (item.mobile || '').replace(/\D/g, '').slice(-10);
    const waUrl =
      digits && item.whatsappText
        ? `https://wa.me/91${digits}?text=${encodeURIComponent(item.whatsappText)}`
        : undefined;

    const deltaDays = diffDaysIso(todayIso, item.dueDate);
    const isHighPriorityProspect =
      item.category === 'prospect' &&
      (item.urgency === 'overdue' ||
        item.urgency === 'today' ||
        matchedProspect?.type === 'School' ||
        matchedProspect?.type === 'Corporate' ||
        !matchedProspect?.nextFollowUp);

    const priorityLabel =
      item.urgency === 'overdue'
        ? `High Priority · Overdue ${Math.abs(deltaDays)}d`
        : isHighPriorityProspect
        ? item.urgency === 'today'
          ? 'Priority Prospect · Call Today'
          : 'Priority Prospect · Outreach'
        : item.urgency === 'today'
        ? 'Action Due Today'
        : `Pending · In ${Math.max(1, deltaDays)}d`;

    const cardSurfaceClass =
      item.urgency === 'overdue'
        ? 'border-[#B42318]/40 bg-[#FEF2F2]/55'
        : isHighPriorityProspect
        ? 'border-[#6B1E24]/35 bg-[#F3E6E4]/45'
        : item.urgency === 'today'
        ? 'border-[#B7791F]/40 bg-[#F6ECC9]/30'
        : 'border-[#E7DFCF] bg-white';

    const priorityColorClass =
      item.urgency === 'overdue'
        ? 'text-[#B42318]'
        : isHighPriorityProspect
        ? 'text-[#6B1E24]'
        : item.urgency === 'today'
        ? 'text-[#B7791F]'
        : 'text-[#2E7D4F]';

    const showDateInput = rescheduleOpenId === item.id;

    return (
      <article
        key={item.id}
        className={`rounded-xl border p-3.5 transition hover:shadow-sm ${cardSurfaceClass}`}
      >
        {/* Explicit Priority Indicator + Unboxed Metadata Row (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <span className={`inline-flex items-center gap-1 font-semibold ${priorityColorClass}`}>
            {item.urgency === 'overdue' ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            ) : isHighPriorityProspect ? (
              <Flame className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Clock className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{priorityLabel}</span>
          </span>
          <span className="font-mono-num text-[#6E655C]">{formatDateIN(item.dueDate)}</span>
        </div>

        {/* Client / Prospect Title */}
        <div className="mt-1.5">
          {matchedMember ? (
            <button
              type="button"
              onClick={() => onSelectMember(matchedMember)}
              className="text-left text-[14px] font-semibold leading-snug text-[#1A1A1A] hover:text-[#6B1E24]"
            >
              {item.title}
            </button>
          ) : (
            <h4 className="text-[14px] font-semibold leading-snug text-[#1A1A1A]">
              {item.title}
            </h4>
          )}
          <p className="mt-0.5 text-[12px] leading-relaxed text-[#6E655C]">{item.subtitle}</p>
        </div>

        {/* Clean Unboxed Context Metadata */}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#6E655C]">
          <span className="capitalize font-medium text-[#1A1A1A]">
            {item.category.replace('-', ' ')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.actionHint}</span>
          {item.mobile && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{item.mobile}</span>
            </>
          )}
        </div>

        {/* Inline Custom Reschedule Date Picker */}
        {showDateInput && item.canSnooze && (
          <div className="mt-2.5 flex items-center gap-2 border-t border-[#E7DFCF] pt-2">
            <label className="text-[11.5px] font-medium text-[#6E655C] whitespace-nowrap">
              New date:
            </label>
            <input
              type="date"
              defaultValue={item.dueDate >= todayIso ? item.dueDate : addDaysISO(todayIso, 1)}
              onChange={(e) => {
                if (e.target.value) void handleReschedule(item, e.target.value);
              }}
              className="flex-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 font-mono-num text-[11.5px]"
            />
            <button
              type="button"
              onClick={() => setRescheduleOpenId(null)}
              className="rounded p-1 text-[#6E655C] hover:text-[#1A1A1A]"
              aria-label="Cancel reschedule"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Card Footer: All Notification Actions Accessible Directly Inside Card UI */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#E7DFCF]/90 pt-2.5">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F] whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          )}

          {digits && (
            <a
              href={`tel:+91${digits}`}
              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap shrink-0"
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
              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap shrink-0"
            >
              <Calendar className="h-3.5 w-3.5 text-[#6B1E24]" />
              Calendar
            </button>
          )}

          {item.canSnooze && (
            <>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => handleReschedule(item, addDaysISO(todayIso, 2))}
                className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap shrink-0"
              >
                <Clock className="h-3.5 w-3.5 text-[#6E655C]" />
                Snooze +2d
              </button>
              <button
                type="button"
                onClick={() => setRescheduleOpenId(showDateInput ? null : item.id)}
                className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap shrink-0"
              >
                Reschedule
              </button>
            </>
          )}

          {item.canMarkDone && (
            <button
              type="button"
              onClick={() => onToggleActivityDone(item.sourceId)}
              className="inline-flex items-center gap-1 rounded-md bg-[#2E7D4F] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#246640] whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Done
            </button>
          )}

          {item.sourceType === 'member-counselling' && matchedMember && (
            <button
              type="button"
              disabled={busyId === `${matchedMember.id}-counsellingCount`}
              onClick={() => handleIncrementMilestone(matchedMember, 'counsellingCount')}
              className="inline-flex items-center gap-1 rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap shrink-0"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Log Counselling 1
            </button>
          )}

          {item.sourceType === 'member-sla' && matchedMember && (
            <button
              type="button"
              onClick={() => onOpenReport(matchedMember.id)}
              className="inline-flex items-center gap-1 rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              Open Report
            </button>
          )}

          {item.sourceType === 'prospect' && matchedProspect && matchedProspect.status !== 'Converted' && (
            <button
              type="button"
              disabled={busyId === matchedProspect.id}
              onClick={() => handleConvertProspect(matchedProspect)}
              className="inline-flex items-center gap-1 rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Convert to Member
            </button>
          )}
        </div>
      </article>
    );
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
            Client Tracking &amp; Daily Follow-up Kanban
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-lg border border-[#E7DFCF] bg-white p-1">
            {(
              [
                ['alerts', `Daily Kanban (${notifications.length})`],
                [
                  'counselling',
                  `Google Meet Counselling (${counsellingSessions.filter((s) => s.status !== 'Cancelled' && s.status !== 'Completed').length})${
                    pendingSlotRequestsCount > 0 ? ` · ${pendingSlotRequestsCount} Requests` : ''
                  }`,
                ],
                ['prospects', `Prospects (${prospects.filter((p) => p.status !== 'Converted').length})`],
                ['journey', 'Client Journey'],
                ['closed', `Closed Clients (${members.filter((m) => !m.dpdpDeleted && m.isClosed).length})`],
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

          {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
            <button
              type="button"
              onClick={() => onOpenGoogleMeetModal({})}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4] whitespace-nowrap"
            >
              <Video className="h-4 w-4" />
              Schedule Google Meet
            </button>
          )}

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

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'alerts' && (
            <>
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

              <div className="flex rounded-lg border border-[#E7DFCF] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setAlertsLayout('kanban')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
                    alertsLayout === 'kanban'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#6E655C] hover:text-[#1A1A1A]'
                  }`}
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  Kanban
                </button>
                <button
                  type="button"
                  onClick={() => setAlertsLayout('list')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
                    alertsLayout === 'list'
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#6E655C] hover:text-[#1A1A1A]'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  List
                </button>
              </div>
            </>
          )}

          {tab === 'journey' && (
            <div className="flex rounded-lg border border-[#E7DFCF] bg-white p-1">
              <button
                type="button"
                onClick={() => setJourneyLayout('kanban')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
                  journeyLayout === 'kanban'
                    ? 'bg-[#6B1E24] text-white'
                    : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Kanban Stages
              </button>
              <button
                type="button"
                onClick={() => setJourneyLayout('table')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[12px] font-medium whitespace-nowrap ${
                  journeyLayout === 'table'
                    ? 'bg-[#6B1E24] text-white'
                    : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Matrix Table
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: DAILY NOTIFICATIONS & FOLLOW-UP KANBAN BOARD */}
      {tab === 'alerts' && alertsLayout === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
          {alertKanbanColumns.map((col) => {
            const ColIcon = col.Icon;
            return (
              <section
                key={col.id}
                className="flex flex-col rounded-xl border border-[#E7DFCF] bg-[#FAF6EF]/80"
              >
                {/* Lane Header */}
                <div
                  className={`flex items-center justify-between gap-2 rounded-t-xl border-b px-3.5 py-3 ${col.headerBg} ${col.headerBorder}`}
                >
                  <div className="min-w-0">
                    <div className={`flex items-center gap-1.5 text-[13.5px] font-semibold ${col.accentText}`}>
                      <ColIcon className="h-4 w-4 shrink-0" />
                      <h2 className="truncate">{col.title}</h2>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#6E655C]">{col.subtitle}</p>
                  </div>
                  <span className={`font-mono-num text-[18px] font-bold tabular-nums ${col.accentText}`}>
                    {col.items.length}
                  </span>
                </div>

                {/* Cards Stack */}
                <div className="max-h-[68vh] space-y-3 overflow-y-auto p-3">
                  {col.items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#E7DFCF] bg-white/70 p-4 text-center text-[12px] text-[#6E655C]">
                      No pending items in this lane.
                    </div>
                  ) : (
                    col.items.map((item) => renderNotificationCard(item))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* TAB 1 ALTERNATE: COMPACT LIST VIEW */}
      {tab === 'alerts' && alertsLayout === 'list' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredAlerts.length === 0 ? (
            <div className="col-span-full rounded-xl border border-[#E7DFCF] bg-white p-8 text-center text-[13.5px] text-[#6E655C]">
              No pending alerts match this view. Click &ldquo;Schedule Follow-up&rdquo; above to plan a check-in.
            </div>
          ) : (
            filteredAlerts.map((item) => renderNotificationCard(item))
          )}
        </div>
      )}

      {/* TAB: INTEGRATED GOOGLE MEET ONLINE COUNSELLING */}
      {tab === 'counselling' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFCF] bg-white px-4 py-3.5">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                Online Counselling Sessions (Google Meet)
              </h2>
              <p className="text-[12.5px] text-[#6E655C]">
                Schedule Google Meet + Calendar invites, open the live Counselling Studio alongside DMIT/EKASA briefs, and log session completion milestones.
              </p>
            </div>
            {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
              <button
                type="button"
                onClick={() => onOpenGoogleMeetModal({})}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
              >
                <Video className="h-4 w-4" />
                Schedule / Launch Google Meet
              </button>
            )}
          </div>

          {/* Client Portal Slot Booking Requests Queue */}
          {filteredSlotRequests.length > 0 && (
            <section className="rounded-xl border border-[#C9A227]/45 bg-[#FFFDF7] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                    Counselling &amp; BrainTap Slot Requests
                  </p>
                  <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                    Slot Booking Requests ({pendingSlotRequestsCount} pending)
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredSlotRequests.map((req) => {
                  const matched = memberById.get(req.memberId);
                  return (
                    <article
                      key={req.id}
                      className="rounded-xl border border-[#E7DFCF] bg-white p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                            {req.serviceType} · {req.mode}
                          </p>
                          <button
                            type="button"
                            onClick={() => matched && onSelectMember(matched)}
                            className="mt-0.5 text-left font-display text-[16px] font-semibold text-[#1A1A1A] hover:text-[#6B1E24]"
                          >
                            {req.memberName} ({req.memberNo})
                          </button>
                          <p className="text-[12.5px] text-[#6E655C]">
                            Preferred: <strong>{formatDateIN(req.preferredDate)}</strong> at{' '}
                            <strong>{req.preferredTime} IST</strong>
                          </p>
                        </div>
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
                      </div>

                      {req.notes && (
                        <p className="rounded-lg bg-[#FAF6EF] p-2 text-[12px] text-[#4F1519]">
                          Client note: {req.notes}
                        </p>
                      )}
                      {req.staffNote && (
                        <p className="text-[12px] text-[#2E7D4F]">Staff note: {req.staffNote}</p>
                      )}

                      {req.status === 'Pending' && hasCapability(role, 'counselling.schedule') && (
                        <div className="flex flex-wrap items-center gap-2 border-t border-[#E7DFCF] pt-2.5">
                          {req.mode === 'Online (Google Meet)' && onOpenGoogleMeetModal && (
                            <button
                              type="button"
                              disabled={busyId === req.id}
                              onClick={() => handleSlotRequestStatus(req, 'Confirmed', true)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640] disabled:opacity-50"
                            >
                              <Video className="h-3.5 w-3.5" />
                              Confirm &amp; Schedule Meet
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleSlotRequestStatus(req, 'Confirmed', false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm Slot
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleSlotRequestStatus(req, 'Declined', false)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#B42318] hover:bg-[#FEF2F2] disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {filteredMeetSessions.length === 0 ? (
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-10 text-center space-y-3">
              <p className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                No Online Google Meet Sessions Scheduled Yet
              </p>
              <p className="mx-auto max-w-md text-[13px] text-[#6E655C]">
                Create a live Google Meet session or Calendar invite for any HQ or Franchise client directly inside EKASA.
              </p>
              {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
                <button
                  type="button"
                  onClick={() => onOpenGoogleMeetModal({})}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
                >
                  <Video className="h-4 w-4" />
                  Create First Google Meet Session
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredMeetSessions.map((sess) => {
                const matched = memberById.get(sess.memberId);
                return (
                  <article
                    key={sess.id}
                    className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                          Session #{sess.sessionNumber} ·{' '}
                          <span
                            className={
                              sess.status === 'Completed'
                                ? 'text-[#2E7D4F]'
                                : sess.status === 'Cancelled'
                                ? 'text-[#B42318]'
                                : 'text-[#6B1E24]'
                            }
                          >
                            {sess.status}
                          </span>
                          {sess.franchiseCentre ? ` · ${sess.franchiseCentre}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => matched && onSelectMember(matched)}
                          className="mt-0.5 text-left font-display text-[17px] font-semibold text-[#1A1A1A] hover:text-[#6B1E24]"
                        >
                          {sess.memberName} ({sess.memberNo})
                        </button>
                        <p className="text-[12.5px] text-[#6E655C]">
                          {formatDateIN(sess.scheduledDate)} · {sess.scheduledTime} IST ({sess.durationMinutes} min) · Counsellor: {sess.counsellorName}
                        </p>
                      </div>
                    </div>

                    {sess.notes && (
                      <p className="rounded-lg bg-[#FAF6EF] p-2.5 text-[12.5px] text-[#4F1519]">
                        {sess.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E7DFCF] pt-3">
                      {sess.meetUrl && (
                        <a
                          href={sess.meetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640]"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join Google Meet
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {onOpenGoogleMeetModal && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenGoogleMeetModal({ member: matched, session: sess })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-3 py-1.5 text-[12px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
                        >
                          Open Counselling Studio
                        </button>
                      )}
                      {matched && (
                        <button
                          type="button"
                          onClick={() => onOpenReport(matched.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                        >
                          View Report
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROSPECT FOLLOW-UP KANBAN PIPELINE */}
      {tab === 'prospects' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
          {prospectKanbanColumns.map((col) => (
            <section
              key={col.id}
              className="flex flex-col rounded-xl border border-[#E7DFCF] bg-[#FAF6EF]/80"
            >
              <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-[#E7DFCF] bg-white px-3.5 py-3">
                <div className="min-w-0">
                  <h2 className="truncate text-[13.5px] font-semibold text-[#1A1A1A]">
                    {col.title}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#6E655C]">{col.subtitle}</p>
                </div>
                <span className="font-mono-num text-[18px] font-bold text-[#6B1E24] tabular-nums">
                  {col.items.length}
                </span>
              </div>

              <div className="max-h-[68vh] space-y-3 overflow-y-auto p-3">
                {col.items.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#E7DFCF] bg-white/70 p-4 text-center text-[12px] text-[#6E655C]">
                    No prospects in {col.title}.
                  </div>
                ) : (
                  col.items.map((p) => {
                    const digits = (p.mobile || '').replace(/\D/g, '').slice(-10);
                    const waUrl = digits
                      ? `https://wa.me/91${digits}?text=${encodeURIComponent(
                          `Namaste ${p.name}, warm greetings from EKASA · Arch Point Wellness, Jaipur. Checking in regarding ${
                            p.interestedIn || 'your EKASA enquiry'
                          }.`
                        )}`
                      : undefined;
                    const isOverdue =
                      p.status !== 'Converted' &&
                      p.status !== 'Cold' &&
                      Boolean(p.nextFollowUp && p.nextFollowUp < todayIso);
                    const isDueToday =
                      p.status !== 'Converted' &&
                      p.status !== 'Cold' &&
                      p.nextFollowUp === todayIso;
                    const needsDate =
                      p.status !== 'Converted' && p.status !== 'Cold' && !p.nextFollowUp;
                    const isHighPriority =
                      isOverdue || isDueToday || p.type === 'School' || p.type === 'Corporate';

                    return (
                      <article
                        key={p.id}
                        className={`rounded-xl border p-3.5 transition ${
                          isOverdue
                            ? 'border-[#B42318]/45 bg-[#FEF2F2]/55'
                            : isHighPriority
                            ? 'border-[#6B1E24]/35 bg-[#F3E6E4]/40'
                            : 'border-[#E7DFCF] bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                          {isOverdue ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#B42318]">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              High Priority · Overdue Call
                            </span>
                          ) : isDueToday ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#B7791F]">
                              <Clock className="h-3.5 w-3.5" />
                              Due Today
                            </span>
                          ) : needsDate ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#6B1E24]">
                              <Flame className="h-3.5 w-3.5" />
                              Needs Follow-up Date
                            </span>
                          ) : (
                            <span className="font-medium text-[#6E655C]">
                              {p.type || 'Prospect'}
                            </span>
                          )}
                          <span className="font-mono-num text-[#6E655C]">#{p.sr}</span>
                        </div>

                        <h3 className="mt-1.5 text-[14px] font-semibold text-[#1A1A1A]">{p.name}</h3>
                        <p className="mt-0.5 text-[12px] text-[#6E655C]">
                          {p.interestedIn || 'EKASA Enquiry'} · {p.location || 'Jaipur'}
                        </p>
                        {p.notes && (
                          <p className="mt-1 text-[12px] leading-snug text-[#4F1519]">{p.notes}</p>
                        )}
                        <p className="mt-1.5 font-mono-num text-[11.5px] text-[#6E655C]">
                          {p.mobileNormalized || p.mobile || 'No phone logged'}
                        </p>

                        {/* Follow-up Date & Stage Controls */}
                        {p.status !== 'Converted' ? (
                          <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-[#E7DFCF]/80 pt-2.5">
                            <input
                              type="date"
                              value={p.nextFollowUp || ''}
                              onChange={async (e) => {
                                const val = e.target.value;
                                const res = await apiFetch(`/api/prospects/${p.id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ nextFollowUp: val, status: 'Follow-up' }),
                                });
                                if (res.ok) {
                                  const json = await res.json();
                                  onProspectUpdated(json.prospect);
                                }
                              }}
                              className="rounded border border-[#E7DFCF] bg-white px-2 py-1 font-mono-num text-[11.5px]"
                              title="Next follow-up date"
                            />
                            <select
                              value={p.status}
                              onChange={(e) =>
                                handleProspectStatus(p, e.target.value as ProspectRecord['status'])
                              }
                              className="rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px]"
                            >
                              <option value="Active">Active</option>
                              <option value="Follow-up">Follow-up</option>
                              <option value="Cold">Cold</option>
                            </select>
                          </div>
                        ) : (
                          <p className="mt-2 border-t border-[#E7DFCF]/80 pt-2 font-mono-num text-[12px] font-semibold text-[#2E7D4F]">
                            Converted · {p.convertedMemberNo}
                          </p>
                        )}

                        {/* Card Outreach Actions */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F] whitespace-nowrap"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                          {digits && (
                            <a
                              href={`tel:+91${digits}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                            >
                              <Phone className="h-3.5 w-3.5 text-[#6E655C]" />
                              Call
                            </a>
                          )}
                          {p.status !== 'Converted' && (
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handleConvertProspect(p)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                            >
                              <UserPlus className="h-3.5 w-3.5" />
                              Convert
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3: CLIENT JOURNEY TRACKER (KANBAN STAGES OR MATRIX TABLE) */}
      {tab === 'journey' && journeyLayout === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 items-start">
          {journeyKanbanColumns.map((col) => (
            <section
              key={col.id}
              className="flex flex-col rounded-xl border border-[#E7DFCF] bg-[#FAF6EF]/80"
            >
              <div className="flex items-center justify-between gap-2 rounded-t-xl border-b border-[#E7DFCF] bg-white px-3.5 py-3">
                <h2 className="truncate text-[13.5px] font-semibold text-[#1A1A1A]">{col.title}</h2>
                <span className="font-mono-num text-[16px] font-bold text-[#6B1E24] tabular-nums">
                  {col.rows.length}
                </span>
              </div>

              <div className="max-h-[68vh] space-y-3 overflow-y-auto p-3">
                {col.rows.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#E7DFCF] bg-white/70 p-4 text-center text-[12px] text-[#6E655C]">
                    No members at this stage.
                  </div>
                ) : (
                  col.rows.map((row) => {
                    const pct = Math.round((row.completedStages / 8) * 100);
                    const isSlaAlert = row.tatBucket === 'OVERDUE';
                    return (
                      <article
                        key={row.member.id}
                        className={`rounded-xl border p-3.5 ${
                          isSlaAlert
                            ? 'border-[#B42318]/40 bg-[#FEF2F2]/50'
                            : 'border-[#E7DFCF] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#6E655C]">
                          <span className="font-mono-num font-semibold text-[#6B1E24]">
                            {row.member.memberNo || 'Pending ID'}
                          </span>
                          <span className="font-mono-num tabular-nums">
                            {row.completedStages}/8 stages ({pct}%)
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectMember(row.member)}
                          className="mt-1 text-left text-[14px] font-semibold text-[#1A1A1A] hover:text-[#6B1E24]"
                        >
                          {row.member.name}
                        </button>
                        <p className="text-[12px] text-[#6E655C]">
                          {row.member.serviceTaken || 'EKASA'} · {row.tatLabel}
                        </p>

                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EFE8D8]">
                          <div
                            className="h-full rounded-full bg-[#6B1E24]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6E655C] tabular-nums">
                          <span>
                            Next: <strong className="text-[#1A1A1A]">{row.nextMilestoneLabel}</strong>
                          </span>
                          <span className="font-mono-num">
                            C {row.counsellingCount}/3 · BT {row.brainTapCount}/3
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#E7DFCF]/80 pt-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenAssessment(row.member.id)}
                            className="rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24] whitespace-nowrap"
                          >
                            {row.assessmentLocked ? 'Scan Locked' : 'Assessment'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReport(row.member.id)}
                            className="rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                          >
                            Report ({row.reportStatus})
                          </button>
                          {row.counsellingCount < 3 && (
                            <button
                              type="button"
                              disabled={busyId === `${row.member.id}-counsellingCount`}
                              onClick={() => handleIncrementMilestone(row.member, 'counsellingCount')}
                              className="rounded-md bg-[#6B1E24] px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                            >
                              +C{row.counsellingCount + 1}
                            </button>
                          )}
                          {onOpenGoogleMeetModal && hasCapability(role, 'counselling.schedule') && (
                            <button
                              type="button"
                              onClick={() => onOpenGoogleMeetModal({ member: row.member })}
                              className="inline-flex items-center gap-1 rounded-md border border-[#2E7D4F]/50 bg-[#2E7D4F]/10 px-2.5 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:bg-[#2E7D4F] hover:text-white whitespace-nowrap"
                            >
                              <Video className="h-3 w-3" />
                              Meet
                            </button>
                          )}
                          {row.brainTapCount < 3 && (
                            <button
                              type="button"
                              disabled={busyId === `${row.member.id}-brainTapCount`}
                              onClick={() => handleIncrementMilestone(row.member, 'brainTapCount')}
                              className="rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                            >
                              +BT{row.brainTapCount + 1}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === `${row.member.id}-closed`}
                            onClick={() => handleToggleMemberClosed(row.member, true)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#6E655C] hover:border-[#6B1E24] hover:text-[#6B1E24] whitespace-nowrap"
                          >
                            <Archive className="h-3 w-3" />
                            Close
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3 MATRIX TABLE VIEW */}
      {tab === 'journey' && journeyLayout === 'table' && (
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
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[12.5px] font-medium text-[#6B1E24]">
                              {row.nextMilestoneLabel}
                            </p>
                            {row.nextDueActivity?.dueDate && (
                              <p className="font-mono-num text-[11.5px] text-[#6E655C]">
                                Due {formatDateIN(row.nextDueActivity.dueDate)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={busyId === `${row.member.id}-closed`}
                            onClick={() => handleToggleMemberClosed(row.member, true)}
                            className="rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11px] font-medium text-[#6E655C] hover:border-[#6B1E24] hover:text-[#6B1E24] whitespace-nowrap"
                          >
                            Close
                          </button>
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

      {/* TAB 4: CLOSED CLIENTS ARCHIVE (NO ENQUIRY, NO ACTION, NO PENDING UPDATES) */}
      {tab === 'closed' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFCF] bg-white px-4 py-3.5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                Closed Clients Archive
              </h2>
              <p className="text-[12.5px] text-[#6E655C]">
                All clients prior to Mohit Singh (APG/0303) and manually closed records — no enquiry needed, no action needed, and 0 pending activities.
              </p>
            </div>
            <span className="font-mono-num text-[13px] font-semibold text-[#6E655C] tabular-nums">
              {closedMembers.length} closed clients
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                  <tr>
                    <th className="px-4 py-2.5">S.No / ID</th>
                    <th className="px-4 py-2.5">Client Name</th>
                    <th className="px-4 py-2.5">Service · City</th>
                    <th className="px-4 py-2.5">Session / Report</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DFCF]">
                  {closedMembers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[13px] text-[#6E655C]">
                        No closed clients match your search filter.
                      </td>
                    </tr>
                  ) : (
                    closedMembers.slice(0, 100).map((m) => (
                      <tr key={m.id} className="hover:bg-[#FAF6EF]/60">
                        <td className="px-4 py-2.5 font-mono-num text-[12.5px]">
                          <span className="text-[#6E655C]">#{m.sno}</span>
                          <span className="mx-1 text-[#8A7F72]">·</span>
                          <span className="font-semibold text-[#6B1E24]">{m.memberNo}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectMember(m)}
                            className="font-semibold text-[#1A1A1A] hover:text-[#6B1E24] text-left"
                          >
                            {m.name}
                          </button>
                          <p className="font-mono-num text-[11.5px] text-[#6E655C]">
                            {m.mobileNormalized || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-[#1A1A1A]">
                          <p>{m.serviceTaken || 'EKASA Assessment'}</p>
                          <p className="text-[11.5px] text-[#6E655C]">{m.city || 'Jaipur'}</p>
                        </td>
                        <td className="px-4 py-2.5 font-mono-num text-[12px] text-[#6E655C]">
                          <p>Session: {formatDateIN(m.firstSessionDate)}</p>
                          <p>Report: {formatDateIN(m.reportGivenDate)}</p>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="text-[12.5px] font-medium text-[#6E655C]">
                            Closed · 0 pending
                          </p>
                          <p className="text-[11.5px] text-[#8A7F72]">
                            {m.closedReason || 'No enquiry / action / update needed'}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectMember(m)}
                              className="rounded border border-[#E7DFCF] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                            >
                              View Profile
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `${m.id}-closed`}
                              onClick={() => handleToggleMemberClosed(m, false)}
                              className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[11.5px] font-medium text-[#6B1E24] hover:border-[#6B1E24] whitespace-nowrap"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reopen
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {closedMembers.length > 100 && (
              <p className="border-t border-[#E7DFCF] bg-[#FAF6EF] px-4 py-2 text-[12px] text-[#6E655C]">
                Showing top 100 of {closedMembers.length} closed clients — use the search box above to find any client by name or APG ID.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
