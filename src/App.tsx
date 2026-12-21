import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Eye,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import type {
  ActivityItem,
  Assessment,
  AuthSessionUser,
  CounsellingSession,
  EkasaDatabase,
  Member,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  SlotBookingRequest,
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
import { apiFetch, setAuthToken, subscribeUnauthorized } from './lib/apiClient.ts';
import {
  canAccessPage,
  getAllowedNavPages,
  getRoleDisplayLabel,
  hasCapability,
  STAFF_ROLES,
  type NavPage,
} from './lib/permissions.ts';
import {
  signInWithGoogleAccount,
  signOutWorkspace,
  subscribeWorkspaceAuth,
} from './lib/workspaceAuth.ts';
import {
  loadAllCloudRecordsFromFirestore,
  saveActivityToFirestore,
  saveAssessmentToFirestore,
  saveCounsellingSessionToFirestore,
  saveMemberToFirestore,
  savePaymentToFirestore,
  saveProspectToFirestore,
  saveReportToFirestore,
  saveSettingsToFirestore,
  saveSlotRequestToFirestore,
  upsertUserProfile,
} from './lib/firestoreStore.ts';
import {
  createGoogleCalendarFollowUp,
  sendGmailReportSummary,
  uploadToClaudeFilesDrive,
} from './lib/workspaceApi.ts';
import { ApwLogo } from './components/ApwLogo.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AiCounsellorHub } from './components/AiCounsellorHub.tsx';
import { AppBootSkeleton } from './components/LoadingSkeletons.tsx';
import { NotificationCenter } from './components/NotificationCenter.tsx';
import { ClientTrackingPage } from './components/ClientTrackingPage.tsx';
import { PortalLoginView } from './components/PortalLoginView.tsx';
import {
  WorkspaceConfirmModal,
  type WorkspaceConfirmAction,
} from './components/WorkspaceConfirmModal.tsx';
import { GoogleMeetCounsellingModal } from './components/GoogleMeetCounsellingModal.tsx';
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

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'assessments', label: 'Assessments', icon: Sparkles },
  { id: 'reports', label: 'Reports Studio', icon: FileText },
  { id: 'tasks', label: 'Client Tracking', icon: CheckSquare },
  { id: 'ai', label: 'AI Chat & Live Voice', icon: MessageSquare },
  { id: 'prospects', label: 'Prospects', icon: Compass },
  { id: 'payments', label: 'Payments', icon: IndianRupee },
  { id: 'weekly', label: 'Thursday Overview', icon: CalendarDays },
  { id: 'settings', label: 'Settings & Audit', icon: Settings },
];

export default function App() {
  const [authUser, setAuthUser] = useState<AuthSessionUser | null>(null);
  const [superAdminPreviewRole, setSuperAdminPreviewRole] = useState<UserRole | null>(null);

  const [db, setDb] = useState<EkasaDatabase | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [quotaBanner, setQuotaBanner] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<NavPage>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [dismissedNotifs, setDismissedNotifs] = useState<Record<string, string>>(() =>
    clearExpiredDismissals(toIsoDate(new Date()))
  );

  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [workbenchMemberId, setWorkbenchMemberId] = useState<string | undefined>(undefined);
  const [reportMemberId, setReportMemberId] = useState<string | undefined>(undefined);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [meetModalState, setMeetModalState] = useState<{
    open: boolean;
    member?: Member | null;
    session?: CounsellingSession | null;
  }>({ open: false });

  // Google Workspace OAuth & Confirmation State
  const [workspaceUser, setWorkspaceUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [cloudSyncState, setCloudSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [dismissedSyncBanner, setDismissedSyncBanner] = useState(false);
  const hydratedKeyRef = useRef<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const effectiveRole: UserRole =
    authUser?.role === 'Super Admin' && superAdminPreviewRole
      ? superAdminPreviewRole
      : authUser?.role || 'Viewer';

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => canAccessPage(effectiveRole, item.id)).map((item) => {
        if (effectiveRole !== 'Franchisee') return item;
        if (item.id === 'members') return { ...item, label: 'My Clients' };
        if (item.id === 'assessments') return { ...item, label: 'Upload Scans' };
        if (item.id === 'reports') return { ...item, label: 'Shared Reports' };
        return item;
      }),
    [effectiveRole]
  );

  // Clamp activePage whenever role or Super Admin portal preview switches
  useEffect(() => {
    if (!authUser || authUser.role === 'Client') return;
    if (!canAccessPage(effectiveRole, activePage)) {
      const allowed = getAllowedNavPages(effectiveRole);
      setActivePage(allowed[0] || 'home');
    }
  }, [authUser, effectiveRole, activePage]);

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

  // Load Google Maps browser key upfront (public endpoint)
  useEffect(() => {
    const loadMapsConfig = async () => {
      if (mapsApiKey) return;
      try {
        const res = await apiFetch('/api/config/maps');
        if (res.ok) {
          const mapsJson = (await res.json()) as { apiKey?: string };
          if (mapsJson.apiKey) setMapsApiKey(mapsJson.apiKey);
        }
      } catch {
        // Ignore if transient offline
      }
    };
    void loadMapsConfig();
  }, [mapsApiKey]);

  // Clear local session cleanly whenever server returns 401
  useEffect(() => {
    return subscribeUnauthorized(() => {
      hydratedKeyRef.current = null;
      setCloudSyncState('idle');
      setAuthToken(null);
      setAuthUser(null);
      setSuperAdminPreviewRole(null);
      setDb(null);
      setSelectedMember(null);
      setLoading(false);
    });
  }, []);

  // Subscribe to Firebase Google Auth and sync user profile in Firestore when staff is authenticated
  useEffect(() => {
    const unsub = subscribeWorkspaceAuth((u) => {
      setWorkspaceUser(u);
      if (!u) {
        hydratedKeyRef.current = null;
        setCloudSyncState('idle');
      } else if (authUser && authUser.role !== 'Client') {
        void upsertUserProfile(u, authUser.role).catch((err) =>
          console.error('Could not sync Firebase user profile:', err)
        );
      }
    });
    return () => unsub();
  }, [authUser]);

  const loadStaffWorkspace = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const bootRes = await apiFetch('/api/bootstrap');
      if (!bootRes.ok) {
        const errJson = (await bootRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errJson.error || 'Failed to load EKASA database');
      }
      const bootJson = (await bootRes.json()) as EkasaDatabase;
      setDb(bootJson);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to EKASA server');
    } finally {
      setLoading(false);
    }
  };

  const refreshDatabase = async () => {
    if (!authUser || authUser.role === 'Client') return;
    try {
      const res = await apiFetch('/api/bootstrap');
      if (!res.ok) return;
      const bootJson = (await res.json()) as EkasaDatabase;
      setDb(bootJson);
    } catch {
      // Keep current state if transient network check fails
    }
  };

  useEffect(() => {
    if (!authUser || authUser.role === 'Client' || activePage !== 'home') return;
    void refreshDatabase();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshDatabase();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [activePage, authUser]);

  const handleAuthenticated = async (result: {
    token: string;
    user: AuthSessionUser;
  }) => {
    if (result.user.role === 'Client') return;
    setAuthToken(result.token);
    setAuthUser(result.user);
    setSuperAdminPreviewRole(null);
    setSelectedMember(null);
    setWorkbenchMemberId(undefined);
    setReportMemberId(undefined);
    setGlobalSearch('');

    const allowed = getAllowedNavPages(result.user.role);
    setActivePage(allowed[0] || 'home');
    await loadStaffWorkspace();
  };

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Stateless token logout
    }
    hydratedKeyRef.current = null;
    setCloudSyncState('idle');
    setAuthToken(null);
    setAuthUser(null);
    setSuperAdminPreviewRole(null);
    setDb(null);
    setSelectedMember(null);
    setLoadError(null);
  };

  const syncInCloud = useCallback(
    (task: (u: User) => Promise<void>) => {
      if (!workspaceUser) return;
      void task(workspaceUser).catch((err) => {
        console.error('Firestore cloud sync error:', err);
        setCloudSyncState('error');
      });
    },
    [workspaceUser]
  );

  const runBatchCloudWrites = async (tasks: Array<() => Promise<void>>) => {
    for (let i = 0; i < tasks.length; i += 5) {
      await Promise.all(tasks.slice(i, i + 5).map((fn) => fn()));
    }
  };

  const runTwoWayCloudSync = useCallback(async (user: User, notify = false) => {
    setCloudSyncState('syncing');
    try {
      const cloudSnapshot = await loadAllCloudRecordsFromFirestore(user);
      const res = await apiFetch('/api/sync/hydrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cloudSnapshot),
      });
      if (!res.ok) {
        throw new Error('Could not merge cloud records with workspace server.');
      }
      const json = (await res.json()) as {
        database?: EkasaDatabase;
        mergedCounts?: Record<string, number>;
        toPush?: {
          members?: Member[];
          assessments?: Assessment[];
          reports?: ReportRecord[];
          counsellingSessions?: CounsellingSession[];
          slotRequests?: SlotBookingRequest[];
          activities?: ActivityItem[];
          payments?: PaymentRecord[];
          prospects?: ProspectRecord[];
        };
      };

      if (json.database) {
        setDb(json.database);
        setSelectedMember((cur) =>
          cur ? json.database!.members.find((m) => m.id === cur.id) || cur : cur
        );
      }

      const pushTasks: Array<() => Promise<void>> = [];
      for (const m of json.toPush?.members || []) {
        pushTasks.push(() => saveMemberToFirestore(user, m));
      }
      for (const a of json.toPush?.assessments || []) {
        pushTasks.push(() => saveAssessmentToFirestore(user, a));
      }
      for (const r of json.toPush?.reports || []) {
        pushTasks.push(() => saveReportToFirestore(user, r));
      }
      for (const s of json.toPush?.counsellingSessions || []) {
        pushTasks.push(() => saveCounsellingSessionToFirestore(user, s));
      }
      for (const sr of json.toPush?.slotRequests || []) {
        pushTasks.push(() => saveSlotRequestToFirestore(user, sr));
      }
      for (const act of json.toPush?.activities || []) {
        pushTasks.push(() => saveActivityToFirestore(user, act));
      }
      for (const pay of json.toPush?.payments || []) {
        pushTasks.push(() => savePaymentToFirestore(user, pay));
      }
      for (const pros of json.toPush?.prospects || []) {
        pushTasks.push(() => saveProspectToFirestore(user, pros));
      }
      if (pushTasks.length > 0) {
        await runBatchCloudWrites(pushTasks);
      }

      setCloudSyncState('synced');
      const restoredCount = Object.values(json.mergedCounts || {}).reduce((sum, n) => sum + (n || 0), 0);
      if (notify || restoredCount > 0 || pushTasks.length > 0) {
        const msgParts: string[] = [];
        if (restoredCount > 0) msgParts.push(`restored ${restoredCount} cloud update(s)`);
        if (pushTasks.length > 0) msgParts.push(`backed up ${pushTasks.length} local record(s)`);
        if (msgParts.length > 0) {
          setToastMsg(`Cloud Firestore sync: ${msgParts.join(' & ')}.`);
        } else if (notify) {
          setToastMsg('Cloud Firestore sync is up to date.');
        }
      }
    } catch (err) {
      console.error('Two-way cloud sync failed:', err);
      setCloudSyncState('error');
      if (notify) {
        setToastMsg(err instanceof Error ? err.message : 'Cloud Firestore sync failed.');
      }
    }
  }, []);

  useEffect(() => {
    if (!authUser || authUser.role === 'Client' || !workspaceUser || !db) return;
    const syncKey = `${authUser.id}:${workspaceUser.uid}`;
    if (hydratedKeyRef.current === syncKey) return;
    hydratedKeyRef.current = syncKey;
    void runTwoWayCloudSync(workspaceUser, false);
  }, [authUser, workspaceUser, db, runTwoWayCloudSync]);

  const todayIso = toIsoDate(new Date());

  const canViewNotifications =
    Boolean(authUser && authUser.role !== 'Client') &&
    (hasCapability(effectiveRole, 'activity.read') ||
      hasCapability(effectiveRole, 'prospect.read'));

  const dailyNotifications = useMemo(() => {
    if (!db || !canViewNotifications) return [];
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
  }, [db, todayIso, canViewNotifications]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 4500);
  };

  const handleToggleActivityDone = async (activityId: string) => {
    if (!db || !hasCapability(effectiveRole, 'activity.write')) return;
    const current = db.activities.find((a) => a.id === activityId);
    if (!current) return;
    const nextStatus = current.status === 'Done' ? 'Pending' : 'Done';
    const res = await apiFetch(`/api/activities/${activityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: nextStatus,
        completedDate: nextStatus === 'Done' ? todayIso : undefined,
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
      syncInCloud((u) => saveActivityToFirestore(u, json.activity));
      showToast(
        nextStatus === 'Done'
          ? `Marked "${current.type}" completed for ${current.memberName}.`
          : `Reopened "${current.type}" for ${current.memberName}.`
      );
    }
  };

  const handleSnoozeNotification = async (item: TrackingNotificationItem, days: number) => {
    const newDue = addDaysISO(todayIso, days);
    if (item.sourceType === 'activity' && hasCapability(effectiveRole, 'activity.write')) {
      const res = await apiFetch(`/api/activities/${item.sourceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dueDate: newDue }),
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
        syncInCloud((u) => saveActivityToFirestore(u, json.activity));
        showToast(`Rescheduled "${item.title}" to ${formatDateIN(newDue)}.`);
      }
    } else if (item.sourceType === 'prospect' && hasCapability(effectiveRole, 'prospect.write')) {
      const res = await apiFetch(`/api/prospects/${item.sourceId}`, {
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
        syncInCloud((u) => saveProspectToFirestore(u, json.prospect));
        showToast(`Snoozed prospect follow-up to ${formatDateIN(newDue)}.`);
      }
    }
  };

  const handleOpenNotificationTarget = (item: TrackingNotificationItem) => {
    if (!db) return;
    if (item.sourceType === 'prospect' && canAccessPage(effectiveRole, 'prospects')) {
      setActivePage('prospects');
      return;
    }
    if (item.sourceType === 'payment' && canAccessPage(effectiveRole, 'payments')) {
      setActivePage('payments');
      return;
    }
    if (item.memberId) {
      const m = db.members.find((x) => x.id === item.memberId);
      if (m) {
        if (item.sourceType === 'member-sla' && canAccessPage(effectiveRole, 'reports')) {
          setReportMemberId(m.id);
          setActivePage('reports');
          return;
        }
        setSelectedMember(m);
        return;
      }
    }
    if (canAccessPage(effectiveRole, 'tasks')) {
      setActivePage('tasks');
    }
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
        await apiFetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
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
        await apiFetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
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
    if (!db || !hasCapability(effectiveRole, 'settings.write')) return;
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
        const res = await apiFetch('/api/settings', {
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
      const user = await signInWithGoogleAccount();
      await upsertUserProfile(user, effectiveRole);
      showToast(`Signed in as ${user.email || user.displayName} · Cloud Firestore connected.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in cancelled');
    } finally {
      setAuthBusy(false);
    }
  };

  // Unauthenticated gate -> Direct Team & Franchise Sign-In
  if (!authUser || authUser.role === 'Client') {
    return <PortalLoginView onAuthenticated={handleAuthenticated} />;
  }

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

      {/* Super Admin Preview Mode Banner */}
      {authUser.role === 'Super Admin' &&
        superAdminPreviewRole &&
        superAdminPreviewRole !== 'Super Admin' && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#C9A227]/40 bg-[#F6ECC9] px-4 py-1.5 text-[12.5px] text-[#4F1519]">
            <span className="flex items-center gap-2 font-medium">
              <Eye className="h-3.5 w-3.5 text-[#6B1E24]" />
              Previewing <strong>{getRoleDisplayLabel(superAdminPreviewRole)}</strong> portal layout
              (your live session remains Super Admin).
            </span>
            <button
              type="button"
              onClick={() => setSuperAdminPreviewRole(null)}
              className="font-semibold text-[#6B1E24] underline"
            >
              Exit Preview
            </button>
          </div>
        )}

      {/* Cloud Firestore Sync Reminder Banner (when Google account not yet connected) */}
      {!workspaceUser && !dismissedSyncBanner && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#D97706]/40 bg-[#FFFBEB] px-4 py-2 text-[12.5px] text-[#78350F]">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 shrink-0 text-[#B45309]" />
            <span>
              <strong>Cloud Backup Paused:</strong> Connect your Google account once so new Assessments, Reports, and Members stay saved in Cloud Firestore across restarts &amp; re-logins.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignIn}
              className="rounded-lg bg-[#6B1E24] px-3 py-1 text-[12px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
            >
              {authBusy ? 'Connecting…' : 'Connect Cloud Sync'}
            </button>
            <button
              type="button"
              onClick={() => setDismissedSyncBanner(true)}
              className="text-[12px] font-medium underline"
            >
              Dismiss
            </button>
          </div>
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
                  {getRoleDisplayLabel(effectiveRole)} Portal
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
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-2.5">
            {visibleNavItems.map(({ id, label, icon: Icon }) => {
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
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] bg-white px-6 py-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (canAccessPage(effectiveRole, 'members')) {
                  setActivePage('members');
                }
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
              {/* Authenticated Session Badge */}
              <div className="flex items-center gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-1.5 text-[12.5px]">
                <ShieldCheck className="h-4 w-4 text-[#6B1E24]" />
                <div className="leading-tight">
                  <span className="font-semibold text-[#1A1A1A]">{authUser.name}</span>
                  <span className="mx-1.5 text-[#8A7F72]">·</span>
                  <span className="font-semibold text-[#6B1E24]">
                    {getRoleDisplayLabel(authUser.role)}
                  </span>
                </div>
              </div>

              {/* Super Admin Only: Portal Layout Preview Selector */}
              {authUser.role === 'Super Admin' && (
                <select
                  value={superAdminPreviewRole || 'Super Admin'}
                  onChange={(e) => {
                    const next = e.target.value as UserRole;
                    setSuperAdminPreviewRole(next === 'Super Admin' ? null : next);
                  }}
                  className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12.5px] font-medium text-[#1A1A1A]"
                  title="Preview Portal View (Super Admin Only)"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      View: {getRoleDisplayLabel(r)}
                    </option>
                  ))}
                </select>
              )}

              {/* Unified Daily Client & Prospect Notifications */}
              {canViewNotifications && (
                <NotificationCenter
                  notifications={dailyNotifications}
                  dismissedMap={dismissedNotifs}
                  onMarkActivityDone={handleToggleActivityDone}
                  onSnoozeNotification={handleSnoozeNotification}
                  onDismissForToday={(notifId) =>
                    setDismissedNotifs(dismissNotificationUntilTomorrow(notifId))
                  }
                  onOpenTarget={handleOpenNotificationTarget}
                  onOpenTrackingHub={() => {
                    if (canAccessPage(effectiveRole, 'tasks')) setActivePage('tasks');
                  }}
                />
              )}

              {hasCapability(effectiveRole, 'ai.chat') && (
                <button
                  type="button"
                  onClick={() => setActivePage('ai')}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition ${
                    activePage === 'ai'
                      ? 'border-[#6B1E24] bg-[#F3E6E4] text-[#6B1E24]'
                      : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A] hover:border-[#6B1E24]'
                  }`}
                >
                  <MessageSquare className="h-4 w-4 text-[#6B1E24]" />
                  AI Chat &amp; Voice
                </button>
              )}

              {hasCapability(effectiveRole, 'counselling.schedule') && (
                <button
                  type="button"
                  onClick={() => setMeetModalState({ open: true })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E7D4F]/50 bg-[#2E7D4F]/10 px-3 py-2 text-[13px] font-medium text-[#2E7D4F] hover:bg-[#2E7D4F] hover:text-white whitespace-nowrap"
                >
                  <Video className="h-4 w-4" />
                  Google Meet
                </button>
              )}

              {hasCapability(effectiveRole, 'member.create') && (
                <button
                  type="button"
                  onClick={() => setIntakeOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  {effectiveRole === 'Franchisee' ? 'Register Client' : 'New Member'}
                </button>
              )}

              {/* Google Workspace & Cloud Firestore Sync button */}
              {workspaceUser ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12.5px]">
                  {workspaceUser.photoURL && (
                    <img
                      src={workspaceUser.photoURL}
                      alt={workspaceUser.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full"
                    />
                  )}
                  <span className="max-w-[120px] truncate font-medium text-[#1A1A1A]">
                    {workspaceUser.displayName || workspaceUser.email}
                  </span>
                  <button
                    type="button"
                    disabled={cloudSyncState === 'syncing'}
                    onClick={() => void runTwoWayCloudSync(workspaceUser, true)}
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      cloudSyncState === 'error'
                        ? 'bg-[#FEF2F2] text-[#B42318]'
                        : 'bg-[#2E7D4F]/10 text-[#2E7D4F]'
                    }`}
                    title="Sync EKASA workspace with Cloud Firestore"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${cloudSyncState === 'syncing' ? 'animate-spin' : ''}`}
                    />
                    {cloudSyncState === 'syncing'
                      ? 'Syncing…'
                      : cloudSyncState === 'error'
                        ? 'Retry Sync'
                        : 'Synced'}
                  </button>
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
                  title="Connect Google account for Cloud Firestore Sync & Workspace tools"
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
                      {authBusy ? 'Connecting…' : 'Connect Google Sync'}
                    </span>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#4F1519] hover:border-[#B42318] hover:text-[#B42318]"
                title="Sign out of EKASA Portal"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </header>

          {toastMsg && (
            <div className="no-print mx-6 mt-4 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] font-medium text-[#2E7D4F]">
              {toastMsg}
            </div>
          )}

          {/* Main Workspace Body */}
          <main className="flex-1 p-6">
            <ErrorBoundary>
              {loadError || !db ? (
                <div className="rounded-xl border border-[#B42318]/40 bg-[#FEF2F2] p-6 text-[14px] text-[#B42318]">
                  {loadError || 'Database unavailable'}
                </div>
              ) : (
                <>
                  {activePage === 'home' && canAccessPage(effectiveRole, 'home') && (
                    <HomeDashboard
                      members={db.members}
                      assessments={db.assessments}
                      reports={db.reports}
                      activities={db.activities}
                      payments={db.payments}
                      prospects={db.prospects}
                      counsellingSessions={db.counsellingSessions}
                      notifications={dailyNotifications}
                      settings={db.settings}
                      role={effectiveRole}
                      franchiseCentre={authUser.franchiseCentre}
                      mapsApiKey={mapsApiKey}
                      onSelectMember={(m) => setSelectedMember(m)}
                      onToggleActivityDone={handleToggleActivityDone}
                      onOpenNotificationTarget={handleOpenNotificationTarget}
                      onNavigate={(p) => {
                        if (canAccessPage(effectiveRole, p)) setActivePage(p);
                      }}
                      onOpenNewMember={() => setIntakeOpen(true)}
                      onOpenAssessmentForMember={(mId) => {
                        if (canAccessPage(effectiveRole, 'assessments')) {
                          setWorkbenchMemberId(mId);
                          setActivePage('assessments');
                        }
                      }}
                      onOpenMeetModal={(opts) =>
                        setMeetModalState({
                          open: true,
                          member: opts.member,
                          session: opts.session,
                        })
                      }
                      onRefresh={refreshDatabase}
                    />
                  )}

                  {activePage === 'members' && canAccessPage(effectiveRole, 'members') && (
                    <MembersPage
                      members={db.members}
                      exceptions={db.exceptions}
                      settings={db.settings}
                      role={effectiveRole}
                      initialSearch={globalSearch}
                      onSelectMember={(m) => setSelectedMember(m)}
                      onOpenNewMember={() => setIntakeOpen(true)}
                    />
                  )}

                  {activePage === 'assessments' && canAccessPage(effectiveRole, 'assessments') && (
                    <AssessmentsPage
                      members={db.members}
                      assessments={db.assessments}
                      settings={db.settings}
                      selectedMemberId={workbenchMemberId}
                      role={effectiveRole}
                      franchiseCentre={authUser.franchiseCentre}
                      onOpenNewClient={() => setIntakeOpen(true)}
                      onAssessmentSaved={(
                        assessment: Assessment,
                        updatedMember: Member,
                        updatedReport?: ReportRecord
                      ) => {
                        setWorkbenchMemberId(updatedMember.id);
                        setReportMemberId(updatedMember.id);
                        setSelectedMember((cur) =>
                          cur && cur.id === updatedMember.id ? updatedMember : cur
                        );
                        setDb((prev) => {
                          if (!prev) return prev;
                          const exists = prev.assessments.some((a) => a.id === assessment.id);
                          const memberExists = prev.members.some((m) => m.id === updatedMember.id);
                          const reportExists = updatedReport
                            ? prev.reports.some((r) => r.id === updatedReport.id)
                            : false;
                          return {
                            ...prev,
                            assessments: exists
                              ? prev.assessments.map((a) => (a.id === assessment.id ? assessment : a))
                              : [assessment, ...prev.assessments],
                            members: memberExists
                              ? prev.members.map((m) =>
                                  m.id === updatedMember.id ? updatedMember : m
                                )
                              : [updatedMember, ...prev.members],
                            reports: updatedReport
                              ? reportExists
                                ? prev.reports.map((r) =>
                                    r.id === updatedReport.id ? updatedReport : r
                                  )
                                : [updatedReport, ...prev.reports]
                              : prev.reports,
                          };
                        });
                        syncInCloud(async (u) => {
                          await Promise.all([
                            saveAssessmentToFirestore(u, assessment),
                            saveMemberToFirestore(u, updatedMember),
                            updatedReport ? saveReportToFirestore(u, updatedReport) : Promise.resolve(),
                          ]);
                        });
                      }}
                      onOpenReportForMember={(mId) => {
                        if (canAccessPage(effectiveRole, 'reports')) {
                          setReportMemberId(mId);
                          setActivePage('reports');
                        }
                      }}
                    />
                  )}

                  {activePage === 'reports' && canAccessPage(effectiveRole, 'reports') && (
                    <ReportsStudioPage
                      members={db.members}
                      assessments={db.assessments}
                      reports={db.reports}
                      settings={db.settings}
                      selectedMemberId={reportMemberId}
                      role={effectiveRole}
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
                        syncInCloud(async (u) => {
                          await Promise.all([
                            saveReportToFirestore(u, report),
                            updatedMember ? saveMemberToFirestore(u, updatedMember) : Promise.resolve(),
                          ]);
                        });
                      }}
                      onMemberUpdated={(
                        updatedMember: Member,
                        updatedAssessment?: Assessment,
                        updatedReport?: ReportRecord
                      ) => {
                        setDb((prev) =>
                          prev
                            ? {
                                ...prev,
                                members: prev.members.map((m) =>
                                  m.id === updatedMember.id ? updatedMember : m
                                ),
                                assessments: updatedAssessment
                                  ? prev.assessments.some((a) => a.id === updatedAssessment.id)
                                    ? prev.assessments.map((a) =>
                                        a.id === updatedAssessment.id ? updatedAssessment : a
                                      )
                                    : [updatedAssessment, ...prev.assessments]
                                  : prev.assessments,
                                reports: updatedReport
                                  ? prev.reports.some((r) => r.id === updatedReport.id)
                                    ? prev.reports.map((r) =>
                                        r.id === updatedReport.id ? updatedReport : r
                                      )
                                    : [updatedReport, ...prev.reports]
                                  : prev.reports,
                              }
                            : prev
                        );
                        syncInCloud(async (u) => {
                          await Promise.all([
                            saveMemberToFirestore(u, updatedMember),
                            updatedAssessment
                              ? saveAssessmentToFirestore(u, updatedAssessment)
                              : Promise.resolve(),
                            updatedReport ? saveReportToFirestore(u, updatedReport) : Promise.resolve(),
                          ]);
                        });
                      }}
                      onSendEmailConfirm={openSendEmailConfirm}
                    />
                  )}

                  {activePage === 'tasks' && canAccessPage(effectiveRole, 'tasks') && (
                    <ClientTrackingPage
                      members={db.members}
                      activities={db.activities}
                      prospects={db.prospects}
                      assessments={db.assessments}
                      reports={db.reports}
                      payments={db.payments}
                      counsellingSessions={db.counsellingSessions}
                      slotRequests={db.slotRequests}
                      settings={db.settings}
                      notifications={dailyNotifications}
                      role={effectiveRole}
                      onSelectMember={(m) => setSelectedMember(m)}
                      onSlotRequestUpdated={(req, updatedActivities) => {
                        setDb((prev) =>
                          prev
                            ? {
                                ...prev,
                                slotRequests: (prev.slotRequests || []).some((sr) => sr.id === req.id)
                                  ? (prev.slotRequests || []).map((sr) =>
                                      sr.id === req.id ? req : sr
                                    )
                                  : [req, ...(prev.slotRequests || [])],
                                activities: updatedActivities || prev.activities,
                              }
                            : prev
                        );
                        syncInCloud((u) => saveSlotRequestToFirestore(u, req));
                        showToast(
                          `${req.serviceType} request for ${req.memberName} marked ${req.status}.`
                        );
                      }}
                      onOpenGoogleMeetModal={(opts) =>
                        setMeetModalState({
                          open: true,
                          member: opts.member,
                          session: opts.session,
                        })
                      }
                      onToggleActivityDone={handleToggleActivityDone}
                      onActivityCreated={(activity) => {
                        setDb((prev) =>
                          prev ? { ...prev, activities: [activity, ...prev.activities] } : prev
                        );
                        syncInCloud((u) => saveActivityToFirestore(u, activity));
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
                        syncInCloud((u) => saveActivityToFirestore(u, activity));
                        showToast(`Updated follow-up for ${activity.memberName}`);
                      }}
                      onMemberUpdated={(updatedMember, updatedActivities) => {
                        setDb((prev) =>
                          prev
                            ? {
                                ...prev,
                                members: prev.members.map((m) =>
                                  m.id === updatedMember.id ? updatedMember : m
                                ),
                                activities: updatedActivities || prev.activities,
                              }
                            : prev
                        );
                        syncInCloud((u) => saveMemberToFirestore(u, updatedMember));
                        showToast(
                          updatedMember.isClosed
                            ? `Marked ${updatedMember.name} as Closed (no pending actions).`
                            : `Updated status for ${updatedMember.name}`
                        );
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
                        syncInCloud((u) => saveProspectToFirestore(u, prospect));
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
                        syncInCloud(async (u) => {
                          await Promise.all([
                            saveMemberToFirestore(u, member),
                            saveProspectToFirestore(u, pros),
                          ]);
                        });
                        showToast(`Converted ${pros.name} to Member ${member.memberNo}`);
                      }}
                      onScheduleCalendar={openCalendarConfirm}
                      onOpenAssessment={(mId) => {
                        if (canAccessPage(effectiveRole, 'assessments')) {
                          setWorkbenchMemberId(mId);
                          setActivePage('assessments');
                        }
                      }}
                      onOpenReport={(mId) => {
                        if (canAccessPage(effectiveRole, 'reports')) {
                          setReportMemberId(mId);
                          setActivePage('reports');
                        }
                      }}
                    />
                  )}

                  {activePage === 'ai' && canAccessPage(effectiveRole, 'ai') && (
                    <AiCounsellorHub
                      members={db.members}
                      assessments={db.assessments}
                      workspaceUser={workspaceUser}
                      onSignInGoogle={handleGoogleSignIn}
                      onToast={showToast}
                    />
                  )}

                  {activePage === 'prospects' && canAccessPage(effectiveRole, 'prospects') && (
                    <ProspectsPage
                      prospects={db.prospects}
                      members={db.members}
                      mapsApiKey={mapsApiKey}
                      role={effectiveRole}
                      onProspectAdded={(p: ProspectRecord) => {
                        setDb((prev) =>
                          prev ? { ...prev, prospects: [p, ...prev.prospects] } : prev
                        );
                        syncInCloud((u) => saveProspectToFirestore(u, p));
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
                        syncInCloud(async (u) => {
                          await Promise.all([
                            saveMemberToFirestore(u, member),
                            saveProspectToFirestore(u, pros),
                          ]);
                        });
                        showToast(`Converted ${pros.name} to Member ${member.memberNo}`);
                      }}
                    />
                  )}

                  {activePage === 'payments' && canAccessPage(effectiveRole, 'payments') && (
                    <PaymentsPage
                      payments={db.payments}
                      role={effectiveRole}
                      onPaymentUpdated={(payment: PaymentRecord) => {
                        setDb((prev) =>
                          prev
                            ? {
                                ...prev,
                                payments: prev.payments.map((p) =>
                                  p.id === payment.id ? payment : p
                                ),
                              }
                            : prev
                        );
                        syncInCloud((u) => savePaymentToFirestore(u, payment));
                      }}
                      onPaymentCreated={(payment: PaymentRecord) => {
                        setDb((prev) =>
                          prev ? { ...prev, payments: [payment, ...prev.payments] } : prev
                        );
                        syncInCloud((u) => savePaymentToFirestore(u, payment));
                      }}
                    />
                  )}

                  {activePage === 'weekly' && canAccessPage(effectiveRole, 'weekly') && (
                    <WeeklyOverviewPage
                      rows={db.weeklyOverview}
                      role={effectiveRole}
                      onSaved={(rows: WeeklyOverviewRow[]) =>
                        setDb((prev) => (prev ? { ...prev, weeklyOverview: rows } : prev))
                      }
                    />
                  )}

                  {activePage === 'settings' && canAccessPage(effectiveRole, 'settings') && (
                    <SettingsPage
                      settings={db.settings}
                      auditLog={db.auditLog}
                      currentUser={authUser}
                      onSettingsUpdated={(s: SettingsConfig) => {
                        setDb((prev) => (prev ? { ...prev, settings: s } : prev));
                        syncInCloud((u) => saveSettingsToFirestore(u, s));
                      }}
                      onTriggerDriveBackup={openDriveBackupConfirm}
                    />
                  )}
                </>
              )}
            </ErrorBoundary>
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
            actorName={authUser.name}
            actorRole={effectiveRole}
            onCreated={(member) => {
              setDb((prev) => (prev ? { ...prev, members: [member, ...prev.members] } : prev));
              setSelectedMember(member);
              setWorkbenchMemberId(member.id);
              setReportMemberId(member.id);
              syncInCloud((u) => saveMemberToFirestore(u, member));
              showToast(`Created Member ${member.name} (${member.memberNo})`);
            }}
          />

          <MemberDetailDrawer
            member={selectedMember}
            assessment={db.assessments.find((a) => a.memberId === selectedMember?.id)}
            report={db.reports.find((r) => r.memberId === selectedMember?.id)}
            activities={db.activities}
            payments={db.payments}
            counsellingSessions={db.counsellingSessions}
            role={effectiveRole}
            onClose={() => setSelectedMember(null)}
            onOpenAssessment={(mId) => {
              if (!canAccessPage(effectiveRole, 'assessments')) return;
              setSelectedMember(null);
              setWorkbenchMemberId(mId);
              setActivePage('assessments');
            }}
            onOpenReport={(mId) => {
              if (!canAccessPage(effectiveRole, 'reports')) return;
              setSelectedMember(null);
              setReportMemberId(mId);
              setActivePage('reports');
            }}
            onSendEmailConfirm={openSendEmailConfirm}
            onCreateCalendarConfirm={openCalendarConfirm}
            onOpenGoogleMeetModal={(opts) =>
              setMeetModalState({
                open: true,
                member: opts.member,
                session: opts.session,
              })
            }
            onToggleActivityDone={handleToggleActivityDone}
            onMemberUpdated={(updated, updatedActivities) => {
              setSelectedMember(updated);
              setDb((prev) =>
                prev
                  ? {
                      ...prev,
                      members: prev.members.map((m) => (m.id === updated.id ? updated : m)),
                      activities: updatedActivities || prev.activities,
                    }
                  : prev
              );
              syncInCloud((u) => saveMemberToFirestore(u, updated));
              if (updated.isClosed) {
                showToast(`Closed ${updated.name} (${updated.memberNo}) — no action needed.`);
              }
            }}
            onMemberErased={(erased) => {
              setSelectedMember(null);
              setDb((prev) =>
                prev
                  ? { ...prev, members: prev.members.map((m) => (m.id === erased.id ? erased : m)) }
                  : prev
              );
              syncInCloud((u) => saveMemberToFirestore(u, erased));
              showToast(`DPDP erasure completed for ${erased.memberNo}.`);
            }}
          />

          <GoogleMeetCounsellingModal
            open={meetModalState.open}
            members={db.members}
            assessments={db.assessments}
            initialMember={meetModalState.member}
            initialSession={meetModalState.session}
            defaultCounsellorName={authUser.name}
            defaultCounsellorEmail={authUser.email}
            onClose={() => setMeetModalState({ open: false })}
            onRequestWorkspaceConfirm={(action) => {
              setConfirmError(null);
              setConfirmAction(action);
            }}
            onSessionSaved={(session, updatedMember) => {
              setDb((prev) => {
                if (!prev) return prev;
                const existingIdx = (prev.counsellingSessions || []).findIndex(
                  (s) => s.id === session.id
                );
                const nextSessions =
                  existingIdx >= 0
                    ? (prev.counsellingSessions || []).map((s) =>
                        s.id === session.id ? session : s
                      )
                    : [session, ...(prev.counsellingSessions || [])];
                return {
                  ...prev,
                  counsellingSessions: nextSessions,
                  members: updatedMember
                    ? prev.members.map((m) => (m.id === updatedMember.id ? updatedMember : m))
                    : prev.members,
                };
              });
              if (updatedMember && selectedMember?.id === updatedMember.id) {
                setSelectedMember(updatedMember);
              }
              syncInCloud(async (u) => {
                await Promise.all([
                  saveCounsellingSessionToFirestore(u, session),
                  updatedMember ? saveMemberToFirestore(u, updatedMember) : Promise.resolve(),
                ]);
              });
              showToast(
                session.status === 'Completed'
                  ? `Completed online counselling Session #${session.sessionNumber} for ${session.memberName}.`
                  : `Saved Google Meet counselling session for ${session.memberName}.`
              );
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
