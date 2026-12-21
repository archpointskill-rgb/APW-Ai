import type {
  Assessment,
  Member,
  ReportRecord,
  UserRole,
} from '../types/ekasa.ts';

export type NavPage =
  | 'home'
  | 'members'
  | 'assessments'
  | 'reports'
  | 'tasks'
  | 'ai'
  | 'prospects'
  | 'payments'
  | 'weekly'
  | 'settings';

export type Capability =
  | 'member.read'
  | 'member.create'
  | 'member.edit'
  | 'member.erase'
  | 'member.export'
  | 'assessment.read'
  | 'assessment.write'
  | 'scan.submit'
  | 'report.read'
  | 'report.draft'
  | 'report.approve'
  | 'report.ekasa_generate'
  | 'report.share_franchise'
  | 'counselling.read'
  | 'counselling.schedule'
  | 'activity.read'
  | 'activity.write'
  | 'prospect.read'
  | 'prospect.write'
  | 'payment.read'
  | 'payment.write'
  | 'weekly.read'
  | 'weekly.write'
  | 'ai.chat'
  | 'settings.read'
  | 'settings.write'
  | 'staff.manage'
  | 'audit.read';

export const STAFF_ROLES: UserRole[] = [
  'Super Admin',
  'Admin',
  'Accounts',
  'Counsellor',
  'Operator',
  'Franchisee',
];

export const ALL_PORTAL_ROLES: UserRole[] = [
  'Super Admin',
  'Admin',
  'Accounts',
  'Counsellor',
  'Operator',
  'Franchisee',
  'Client',
];

export function getRoleDisplayLabel(role: UserRole): string {
  if (role === 'Operator') return 'Input Operator';
  if (role === 'Franchisee') return 'Franchise Partner';
  return role;
}

export function getRoleDescription(role: UserRole): string {
  switch (role) {
    case 'Super Admin':
      return 'Owner-level authority across all portals, staff & franchise roles, settings, Google Meet counselling, audit logs, and DPDP erasure.';
    case 'Admin':
      return 'Full centre operations across intake, assessments, EKASA reports, franchise sharing, Google Meet counselling, payments, and team workflows.';
    case 'Accounts':
      return 'Financial ledger, fee receipts, Amit Sir settlement tracking, Thursday revenue figures, and billing overview.';
    case 'Counsellor':
      return 'Client guidance, report review & EKASA narrative authoring, report approval/sharing, Google Meet online counselling, and AI Hub.';
    case 'Operator':
      return 'Client intake registration, biometric fingerprint scan upload, ridge counts, ATD angles, and DMIT engine calculation.';
    case 'Franchisee':
      return 'Franchise partner portal for registering local clients, submitting raw fingerprint/palm scans to HQ, and downloading shared reports.';
    case 'Client':
      return 'Personal self-service portal granting access to scheduled Google Meet counselling links and finalized DMIT & EKASA reports once ready.';
    case 'Front desk':
      return 'Member intake, appointment tracking, and prospect conversion.';
    case 'Viewer':
      return 'Read-only directory view.';
  }
}

const ROLE_NAV_MAP: Record<UserRole, NavPage[]> = {
  'Super Admin': [
    'home',
    'members',
    'assessments',
    'reports',
    'tasks',
    'ai',
    'prospects',
    'payments',
    'weekly',
    'settings',
  ],
  Admin: [
    'home',
    'members',
    'assessments',
    'reports',
    'tasks',
    'ai',
    'prospects',
    'payments',
    'weekly',
    'settings',
  ],
  Counsellor: ['home', 'members', 'assessments', 'reports', 'tasks', 'ai', 'prospects', 'weekly'],
  Operator: ['home', 'members', 'assessments'],
  Franchisee: ['home', 'members', 'assessments', 'reports'],
  Accounts: ['home', 'members', 'payments', 'weekly'],
  'Front desk': ['home', 'members', 'tasks', 'prospects', 'payments'],
  Viewer: ['home', 'members'],
  Client: [],
};

const ROLE_CAPABILITIES: Record<UserRole, Set<Capability>> = {
  'Super Admin': new Set<Capability>([
    'member.read',
    'member.create',
    'member.edit',
    'member.erase',
    'member.export',
    'assessment.read',
    'assessment.write',
    'scan.submit',
    'report.read',
    'report.draft',
    'report.approve',
    'report.ekasa_generate',
    'report.share_franchise',
    'counselling.read',
    'counselling.schedule',
    'activity.read',
    'activity.write',
    'prospect.read',
    'prospect.write',
    'payment.read',
    'payment.write',
    'weekly.read',
    'weekly.write',
    'ai.chat',
    'settings.read',
    'settings.write',
    'staff.manage',
    'audit.read',
  ]),
  Admin: new Set<Capability>([
    'member.read',
    'member.create',
    'member.edit',
    'member.erase',
    'member.export',
    'assessment.read',
    'assessment.write',
    'scan.submit',
    'report.read',
    'report.draft',
    'report.approve',
    'report.ekasa_generate',
    'report.share_franchise',
    'counselling.read',
    'counselling.schedule',
    'activity.read',
    'activity.write',
    'prospect.read',
    'prospect.write',
    'payment.read',
    'payment.write',
    'weekly.read',
    'weekly.write',
    'ai.chat',
    'settings.read',
    'settings.write',
    'staff.manage',
    'audit.read',
  ]),
  Counsellor: new Set<Capability>([
    'member.read',
    'member.create',
    'member.edit',
    'member.export',
    'assessment.read',
    'assessment.write',
    'scan.submit',
    'report.read',
    'report.draft',
    'report.approve',
    'report.ekasa_generate',
    'report.share_franchise',
    'counselling.read',
    'counselling.schedule',
    'activity.read',
    'activity.write',
    'prospect.read',
    'prospect.write',
    'weekly.read',
    'ai.chat',
  ]),
  Operator: new Set<Capability>([
    'member.read',
    'member.create',
    'member.edit',
    'assessment.read',
    'assessment.write',
    'scan.submit',
  ]),
  Franchisee: new Set<Capability>([
    'member.read',
    'member.create',
    'scan.submit',
    'report.read',
    'counselling.read',
  ]),
  Accounts: new Set<Capability>([
    'member.read',
    'payment.read',
    'payment.write',
    'weekly.read',
    'weekly.write',
  ]),
  'Front desk': new Set<Capability>([
    'member.read',
    'member.create',
    'member.edit',
    'counselling.read',
    'activity.read',
    'activity.write',
    'prospect.read',
    'prospect.write',
    'payment.read',
    'payment.write',
  ]),
  Viewer: new Set<Capability>(['member.read']),
  Client: new Set<Capability>([]),
};

export function getAllowedNavPages(role: UserRole): NavPage[] {
  return ROLE_NAV_MAP[role] || [];
}

export function canAccessPage(role: UserRole, page: NavPage): boolean {
  return getAllowedNavPages(role).includes(page);
}

export function hasCapability(role: UserRole, cap: Capability): boolean {
  return ROLE_CAPABILITIES[role]?.has(cap) ?? false;
}

/**
 * Deterministic check for whether a member's report is finished & released for Client Portal access.
 * Clients may ONLY view their report & assessment metrics once the report is Approved or Sent
 * (or marked with a reportGivenDate) AND at least a DMIT, EKASA, or Report record exists.
 */
export function isClientReportDone(
  member?: Pick<Member, 'dpdpDeleted' | 'reportGivenDate' | 'dmitReport' | 'ekasaReport'> | null,
  report?: Pick<ReportRecord, 'status'> | null,
  assessment?: Pick<Assessment, 'dmitReport'> | null
): boolean {
  if (!member || member.dpdpDeleted) return false;
  const hasReportContent = Boolean(
    assessment?.dmitReport || member.dmitReport || member.ekasaReport || report
  );
  if (!hasReportContent) return false;
  const statusDone =
    report?.status === 'Approved' ||
    report?.status === 'Sent' ||
    Boolean(member.reportGivenDate);
  return statusDone;
}

export function getClientPortalStage(
  member: Pick<Member, 'dpdpDeleted' | 'reportGivenDate' | 'dmitReport' | 'ekasaReport' | 'firstSessionDate'>,
  report?: Pick<ReportRecord, 'status'> | null,
  assessment?: Pick<Assessment, 'locked' | 'dmitReport' | 'dmitResults'> | null
): {
  intakeDone: boolean;
  assessmentDone: boolean;
  reviewDone: boolean;
  reportReady: boolean;
  statusLabel: string;
} {
  const intakeDone = true;
  const assessmentDone = Boolean(
    assessment?.locked || assessment?.dmitReport || assessment?.dmitResults || member.dmitReport
  );
  const reportReady = isClientReportDone(member, report, assessment);
  const reviewDone = Boolean(
    reportReady || report?.status === 'In review' || member.ekasaReport
  );

  let statusLabel = 'Intake Completed · Biometric Capture Pending';
  if (reportReady) {
    statusLabel = report?.status === 'Sent' ? 'Report Released & Ready' : 'Report Approved & Ready';
  } else if (reviewDone) {
    statusLabel = 'Under Counsellor Review';
  } else if (assessmentDone) {
    statusLabel = 'Biometric Analysis Complete · Report Drafting';
  }

  return {
    intakeDone,
    assessmentDone,
    reviewDone,
    reportReady,
    statusLabel,
  };
}

/**
 * Builds the 8-digit Client Portal password rule:
 * last 4 digits of mobile number + 4 digits of birth year.
 * Returns null if the member profile lacks valid mobile digits or 4-digit DOB year.
 */
export function deriveClientPasscodeFromMember(
  mobile?: string,
  dob?: string
): string | null {
  const mobileDigits = String(mobile || '').replace(/\D/g, '');
  if (mobileDigits.length < 4) return null;
  const mobileLast4 = mobileDigits.slice(-4);

  const dobStr = String(dob || '').trim();
  const yearMatch = dobStr.match(/\b((?:19|20)\d{2})\b/);
  if (!yearMatch) return null;
  const dobYear4 = yearMatch[1].slice(-4);

  return `${mobileLast4}${dobYear4}`;
}
