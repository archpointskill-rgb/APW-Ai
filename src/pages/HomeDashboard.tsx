import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  IndianRupee,
  MessageCircle,
  Plus,
  Users,
  Video,
} from 'lucide-react';
import type {
  ActivityItem,
  Assessment,
  CounsellingSession,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  UserRole,
} from '../types/ekasa.ts';
import type { TrackingNotificationItem } from '../lib/trackingNotifications.ts';
import { canAccessPage, hasCapability } from '../lib/permissions.ts';
import { computeTatMetrics, formatCurrencyINR, formatDateIN, toIsoDate } from '../lib/formatters.ts';
import { MapsLocationSection } from '../components/MapsLocationSection.tsx';
import { MonthlySummaryCards } from '../components/MonthlySummaryCards.tsx';

interface HomeDashboardProps {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  activities: ActivityItem[];
  payments: PaymentRecord[];
  prospects: ProspectRecord[];
  counsellingSessions?: CounsellingSession[];
  notifications: TrackingNotificationItem[];
  settings: SettingsConfig;
  role?: UserRole;
  franchiseCentre?: string;
  mapsApiKey?: string;
  onSelectMember: (member: Member) => void;
  onToggleActivityDone: (activityId: string) => void;
  onOpenNotificationTarget: (item: TrackingNotificationItem) => void;
  onNavigate: (page: 'members' | 'assessments' | 'reports' | 'tasks' | 'payments' | 'prospects') => void;
  onOpenNewMember?: () => void;
  onOpenAssessmentForMember?: (memberId: string) => void;
  onOpenMeetModal?: (opts: { member?: Member; session?: CounsellingSession }) => void;
  onRefresh?: () => Promise<void>;
}

const CHART_COLORS = ['#6B1E24', '#C9A227', '#2E7D4F', '#B7791F', '#4F1519', '#8A7F72'];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  members,
  assessments,
  reports,
  activities,
  payments,
  prospects,
  counsellingSessions = [],
  notifications,
  settings,
  role = 'Admin',
  franchiseCentre,
  mapsApiKey,
  onSelectMember,
  onToggleActivityDone,
  onOpenNotificationTarget,
  onNavigate,
  onOpenNewMember,
  onOpenAssessmentForMember,
  onOpenMeetModal,
  onRefresh,
}) => {
  const isFranchisee = role === 'Franchisee';
  const canViewPayments = hasCapability(role, 'payment.read');
  const canOpenReports = canAccessPage(role, 'reports');
  const canOpenTasks = canAccessPage(role, 'tasks');
  const canOpenProspects = canAccessPage(role, 'prospects');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(10);
  const [page, setPage] = useState(1);

  const todayIso = toIsoDate(new Date());

  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);

  const undatedCount = useMemo(
    () => activeMembers.filter((m) => !m.firstSessionDate && !m.inquiryDate).length,
    [activeMembers]
  );

  const uniqueServices = useMemo(() => {
    const set = new Set<string>();
    activeMembers.forEach((m) => {
      if (m.serviceTaken) set.add(m.serviceTaken);
    });
    return Array.from(set).sort();
  }, [activeMembers]);

  const serviceScopedMembers = useMemo(() => {
    if (serviceFilter === 'ALL') return activeMembers;
    return activeMembers.filter((m) => (m.serviceTaken || '') === serviceFilter);
  }, [activeMembers, serviceFilter]);

  const filteredMembers = useMemo(() => {
    return serviceScopedMembers.filter((m) => {
      const refDate = m.firstSessionDate || m.inquiryDate || '';
      if (fromDate && (!refDate || refDate < fromDate)) return false;
      if (toDate && (!refDate || refDate > toDate)) return false;
      return true;
    });
  }, [serviceScopedMembers, fromDate, toDate]);

  const kpis = useMemo(() => {
    const datedMembers = filteredMembers.filter((m) => m.firstSessionDate || m.inquiryDate);
    const reportsGiven = filteredMembers.filter(
      (m) => Boolean(m.reportGivenDate) || reports.some((r) => r.memberId === m.id && r.status === 'Sent')
    ).length;

    let tatSum = 0;
    let tatCount = 0;
    let beforeCount = 0;
    let onTimeCount = 0;
    let delayedCount = 0;
    let inProgressCount = 0;
    let overdueCount = 0;

    for (const m of datedMembers) {
      const tat = computeTatMetrics(m, settings.tatTargetDays, settings.tatPromiseDays, todayIso);
      if (m.reportGivenDate && tat.tatDays !== null) {
        tatSum += tat.tatDays;
        tatCount += 1;
      }
      if (tat.bucket === 'BEFORE') beforeCount += 1;
      else if (tat.bucket === 'ON_TIME') onTimeCount += 1;
      else if (tat.bucket === 'DELAYED') delayedCount += 1;
      else if (tat.bucket === 'IN_PROGRESS') inProgressCount += 1;
      else if (tat.bucket === 'OVERDUE') overdueCount += 1;
    }

    const avgTat = tatCount > 0 ? Math.round((tatSum / tatCount) * 10) / 10 : 0;

    const dueActivities = notifications.length;

    const amitPending = payments
      .filter((p) => p.paymentStatus === 'Amit Sir to pay' && !p.amitSirPaid)
      .reduce((sum, p) => sum + p.amount, 0);

    let closedCount = 0;
    for (const m of filteredMembers) {
      if (m.isClosed) closedCount += 1;
    }

    const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0);

    return {
      totalMembers: filteredMembers.length,
      openMembers: filteredMembers.length - closedCount,
      closedCount,
      reportsGiven,
      avgTat,
      dueActivities,
      amitPending,
      totalCollected,
      tatBuckets: [
        { name: `≤${settings.tatTargetDays}d Target`, count: beforeCount, fill: '#2E7D4F' },
        { name: `≤${settings.tatPromiseDays}d Promise`, count: onTimeCount, fill: '#C9A227' },
        { name: 'Delayed', count: delayedCount, fill: '#B7791F' },
        { name: 'In Progress', count: inProgressCount, fill: '#6B1E24' },
        { name: 'Overdue', count: overdueCount, fill: '#B42318' },
      ],
    };
  }, [filteredMembers, reports, notifications, payments, settings, todayIso]);

  const serviceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredMembers.forEach((m) => {
      const label = (m.serviceTaken || 'EKASA Assessment').trim();
      const bucket = label.toLowerCase().includes('flower')
        ? 'EKASA Flower'
        : label.toLowerCase().includes('seed')
        ? 'EKASA Seed'
        : label.toLowerCase().includes('dost')
        ? 'EKASA Dost'
        : label.toLowerCase().includes('braintap')
        ? 'BrainTap'
        : label.toLowerCase().includes('elite') || label.toLowerCase().includes('blossom')
        ? 'Elite / Blossom'
        : 'Other / Holistic';
      counts[bucket] = (counts[bucket] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredMembers]);

  const monthlyTrend = useMemo(() => {
    const buckets: Record<string, { month: string; intake: number; reports: number }> = {};
    filteredMembers.forEach((m) => {
      const d = m.firstSessionDate || m.inquiryDate;
      if (d && /^\d{4}-\d{2}/.test(d)) {
        const key = d.slice(0, 7);
        if (!buckets[key]) buckets[key] = { month: key, intake: 0, reports: 0 };
        buckets[key].intake += 1;
      }
      if (m.reportGivenDate && /^\d{4}-\d{2}/.test(m.reportGivenDate)) {
        const rKey = m.reportGivenDate.slice(0, 7);
        if (!buckets[rKey]) buckets[rKey] = { month: rKey, intake: 0, reports: 0 };
        buckets[rKey].reports += 1;
      }
    });
    return Object.values(buckets)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-10);
  }, [filteredMembers]);

  const discDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      Eagle: 0,
      Peacock: 0,
      Dove: 0,
      Owl: 0,
    };
    filteredMembers.forEach((m) => {
      const pt = (m.personalityType || '').toLowerCase();
      if (pt.includes('eagle')) counts.Eagle += 1;
      if (pt.includes('peacock')) counts.Peacock += 1;
      if (pt.includes('dove')) counts.Dove += 1;
      if (pt.includes('owl')) counts.Owl += 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredMembers]);

  const briefingPreview = useMemo(() => notifications.slice(0, 7), [notifications]);

  const recentSorted = useMemo(() => {
    return [...filteredMembers].sort((a, b) => {
      const da = a.firstSessionDate || a.inquiryDate || '';
      const db = b.firstSessionDate || b.inquiryDate || '';
      if (da !== db) return db.localeCompare(da);
      return b.sno - a.sno;
    });
  }, [filteredMembers]);

  const totalPages = Math.max(1, Math.ceil(recentSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedMembers = recentSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const pendingFranchiseIntake = useMemo(() => {
    if (isFranchisee || !hasCapability(role, 'assessment.write')) return [];
    const assessmentByMember = new Map(assessments.map((a) => [a.memberId, a]));
    return activeMembers.filter((m) => {
      if (!m.franchiseCentre && m.createdByRole !== 'Franchisee') return false;
      const a = assessmentByMember.get(m.id);
      return !a || !a.locked;
    });
  }, [isFranchisee, role, activeMembers, assessments]);

  const activeMeetSessions = useMemo(
    () =>
      counsellingSessions
        .filter((s) => s.status !== 'Cancelled' && s.status !== 'Completed')
        .sort((a, b) => `${a.scheduledDate} ${a.scheduledTime}`.localeCompare(`${b.scheduledDate} ${b.scheduledTime}`)),
    [counsellingSessions]
  );

  if (isFranchisee) {
    const scansSubmittedCount = activeMembers.filter((m) => {
      const a = assessments.find((x) => x.memberId === m.id);
      if (!a) return false;
      const fingerCount = Object.values(a.fingers || {}).filter((f) => Boolean(f?.imageDataUrl)).length;
      return fingerCount > 0 || Boolean(a.atd?.leftImageDataUrl || a.atd?.rightImageDataUrl);
    }).length;
    const sharedReportsCount = activeMembers.filter((m) => Boolean(m.sharedWithFranchiseAt)).length;
    const awaitingHqCount = Math.max(0, activeMembers.length - sharedReportsCount);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7DFCF] pb-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              EKASA Franchise Partner Portal{franchiseCentre ? ` · ${franchiseCentre}` : ''}
            </p>
            <h1 className="font-display text-[28px] font-semibold leading-tight text-[#1A1A1A]">
              Client Intake &amp; Scan Submission Hub
            </h1>
            <p className="mt-1 text-[13px] text-[#6E655C]">
              Register your centre&apos;s clients and submit biometric fingerprint, palm, and handwriting scans. HQ processes DMIT &amp; EKASA reports and shares finished PDFs here.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenNewMember && (
              <button
                type="button"
                onClick={onOpenNewMember}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
              >
                <Plus className="h-4 w-4" />
                Register Client
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('assessments')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-white px-3.5 py-2 text-[13px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
            >
              <Camera className="h-4 w-4" />
              Upload Scans
            </button>
          </div>
        </div>

        {/* Franchisee Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
          >
            <div className="flex items-center justify-between text-[#6E655C]">
              <span className="text-[12.5px] font-medium">Registered Clients</span>
              <Users className="h-4 w-4 text-[#6B1E24]" />
            </div>
            <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
              {activeMembers.length}
            </p>
            <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
            <p className="mt-2 text-[12px] text-[#6E655C]">Scoped to your Franchise Centre</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('assessments')}
            className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
          >
            <div className="flex items-center justify-between text-[#6E655C]">
              <span className="text-[12.5px] font-medium">Biometric Scans Submitted</span>
              <Camera className="h-4 w-4 text-[#6B1E24]" />
            </div>
            <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
              {scansSubmittedCount}
            </p>
            <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
            <p className="mt-2 text-[12px] text-[#6E655C]">{awaitingHqCount} awaiting HQ share</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
          >
            <div className="flex items-center justify-between text-[#6E655C]">
              <span className="text-[12.5px] font-medium">Shared Reports Ready</span>
              <FileText className="h-4 w-4 text-[#2E7D4F]" />
            </div>
            <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#2E7D4F] tabular-nums">
              {sharedReportsCount}
            </p>
            <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
            <p className="mt-2 text-[12px] text-[#6E655C]">Preview &amp; PDF download unlocked</p>
          </button>

          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
            <div className="flex items-center justify-between text-[#6E655C]">
              <span className="text-[12.5px] font-medium">Upcoming Online Meet</span>
              <Video className="h-4 w-4 text-[#6B1E24]" />
            </div>
            <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
              {activeMeetSessions.length}
            </p>
            <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
            <p className="mt-2 text-[12px] text-[#6E655C]">Scheduled by HQ Counsellors</p>
          </div>
        </div>

        {/* Scheduled Online Counselling (Read-Only Join Links for Franchise Clients) */}
        {activeMeetSessions.length > 0 && (
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-[#6B1E24]" />
                <h2 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                  Scheduled Online Google Meet Counselling
                </h2>
              </div>
              <span className="text-[12px] text-[#6E655C]">HQ-scheduled sessions for your clients</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {activeMeetSessions.slice(0, 6).map((sess) => (
                <div
                  key={sess.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3"
                >
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
                      {sess.memberName} ({sess.memberNo}) · Session #{sess.sessionNumber}
                    </p>
                    <p className="text-[12px] text-[#6E655C]">
                      {formatDateIN(sess.scheduledDate)} · {sess.scheduledTime} IST · Counsellor: {sess.counsellorName}
                    </p>
                  </div>
                  {sess.meetUrl && (
                    <a
                      href={sess.meetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D4F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#246640]"
                    >
                      Join Meet
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scoped Franchise Client Roster */}
        <div className="rounded-xl border border-[#E7DFCF] bg-white">
          <div className="flex items-center justify-between border-b border-[#E7DFCF] px-4 py-3">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                Your Centre Clients ({recentSorted.length})
              </h2>
              <p className="text-[12.5px] text-[#6E655C]">
                Click a client to view details, upload biometric scans, or download shared HQ reports.
              </p>
            </div>
          </div>
          {recentSorted.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-[#6E655C]">
              No clients registered yet under your franchise login. Click &ldquo;Register Client&rdquo; above to begin.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                  <tr>
                    <th className="px-4 py-2.5">Client ID</th>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Program</th>
                    <th className="px-4 py-2.5">Scans</th>
                    <th className="px-4 py-2.5">HQ Report Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7DFCF]">
                  {pagedMembers.map((m) => {
                    const a = assessments.find((x) => x.memberId === m.id);
                    const fingerCount = a
                      ? Object.values(a.fingers || {}).filter((f) => Boolean(f?.imageDataUrl)).length
                      : 0;
                    const isShared = Boolean(m.sharedWithFranchiseAt);
                    return (
                      <tr key={m.id} className="hover:bg-[#FAF6EF]">
                        <td className="px-4 py-2.5 font-mono-num font-semibold text-[#6B1E24]">
                          {m.memberNo}
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => onSelectMember(m)}
                            className="font-medium text-[#1A1A1A] hover:text-[#6B1E24] text-left"
                          >
                            {m.name}
                          </button>
                          <p className="text-[11.5px] text-[#6E655C]">{m.mobileNormalized || m.city || '—'}</p>
                        </td>
                        <td className="px-4 py-2.5 text-[#1A1A1A]">{m.serviceTaken || 'EKASA Assessment'}</td>
                        <td className="px-4 py-2.5 font-mono-num text-[12.5px] text-[#6E655C]">
                          {fingerCount}/10 fingers
                        </td>
                        <td className="px-4 py-2.5">
                          {isShared ? (
                            <span className="text-[12.5px] font-semibold text-[#2E7D4F]">
                              Shared Ready ({formatDateIN(m.sharedWithFranchiseAt!.slice(0, 10))})
                            </span>
                          ) : (
                            <span className="text-[12.5px] font-medium text-[#B7791F]">
                              Pending HQ Processing
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {onOpenAssessmentForMember && (
                              <button
                                type="button"
                                onClick={() => onOpenAssessmentForMember(m.id)}
                                className="rounded border border-[#E7DFCF] bg-white px-2.5 py-1 text-[12px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
                              >
                                {fingerCount > 0 ? 'Update Scans' : 'Upload Scans'}
                              </button>
                            )}
                            {isShared && (
                              <button
                                type="button"
                                onClick={() => onNavigate('reports')}
                                className="rounded bg-[#6B1E24] px-2.5 py-1 text-[12px] font-medium text-white hover:bg-[#4F1519]"
                              >
                                View Report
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
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Arch Point Wellness · Jaipur Operations
          </p>
          <h1 className="font-display text-[28px] font-semibold leading-tight text-[#1A1A1A]">
            EKASA Executive Overview
          </h1>
          <p className="mt-1 text-[13px] text-[#6E655C]">
            Science, Soul &amp; Self in Harmony · {undatedCount} legacy members without session date (excluded from date trends)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[12.5px]">
            <span className="text-[#6E655C]">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-[#1A1A1A] outline-none"
            />
          </label>
          <label className="flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-1.5 text-[12.5px]">
            <span className="text-[#6E655C]">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="bg-transparent text-[#1A1A1A] outline-none"
            />
          </label>
          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px] text-[#1A1A1A] outline-none"
          >
            <option value="ALL">All Services</option>
            {uniqueServices.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {(fromDate || toDate || serviceFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setServiceFilter('ALL');
                setPage(1);
              }}
              className="text-[12.5px] font-medium text-[#6B1E24] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Pending HQ Processing from Franchise Partners */}
      {pendingFranchiseIntake.length > 0 && (
        <div className="rounded-xl border border-[#C9A227]/60 bg-[#F6ECC9]/45 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                Franchise Scan Intake Queue ({pendingFranchiseIntake.length})
              </p>
              <p className="text-[13px] text-[#4F1519]">
                New franchise clients with uploaded biometric scans are awaiting HQ DMIT computation &amp; EKASA generation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {pendingFranchiseIntake.slice(0, 4).map((fm) => (
                <button
                  key={fm.id}
                  type="button"
                  onClick={() =>
                    onOpenAssessmentForMember ? onOpenAssessmentForMember(fm.id) : onSelectMember(fm)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24]/30 bg-white px-3 py-1.5 text-[12px] font-medium text-[#6B1E24] hover:border-[#6B1E24]"
                >
                  <span>
                    {fm.memberNo} · {fm.name} ({fm.franchiseCentre || 'Franchise'})
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ))}
              {onOpenMeetModal && (
                <button
                  type="button"
                  onClick={() => onOpenMeetModal({ member: pendingFranchiseIntake[0] })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519]"
                >
                  <Video className="h-3.5 w-3.5" />
                  Schedule Google Meet
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hero KPI Cards */}
      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          canViewPayments ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
        }`}
      >
        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
        >
          <div className="flex items-center justify-between text-[#6E655C]">
            <span className="text-[12.5px] font-medium">Total Members</span>
            <Users className="h-4 w-4 text-[#6B1E24]" />
          </div>
          <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
            {kpis.totalMembers}
          </p>
          <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
          <p className="mt-2 text-[12px] text-[#6E655C] tabular-nums">
            {kpis.openMembers} active · {kpis.closedCount} closed
          </p>
        </button>

        <button
          type="button"
          disabled={!canOpenReports}
          onClick={() => canOpenReports && onNavigate('reports')}
          className={`rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition ${
            canOpenReports ? 'hover:border-[#6B1E24]' : 'cursor-default'
          }`}
        >
          <div className="flex items-center justify-between text-[#6E655C]">
            <span className="text-[12.5px] font-medium">Reports Delivered</span>
            <FileText className="h-4 w-4 text-[#6B1E24]" />
          </div>
          <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
            {kpis.reportsGiven}
          </p>
          <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
          <p className="mt-2 text-[12px] text-[#6E655C]">
            {reports.length} in Report Studio
          </p>
        </button>

        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
          <div className="flex items-center justify-between text-[#6E655C]">
            <span className="text-[12.5px] font-medium">Avg Turnaround (TAT)</span>
            <Clock className="h-4 w-4 text-[#6B1E24]" />
          </div>
          <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
            {kpis.avgTat}d
          </p>
          <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
          <p className="mt-2 text-[12px] text-[#6E655C]">
            Target {settings.tatTargetDays}d · Promise {settings.tatPromiseDays}d
          </p>
        </div>

        <button
          type="button"
          disabled={!canOpenTasks}
          onClick={() => canOpenTasks && onNavigate('tasks')}
          className={`rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition ${
            canOpenTasks ? 'hover:border-[#6B1E24]' : 'cursor-default'
          }`}
        >
          <div className="flex items-center justify-between text-[#6E655C]">
            <span className="text-[12.5px] font-medium">Follow-ups Due</span>
            <AlertCircle className="h-4 w-4 text-[#B7791F]" />
          </div>
          <p className="mt-2 font-display text-[30px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
            {kpis.dueActivities}
          </p>
          <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
          <p className="mt-2 text-[12px] text-[#6E655C]">7/15/21/30/60/90/120d cadence</p>
        </button>

        {canViewPayments && (
          <button
            type="button"
            onClick={() => onNavigate('payments')}
            className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
          >
            <div className="flex items-center justify-between text-[#6E655C]">
              <span className="text-[12.5px] font-medium">Amit Sir Pending</span>
              <IndianRupee className="h-4 w-4 text-[#6B1E24]" />
            </div>
            <p className="mt-2 font-display text-[26px] font-semibold leading-none text-[#6B1E24] tabular-nums">
              {formatCurrencyINR(kpis.amitPending)}
            </p>
            <div className="mt-2.5 h-0.5 w-10 bg-[#C9A227]" />
            <p className="mt-2 text-[12px] text-[#6E655C]">
              APW Ledger: {formatCurrencyINR(kpis.totalCollected)}
            </p>
          </button>
        )}
      </div>

      {/* Real-Time Current Month Recharts Summary Cards */}
      <MonthlySummaryCards
        members={serviceScopedMembers}
        assessments={assessments}
        reports={reports}
        prospects={prospects}
        todayIso={todayIso}
        role={role}
        onNavigate={(page) => onNavigate(page)}
        onRefresh={onRefresh}
      />

      {/* Due Today / Upcoming Follow-ups Action Strip + TAT Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                Today&apos;s Client &amp; Prospect Briefing
              </h3>
              <p className="text-[12.5px] text-[#6E655C]">
                Follow-ups · Prospect Calls · Counselling · Report SLAs
              </p>
            </div>
            {canOpenTasks && (
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap"
              >
                Tracker <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[#E7DFCF]">
            {briefingPreview.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#6E655C]">
                All client follow-ups, prospect calls, and counselling milestones are up to date.
              </p>
            ) : (
              briefingPreview.map((item) => {
                const digits = (item.mobile || '').replace(/\D/g, '').slice(-10);
                const waUrl =
                  digits && item.whatsappText
                    ? `https://wa.me/91${digits}?text=${encodeURIComponent(item.whatsappText)}`
                    : undefined;
                return (
                  <div key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenNotificationTarget(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-[13.5px] font-medium text-[#1A1A1A] hover:text-[#6B1E24]">
                        {item.title}
                      </p>
                      <p className="truncate text-[12px] text-[#6E655C]">
                        <span
                          className={
                            item.urgency === 'overdue'
                              ? 'font-semibold text-[#B42318]'
                              : item.urgency === 'today'
                              ? 'font-semibold text-[#B7791F]'
                              : 'text-[#2E7D4F]'
                          }
                        >
                          {item.urgency === 'overdue'
                            ? 'Overdue'
                            : item.urgency === 'today'
                            ? 'Due Today'
                            : 'Upcoming'}
                        </span>{' '}
                        · {formatDateIN(item.dueDate)} · {item.actionHint}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-md border border-[#E7DFCF] bg-[#FAF6EF] p-1.5 text-[#2E7D4F] hover:border-[#2E7D4F]"
                          title="Send WhatsApp check-in"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {item.canMarkDone ? (
                        <button
                          type="button"
                          onClick={() => onToggleActivityDone(item.sourceId)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-medium text-[#1A1A1A] hover:border-[#2E7D4F] hover:text-[#2E7D4F] whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Done
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenNotificationTarget(item)}
                          className="rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-medium text-[#6B1E24] hover:border-[#6B1E24] whitespace-nowrap"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chart 1: TAT Buckets + Chart 2: Service Breakdown */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
            <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
              TAT Delivery Buckets
            </h3>
            <p className="mb-3 text-[12.5px] text-[#6E655C]">
              Target ≤{settings.tatTargetDays} days · Promise ≤{settings.tatPromiseDays} days
            </p>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={kpis.tatBuckets} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6E655C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6E655C' }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {kpis.tatBuckets.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
            <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
              Service Mix
            </h3>
            <p className="mb-3 text-[12.5px] text-[#6E655C]">
              Distribution across EKASA Seed, Flower &amp; BrainTap
            </p>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={serviceBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {serviceBreakdown.map((item, idx) => (
                      <Cell key={item.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Chart 3: Monthly Intake vs Reports + Chart 4: DISC Mix */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-7">
          <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
            Monthly Client Intake vs Reports Given
          </h3>
          <p className="mb-3 text-[12.5px] text-[#6E655C]">
            Dated sessions across months ({undatedCount} undated legacy records excluded)
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6E655C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6E655C' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="intake"
                  name="Sessions / Intake"
                  stroke="#6B1E24"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="reports"
                  name="Reports Delivered"
                  stroke="#C9A227"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-5">
          <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
            DISC Personality Distribution
          </h3>
          <p className="mb-3 text-[12.5px] text-[#6E655C]">
            Eagle (Dominant) · Peacock (Influential) · Dove (Steady) · Owl (Compliant)
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={discDistribution} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#1A1A1A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6E655C' }} />
                <Tooltip />
                <Bar dataKey="value" name="Members" fill="#6B1E24" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Members Table (10 / 20 / 50 pagination) */}
      <div className="rounded-xl border border-[#E7DFCF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] px-4 py-3">
          <div>
            <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
              Recent Members Directory
            </h3>
            <p className="text-[12.5px] text-[#6E655C]">
              Sorted most recent first · Click any row to open full 8-step member drawer
            </p>
          </div>

          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="text-[#6E655C]">Rows:</span>
            {([10, 20, 50] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`rounded px-2 py-1 font-mono-num ${
                  pageSize === sz
                    ? 'bg-[#6B1E24] text-white'
                    : 'bg-[#FAF6EF] text-[#1A1A1A] hover:bg-[#E7DFCF]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Session</th>
                <th className="px-4 py-2.5">Report Given</th>
                <th className="px-4 py-2.5">TAT Status</th>
                <th className="px-4 py-2.5">DISC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {pagedMembers.map((m) => {
                const tat = computeTatMetrics(m, settings.tatTargetDays, settings.tatPromiseDays, todayIso);
                return (
                  <tr
                    key={m.id}
                    onClick={() => onSelectMember(m)}
                    className="cursor-pointer transition hover:bg-[#FAF6EF]"
                  >
                    <td className="px-4 py-2.5 font-mono-num font-semibold text-[#6B1E24]">
                      {m.memberNo || 'Missing ID'}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#1A1A1A]">{m.name}</p>
                      <p className="text-[12px] text-[#6E655C]">
                        {m.mobileNormalized || m.city || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-[#1A1A1A]">{m.serviceTaken || '—'}</td>
                    <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">
                      {formatDateIN(m.firstSessionDate)}
                    </td>
                    <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">
                      {formatDateIN(m.reportGivenDate)}
                    </td>
                    <td className="px-4 py-2.5 font-medium">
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
                    </td>
                    <td className="px-4 py-2.5 text-[#1A1A1A]">{m.personalityType || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#E7DFCF] px-4 py-2.5 text-[12.5px] text-[#6E655C]">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, recentSorted.length)} of{' '}
            {recentSorted.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-[#E7DFCF] px-2.5 py-1 text-[#1A1A1A] disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono-num">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-[#E7DFCF] px-2.5 py-1 text-[#1A1A1A] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Google Maps Location Overview */}
      <MapsLocationSection
        mapsApiKey={mapsApiKey}
        members={activeMembers}
        prospects={prospects}
        onSelectProspect={canOpenProspects ? () => onNavigate('prospects') : undefined}
      />
    </div>
  );
};
