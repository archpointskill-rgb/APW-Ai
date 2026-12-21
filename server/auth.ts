import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type {
  Assessment,
  AuthSessionUser,
  ClientPortalPayload,
  EkasaDatabase,
  Member,
  PublicStaffAccount,
  StaffUserAccount,
  UserRole,
} from '../src/types/ekasa.ts';
import {
  deriveClientPasscodeFromMember,
  getClientPortalStage,
  hasCapability,
  isClientReportDone,
  type Capability,
} from '../src/lib/permissions.ts';

export function isOwnedByFranchisee(member: Member, user: AuthSessionUser): boolean {
  if (member.dpdpDeleted) return false;
  if (member.franchiseUserId && member.franchiseUserId === user.id) return true;
  if (
    user.franchiseCentre &&
    member.franchiseCentre &&
    member.franchiseCentre.trim().toLowerCase() === user.franchiseCentre.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export const SUPER_ADMIN_BOOTSTRAP_EMAIL = 'archpointskill@gmail.com';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32).toString('hex');

interface SessionTokenPayload extends AuthSessionUser {
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthSessionUser;
}

function getSessionSecret(): string {
  const fromEnv = process.env.EKASA_SESSION_SECRET?.trim();
  return fromEnv && fromEnv.length >= 16 ? fromEnv : EPHEMERAL_FALLBACK_KEY;
}

function constantTimeMatchText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  if (!password || !salt || !expectedHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function signAuthToken(user: AuthSessionUser): string {
  const now = Date.now();
  const payload: SessionTokenPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifyAuthToken(token: string, db: EkasaDatabase): AuthSessionUser | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  if (!constantTimeMatchText(sig, expectedSig)) return null;

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as SessionTokenPayload;
    if (!parsed || !parsed.id || !parsed.role || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }

    if (parsed.role === 'Client') {
      return null;
    }

    if (parsed.id === 'env-super-admin' && process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim()) {
      return {
        id: 'env-super-admin',
        email: SUPER_ADMIN_BOOTSTRAP_EMAIL,
        name: parsed.name || 'Super Admin',
        role: 'Super Admin',
      };
    }

    const staff = (db.staffUsers || []).find((u) => u.id === parsed.id && u.active);
    if (!staff) return null;
    return {
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      franchiseCentre: staff.franchiseCentre,
    };
  } catch {
    return null;
  }
}

export function toPublicStaffAccount(u: StaffUserAccount): PublicStaffAccount {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    franchiseCentre: u.franchiseCentre,
    active: u.active,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    createdBy: u.createdBy,
    lastLoginAt: u.lastLoginAt,
  };
}

export function hasSuperAdminAccount(db: EkasaDatabase): boolean {
  return (db.staffUsers || []).some((u) => u.role === 'Super Admin' && u.active);
}

export function authenticateStaff(
  db: EkasaDatabase,
  emailRaw: string,
  password: string
): { ok: true; user: AuthSessionUser } | { ok: false; status: number; error: string } {
  const email = String(emailRaw || '').trim().toLowerCase();
  if (!email || !password) {
    return { ok: false, status: 400, error: 'Email and password are required.' };
  }

  const envPasscode = process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim();
  if (
    envPasscode &&
    email === SUPER_ADMIN_BOOTSTRAP_EMAIL &&
    constantTimeMatchText(password, envPasscode)
  ) {
    return {
      ok: true,
      user: {
        id: 'env-super-admin',
        email: SUPER_ADMIN_BOOTSTRAP_EMAIL,
        name: 'Arch Point Super Admin',
        role: 'Super Admin',
      },
    };
  }

  const staff = (db.staffUsers || []).find((u) => u.email.trim().toLowerCase() === email);
  if (!staff) {
    return { ok: false, status: 401, error: 'Invalid email or password.' };
  }
  if (!staff.active) {
    return { ok: false, status: 403, error: 'This staff account has been deactivated. Contact Super Admin.' };
  }
  if (!verifyPassword(password, staff.passwordSalt, staff.passwordHash)) {
    return { ok: false, status: 401, error: 'Invalid email or password.' };
  }

  staff.lastLoginAt = new Date().toISOString();
  return {
    ok: true,
    user: {
      id: staff.id,
      email: staff.email,
      name: staff.name,
      role: staff.role,
      franchiseCentre: staff.franchiseCentre,
    },
  };
}

export function authenticateClient(
  db: EkasaDatabase,
  emailRaw: string,
  passwordRaw: string
): { ok: true; user: AuthSessionUser; member: Member } | { ok: false; status: number; error: string } {
  const email = String(emailRaw || '').trim().toLowerCase();
  const password = String(passwordRaw || '').trim();
  if (!email || !password) {
    return { ok: false, status: 400, error: 'Registered email ID and 8-digit passcode are required.' };
  }

  const candidates = db.members.filter(
    (m) => !m.dpdpDeleted && (m.email || '').trim().toLowerCase() === email
  );

  if (candidates.length === 0) {
    return { ok: false, status: 401, error: 'Invalid Client Portal email or passcode.' };
  }

  const eligibleCandidates = candidates
    .map((m) => ({ m, expected: deriveClientPasscodeFromMember(m.mobile, m.dob) }))
    .filter((entry): entry is { m: Member; expected: string } => Boolean(entry.expected));

  if (eligibleCandidates.length === 0) {
    return {
      ok: false,
      status: 400,
      error:
        'Client login requires a mobile number (last 4 digits) and Date of Birth (birth year) on your EKASA profile. Please contact our desk.',
    };
  }

  const matched = eligibleCandidates.find((entry) =>
    constantTimeMatchText(password, entry.expected)
  );
  if (!matched) {
    return { ok: false, status: 401, error: 'Invalid Client Portal email or passcode.' };
  }

  return {
    ok: true,
    member: matched.m,
    user: {
      id: `client-${matched.m.id}`,
      email: matched.m.email || email,
      name: matched.m.name,
      role: 'Client',
      memberId: matched.m.id,
      memberNo: matched.m.memberNo,
    },
  };
}

export function buildClientPortalPayload(
  db: EkasaDatabase,
  memberId: string
): ClientPortalPayload | null {
  const member = db.members.find((m) => m.id === memberId && !m.dpdpDeleted);
  if (!member) return null;

  const assessment = db.assessments.find((a) => a.memberId === member.id);
  const report = db.reports.find((r) => r.memberId === member.id);
  const stage = getClientPortalStage(member, report, assessment);
  const ready = isClientReportDone(member, report, assessment);

  const counsellingSessions = (db.counsellingSessions || [])
    .filter((s) => s.memberId === member.id && s.status !== 'Cancelled')
    .map((s) => ({
      id: s.id,
      scheduledDate: s.scheduledDate,
      scheduledTime: s.scheduledTime,
      durationMinutes: s.durationMinutes,
      counsellorName: s.counsellorName,
      meetUrl: s.meetUrl,
      meetingCode: s.meetingCode,
      status: s.status,
      sessionNumber: s.sessionNumber,
    }));

  const slotRequests = (db.slotRequests || [])
    .filter((r) => r.memberId === member.id)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  if (!ready) {
    return {
      ready: false,
      stage,
      member: {
        id: member.id,
        memberNo: member.memberNo,
        name: member.name,
        gender: member.gender,
        city: member.city,
        serviceTaken: member.serviceTaken,
        firstSessionDate: member.firstSessionDate,
        counsellor: member.counsellor,
        centre: member.centre,
      },
      counsellingSessions,
      slotRequests,
      disclaimerText: db.settings.disclaimerText,
      officeAddress: db.settings.officeAddress,
    };
  }

  return {
    ready: true,
    stage,
    member: {
      id: member.id,
      memberNo: member.memberNo,
      name: member.name,
      gender: member.gender,
      dob: member.dob,
      city: member.city,
      serviceTaken: member.serviceTaken,
      firstSessionDate: member.firstSessionDate,
      reportGivenDate: member.reportGivenDate,
      counsellor: member.counsellor,
      centre: member.centre,
      dmitInput: assessment?.dmitInput || member.dmitInput,
      dmitReport: assessment?.dmitReport || member.dmitReport,
      ekasaReport: member.ekasaReport,
      photoDataUrl: member.photoDataUrl || report?.coverPhotoUrl,
    },
    report: report
      ? {
          id: report.id,
          reportNo: report.reportNo,
          templateType: report.templateType,
          status: report.status,
          approvedBy: report.approvedBy,
          approvedAt: report.approvedAt,
          updatedAt: report.updatedAt,
          counsellorNotes: report.counsellorNotes,
          parentNote: report.parentNote,
          remedialPlan: report.remedialPlan,
        }
      : undefined,
    counsellingSessions,
    slotRequests,
    disclaimerText: db.settings.disclaimerText,
    officeAddress: db.settings.officeAddress,
  };
}

export function buildScopedDatabaseForUser(
  db: EkasaDatabase,
  user: AuthSessionUser
): Partial<EkasaDatabase> {
  // Never expose staffUsers (with hashes) in /api/bootstrap
  const emptyExceptions = {
    duplicateIds: [],
    undatedMembersCount: 0,
    missingMemberIdCount: 0,
    refErrorCount: 0,
    nameOnlyRows: [],
    highestSequenceNum: db.exceptions.highestSequenceNum,
    nextAutoId: db.exceptions.nextAutoId,
  };
  const allSessions = db.counsellingSessions || [];
  const allSlotRequests = db.slotRequests || [];

  if (user.role === 'Super Admin' || user.role === 'Admin') {
    const { staffUsers: _omit, ...rest } = db;
    return {
      ...rest,
      counsellingSessions: allSessions,
      slotRequests: allSlotRequests,
    };
  }

  if (user.role === 'Counsellor') {
    return {
      members: db.members,
      assessments: db.assessments,
      reports: db.reports,
      activities: db.activities,
      counsellingSessions: allSessions,
      slotRequests: allSlotRequests,
      payments: [],
      prospects: db.prospects,
      weeklyOverview: db.weeklyOverview,
      auditLog: [],
      exceptions: db.exceptions,
      settings: db.settings,
    };
  }

  if (user.role === 'Franchisee') {
    const ownedMembers = db.members.filter((m) => isOwnedByFranchisee(m, user));
    const ownedIds = new Set(ownedMembers.map((m) => m.id));
    const sharedMemberIds = new Set(
      ownedMembers.filter((m) => Boolean(m.sharedWithFranchiseAt)).map((m) => m.id)
    );

    const scopedMembers = ownedMembers.map((m) => {
      const base: Member = {
        ...m,
        paymentRaw: undefined,
        paymentAmount: undefined,
        paymentDue: undefined,
      };
      if (!m.sharedWithFranchiseAt) {
        return {
          ...base,
          personalityType: undefined,
          dmitInput: undefined,
          dmitReport: undefined,
          ekasaReport: undefined,
        };
      }
      return base;
    });

    const scopedAssessments = db.assessments
      .filter((a) => ownedIds.has(a.memberId))
      .map((a) => {
        const cleanedFingers = {} as Assessment['fingers'];
        (Object.keys(a.fingers || {}) as Array<keyof Assessment['fingers']>).forEach((code) => {
          const f = a.fingers[code];
          if (!f) return;
          cleanedFingers[code] = {
            finger: f.finger,
            pattern: 'L',
            rc: 0,
            imageDataUrl: f.imageDataUrl,
            enhancedImageDataUrl: f.enhancedImageDataUrl,
            angles: f.angles,
            activeAngle: f.activeAngle,
            quality: f.quality,
          };
        });
        return {
          id: a.id,
          memberId: a.memberId,
          createdAt: a.createdAt,
          updatedAt: a.updatedAt,
          locked: a.locked,
          fingers: cleanedFingers,
          atd: {
            leftDeg: 0,
            rightDeg: 0,
            leftImageDataUrl: a.atd?.leftImageDataUrl,
            rightImageDataUrl: a.atd?.rightImageDataUrl,
          },
          dmitOptions: a.dmitOptions,
          handwriting: a.handwriting?.imageDataUrl
            ? {
                imageDataUrl: a.handwriting.imageDataUrl,
                pressure: 'Medium' as const,
                slant: 'Vertical' as const,
                baseline: 'Level' as const,
                zoneBalance: '',
                spacing: '',
                counsellorDraft: '',
                confirmed: false,
              }
            : undefined,
        };
      });

    const scopedReports = db.reports.filter(
      (r) => ownedIds.has(r.memberId) && sharedMemberIds.has(r.memberId)
    );
    const scopedSessions = allSessions.filter((s) => ownedIds.has(s.memberId));
    const scopedSlotRequests = allSlotRequests.filter((r) => ownedIds.has(r.memberId));

    return {
      members: scopedMembers,
      assessments: scopedAssessments,
      reports: scopedReports,
      activities: [],
      counsellingSessions: scopedSessions,
      slotRequests: scopedSlotRequests,
      payments: [],
      prospects: [],
      weeklyOverview: [],
      auditLog: [],
      exceptions: emptyExceptions,
      settings: db.settings,
    };
  }

  if (user.role === 'Operator') {
    return {
      members: db.members.map((m) => ({
        ...m,
        paymentRaw: undefined,
        paymentAmount: undefined,
        paymentDue: undefined,
      })),
      assessments: db.assessments,
      reports: [],
      activities: [],
      counsellingSessions: [],
      payments: [],
      prospects: [],
      weeklyOverview: [],
      auditLog: [],
      exceptions: emptyExceptions,
      settings: db.settings,
    };
  }

  if (user.role === 'Accounts') {
    return {
      members: db.members.map((m) => ({
        id: m.id,
        sno: m.sno,
        memberNo: m.memberNo,
        inquiryDate: m.inquiryDate,
        name: m.name,
        gender: m.gender,
        city: m.city,
        vertical: m.vertical,
        serviceTaken: m.serviceTaken,
        paymentRaw: m.paymentRaw,
        paymentAmount: m.paymentAmount,
        paymentDue: m.paymentDue,
        mobile: m.mobile,
        mobileNormalized: m.mobileNormalized,
        firstSessionDate: m.firstSessionDate,
        reportGivenDate: m.reportGivenDate,
        counsellingCount: m.counsellingCount,
        brainTapCount: m.brainTapCount,
        consentSigned: m.consentSigned,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
        dpdpDeleted: m.dpdpDeleted,
        isClosed: m.isClosed,
      })),
      assessments: [],
      reports: [],
      activities: [],
      counsellingSessions: [],
      payments: db.payments,
      prospects: [],
      weeklyOverview: db.weeklyOverview,
      auditLog: [],
      exceptions: emptyExceptions,
      settings: db.settings,
    };
  }

  if (user.role === 'Front desk') {
    return {
      members: db.members,
      assessments: [],
      reports: [],
      activities: db.activities,
      counsellingSessions: allSessions,
      slotRequests: allSlotRequests,
      payments: db.payments,
      prospects: db.prospects,
      weeklyOverview: [],
      auditLog: [],
      exceptions: db.exceptions,
      settings: db.settings,
    };
  }

  // Viewer or fallback minimal read
  return {
    members: db.members.map((m) => ({
      id: m.id,
      sno: m.sno,
      memberNo: m.memberNo,
      name: m.name,
      gender: m.gender,
      city: m.city,
      serviceTaken: m.serviceTaken,
      firstSessionDate: m.firstSessionDate,
      counsellingCount: m.counsellingCount,
      brainTapCount: m.brainTapCount,
      consentSigned: m.consentSigned,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      dpdpDeleted: m.dpdpDeleted,
      isClosed: m.isClosed,
    })),
    assessments: [],
    reports: [],
    activities: [],
    counsellingSessions: [],
    payments: [],
    prospects: [],
    weeklyOverview: [],
    auditLog: [],
    exceptions: emptyExceptions,
    settings: db.settings,
  };
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export function createAuthMiddleware(getDb: () => EkasaDatabase) {
  const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    const user = token ? verifyAuthToken(token, getDb()) : null;
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in to your EKASA portal.' });
      return;
    }
    req.authUser = user;
    next();
  };

  const requireCapability = (cap: Capability) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.authUser) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (!hasCapability(req.authUser.role, cap)) {
        res.status(403).json({
          error: `Access denied: ${req.authUser.role} portal does not have permission for this action.`,
        });
        return;
      }
      next();
    };
  };

  const requireStaff = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.authUser.role === 'Client') {
      res.status(403).json({ error: 'Staff portal access required.' });
      return;
    }
    next();
  };

  return { requireAuth, requireCapability, requireStaff };
}
