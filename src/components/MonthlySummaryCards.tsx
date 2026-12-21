import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { Assessment, Member, ProspectRecord, ReportRecord, UserRole } from '../types/ekasa.ts';
import { canAccessPage } from '../lib/permissions.ts';

interface MonthlySummaryCardsProps {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  prospects: ProspectRecord[];
  todayIso: string;
  role?: UserRole;
  onNavigate: (page: 'assessments' | 'prospects') => void;
  onRefresh?: () => Promise<void>;
}

interface ChartTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: { fill?: string };
}

const EkasaChartTooltip: React.FC<{
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[12px] shadow-sm">
      {label && <p className="mb-1 font-semibold text-[#1A1A1A]">{label}</p>}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={`${entry.name || 'item'}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#6E655C]">
              <span
                className="inline-block h-2 w-2 rounded-xs"
                style={{ backgroundColor: entry.color || entry.payload?.fill || '#6B1E24' }}
              />
              {entry.name}
            </span>
            <span className="font-mono-num font-semibold text-[#1A1A1A]">{entry.value ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

function isAssessmentScopeMember(member: Member, hasAssessmentRecord: boolean): boolean {
  if (hasAssessmentRecord) return true;
  const service = (member.serviceTaken || '').toLowerCase();
  if (!service) return true;
  return (
    service.includes('ekasa') ||
    service.includes('dmit') ||
    service.includes('seed') ||
    service.includes('flower') ||
    service.includes('dost') ||
    service.includes('holistic') ||
    service.includes('elite') ||
    service.includes('blossom')
  );
}

function weekBucketIndex(isoDate: string): number {
  const day = Number(isoDate.slice(8, 10));
  if (!Number.isFinite(day) || day <= 7) return 0;
  if (day <= 14) return 1;
  if (day <= 21) return 2;
  return 3;
}

export const MonthlySummaryCards: React.FC<MonthlySummaryCardsProps> = ({
  members,
  assessments,
  reports,
  prospects,
  todayIso,
  role = 'Admin',
  onNavigate,
  onRefresh,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const canOpenAssessments = canAccessPage(role, 'assessments');
  const canOpenProspects = canAccessPage(role, 'prospects');

  const currentMonthKey = todayIso.slice(0, 7);

  const monthLabels = useMemo(() => {
    const [y, m] = currentMonthKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, 1));
    return {
      full: new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt),
      short: new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'UTC' }).format(dt),
    };
  }, [currentMonthKey]);

  const assessmentMetrics = useMemo(() => {
    const assessmentByMember = new Map<string, Assessment>();
    assessments.forEach((a) => {
      if (a.memberId) assessmentByMember.set(a.memberId, a);
    });

    const reportByMember = new Map<string, ReportRecord>();
    reports.forEach((r) => {
      if (r.memberId) reportByMember.set(r.memberId, r);
    });

    const weekLabels = [
      `W1 (${monthLabels.short} 1–7)`,
      `W2 (${monthLabels.short} 8–14)`,
      `W3 (${monthLabels.short} 15–21)`,
      `W4 (${monthLabels.short} 22+)`,
    ];

    const weeklyBuckets = weekLabels.map((week) => ({
      week,
      completed: 0,
      active: 0,
    }));

    let completedThisMonth = 0;
    let activeThisMonth = 0;
    let totalOpenQueue = 0;

    members.forEach((m) => {
      if (m.dpdpDeleted) return;
      const assess = assessmentByMember.get(m.id);
      const report = reportByMember.get(m.id);
      if (!isAssessmentScopeMember(m, Boolean(assess))) return;

      const completionIso =
        (m.reportGivenDate && m.reportGivenDate.slice(0, 10)) ||
        (assess?.locked ? (assess.lockedAt || assess.updatedAt || '').slice(0, 10) : '') ||
        (report && (report.status === 'Sent' || report.status === 'Approved')
          ? (report.sentAt || report.approvedAt || report.updatedAt || '').slice(0, 10)
          : '');

      const isCompleted = Boolean(
        m.reportGivenDate ||
          assess?.locked ||
          (report && (report.status === 'Sent' || report.status === 'Approved'))
      );

      if (isCompleted) {
        if (completionIso.startsWith(currentMonthKey)) {
          completedThisMonth += 1;
          weeklyBuckets[weekBucketIndex(completionIso)].completed += 1;
        }
        return;
      }

      if (m.isClosed) return;

      totalOpenQueue += 1;
      const activeIso =
        (assess?.updatedAt || assess?.createdAt || '').slice(0, 10) ||
        m.firstSessionDate ||
        m.inquiryDate ||
        '';

      if (activeIso.startsWith(currentMonthKey)) {
        activeThisMonth += 1;
        weeklyBuckets[weekBucketIndex(activeIso)].active += 1;
      }
    });

    const monthTotal = completedThisMonth + activeThisMonth;
    const completionRate =
      monthTotal > 0 ? Math.round((completedThisMonth / monthTotal) * 1000) / 10 : 0;

    return {
      completedThisMonth,
      activeThisMonth,
      totalOpenQueue,
      monthTotal,
      completionRate,
      weeklyBuckets,
    };
  }, [members, assessments, reports, currentMonthKey, monthLabels.short]);

  const prospectMetrics = useMemo(() => {
    const memberByNo = new Map<string, Member>();
    members.forEach((m) => {
      if (m.memberNo) memberByNo.set(m.memberNo.trim().toUpperCase(), m);
    });

    let activeCount = 0;
    let followUpCount = 0;
    let convertedCount = 0;
    let coldCount = 0;

    prospects.forEach((p) => {
      if (p.status === 'Converted') {
        const linked = p.convertedMemberNo
          ? memberByNo.get(p.convertedMemberNo.trim().toUpperCase())
          : undefined;
        const convIso =
          linked?.inquiryDate ||
          (linked?.createdAt ? linked.createdAt.slice(0, 10) : '') ||
          p.nextFollowUp ||
          todayIso;
        if (convIso.startsWith(currentMonthKey)) {
          convertedCount += 1;
        }
      } else if (p.status === 'Follow-up') {
        followUpCount += 1;
      } else if (p.status === 'Cold') {
        coldCount += 1;
      } else {
        activeCount += 1;
      }
    });

    const totalProspects = activeCount + followUpCount + convertedCount + coldCount;
    const conversionRate =
      totalProspects > 0 ? Math.round((convertedCount / totalProspects) * 1000) / 10 : 0;

    const monthInquiries = members.filter(
      (m) => !m.dpdpDeleted && (m.inquiryDate || '').startsWith(currentMonthKey)
    );
    const sessionsStarted = monthInquiries.filter((m) => Boolean(m.firstSessionDate)).length;
    const enquiryToSessionRate =
      monthInquiries.length > 0
        ? Math.round((sessionsStarted / monthInquiries.length) * 1000) / 10
        : 0;

    const stagePieData = [
      { name: 'Converted', value: convertedCount, fill: '#2E7D4F' },
      { name: 'Follow-up', value: followUpCount, fill: '#C9A227' },
      { name: 'Active', value: activeCount, fill: '#6B1E24' },
      { name: 'Cold', value: coldCount, fill: '#8A7F72' },
    ].filter((d) => d.value > 0);

    const funnelBarData = [
      { stage: 'Pipeline Leads', count: totalProspects, fill: '#6B1E24' },
      { stage: `${monthLabels.short} Enquiries`, count: monthInquiries.length, fill: '#C9A227' },
      { stage: 'Sessions Started', count: sessionsStarted, fill: '#B7791F' },
      { stage: 'Converted', count: convertedCount, fill: '#2E7D4F' },
    ];

    return {
      activeCount,
      followUpCount,
      convertedCount,
      coldCount,
      totalProspects,
      conversionRate,
      monthInquiriesCount: monthInquiries.length,
      sessionsStarted,
      enquiryToSessionRate,
      stagePieData,
      funnelBarData,
    };
  }, [prospects, members, currentMonthKey, todayIso, monthLabels.short]);

  const handleManualRefresh = async () => {
    if (!onRefresh || refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section aria-label="Current month real-time summary" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[19px] font-semibold text-[#1A1A1A]">
            {monthLabels.full} Performance Snapshot
          </h2>
          <p className="text-[12.5px] text-[#6E655C]">
            Real-time assessment throughput and prospect conversion funnel for the current month
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] transition hover:border-[#6B1E24] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#6B1E24] ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Syncing…' : 'Sync Data'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Card 1: Active Assessments vs. Completed */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E7DFCF] bg-white p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                  Active Assessments vs. Completed
                </h3>
                <p className="text-[12.5px] text-[#6E655C]">
                  {monthLabels.full} · Weekly assessment completion cadence
                </p>
              </div>
              {canOpenAssessments && (
                <button
                  type="button"
                  onClick={() => onNavigate('assessments')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap shrink-0"
                >
                  Assessments <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4 border-y border-[#E7DFCF] py-3">
              <div>
                <p className="text-[12px] text-[#6E655C]">Completed ({monthLabels.short})</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#2E7D4F] tabular-nums">
                  {assessmentMetrics.completedThisMonth}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#6E655C]">Active ({monthLabels.short})</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#B7791F] tabular-nums">
                  {assessmentMetrics.activeThisMonth}
                </p>
                <p className="text-[11.5px] text-[#6E655C] tabular-nums">
                  {assessmentMetrics.totalOpenQueue} total open queue
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#6E655C]">Completion Rate</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#6B1E24] tabular-nums">
                  {assessmentMetrics.completionRate}%
                </p>
                <p className="text-[11.5px] text-[#6E655C] tabular-nums">
                  {assessmentMetrics.completedThisMonth} of {assessmentMetrics.monthTotal} tracked
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 h-[210px] w-full">
            {assessmentMetrics.monthTotal === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p className="text-[13px] text-[#6E655C]">
                  No assessment sessions logged yet for {monthLabels.full}.
                </p>
                {canOpenAssessments && (
                  <button
                    type="button"
                    onClick={() => onNavigate('assessments')}
                    className="rounded-lg bg-[#6B1E24] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                  >
                    Start Assessment
                  </button>
                )}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={assessmentMetrics.weeklyBuckets}
                  margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" vertical={false} />
                  <XAxis
                    dataKey="week"
                    tick={{ fontSize: 11.5, fill: '#6E655C' }}
                    axisLine={{ stroke: '#E7DFCF' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11.5, fill: '#6E655C' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<EkasaChartTooltip />} cursor={{ fill: '#FAF6EF' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="completed"
                    name="Completed"
                    fill="#2E7D4F"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />
                  <Bar
                    dataKey="active"
                    name="Active / In Progress"
                    fill="#C9A227"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Card 2: Prospect Conversion Rate */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E7DFCF] bg-white p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                  Prospect Conversion Rate
                </h3>
                <p className="text-[12.5px] text-[#6E655C]">
                  {monthLabels.full} · Prospect pipeline &amp; enquiry-to-session conversion
                </p>
              </div>
              {canOpenProspects && (
                <button
                  type="button"
                  onClick={() => onNavigate('prospects')}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap shrink-0"
                >
                  Prospects <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4 border-y border-[#E7DFCF] py-3">
              <div>
                <p className="text-[12px] text-[#6E655C]">Prospect Conversion</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#6B1E24] tabular-nums">
                  {prospectMetrics.conversionRate}%
                </p>
                <p className="text-[11.5px] text-[#6E655C] tabular-nums">
                  {prospectMetrics.convertedCount} of {prospectMetrics.totalProspects} pipeline
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#6E655C]">Active &amp; Follow-up</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#1A1A1A] tabular-nums">
                  {prospectMetrics.activeCount + prospectMetrics.followUpCount}
                </p>
                <p className="text-[11.5px] text-[#6E655C] tabular-nums">
                  {prospectMetrics.followUpCount} follow-up · {prospectMetrics.coldCount} cold
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#6E655C]">Enquiry → Session</p>
                <p className="mt-0.5 font-display text-[26px] font-semibold leading-tight text-[#2E7D4F] tabular-nums">
                  {prospectMetrics.enquiryToSessionRate}%
                </p>
                <p className="text-[11.5px] text-[#6E655C] tabular-nums">
                  {prospectMetrics.sessionsStarted} of {prospectMetrics.monthInquiriesCount} in{' '}
                  {monthLabels.short}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
            <div className="relative h-[210px] sm:col-span-5">
              {prospectMetrics.stagePieData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-[12.5px] text-[#6E655C]">
                  No prospects tracked yet
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={prospectMetrics.stagePieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={44}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {prospectMetrics.stagePieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<EkasaChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-x-0 top-[46%] -translate-y-1/2 text-center">
                    <span className="block font-display text-[17px] font-semibold leading-none text-[#1A1A1A] tabular-nums">
                      {prospectMetrics.conversionRate}%
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-[#6E655C]">Converted</span>
                  </div>
                </>
              )}
            </div>

            <div className="h-[210px] sm:col-span-7">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={prospectMetrics.funnelBarData}
                  layout="vertical"
                  margin={{ top: 8, right: 18, left: 6, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7DFCF" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#6E655C' }}
                    axisLine={{ stroke: '#E7DFCF' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="stage"
                    width={102}
                    tick={{ fontSize: 11.5, fill: '#1A1A1A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<EkasaChartTooltip />} cursor={{ fill: '#FAF6EF' }} />
                  <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]} maxBarSize={22}>
                    {prospectMetrics.funnelBarData.map((entry) => (
                      <Cell key={entry.stage} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
