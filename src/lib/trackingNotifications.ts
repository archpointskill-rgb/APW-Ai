import type {
  ActivityItem,
  Assessment,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
} from '../types/ekasa.ts';
import { addDaysISO, computeTatMetrics, formatCurrencyINR, toIsoDate } from './formatters.ts';

export type NotificationCategory =
  | 'follow-up'
  | 'prospect'
  | 'counselling'
  | 'report-sla'
  | 'payment';

export type NotificationUrgency = 'overdue' | 'today' | 'upcoming';

export interface TrackingNotificationItem {
  id: string;
  sourceType: 'activity' | 'prospect' | 'member-counselling' | 'member-sla' | 'payment';
  sourceId: string;
  category: NotificationCategory;
  urgency: NotificationUrgency;
  title: string;
  subtitle: string;
  dueDate: string; // ISO YYYY-MM-DD
  memberId?: string;
  memberNo?: string;
  prospectId?: string;
  mobile?: string;
  assignedTo?: string;
  actionHint: string;
  whatsappText?: string;
  canMarkDone: boolean;
  canSnooze: boolean;
}

export interface ClientJourneyRow {
  member: Member;
  hasAssessment: boolean;
  assessmentLocked: boolean;
  reportStatus: string;
  counsellingCount: number;
  brainTapCount: number;
  followUpsDone: number;
  followUpsTotal: number;
  hasTestimonial: boolean;
  paymentSettled: boolean;
  completedStages: number; // out of 8
  nextDueActivity?: ActivityItem;
  nextMilestoneLabel: string;
  tatLabel: string;
  tatBucket: string;
  isClosed: boolean;
}

const ACK_STORAGE_KEY = 'ekasa_daily_notif_ack_v1';

export function getDismissedNotificationMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ACK_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

export function dismissNotificationUntilTomorrow(id: string, untilIso?: string): Record<string, string> {
  const map = getDismissedNotificationMap();
  const today = toIsoDate(new Date());
  map[id] = untilIso || addDaysISO(today, 1);
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
  return map;
}

export function clearExpiredDismissals(todayIso: string): Record<string, string> {
  const map = getDismissedNotificationMap();
  const next: Record<string, string> = {};
  Object.entries(map).forEach(([id, until]) => {
    if (until > todayIso) {
      next[id] = until;
    }
  });
  try {
    localStorage.setItem(ACK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function classifyUrgency(dueDate: string, todayIso: string): NotificationUrgency {
  if (dueDate < todayIso) return 'overdue';
  if (dueDate === todayIso) return 'today';
  return 'upcoming';
}

export function buildDailyNotifications(params: {
  members: Member[];
  activities: ActivityItem[];
  prospects: ProspectRecord[];
  assessments: Assessment[];
  reports: ReportRecord[];
  payments: PaymentRecord[];
  settings: SettingsConfig;
  todayIso?: string;
}): TrackingNotificationItem[] {
  const todayIso = params.todayIso || toIsoDate(new Date());
  const upcomingCutoff = addDaysISO(todayIso, 3);
  const memberById = new Map<string, Member>();
  const closedMemberIds = new Set<string>();
  const closedMemberNos = new Set<string>();
  params.members.forEach((m) => {
    memberById.set(m.id, m);
    if (m.isClosed) {
      closedMemberIds.add(m.id);
      if (m.memberNo) closedMemberNos.add(m.memberNo.trim().toUpperCase());
    }
  });

  const items: TrackingNotificationItem[] = [];
  const activeCounsellingMembers = new Set<string>();

  // 1. Activities (7/15/21/30/60/90/120d follow-ups, Counselling 1-3, BrainTap 1-3, Testimonials)
  for (const act of params.activities) {
    if (act.status === 'Done' || act.status === 'Skipped') continue;
    const dueDate = act.dueDate || todayIso;
    if (dueDate > upcomingCutoff) continue;

    const m = act.memberId ? memberById.get(act.memberId) : undefined;
    const normalizedActNo = (act.memberNo || '').trim().toUpperCase();
    if (
      m?.dpdpDeleted ||
      m?.isClosed ||
      (act.memberId && closedMemberIds.has(act.memberId)) ||
      (normalizedActNo && closedMemberNos.has(normalizedActNo))
    ) {
      continue;
    }

    const isCounsellingOrBt =
      act.type.startsWith('Counselling') || act.type.startsWith('BrainTap');
    const isProspect = act.type === 'Prospect Follow-up';

    if (isCounsellingOrBt && act.memberId) {
      activeCounsellingMembers.add(act.memberId);
    }

    const mobile = act.mobile || m?.mobileNormalized || m?.mobile;
    const category: NotificationCategory = isProspect
      ? 'prospect'
      : isCounsellingOrBt
      ? 'counselling'
      : 'follow-up';

    items.push({
      id: `notif-act-${act.id}`,
      sourceType: 'activity',
      sourceId: act.id,
      category,
      urgency: classifyUrgency(dueDate, todayIso),
      title: `${act.type} · ${act.memberName}`,
      subtitle: `${act.memberNo ? `${act.memberNo} · ` : ''}${
        act.assignedTo ? `Owner: ${act.assignedTo}` : 'Assigned to counselling team'
      }${act.remark ? ` · ${act.remark}` : ''}`,
      dueDate,
      memberId: act.memberId,
      memberNo: act.memberNo,
      mobile,
      assignedTo: act.assignedTo,
      actionHint: isCounsellingOrBt ? 'Schedule or conduct session' : 'Check progress via call / WhatsApp',
      whatsappText: `Namaste ${act.memberName}, warm greetings from EKASA · Arch Point Wellness. Checking in for your ${act.type} milestone — let us know a comfortable time to connect.`,
      canMarkDone: true,
      canSnooze: true,
    });
  }

  // 2. Prospects needing follow-up today, overdue, or unscheduled hot leads
  for (const p of params.prospects) {
    if (p.status === 'Converted' || p.status === 'Cold') continue;
    if (p.convertedMemberNo && closedMemberNos.has(p.convertedMemberNo.trim().toUpperCase())) continue;
    const dueDate = p.nextFollowUp || todayIso;
    if (p.nextFollowUp && p.nextFollowUp > upcomingCutoff) continue;

    items.push({
      id: `notif-pros-${p.id}`,
      sourceType: 'prospect',
      sourceId: p.id,
      category: 'prospect',
      urgency: p.nextFollowUp ? classifyUrgency(dueDate, todayIso) : 'today',
      title: `Prospect Follow-up · ${p.name}`,
      subtitle: `${p.type || 'Prospect'} · ${p.interestedIn || 'EKASA Enquiry'}${
        p.location ? ` · ${p.location}` : ''
      }${!p.nextFollowUp ? ' · Needs follow-up date' : ''}`,
      dueDate,
      prospectId: p.id,
      mobile: p.mobileNormalized || p.mobile,
      actionHint: 'Call lead & confirm session date',
      whatsappText: `Namaste ${p.name}, greetings from EKASA · Arch Point Wellness, Jaipur. Sharing details for your ${
        p.interestedIn || 'EKASA'
      } session — would you like to book a slot this week?`,
      canMarkDone: false,
      canSnooze: true,
    });
  }

  // 3. Members needing Counselling 1 or Report TAT SLA follow-through (exclude closed clients)
  const recentDatedMembers = params.members.filter(
    (m) => !m.dpdpDeleted && !m.isClosed && (m.firstSessionDate || m.inquiryDate)
  );
  for (const m of recentDatedMembers) {
    const tat = computeTatMetrics(m, params.settings.tatTargetDays, params.settings.tatPromiseDays, todayIso);

    if (!m.reportGivenDate && (tat.bucket === 'OVERDUE' || tat.bucket === 'IN_PROGRESS')) {
      const refDate = m.firstSessionDate || m.inquiryDate || todayIso;
      const promiseDue = addDaysISO(refDate, params.settings.tatPromiseDays);
      if (promiseDue <= upcomingCutoff) {
        items.push({
          id: `notif-sla-${m.id}`,
          sourceType: 'member-sla',
          sourceId: m.id,
          category: 'report-sla',
          urgency: tat.bucket === 'OVERDUE' ? 'overdue' : 'today',
          title: `Report SLA · ${m.name}`,
          subtitle: `${m.memberNo || 'Pending ID'} · ${tat.label} · ${m.serviceTaken || 'EKASA'}`,
          dueDate: promiseDue,
          memberId: m.id,
          memberNo: m.memberNo,
          mobile: m.mobileNormalized || m.mobile,
          actionHint: 'Review DMIT & dispatch report',
          canMarkDone: false,
          canSnooze: false,
        });
      }
    }

    // Suggest Counselling 1 if report is given and counsellingCount === 0 (and not already queued)
    if (
      m.reportGivenDate &&
      m.counsellingCount === 0 &&
      !activeCounsellingMembers.has(m.id) &&
      m.reportGivenDate >= addDaysISO(todayIso, -45)
    ) {
      const targetC1 = addDaysISO(m.reportGivenDate, 2);
      if (targetC1 <= upcomingCutoff) {
        items.push({
          id: `notif-c1-${m.id}`,
          sourceType: 'member-counselling',
          sourceId: m.id,
          category: 'counselling',
          urgency: classifyUrgency(targetC1, todayIso),
          title: `Counselling 1 Due · ${m.name}`,
          subtitle: `${m.memberNo} · Report given ${m.reportGivenDate} · 0 counselling sessions logged`,
          dueDate: targetC1,
          memberId: m.id,
          memberNo: m.memberNo,
          mobile: m.mobileNormalized || m.mobile,
          actionHint: 'Schedule Counselling 1 & BrainTap intro',
          whatsappText: `Namaste ${m.name}, your EKASA report is ready for our guided Counselling 1 walk-through. Please share a convenient time.`,
          canMarkDone: false,
          canSnooze: false,
        });
      }
    }
  }

  // 4. Pending APW / Amit Sir / member payment dues (exclude closed clients)
  for (const pay of params.payments) {
    const payNo = (pay.memberNo || '').trim().toUpperCase();
    if (payNo && closedMemberNos.has(payNo)) continue;
    if (pay.paymentStatus === 'Amit Sir to pay' && !pay.amitSirPaid) {
      items.push({
        id: `notif-pay-${pay.id}`,
        sourceType: 'payment',
        sourceId: pay.id,
        category: 'payment',
        urgency: pay.date < todayIso ? 'overdue' : 'today',
        title: `Settlement Pending · ${pay.memberName}`,
        subtitle: `${pay.memberNo} · ${formatCurrencyINR(pay.amount)} (${pay.paymentStatus})`,
        dueDate: pay.date || todayIso,
        memberNo: pay.memberNo,
        actionHint: 'Verify settlement in Payments ledger',
        canMarkDone: false,
        canSnooze: false,
      });
    }
  }

  // Sort: Overdue first -> Today -> Upcoming, then earliest date
  const rank: Record<NotificationUrgency, number> = { overdue: 0, today: 1, upcoming: 2 };
  return items.sort((a, b) => {
    if (rank[a.urgency] !== rank[b.urgency]) return rank[a.urgency] - rank[b.urgency];
    return a.dueDate.localeCompare(b.dueDate);
  });
}

export function buildClientJourneyRows(params: {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  activities: ActivityItem[];
  payments: PaymentRecord[];
  settings: SettingsConfig;
  todayIso?: string;
}): ClientJourneyRow[] {
  const todayIso = params.todayIso || toIsoDate(new Date());
  const assessByMember = new Map<string, Assessment>();
  params.assessments.forEach((a) => assessByMember.set(a.memberId, a));
  const reportByMember = new Map<string, ReportRecord>();
  params.reports.forEach((r) => reportByMember.set(r.memberId, r));

  const activitiesByMember = new Map<string, ActivityItem[]>();
  params.activities.forEach((a) => {
    if (!a.memberId) return;
    const arr = activitiesByMember.get(a.memberId) || [];
    arr.push(a);
    activitiesByMember.set(a.memberId, arr);
  });

  return params.members
    .filter((m) => !m.dpdpDeleted)
    .map((m) => {
      const asm = assessByMember.get(m.id);
      const rep = reportByMember.get(m.id);
      const acts = (activitiesByMember.get(m.id) || []).sort((a, b) =>
        (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')
      );
      const followUps = acts.filter((a) => a.type.startsWith('Follow-up'));
      const followUpsDone = followUps.filter((a) => a.status === 'Done').length;
      const nextDueActivity = acts.find((a) => a.status !== 'Done' && a.status !== 'Skipped');
      const reportGiven = Boolean(m.reportGivenDate || rep?.status === 'Sent');
      const hasTestimonial = Boolean(m.testimonial && m.testimonial.trim().length > 2);
      const paymentSettled = !(m.paymentDue && m.paymentDue > 0);
      const tat = computeTatMetrics(m, params.settings.tatTargetDays, params.settings.tatPromiseDays, todayIso);

      let completedStages = 1; // Intake always done
      if (asm) completedStages += 1;
      if (asm?.locked) completedStages += 1;
      if (reportGiven) completedStages += 1;
      if (m.counsellingCount > 0) completedStages += 1;
      if (m.brainTapCount > 0) completedStages += 1;
      if (followUpsDone > 0) completedStages += 1;
      if (hasTestimonial) completedStages += 1;

      const nextMilestoneLabel = m.isClosed
        ? 'Closed · No Action'
        : !asm
        ? 'Capture Fingerprints'
        : !asm.locked
        ? 'Lock Assessment'
        : !reportGiven
        ? 'Deliver Report'
        : m.counsellingCount === 0
        ? 'Counselling 1'
        : nextDueActivity
        ? `${nextDueActivity.type}`
        : !hasTestimonial
        ? 'Request Testimonial'
        : 'Journey Complete';

      return {
        member: m,
        hasAssessment: Boolean(asm),
        assessmentLocked: Boolean(asm?.locked),
        reportStatus: rep?.status || (m.reportGivenDate ? 'Delivered' : 'Not Created'),
        counsellingCount: m.counsellingCount,
        brainTapCount: m.brainTapCount,
        followUpsDone,
        followUpsTotal: followUps.length,
        hasTestimonial,
        paymentSettled,
        completedStages,
        nextDueActivity: m.isClosed ? undefined : nextDueActivity,
        nextMilestoneLabel,
        tatLabel: tat.label,
        tatBucket: tat.bucket,
        isClosed: Boolean(m.isClosed),
      };
    })
    .sort((a, b) => {
      const da = a.member.firstSessionDate || a.member.inquiryDate || '';
      const db = b.member.firstSessionDate || b.member.inquiryDate || '';
      if (da !== db) return db.localeCompare(da);
      return b.member.sno - a.member.sno;
    });
}
