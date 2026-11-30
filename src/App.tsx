import React, { useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  ActivityItem,
  Assessment,
  EkasaDatabase,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  UserRole,
  WeeklyOverviewRow,
} from './types/ekasa.ts';
import { EKASA_FOOTER_LINE } from './lib/reportTemplates.ts';
import { addDaysISO, formatDateIN, toIsoDate } from './lib/formatters.ts';
import {
  buildDailyNotifications,
  clearExpiredDismissals,
  dismissNotificationUntilTomorrow,
  type TrackingNotificationItem,
} from './lib/trackingNotifications.ts';
import {
  signInWithGoogleWorkspace,
  signOutWorkspace,
  subscribeWorkspaceAuth,
} from './lib/workspaceAuth.ts';
import {
  createGoogleCalendarFollowUp,
  sendGmailReportSummary,
  uploadToClaudeFilesDrive,
} from './lib/workspaceApi.ts';
import { ApwLogo } from './components/ApwLogo.tsx';
import { AppBootSkeleton } from './components/LoadingSkeletons.tsx';
import { NotificationCenter } from './components/NotificationCenter.tsx';
import { ClientTrackingPage } from './components/ClientTrackingPage.tsx';
import {
  WorkspaceConfirmModal,
  type WorkspaceConfirmAction,
} from './components/WorkspaceConfirmModal.tsx';
import { IntakeModal } from './components/IntakeModal.tsx';
import { MemberDetailDrawer } from './components/MemberDetailDrawer.tsx';
import { HomeDashboard } from './pages/HomeDashboard.tsx';
import { MembersPage } from './pages/MembersPage.tsx';
import { AssessmentsPage } from './pages/AssessmentsPage.tsx';
import { ReportsStudioPage } from './pages/ReportsStudioPage.tsx';
import {
  PaymentsPage,
  ProspectsPage,
  SettingsPage,
  WeeklyOverviewPage,
} from './pages/OperationsPages.tsx';

type NavPage =
  | 'home'
  | 'members'
  | 'assessments'
  | 'reports'
  | 'tasks'
  | 'prospects'
  | 'payments'
  | 'weekly'
  | 'settings';

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'assessments', label: 'Assessments', icon: Sparkles },
  { id: 'reports', label: 'Reports Studio', icon: FileText },
  { id: 'tasks', label: 'Client Tracking', icon: CheckSquare },
  { id: 'prospects', label: 'Prospects', icon: Compass },
  { id: 'payments', label: 'Payments', icon: IndianRupee },
  { id: 'weekly', label: 'Thursday Overview', icon: CalendarDays },
  { id: 'settings', label: 'Settings & Audit', icon: Settings },
];

const ROLES: UserRole[] = ['Admin', 'Counsellor', 'Operator', 'Front desk', 'Accounts', 'Viewer'];

export default function App() {
  const [db, setDb] = useState<EkasaDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [quotaBanner, setQuotaBanner] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [role, setRole] = useState<UserRole>('Admin');
  const [globalSearch, setGlobalSearch] = useState('');
  const [dismissedNotifs, setDismissedNotifs] = useState<Record<string, string>>(() =>
    clearExpiredDismissals(toIsoDate(new Date()))
  );

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [workbenchMemberId, setWorkbenchMemberId] = useState<string | undefined>(undefined);
  const [reportMemberId, setReportMemberId] = useState<string | undefined>(undefined);
  const [intakeOpen, setIntakeOpen] = useState(false);

  // Google Workspace OAuth & Confirmation State
  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Listen for Case A Google Maps Quota / Auth failure
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ reason?: string }>).detail;
      setQuotaBanner(
        detail?.reason || 'Google Maps API quota exceeded or key restricted. Interactive map features are temporarily unavailable.'
      );
    };
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Subscribe to Firebase Google Workspace Auth
  useEffect(() => {
    const unsub = subscribeWorkspaceAuth((u) => setWorkspaceUser(u));
    return () => unsub();
  }, []);

  // Bootstrap database & Maps browser config
  useEffect(() => {
    const loadAll = async () => {
      try {
        const [bootRes, mapsRes] = await Promise.all([
          fetch('/api/bootstrap'),
          fetch('/api/config/maps'),
        ]);
        if (!bootRes.ok) throw new Error('Failed to load EKASA database');
        const bootJson = (await bootRes.json()) as EkasaDatabase;
        setDb(bootJson);
        if (mapsRes.ok) {
          const mapsJson = (await mapsRes.json()) as { apiKey?: string };
          if (mapsJson.apiKey && !mapsApiKey) {
            setMapsApiKey(mapsJson.apiKey);
          }
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Unable to connect to EKASA server');
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [mapsApiKey]);

  const todayIso = toIsoDate(new Date());

  const dailyNotifications = useMemo(() => {
    if (!db) return [];
    return buildDailyNotifications({
      members: db.members,
      activities: db.activities,
      prospects: db.prospects,
      assessments: db.assessments,
      reports: db.reports,
      payments: db.payments,
      settings: db.settings,
      todayIso,
    });
  }, [db, todayIso]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 4500);
  };

  const handleToggleActivityDone = async (activityId: string) => {
    if (!db) return;
    const current = db.activities.find((a) => a.id === activityId);
    if (!current) return;
    const nextStatus = current.status === 'Done' ? 'Pending' : 'Done';
    const res = await fetch(`/api/activities/${activityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: nextStatus,
        completedDate: nextStatus === 'Done' ? todayIso : undefined,
        actor: role,
        actorRole: role,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setDb((prev) =>
        prev
          ? {
              ...prev,
              activities: prev.activities.map((a) => (a.id === activityId ? json.activity : a)),
            }
          : prev
      );
      showToast(
        nextStatus === 'Done'
          ? `Marked "${current.type}" completed for ${current.memberName}.`
          : `Reopened "${current.type}" for ${current.memberName}.`
      );
    }
  };

  const handleSnoozeNotification = async (item: TrackingNotificationItem, days: number) => {
    const newDue = addDaysISO(todayIso, days);
    if (item.sourceType === 'activity') {
      const res = await fetch(`/api/activities/${item.sourceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dueDate: newDue, actor: role, actorRole: role }),
      });
      if (res.ok) {
        const json = await res.json();
        setDb((prev) =>
          prev
            ? {
                ...prev,
                activities: prev.activities.map((a) => (a.id === item.sourceId ? json.activity : a)),
              }
            : prev
        );
        showToast(`Rescheduled "${item.title}" to ${formatDateIN(newDue)}.`);
      }
    } else if (item.sourceType === 'prospect') {
      const res = await fetch(`/api/prospects/${item.sourceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nextFollowUp: newDue, status: 'Follow-up' }),
      });
      if (res.ok) {
        const json = await res.json();
        setDb((prev) =>
          prev
            ? {
                ...prev,
                prospects: prev.prospects.map((p) => (p.id === item.sourceId ? json.prospect : p)),
              }
            : prev
        );
        showToast(`Snoozed prospect follow-up to ${formatDateIN(newDue)}.`);
      }
    }
  };

  const handleOpenNotificationTarget = (item: TrackingNotificationItem) => {
    if (!db) return;
    if (item.sourceType === 'prospect') {
      setActivePage('prospects');
      return;
    }
    if (item.sourceType === 'payment') {
      setActivePage('payments');
      return;
    }
    if (item.memberId) {
      const m = db.members.find((x) => x.id === item.memberId);
      if (m) {
        if (item.sourceType === 'member-sla') {
          setReportMemberId(m.id);
          setActivePage('reports');
          return;
        }
        setSelectedMember(m);
        return;
      }
    }
    setActivePage('tasks');
  };

  const openSendEmailConfirm = (member: Member, report?: ReportRecord) => {
    const to = member.email || '';
    const subject = `EKASA ${report?.templateType || 'Assessment'} Summary · ${member.name} (${
      report?.reportNo || member.memberNo
    })`;
    const bodyText = [
      `Namaste ${member.name},`,
      '',
      `Greetings from EKASA · Arch Point Wellness Pvt. Ltd., Jaipur.`,
      report
        ? `Your ${report.templateType} (${report.reportNo}) is ready.`
        : `Thank you for your EKASA guidance session (${member.memberNo}).`,
      '',
      report?.counsellorNotes ? `Counsellor Summary:\n${report.counsellorNotes}` : '',
      '',
      report?.remedialPlan?.length
        ? `Practical Integration Highlights:\n${report.remedialPlan.map((r) => `- ${r}`).join('\n')}`
        : '',
      '',
      `Verify Report Authenticity: ${window.location.origin}/verify/${report?.reportNo || member.memberNo}`,
      '',
      'Warm regards,',
      'EKASA Counselling Team',
      EKASA_FOOTER_LINE,
    ]
      .filter(Boolean)
      .join('\n');

    setConfirmError(null);
    setConfirmAction({
      service: 'Gmail',
      title: `Send Report Summary to ${member.name}`,
      description: to
        ? 'Review the email summary before sending via your connected Google Gmail account.'
        : 'This member does not have an email address saved yet. Please add an email in their profile first.',
      details: [
        { label: 'Recipient', value: to || 'Missing email address' },
        { label: 'Subject', value: subject },
        { label: 'Template', value: report?.templateType || 'Session Summary' },
      ],
      confirmLabel: 'Confirm & Send Email',
      onConfirm: async () => {
        if (!to) throw new Error('Member email address is missing.');
        await sendGmailReportSummary({ to, subject, bodyText });
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actor: workspaceUser?.email || role,
            role,
            action: 'GMAIL_SEND',
            targetType: 'Workspace',
            targetId: member.id,
            summary: `Sent EKASA summary via Gmail to ${to}`,
          }),
        });
        showToast(`Email sent to ${to} via Gmail.`);
      },
    });
  };

  const openCalendarConfirm = (member: Member, summary: string, dateIso: string) => {
    setConfirmError(null);
    setConfirmAction({
      service: 'Calendar',
      title: 'Schedule EKASA Follow-up Event',
      description: 'Review event details before adding to your Google Calendar.',
      details: [
        { label: 'Event', value: summary },
        { label: 'Date & Time', value: `${formatDateIN(dateIso)} · 11:00 AM IST (45 min)` },
        { label: 'Attendee', value: member.email || 'Centre team only' },
      ],
      confirmLabel: 'Confirm & Create Event',
      onConfirm: async () => {
        await createGoogleCalendarFollowUp({
          summary,
          description: `EKASA member ${member.name} (${member.memberNo}) follow-up session.`,
          dateIso,
          attendeeEmail: member.email,
        });
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            actor: workspaceUser?.email || role,
            role,
            action: 'CALENDAR_CREATE',
            targetType: 'Workspace',
            targetId: member.id,
            summary: `Created Google Calendar event "${summary}" on ${dateIso}`,
          }),
        });
        showToast(`Added "${summary}" to Google Calendar.`);
      },
    });
  };

  const openDriveBackupConfirm = () => {
    if (!db) return;
    const fileName = `ekasa-backup-${todayIso}.json`;
    setConfirmError(null);
    setConfirmAction({
      service: 'Drive',
      title: 'Back Up Snapshot to Google Drive',
      description:
        'Uploads the current EKASA platform registry snapshot into the "Claude Files" folder in your Google Drive.',
      details: [
        { label: 'Folder', value: 'Claude Files' },
        { label: 'File Name', value: fileName },
        { label: 'Records', value: `${db.members.length} members · ${db.reports.length} reports` },
      ],
      confirmLabel: 'Confirm & Upload Backup',
      onConfirm: async () => {
        await uploadToClaudeFilesDrive({
          fileName,
          mimeType: 'application/json',
          content: JSON.stringify(db, null, 2),
        });
        const nowIso = new Date().toISOString();
        const res = await fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lastDriveBackupAt: nowIso }),
        });
        if (res.ok) {
          const json = await res.json();
          setDb((prev) => (prev ? { ...prev, settings: json.settings } : prev));
        }
        showToast(`Backed up ${fileName} to Google Drive ("Claude Files").`);
      },
    });
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setConfirmBusy(true);
    setConfirmError(null);
    try {
      await confirmAction.onConfirm();
      setConfirmAction(null);
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : 'Workspace operation failed');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogleWorkspace();
      showToast('Connected to Google Workspace (Gmail, Calendar, Drive).');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in cancelled');
    } finally {
      setAuthBusy(false);
    }
  };

  if (loading) {
    return <AppBootSkeleton />;
  }

  const content = (
    <div className="flex min-h-screen flex-col bg-[#FAF6EF] text-[#1A1A1A]">
      {/* Sticky Google Maps Case A Quota / Restriction Warning */}
      {quotaBanner && (
        <div className="no-print sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-[#B7791F] bg-[#FEF3C7] px-4 py-2 text-[12.5px] text-[#4F1519]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#B7791F]" />
            <span>
              <strong>Google Maps Notice:</strong> {quotaBanner}{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold"
              >
                Quota &amp; Billing Guide
              </a>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQuotaBanner(null)}
            className="text-[12px] font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-1">
        {/* Deep Maroon Sidebar */}
        <aside
          className={`no-print flex shrink-0 flex-col bg-[#4F1519] text-[#FAF6EF] transition-all duration-200 ${
            sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            {!sidebarCollapsed ? (
              <div className="min-w-0">
                <ApwLogo variant="dark" className="h-11 w-auto" />
                <p className="mt-1 text-[11px] font-medium tracking-wide text-[#C9A227]">
                  EKASA Assessment Platform
                </p>
              </div>
            ) : (
              <ApwLogo variant="mark" className="mx-auto h-7 w-9" />
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="shrink-0 rounded-lg p-1.5 text-[#FAF6EF]/80 hover:bg-white/10"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-2.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActivePage(id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition ${
                    active
                      ? 'bg-[#6B1E24] text-[#C9A227]'
                      : 'text-[#FAF6EF]/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate whitespace-nowrap">{label}</span>}
                  </span>
                  {!sidebarCollapsed && id === 'tasks' && dailyNotifications.length > 0 && (
                    <span className="font-mono-num text-[11.5px] font-semibold text-[#C9A227]">
                      {dailyNotifications.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!sidebarCollapsed && (
            <div className="border-t border-white/10 p-4 text-[11.5px] text-[#FAF6EF]/75">
              <p className="font-medium text-[#C9A227]">Sabka apna path, sabki apni manzil</p>
              <p className="mt-1">Mansarovar, Jaipur · +91 96943 00555</p>
            </div>
          )}
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-white px-6 py-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActivePage('members');
              }}
              className="relative w-full max-w-sm"
            >
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6E655C]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick search member Name, APG/####, Mobile…"
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] py-2 pl-9 pr-3 text-[13px] outline-none focus:border-[#6B1E24]"
              />
            </form>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Role Preview Switcher */}
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12.5px] font-medium text-[#1A1A1A]"
                title="Active Role Preview"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    Role: {r}
                  </option>
                ))}
              </select>

              {/* Unified Daily Client & Prospect Notifications */}
              <NotificationCenter
                notifications={dailyNotifications}
                dismissedMap={dismissedNotifs}
                onMarkActivityDone={handleToggleActivityDone}
                onSnoozeNotification={handleSnoozeNotification}
                onDismissForToday={(notifId) =>
                  setDismissedNotifs(dismissNotificationUntilTomorrow(notifId))
                }
                onOpenTarget={handleOpenNotificationTarget}
                onOpenTrackingHub={() => setActivePage('tasks')}
              />

              <button
                type="button"
                onClick={() => setIntakeOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
              >
                <Plus className="h-4 w-4" />
                New Member
              </button>

              {/* Official Google Identity Sign-In Button or Connected Profile */}
              {workspaceUser ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12.5px]">
                  {workspaceUser.photoURL && (
                    <img
                      src={workspaceUser.photoURL}
                      alt={workspaceUser.displayName || 'User'}
                      className="h-6 w-6 rounded-full"
                    />
                  )}
                  <span className="max-w-[140px] truncate font-medium text-[#1A1A1A]">
                    {workspaceUser.displayName || workspaceUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => signOutWorkspace()}
                    className="rounded p-1 text-[#6E655C] hover:text-[#B42318]"
                    title="Disconnect Google Workspace"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleSignIn}
                  className="gsi-material-button"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {authBusy ? 'Connecting…' : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              )}
            </div>
          </header>

          {toastMsg && (
            <div className="no-print mx-6 mt-4 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] font-medium text-[#2E7D4F]">
              {toastMsg}
            </div>
          )}

          {/* Main Workspace Body */}
          <main className="flex-1 p-6">
            {loadError || !db ? (
              <div className="rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] p-6 text-[14px] text-[#B42318]">
                {loadError || 'Database unavailable'}
              </div>
            ) : (
              <>
                {activePage === 'home' && (
                  <HomeDashboard
                    members={db.members}
                    reports={db.reports}
                    activities={db.activities}
                    payments={db.payments}
                    prospects={db.prospects}
                    notifications={dailyNotifications}
                    settings={db.settings}
                    mapsApiKey={mapsApiKey}
                    onSelectMember={(m) => setSelectedMember(m)}
                    onToggleActivityDone={handleToggleActivityDone}
                    onOpenNotificationTarget={handleOpenNotificationTarget}
                    onNavigate={(p) => setActivePage(p)}
                  />
                )}

                {activePage === 'members' && (
                  <MembersPage
                    members={db.members}
                    exceptions={db.exceptions}
                    settings={db.settings}
                    role={role}
                    initialSearch={globalSearch}
                    onSelectMember={(m) => setSelectedMember(m)}
                    onOpenNewMember={() => setIntakeOpen(true)}
                  />
                )}

                {activePage === 'assessments' && (
                  <AssessmentsPage
                    members={db.members}
                    assessments={db.assessments}
                    settings={db.settings}
                    selectedMemberId={workbenchMemberId}
                    role={role}
                    onAssessmentSaved={(assessment: Assessment, updatedMember: Member) => {
                      setDb((prev) => {
                        if (!prev) return prev;
                        const exists = prev.assessments.some((a) => a.id === assessment.id);
                        return {
                          ...prev,
                          assessments: exists
                            ? prev.assessments.map((a) => (a.id === assessment.id ? assessment : a))
                            : [assessment, ...prev.assessments],
                          members: prev.members.map((m) =>
                            m.id === updatedMember.id ? updatedMember : m
                          ),
                        };
                      });
                    }}
                    onOpenReportForMember={(mId) => {
                      setReportMemberId(mId);
                      setActivePage('reports');
                    }}
                  />
                )}

                {activePage === 'reports' && (
                  <ReportsStudioPage
                    members={db.members}
                    assessments={db.assessments}
                    reports={db.reports}
                    settings={db.settings}
                    selectedMemberId={reportMemberId}
                    role={role}
                    onReportSaved={(report: ReportRecord, updatedMember?: Member) => {
                      setDb((prev) => {
                        if (!prev) return prev;
                        const exists = prev.reports.some((r) => r.id === report.id);
                        return {
                          ...prev,
                          reports: exists
                            ? prev.reports.map((r) => (r.id === report.id ? report : r))
                            : [report, ...prev.reports],
                          members: updatedMember
                            ? prev.members.map((m) =>
                                m.id === updatedMember.id ? updatedMember : m
                              )
                            : prev.members,
                        };
                      });
                    }}
                    onSendEmailConfirm={openSendEmailConfirm}
                  />
                )}

                {activePage === 'tasks' && (
                  <ClientTrackingPage
                    members={db.members}
                    activities={db.activities}
                    prospects={db.prospects}
                    assessments={db.assessments}
                    reports={db.reports}
                    payments={db.payments}
                    settings={db.settings}
                    notifications={dailyNotifications}
                    role={role}
                    onSelectMember={(m) => setSelectedMember(m)}
                    onToggleActivityDone={handleToggleActivityDone}
                    onActivityCreated={(activity) => {
                      setDb((prev) =>
                        prev ? { ...prev, activities: [activity, ...prev.activities] } : prev
                      );
                      showToast(`Scheduled ${activity.type} for ${activity.memberName}`);
                    }}
                    onActivityUpdated={(activity) => {
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              activities: prev.activities.map((a) =>
                                a.id === activity.id ? activity : a
                              ),
                            }
                          : prev
                      );
                      showToast(`Updated follow-up for ${activity.memberName}`);
                    }}
                    onMemberUpdated={(updatedMember) => {
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              members: prev.members.map((m) =>
                                m.id === updatedMember.id ? updatedMember : m
                              ),
                            }
                          : prev
                      );
                      showToast(`Updated milestone progress for ${updatedMember.name}`);
                    }}
                    onProspectUpdated={(prospect) => {
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              prospects: prev.prospects.map((p) =>
                                p.id === prospect.id ? prospect : p
                              ),
                            }
                          : prev
                      );
                    }}
                    onProspectConverted={(member: Member, pros: ProspectRecord) => {
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              members: [member, ...prev.members],
                              prospects: prev.prospects.map((x) => (x.id === pros.id ? pros : x)),
                            }
                          : prev
                      );
                      showToast(`Converted ${pros.name} to Member ${member.memberNo}`);
                    }}
                    onScheduleCalendar={openCalendarConfirm}
                    onOpenAssessment={(mId) => {
                      setWorkbenchMemberId(mId);
                      setActivePage('assessments');
                    }}
                    onOpenReport={(mId) => {
                      setReportMemberId(mId);
                      setActivePage('reports');
                    }}
                  />
                )}

                {activePage === 'prospects' && (
                  <ProspectsPage
                    prospects={db.prospects}
                    members={db.members}
                    mapsApiKey={mapsApiKey}
                    role={role}
                    onProspectAdded={(p: ProspectRecord) =>
                      setDb((prev) => (prev ? { ...prev, prospects: [p, ...prev.prospects] } : prev))
                    }
                    onProspectConverted={(member: Member, pros: ProspectRecord) => {
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              members: [member, ...prev.members],
                              prospects: prev.prospects.map((x) => (x.id === pros.id ? pros : x)),
                            }
                          : prev
                      );
                      showToast(`Converted ${pros.name} to Member ${member.memberNo}`);
                    }}
                  />
                )}

                {activePage === 'payments' && (
                  <PaymentsPage
                    payments={db.payments}
                    role={role}
                    onPaymentUpdated={(payment: PaymentRecord) =>
                      setDb((prev) =>
                        prev
                          ? {
                              ...prev,
                              payments: prev.payments.map((p) => (p.id === payment.id ? payment : p)),
                            }
                          : prev
                      )
                    }
                    onPaymentCreated={(payment: PaymentRecord) =>
                      setDb((prev) =>
                        prev ? { ...prev, payments: [payment, ...prev.payments] } : prev
                      )
                    }
                  />
                )}

                {activePage === 'weekly' && (
                  <WeeklyOverviewPage
                    rows={db.weeklyOverview}
                    onSaved={(rows: WeeklyOverviewRow[]) =>
                      setDb((prev) => (prev ? { ...prev, weeklyOverview: rows } : prev))
                    }
                  />
                )}

                {activePage === 'settings' && (
                  <SettingsPage
                    settings={db.settings}
                    auditLog={db.auditLog}
                    onSettingsUpdated={(s: SettingsConfig) =>
                      setDb((prev) => (prev ? { ...prev, settings: s } : prev))
                    }
                    onTriggerDriveBackup={openDriveBackupConfirm}
                  />
                )}
              </>
            )}
          </main>

          {/* Brand Footer */}
          <footer className="no-print border-t border-[#E7DFCF] bg-white px-6 py-3 text-[12px] text-[#6E655C]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#4F1519]">
                EKASA · Arch Point Wellness Pvt. Ltd. — Science, Soul &amp; Self in Harmony
              </span>
              <span>{EKASA_FOOTER_LINE}</span>
            </div>
          </footer>
        </div>
      </div>

      {/* Modals & Drawers */}
      {db && (
        <>
          <IntakeModal
            open={intakeOpen}
            onClose={() => setIntakeOpen(false)}
            existingMembers={db.members}
            nextAutoId={db.exceptions.nextAutoId}
            settings={db.settings}
            mapsApiKey={mapsApiKey}
            actorName={workspaceUser?.displayName || role}
            actorRole={role}
            onCreated={(member) => {
              setDb((prev) => (prev ? { ...prev, members: [member, ...prev.members] } : prev));
              setSelectedMember(member);
              showToast(`Created Member ${member.name} (${member.memberNo})`);
            }}
          />

          <MemberDetailDrawer
            member={selectedMember}
            assessment={db.assessments.find((a) => a.memberId === selectedMember?.id)}
            report={db.reports.find((r) => r.memberId === selectedMember?.id)}
            activities={db.activities}
            payments={db.payments}
            role={role}
            onClose={() => setSelectedMember(null)}
            onOpenAssessment={(mId) => {
              setSelectedMember(null);
              setWorkbenchMemberId(mId);
              setActivePage('assessments');
            }}
            onOpenReport={(mId) => {
              setSelectedMember(null);
              setReportMemberId(mId);
              setActivePage('reports');
            }}
            onSendEmailConfirm={openSendEmailConfirm}
            onCreateCalendarConfirm={openCalendarConfirm}
            onToggleActivityDone={handleToggleActivityDone}
            onMemberUpdated={(updated) => {
              setSelectedMember(updated);
              setDb((prev) =>
                prev
                  ? { ...prev, members: prev.members.map((m) => (m.id === updated.id ? updated : m)) }
                  : prev
              );
            }}
            onMemberErased={(erased) => {
              setSelectedMember(null);
              setDb((prev) =>
                prev
                  ? { ...prev, members: prev.members.map((m) => (m.id === erased.id ? erased : m)) }
                  : prev
              );
              showToast(`DPDP erasure completed for ${erased.memberNo}.`);
            }}
          />
        </>
      )}

      <WorkspaceConfirmModal
        action={confirmAction}
        busy={confirmBusy}
        error={confirmError}
        onCancel={() => {
          if (!confirmBusy) {
            setConfirmAction(null);
            setConfirmError(null);
          }
        }}
        onExecute={executeConfirmAction}
      />
    </div>
  );

  if (mapsApiKey) {
    return (
      <APIProvider apiKey={mapsApiKey} language="en" region="IN">
        {content}
      </APIProvider>
    );
  }

  return content;
}
