import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type LiveServerMessage,
} from '@google/genai';
import { z } from 'zod';
import { buildSeedDatabase } from './server/seedParser.ts';
import {
  SUPER_ADMIN_BOOTSTRAP_EMAIL,
  authenticateClient,
  authenticateStaff,
  buildClientPortalPayload,
  buildScopedDatabaseForUser,
  createAuthMiddleware,
  hasSuperAdminAccount,
  hashPassword,
  isOwnedByFranchisee,
  signAuthToken,
  toPublicStaffAccount,
  verifyAuthToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { hasCapability } from './src/lib/permissions.ts';
import type {
  ActivityItem,
  Assessment,
  AuditLogEntry,
  CounsellingSession,
  EkasaDatabase,
  FingerCode,
  FingerInput,
  GeneratedEkasaReport,
  Member,
  PatternCode,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SlotBookingRequest,
  StaffUserAccount,
  UserRole,
  WeeklyOverviewRow,
} from './src/types/ekasa.ts';
import {
  addDaysISO,
  computeTatMetrics,
  mobileDigits10,
  normalizeMobileIN,
  toIsoDate,
} from './src/lib/formatters.ts';
import { runDmit } from './src/lib/dmitEngine.ts';
import { computeAstrology, computeNumerology } from './src/lib/astroNumeroEngine.ts';
import {
  DEFAULT_BANNED_TERMS,
  buildDefaultRemedialPlan,
  lintReportBannedTerms,
  recommendTemplateForMember,
} from './src/lib/reportTemplates.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'ekasa-db.json');
const SAMPLE_EKASA_CUSTOM_PATH = path.join(DATA_DIR, 'sample-ekasa-report.pdf');
const SAMPLE_EKASA_FLOWER_PATH = path.resolve(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'Final_Ekasa_Flower_Sample_report_66472280.pdf'
);
const SAMPLE_EKASA_DEFAULT_PATH = fs.existsSync(SAMPLE_EKASA_FLOWER_PATH)
  ? SAMPLE_EKASA_FLOWER_PATH
  : path.resolve(
      process.cwd(),
      'public',
      'assets',
      'aistudio',
      'ekasa_sample_report_63e52b0a.pdf'
    );

function enforcePreMohitClosedMigration(database: EkasaDatabase): boolean {
  const mohit = database.members.find((m) => m.name.trim().toLowerCase() === 'mohit singh');
  const cutoffSno = mohit?.sno ?? 257;
  let changed = false;

  const closedIds = new Set<string>();
  const closedNos = new Set<string>();

  database.members = database.members.map((m) => {
    if (m.sno < cutoffSno) {
      closedIds.add(m.id);
      if (m.memberNo) closedNos.add(m.memberNo.trim().toUpperCase());
      if (!m.isClosed || !m.closedReason) {
        changed = true;
        return {
          ...m,
          isClosed: true,
          closedAt: m.closedAt || '2026-11-30T00:00:00.000Z',
          closedReason:
            m.closedReason || 'Closed prior to Mohit Singh (no enquiry, action, or update needed)',
          tatDays: null,
        };
      }
    } else if (m.isClosed) {
      closedIds.add(m.id);
      if (m.memberNo) closedNos.add(m.memberNo.trim().toUpperCase());
    }
    return m;
  });

  database.activities = database.activities.map((act) => {
    const matchesClosed =
      (act.memberId && closedIds.has(act.memberId)) ||
      (act.memberNo && closedNos.has(act.memberNo.trim().toUpperCase()));
    if (matchesClosed && act.status !== 'Done' && act.status !== 'Skipped') {
      changed = true;
      return {
        ...act,
        status: 'Done' as const,
        completedDate: act.completedDate || '2026-11-30',
      };
    }
    return act;
  });

  return changed;
}

function ensureDb(): EkasaDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seeded = buildSeedDatabase();
    seeded.staffUsers = seeded.staffUsers || [];
    seeded.counsellingSessions = seeded.counsellingSessions || [];
    seeded.slotRequests = seeded.slotRequests || [];
    enforcePreMohitClosedMigration(seeded);
    saveDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as EkasaDatabase;
    let changed = false;
    if (!Array.isArray(parsed.staffUsers)) {
      parsed.staffUsers = [];
      changed = true;
    }
    if (!Array.isArray(parsed.counsellingSessions)) {
      parsed.counsellingSessions = [];
      changed = true;
    }
    if (!Array.isArray(parsed.slotRequests)) {
      parsed.slotRequests = [];
      changed = true;
    }
    if (enforcePreMohitClosedMigration(parsed)) {
      changed = true;
    }
    if (changed) {
      saveDb(parsed);
    }
    return parsed;
  } catch {
    const seeded = buildSeedDatabase();
    seeded.staffUsers = seeded.staffUsers || [];
    seeded.counsellingSessions = seeded.counsellingSessions || [];
    seeded.slotRequests = seeded.slotRequests || [];
    enforcePreMohitClosedMigration(seeded);
    saveDb(seeded);
    return seeded;
  }
}

function saveDb(db: EkasaDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

let db: EkasaDatabase = ensureDb();

function addAudit(
  actor: string,
  role: UserRole,
  action: string,
  targetType: AuditLogEntry['targetType'],
  targetId: string,
  summary: string
): void {
  db.auditLog.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor: actor || 'EKASA Staff',
    role: role || 'Admin',
    action,
    targetType,
    targetId,
    summary,
  });
  if (db.auditLog.length > 500) {
    db.auditLog = db.auditLog.slice(0, 500);
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseGeminiErrorDetails(err: unknown): {
  status: number;
  message: string;
  isQuota: boolean;
  isDailyQuota: boolean;
  isTransient: boolean;
  retryIn?: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  let parsedMessage = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      parsedMessage = String(parsed.error.message);
    }
  } catch {
    // Keep original message if not JSON
  }
  const combined = `${raw} ${parsedMessage}`;
  const isQuota = /429|RESOURCE_EXHAUSTED|quota exceeded|rate.?limit/i.test(combined);
  const isDailyQuota = /free_tier_requests|PerDay|RequestsPerDay|limit:\s*20|quota exceeded/i.test(combined);
  const isTransient = /503|UNAVAILABLE|high demand|overloaded|ETIMEDOUT|ECONNRESET|timeout/i.test(combined);
  const retryMatch = parsedMessage.match(/Please retry in\s+([0-9hms.]+)/i);
  const retryIn = retryMatch?.[1];
  const status = isQuota ? 429 : 502;
  const message = isQuota
    ? `Daily Gemini API quota limit reached${retryIn ? ` (reset in ${retryIn})` : ''}. Wait for the quota reset or attach a billing-enabled GEMINI_API_KEY in Settings > Secrets.`
    : parsedMessage;
  return { status, message, isQuota, isDailyQuota, isTransient, retryIn };
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: {
    primaryModel?: string;
    fallbackModel?: string;
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    fallbackContents?: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config: Parameters<GoogleGenAI['models']['generateContent']>[0]['config'];
    retryPrimaryAttempts?: number;
  }
): Promise<{ response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>; modelUsed: string }> {
  const primaryModel = params.primaryModel || 'gemini-4-hydrogen';
  const fallbackModel = params.fallbackModel || 'gemini-3.5-flash-lite';
  const maxAttempts = params.retryPrimaryAttempts ?? 2;

  const attemptModel = async (
    model: string,
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'],
    config: Parameters<GoogleGenAI['models']['generateContent']>[0]['config'],
    attempts: number
  ) => {
    let lastErr: unknown;
    for (let i = 1; i <= attempts; i++) {
      try {
        return await ai.models.generateContent({ model, contents, config });
      } catch (err) {
        lastErr = err;
        const info = parseGeminiErrorDetails(err);
        if (info.isDailyQuota || (!info.isTransient && !info.isQuota) || i === attempts) {
          throw err;
        }
        await new Promise((r) => setTimeout(r, 1200 * i));
      }
    }
    throw lastErr;
  };

  try {
    const response = await attemptModel(primaryModel, params.contents, params.config, maxAttempts);
    return { response, modelUsed: primaryModel };
  } catch (primaryErr) {
    const info = parseGeminiErrorDetails(primaryErr);
    if ((info.isQuota || info.isTransient) && fallbackModel && fallbackModel !== primaryModel) {
      const fallbackConfig = { ...(params.config || {}) };
      if (fallbackModel === 'gemini-3.5-flash-lite' && 'thinkingConfig' in fallbackConfig) {
        delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
      }
      try {
        const response = await attemptModel(fallbackModel, params.contents, fallbackConfig, 1);
        return { response, modelUsed: fallbackModel };
      } catch (fallbackErr) {
        if (params.fallbackContents) {
          const response = await attemptModel(fallbackModel, params.fallbackContents, fallbackConfig, 1);
          return { response, modelUsed: fallbackModel };
        }
        throw fallbackErr;
      }
    }
    throw primaryErr;
  }
}

function nextMemberNo(): { memberNo: string; seq: number } {
  let maxSeq = db.exceptions.highestSequenceNum || 322;
  for (const m of db.members) {
    const match = m.memberNo.match(/APG\/(\d+)/i);
    if (match) {
      maxSeq = Math.max(maxSeq, Number(match[1]));
    }
  }
  const nextSeq = maxSeq + 1;
  db.exceptions.highestSequenceNum = nextSeq;
  db.exceptions.nextAutoId = `APG/${String(nextSeq + 1).padStart(4, '0')}`;
  return { memberNo: `APG/${String(nextSeq).padStart(4, '0')}`, seq: nextSeq };
}

function ensureFollowUpsForReportSent(member: Member, reportDateIso: string, assignedTo = 'Himanshi'): void {
  const intervals: Array<{ days: number; type: ActivityItem['type'] }> = [
    { days: 7, type: 'Follow-up 7d' },
    { days: 15, type: 'Follow-up 15d' },
    { days: 21, type: 'Follow-up 21d' },
    { days: 30, type: 'Follow-up 30d' },
    { days: 60, type: 'Follow-up 60d' },
    { days: 90, type: 'Follow-up 90d' },
    { days: 120, type: 'Follow-up 120d' },
  ];

  for (const iv of intervals) {
    const actId = `act-${member.id}-${iv.days}d`;
    const exists = db.activities.some((a) => a.id === actId);
    if (!exists) {
      db.activities.push({
        id: actId,
        memberId: member.id,
        memberNo: member.memberNo,
        memberName: member.name,
        mobile: member.mobileNormalized || member.mobile,
        type: iv.type,
        status: 'Pending',
        dueDate: addDaysISO(reportDateIso, iv.days),
        assignedTo,
      });
    }
  }
}

const createMemberSchema = z.object({
  name: z.string().min(1),
  gender: z.enum(['Female', 'Male', 'Other']).default('Male'),
  mobile: z.string().optional().default(''),
  email: z.string().optional().default(''),
  dob: z.string().optional().default(''),
  tob: z.string().optional().default(''),
  pob: z.string().optional().default(''),
  pobLat: z.number().optional(),
  pobLng: z.number().optional(),
  pobTz: z.string().optional(),
  city: z.string().optional().default('Jaipur'),
  role: z.string().optional().default('Client'),
  vertical: z.enum(['APW', 'APCL', 'APG']).optional().default('APW'),
  modeOfInquiry: z.string().optional().default('Office'),
  referredBy: z.string().optional().default(''),
  serviceTaken: z.string().optional().default('EKASA Seed'),
  paymentAmount: z.number().optional().default(0),
  paymentDue: z.number().optional().default(0),
  modeOfPayment: z.enum(['Cash', 'UPI', 'Cheque', 'Card', 'Office', 'Other']).optional().default('Cash'),
  firstSessionDate: z.string().optional(),
  modeOfCounselling: z.enum(['Online', 'Offline', '']).optional().default(''),
  consentSigned: z.boolean().refine((v) => v === true, 'Explicit DPDP consent is required'),
  guardianName: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  franchiseCentre: z.string().optional(),
  actor: z.string().optional().default('Front desk'),
  actorRole: z.string().optional().default('Front desk'),
});

const app = express();
app.use(express.json({ limit: '50mb' }));
const { requireAuth, requireCapability, requireStaff } = createAuthMiddleware(() => db);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, membersCount: db.members.length });
});

// Public Maps browser config (only public browser key)
app.get('/api/config/maps', (_req, res) => {
  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  res.json({ apiKey });
});

// Public Auth Status (no secrets exposed)
app.get('/api/auth/status', (_req, res) => {
  res.json({
    superAdminClaimed: hasSuperAdminAccount(db),
    envPasscodeConfigured: Boolean(process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim()),
    bootstrapEmail: SUPER_ADMIN_BOOTSTRAP_EMAIL,
  });
});

// One-time First-Run Super Admin Claim Setup (only when unclaimed & no env passcode)
app.post('/api/auth/claim-super-admin', (req, res) => {
  if (hasSuperAdminAccount(db) || process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim()) {
    res.status(409).json({
      error: 'Super Admin access is already configured. Please sign in with your credentials.',
    });
    return;
  }
  const { email, name, password } = req.body as {
    email?: string;
    name?: string;
    password?: string;
  };
  const cleanEmail = String(email || SUPER_ADMIN_BOOTSTRAP_EMAIL).trim().toLowerCase();
  if (cleanEmail !== SUPER_ADMIN_BOOTSTRAP_EMAIL) {
    res.status(400).json({
      error: `Initial Super Admin claim must use the owner email (${SUPER_ADMIN_BOOTSTRAP_EMAIL}).`,
    });
    return;
  }
  const cleanName = String(name || '').trim() || 'Arch Point Super Admin';
  if (!password || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const { hash, salt } = hashPassword(password);
  const account: StaffUserAccount = {
    id: `staff-${Date.now()}`,
    email: cleanEmail,
    name: cleanName,
    role: 'Super Admin',
    active: true,
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastLoginAt: nowIso,
    createdBy: 'Bootstrap Setup',
  };
  db.staffUsers = [account, ...(db.staffUsers || [])];
  addAudit(cleanName, 'Super Admin', 'CLAIM_SUPER_ADMIN', 'Settings', account.id, `Claimed initial Super Admin portal (${cleanEmail})`);
  saveDb(db);

  const sessionUser = { id: account.id, email: account.email, name: account.name, role: account.role };
  const token = signAuthToken(sessionUser);
  res.status(201).json({ token, user: sessionUser });
});

// Staff Sign-In (Super Admin, Admin, Accounts, Counsellor, Input Operator)
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  const result = authenticateStaff(db, email || '', password || '');
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  addAudit(result.user.name, result.user.role, 'STAFF_LOGIN', 'Settings', result.user.id, `Signed in to ${result.user.role} portal`);
  saveDb(db);
  const token = signAuthToken(result.user);
  res.json({ token, user: result.user });
});

// Client Portal Sign-In (disabled — Team & Franchise access only)
app.post('/api/auth/client-login', (_req, res) => {
  res.status(403).json({ error: 'Client access is currently disabled. Team & Franchise sign-in only.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', requireAuth, (_req, res) => {
  res.json({ ok: true });
});

// Scoped Client Portal Endpoint (disabled — Team & Franchise access only)
app.get('/api/client/portal', requireAuth, (_req: AuthenticatedRequest, res) => {
  res.status(403).json({ error: 'Client portal access is currently disabled.' });
});

// Staff Account Management (Super Admin & Admin only; Admin cannot touch Super Admin/Admin accounts)
const staffRoleEnum = z.enum(['Super Admin', 'Admin', 'Accounts', 'Counsellor', 'Operator', 'Franchisee']);

app.get('/api/staff', requireAuth, requireCapability('staff.manage'), (_req, res) => {
  res.json({ staff: (db.staffUsers || []).map(toPublicStaffAccount) });
});

app.post('/api/staff', requireAuth, requireCapability('staff.manage'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const schema = z.object({
    email: z.string().email(),
    name: z.string().min(2).max(120),
    role: staffRoleEnum,
    password: z.string().min(8).max(128),
    franchiseCentre: z.string().max(120).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join('; ') });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const targetRole = parsed.data.role as UserRole;
  const franchiseCentre = parsed.data.franchiseCentre?.trim() || undefined;

  if (caller.role !== 'Super Admin' && (targetRole === 'Super Admin' || targetRole === 'Admin')) {
    res.status(403).json({ error: 'Only Super Admin can create Super Admin or Admin portal accounts.' });
    return;
  }
  if ((db.staffUsers || []).some((u) => u.email.trim().toLowerCase() === email)) {
    res.status(409).json({ error: 'A staff account with this email already exists.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const { hash, salt } = hashPassword(parsed.data.password);
  const created: StaffUserAccount = {
    id: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email,
    name: parsed.data.name.trim(),
    role: targetRole,
    franchiseCentre: targetRole === 'Franchisee' ? franchiseCentre || parsed.data.name.trim() : franchiseCentre,
    active: true,
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: caller.name,
  };
  db.staffUsers = [created, ...(db.staffUsers || [])];
  addAudit(caller.name, caller.role, 'CREATE_STAFF', 'Settings', created.id, `Created ${targetRole} portal login for ${created.email}`);
  saveDb(db);
  res.status(201).json({ staff: toPublicStaffAccount(created) });
});

app.patch('/api/staff/:id', requireAuth, requireCapability('staff.manage'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const list = db.staffUsers || [];
  const idx = list.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Staff account not found.' });
    return;
  }
  const existing = list[idx];
  const { name, role, active, password, franchiseCentre } = req.body as {
    name?: string;
    role?: UserRole;
    active?: boolean;
    password?: string;
    franchiseCentre?: string;
  };

  if (caller.role !== 'Super Admin' && (existing.role === 'Super Admin' || existing.role === 'Admin')) {
    res.status(403).json({ error: 'Only Super Admin can modify Super Admin or Admin accounts.' });
    return;
  }
  if (caller.role !== 'Super Admin' && (role === 'Super Admin' || role === 'Admin')) {
    res.status(403).json({ error: 'Only Super Admin can assign Super Admin or Admin roles.' });
    return;
  }

  const nextRole = role && staffRoleEnum.safeParse(role).success ? role : existing.role;
  const nextActive = typeof active === 'boolean' ? active : existing.active;
  if (existing.role === 'Super Admin' && (nextRole !== 'Super Admin' || !nextActive)) {
    const otherActiveSuperAdmins = list.filter(
      (u) => u.id !== existing.id && u.role === 'Super Admin' && u.active
    ).length;
    if (otherActiveSuperAdmins === 0 && !process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim()) {
      res.status(400).json({ error: 'Cannot deactivate or demote the last active Super Admin account.' });
      return;
    }
  }

  let nextHash = existing.passwordHash;
  let nextSalt = existing.passwordSalt;
  if (password && password.trim()) {
    if (password.trim().length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const hashed = hashPassword(password.trim());
    nextHash = hashed.hash;
    nextSalt = hashed.salt;
  }

  const updated: StaffUserAccount = {
    ...existing,
    name: name?.trim() || existing.name,
    role: nextRole,
    franchiseCentre:
      franchiseCentre !== undefined ? franchiseCentre.trim() || undefined : existing.franchiseCentre,
    active: nextActive,
    passwordHash: nextHash,
    passwordSalt: nextSalt,
    updatedAt: new Date().toISOString(),
  };
  list[idx] = updated;
  db.staffUsers = list;
  addAudit(caller.name, caller.role, 'UPDATE_STAFF', 'Settings', updated.id, `Updated ${updated.email} (${updated.role}, active=${updated.active})`);
  saveDb(db);
  res.json({ staff: toPublicStaffAccount(updated) });
});

app.delete('/api/staff/:id', requireAuth, requireCapability('staff.manage'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const list = db.staffUsers || [];
  const idx = list.findIndex((u) => u.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Staff account not found.' });
    return;
  }
  const target = list[idx];
  if (target.id === caller.id) {
    res.status(400).json({ error: 'You cannot delete your own active session account.' });
    return;
  }
  if (caller.role !== 'Super Admin' && (target.role === 'Super Admin' || target.role === 'Admin')) {
    res.status(403).json({ error: 'Only Super Admin can delete Super Admin or Admin accounts.' });
    return;
  }
  if (target.role === 'Super Admin') {
    const otherActive = list.filter((u) => u.id !== target.id && u.role === 'Super Admin' && u.active).length;
    if (otherActive === 0 && !process.env.EKASA_SUPER_ADMIN_PASSCODE?.trim()) {
      res.status(400).json({ error: 'Cannot delete the last active Super Admin account.' });
      return;
    }
  }
  db.staffUsers = list.filter((u) => u.id !== target.id);
  addAudit(caller.name, caller.role, 'DELETE_STAFF', 'Settings', target.id, `Removed staff account ${target.email}`);
  saveDb(db);
  res.json({ ok: true });
});

// Role-scoped workspace bootstrap (requires valid Bearer session)
app.get('/api/bootstrap', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  if (user.role === 'Client') {
    res.status(403).json({ error: 'Client portal access is currently disabled.' });
    return;
  }
  res.json(buildScopedDatabaseForUser(db, user));
});

const SEED_SNAPSHOT_CUTOFF = '2026-12-01T00:00:00.000Z';

function isNewerIso(incomingIso: string | undefined, existingIso: string | undefined): boolean {
  if (!incomingIso) return false;
  if (!existingIso) return true;
  return incomingIso > existingIso;
}

function preserveLocalMemberMedia(localM: Member, incomingM: Member): Member {
  const merged: Member = { ...localM, ...incomingM };
  if (!incomingM.photoDataUrl && localM.photoDataUrl) {
    merged.photoDataUrl = localM.photoDataUrl;
  }
  if (incomingM.ekasaReport && localM.ekasaReport) {
    merged.ekasaReport = {
      ...incomingM.ekasaReport,
      coverPhotoUrl: incomingM.ekasaReport.coverPhotoUrl || localM.ekasaReport.coverPhotoUrl,
      handwritingTraits: incomingM.ekasaReport.handwritingTraits
        ? {
            ...incomingM.ekasaReport.handwritingTraits,
            sampleImageDataUrl:
              incomingM.ekasaReport.handwritingTraits.sampleImageDataUrl ||
              localM.ekasaReport.handwritingTraits?.sampleImageDataUrl,
          }
        : localM.ekasaReport.handwritingTraits,
    };
  }
  return merged;
}

function preserveLocalAssessmentMedia(localA: Assessment, incomingA: Assessment): Assessment {
  const mergedFingers = { ...incomingA.fingers } as Record<FingerCode, FingerInput>;
  (['L1', 'L2', 'L3', 'L4', 'L5', 'R1', 'R2', 'R3', 'R4', 'R5'] as FingerCode[]).forEach((code) => {
    const incF = incomingA.fingers?.[code];
    const locF = localA.fingers?.[code];
    if (incF && locF) {
      mergedFingers[code] = {
        ...locF,
        ...incF,
        imageDataUrl: incF.imageDataUrl || locF.imageDataUrl,
        enhancedImageDataUrl: incF.enhancedImageDataUrl || locF.enhancedImageDataUrl,
        angles: incF.angles || locF.angles,
      };
    } else if (locF && !incF) {
      mergedFingers[code] = locF;
    }
  });
  return {
    ...localA,
    ...incomingA,
    fingers: mergedFingers,
    atd: {
      ...localA.atd,
      ...incomingA.atd,
      leftImageDataUrl: incomingA.atd?.leftImageDataUrl || localA.atd?.leftImageDataUrl,
      rightImageDataUrl: incomingA.atd?.rightImageDataUrl || localA.atd?.rightImageDataUrl,
    },
    handwriting: incomingA.handwriting
      ? {
          ...localA.handwriting,
          ...incomingA.handwriting,
          imageDataUrl: incomingA.handwriting.imageDataUrl || localA.handwriting?.imageDataUrl,
        }
      : localA.handwriting,
  };
}

// Cloud Firestore <-> Server Two-Way Hydration (survives server restarts & re-logins)
app.post('/api/sync/hydrate', requireAuth, requireStaff, (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const body = (req.body || {}) as {
    members?: Member[];
    assessments?: Assessment[];
    reports?: ReportRecord[];
    counsellingSessions?: CounsellingSession[];
    slotRequests?: SlotBookingRequest[];
    activities?: ActivityItem[];
    payments?: PaymentRecord[];
    prospects?: ProspectRecord[];
    settings?: EkasaDatabase['settings'];
  };

  const isFranchisee = caller.role === 'Franchisee';
  let changed = false;
  const mergedCounts = {
    members: 0,
    assessments: 0,
    reports: 0,
    counsellingSessions: 0,
    slotRequests: 0,
    activities: 0,
    payments: 0,
    prospects: 0,
  };

  const cloudMembers = Array.isArray(body.members) ? body.members.filter((m) => m && m.id && m.name) : [];
  const cloudAssessments = Array.isArray(body.assessments)
    ? body.assessments.filter((a) => a && a.id && a.memberId)
    : [];
  const cloudReports = Array.isArray(body.reports)
    ? body.reports.filter((r) => r && r.id && r.memberId)
    : [];
  const cloudSessions = Array.isArray(body.counsellingSessions)
    ? body.counsellingSessions.filter((s) => s && s.id && s.memberId)
    : [];
  const cloudSlotRequests = Array.isArray(body.slotRequests)
    ? body.slotRequests.filter((sr) => sr && sr.id && sr.memberId)
    : [];
  const cloudActivities = Array.isArray(body.activities)
    ? body.activities.filter((a) => a && a.id && a.memberName)
    : [];
  const cloudPayments = Array.isArray(body.payments)
    ? body.payments.filter((p) => p && p.id && p.memberName)
    : [];
  const cloudProspects = Array.isArray(body.prospects)
    ? body.prospects.filter((p) => p && p.id && p.name)
    : [];

  const cloudMemberMap = new Map<string, Member>(cloudMembers.map((m) => [m.id, m]));
  const cloudAssessMap = new Map<string, Assessment>(cloudAssessments.map((a) => [a.id, a]));
  const cloudReportMap = new Map<string, ReportRecord>(cloudReports.map((r) => [r.id, r]));
  const cloudSessionMap = new Map<string, CounsellingSession>(cloudSessions.map((s) => [s.id, s]));
  const cloudSlotRequestMap = new Map<string, SlotBookingRequest>(cloudSlotRequests.map((sr) => [sr.id, sr]));
  const cloudActivityMap = new Map<string, ActivityItem>(cloudActivities.map((a) => [a.id, a]));
  const cloudPaymentMap = new Map<string, PaymentRecord>(cloudPayments.map((p) => [p.id, p]));
  const cloudProspectMap = new Map<string, ProspectRecord>(cloudProspects.map((p) => [p.id, p]));

  // 1. Merge Members
  for (const cm of cloudMembers) {
    if (isFranchisee && !isOwnedByFranchisee(cm, caller)) continue;
    const idx = db.members.findIndex((m) => m.id === cm.id);
    if (idx >= 0) {
      const local = db.members[idx];
      if (isNewerIso(cm.updatedAt, local.updatedAt) || (!local.ekasaReport && cm.ekasaReport) || (!local.dmitReport && cm.dmitReport)) {
        const sanitizedIncoming: Member = isFranchisee
          ? {
              ...cm,
              dmitInput: local.dmitInput,
              dmitReport: local.dmitReport,
              ekasaReport: local.ekasaReport,
              sharedWithFranchiseAt: local.sharedWithFranchiseAt,
              sharedWithFranchiseBy: local.sharedWithFranchiseBy,
            }
          : cm;
        db.members[idx] = preserveLocalMemberMedia(local, sanitizedIncoming);
        changed = true;
        mergedCounts.members += 1;
      }
    } else {
      const safeNew: Member = isFranchisee
        ? {
            ...cm,
            dmitInput: undefined,
            dmitReport: undefined,
            ekasaReport: undefined,
            sharedWithFranchiseAt: undefined,
            sharedWithFranchiseBy: undefined,
            franchiseUserId: cm.franchiseUserId || caller.id,
            franchiseEmail: cm.franchiseEmail || caller.email,
            franchiseCentre: cm.franchiseCentre || caller.franchiseCentre || caller.name,
          }
        : cm;
      db.members.unshift(safeNew);
      changed = true;
      mergedCounts.members += 1;
    }
  }

  // Keep custom/recently-created members (sno > 277) sorted newest first at top
  if (mergedCounts.members > 0) {
    const customTop = db.members.filter((m) => m.sno > 277).sort((a, b) => b.sno - a.sno);
    const seedRest = db.members.filter((m) => m.sno <= 277);
    db.members = [...customTop, ...seedRest];
  }

  // Recompute member numbering sequence so new IDs never collide
  let maxSeq = db.exceptions.highestSequenceNum || 322;
  for (const m of db.members) {
    const match = (m.memberNo || '').match(/APG\/(\d+)/i);
    if (match) {
      maxSeq = Math.max(maxSeq, Number(match[1]));
    }
  }
  if (maxSeq !== db.exceptions.highestSequenceNum) {
    db.exceptions.highestSequenceNum = maxSeq;
    db.exceptions.nextAutoId = `APG/${String(maxSeq + 1).padStart(4, '0')}`;
    changed = true;
  }

  // 2. Merge Assessments
  const ownedIds = isFranchisee
    ? new Set(db.members.filter((m) => isOwnedByFranchisee(m, caller)).map((m) => m.id))
    : null;
  for (const ca of cloudAssessments) {
    if (ownedIds && !ownedIds.has(ca.memberId)) continue;
    const idx = db.assessments.findIndex((a) => a.id === ca.id || a.memberId === ca.memberId);
    if (idx >= 0) {
      const local = db.assessments[idx];
      if (isNewerIso(ca.updatedAt, local.updatedAt) || (!local.dmitReport && ca.dmitReport)) {
        db.assessments[idx] = preserveLocalAssessmentMedia(local, ca);
        changed = true;
        mergedCounts.assessments += 1;
      }
    } else {
      db.assessments.unshift(ca);
      changed = true;
      mergedCounts.assessments += 1;
    }
  }

  // 3. Merge Reports
  if (!isFranchisee) {
    for (const cr of cloudReports) {
      const idx = db.reports.findIndex((r) => r.id === cr.id || r.memberId === cr.memberId);
      if (idx >= 0) {
        const local = db.reports[idx];
        if (isNewerIso(cr.updatedAt, local.updatedAt)) {
          db.reports[idx] = {
            ...local,
            ...cr,
            coverPhotoUrl: cr.coverPhotoUrl || local.coverPhotoUrl,
          };
          changed = true;
          mergedCounts.reports += 1;
        }
      } else {
        db.reports.unshift(cr);
        changed = true;
        mergedCounts.reports += 1;
      }
    }
  }

  // 4. Merge Counselling Sessions & Client Slot Requests
  db.counsellingSessions = db.counsellingSessions || [];
  for (const cs of cloudSessions) {
    if (ownedIds && !ownedIds.has(cs.memberId)) continue;
    const idx = db.counsellingSessions.findIndex((s) => s.id === cs.id);
    if (idx >= 0) {
      if (isNewerIso(cs.updatedAt, db.counsellingSessions[idx].updatedAt)) {
        db.counsellingSessions[idx] = { ...db.counsellingSessions[idx], ...cs };
        changed = true;
        mergedCounts.counsellingSessions += 1;
      }
    } else {
      db.counsellingSessions.unshift(cs);
      changed = true;
      mergedCounts.counsellingSessions += 1;
    }
  }

  db.slotRequests = db.slotRequests || [];
  for (const sr of cloudSlotRequests) {
    if (ownedIds && !ownedIds.has(sr.memberId)) continue;
    const idx = db.slotRequests.findIndex((x) => x.id === sr.id);
    if (idx >= 0) {
      if (isNewerIso(sr.updatedAt, db.slotRequests[idx].updatedAt)) {
        db.slotRequests[idx] = { ...db.slotRequests[idx], ...sr };
        changed = true;
        mergedCounts.slotRequests += 1;
      }
    } else {
      db.slotRequests.unshift(sr);
      changed = true;
      mergedCounts.slotRequests += 1;
    }
  }

  // 5. Merge Activities, Payments, Prospects, Settings (for non-franchisee staff)
  if (!isFranchisee) {
    for (const ca of cloudActivities) {
      const idx = db.activities.findIndex((a) => a.id === ca.id);
      if (idx >= 0) {
        const local = db.activities[idx];
        const cloudDone = ca.status === 'Done' && local.status !== 'Done';
        const cloudDateNewer = Boolean(ca.dueDate && ca.dueDate !== local.dueDate);
        if (cloudDone || cloudDateNewer || ca.remark !== local.remark) {
          db.activities[idx] = { ...local, ...ca };
          changed = true;
          mergedCounts.activities += 1;
        }
      } else {
        db.activities.unshift(ca);
        changed = true;
        mergedCounts.activities += 1;
      }
    }

    if (hasCapability(caller.role, 'payment.write') || caller.role === 'Super Admin' || caller.role === 'Admin') {
      for (const cp of cloudPayments) {
        const idx = db.payments.findIndex((p) => p.id === cp.id);
        if (idx >= 0) {
          const local = db.payments[idx];
          if (cp.paymentStatus !== local.paymentStatus || cp.amitSirPaid !== local.amitSirPaid || cp.amount !== local.amount) {
            db.payments[idx] = { ...local, ...cp };
            changed = true;
            mergedCounts.payments += 1;
          }
        } else {
          db.payments.unshift(cp);
          changed = true;
          mergedCounts.payments += 1;
        }
      }
    }

    for (const cpr of cloudProspects) {
      const idx = db.prospects.findIndex((p) => p.id === cpr.id);
      if (idx >= 0) {
        const local = db.prospects[idx];
        if (cpr.status !== local.status || cpr.nextFollowUp !== local.nextFollowUp || cpr.convertedMemberNo !== local.convertedMemberNo) {
          db.prospects[idx] = { ...local, ...cpr };
          changed = true;
          mergedCounts.prospects += 1;
        }
      } else {
        db.prospects.unshift(cpr);
        changed = true;
        mergedCounts.prospects += 1;
      }
    }

    if (body.settings && hasCapability(caller.role, 'settings.write')) {
      db.settings = { ...db.settings, ...body.settings };
      changed = true;
    }
  }

  if (changed) {
    enforcePreMohitClosedMigration(db);
    saveDb(db);
  }

  // Compute local delta not yet present or newer than cloud so client can push them back to Firestore
  const scoped = buildScopedDatabaseForUser(db, caller);
  const scopedMembers = scoped.members || [];
  const scopedAssessments = scoped.assessments || [];
  const scopedReports = scoped.reports || [];
  const scopedSessions = scoped.counsellingSessions || [];
  const scopedSlotRequests = scoped.slotRequests || [];
  const scopedActivities = scoped.activities || [];
  const scopedPayments = scoped.payments || [];
  const scopedProspects = scoped.prospects || [];

  const toPush = {
    members: scopedMembers
      .filter((m) => {
        const isModifiedOrCustom =
          m.sno > 277 ||
          Boolean(m.dmitReport) ||
          Boolean(m.ekasaReport) ||
          Boolean(m.sharedWithFranchiseAt) ||
          (m.updatedAt || '') > SEED_SNAPSHOT_CUTOFF;
        if (!isModifiedOrCustom) return false;
        const cloud = cloudMemberMap.get(m.id);
        return !cloud || isNewerIso(m.updatedAt, cloud.updatedAt);
      })
      .slice(0, 100),
    assessments: scopedAssessments
      .filter((a) => {
        const isModifiedOrCustom =
          Boolean(a.dmitReport) ||
          !['mem-277', 'mem-265', 'mem-266', 'mem-273'].includes(a.memberId) ||
          (a.updatedAt || '') > SEED_SNAPSHOT_CUTOFF;
        if (!isModifiedOrCustom) return false;
        const cloud = cloudAssessMap.get(a.id);
        return !cloud || isNewerIso(a.updatedAt, cloud.updatedAt);
      })
      .slice(0, 100),
    reports: scopedReports
      .filter((r) => {
        const isModifiedOrCustom =
          !['mem-277', 'mem-265', 'mem-266', 'mem-273'].includes(r.memberId) ||
          (r.updatedAt || '') > SEED_SNAPSHOT_CUTOFF;
        if (!isModifiedOrCustom) return false;
        const cloud = cloudReportMap.get(r.id);
        return !cloud || isNewerIso(r.updatedAt, cloud.updatedAt);
      })
      .slice(0, 100),
    counsellingSessions: scopedSessions
      .filter((s) => {
        const cloud = cloudSessionMap.get(s.id);
        return !cloud || isNewerIso(s.updatedAt, cloud.updatedAt);
      })
      .slice(0, 100),
    slotRequests: scopedSlotRequests
      .filter((sr) => {
        const cloud = cloudSlotRequestMap.get(sr.id);
        return !cloud || isNewerIso(sr.updatedAt, cloud.updatedAt);
      })
      .slice(0, 100),
    activities: scopedActivities
      .filter((a) => !cloudActivityMap.has(a.id) && (Boolean(a.completedDate) || (a.dueDate || '') >= '2026-12-01'))
      .slice(0, 50),
    payments: scopedPayments
      .filter((p) => !cloudPaymentMap.has(p.id) && (p.date || '') >= '2026-12-01')
      .slice(0, 50),
    prospects: scopedProspects
      .filter((p) => !cloudProspectMap.has(p.id) && (p.status === 'Converted' || p.sr > 30))
      .slice(0, 50),
  };

  res.json({
    hydrated: true,
    mergedCounts,
    database: scoped,
    toPush,
  });
});

// Public report verification endpoint (no sensitive biometric/contact exposure)
app.get('/api/verify/:reportNo', (req, res) => {
  const code = decodeURIComponent(req.params.reportNo || '').trim().toUpperCase();
  const report = db.reports.find((r) => r.reportNo.toUpperCase() === code);
  if (!report) {
    res.status(404).json({ valid: false, message: 'Report number not found in EKASA registry.' });
    return;
  }
  const member = db.members.find((m) => m.id === report.memberId);
  res.json({
    valid: true,
    reportNo: report.reportNo,
    memberNo: report.memberNo,
    memberName: member?.dpdpDeleted ? 'Protected Record' : report.memberName,
    templateType: report.templateType,
    status: report.status,
    approvedBy: report.approvedBy || 'EKASA Assessment Panel',
    approvedAt: report.approvedAt || report.updatedAt,
    disclaimer: db.settings.disclaimerText,
    issuer: 'Arch Point Wellness Pvt. Ltd. (EKASA), Jaipur',
  });
});

// Create Member (with duplicate mobile+DOB detection & auto APG/####)
app.post('/api/members', requireAuth, requireCapability('member.create'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const isFranchisee = caller.role === 'Franchisee';
  const parsed = createMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join('; ') });
    return;
  }
  const data = parsed.data;
  const digits10 = mobileDigits10(data.mobile);

  // Duplicate check on mobile + DOB unless forceDuplicate=true
  if (!req.body.forceDuplicate && digits10 && data.dob) {
    const existing = db.members.find(
      (m) => !m.dpdpDeleted && mobileDigits10(m.mobile) === digits10 && m.dob === data.dob
    );
    if (existing) {
      const canShowExisting = !isFranchisee || isOwnedByFranchisee(existing, caller);
      res.status(409).json({
        error: canShowExisting
          ? `Potential duplicate member found: ${existing.name} (${existing.memberNo}) with same mobile and DOB.`
          : 'A client with the same mobile number and Date of Birth is already registered in EKASA.',
        existingMember: canShowExisting ? existing : undefined,
      });
      return;
    }
  }

  const { memberNo } = nextMemberNo();
  const todayIso = toIsoDate(new Date());
  const firstSession = data.firstSessionDate || todayIso;
  const maxSno = db.members.reduce((acc, m) => Math.max(acc, m.sno), 0);
  const resolvedFranchiseCentre = isFranchisee
    ? caller.franchiseCentre || data.franchiseCentre?.trim() || caller.name
    : data.franchiseCentre?.trim() || undefined;

  const member: Member = {
    id: `mem-${Date.now()}`,
    sno: maxSno + 1,
    memberNo,
    inquiryDate: todayIso,
    name: data.name.trim(),
    gender: data.gender,
    modeOfInquiry: isFranchisee ? 'Franchise Partner' : data.modeOfInquiry,
    referredBy: isFranchisee ? resolvedFranchiseCentre : data.referredBy,
    role: data.role,
    vertical: data.vertical,
    serviceTaken: data.serviceTaken,
    paymentAmount: isFranchisee ? 0 : data.paymentAmount,
    paymentDue: isFranchisee ? 0 : data.paymentDue,
    paymentRaw: isFranchisee
      ? ''
      : data.paymentDue > 0
      ? `${data.paymentAmount} paid / ${data.paymentDue} due`
      : String(data.paymentAmount || ''),
    mobile: data.mobile,
    mobileNormalized: normalizeMobileIN(data.mobile),
    email: data.email,
    dob: data.dob || undefined,
    tob: data.tob || undefined,
    pob: data.pob || undefined,
    pobLat: data.pobLat,
    pobLng: data.pobLng,
    pobTz: data.pobTz || 'Asia/Kolkata',
    city: data.city || (data.pob ? data.pob.split(',')[0].trim() : 'Jaipur'),
    centre: resolvedFranchiseCentre || 'Arch Point Wellness',
    firstSessionDate: firstSession,
    modeOfCounselling: data.modeOfCounselling,
    counsellingCount: 0,
    brainTapCount: 0,
    consentSigned: true,
    guardianName: data.guardianName || undefined,
    consentSignedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    notes: data.notes,
    franchiseUserId: isFranchisee ? caller.id : undefined,
    franchiseEmail: isFranchisee ? caller.email : undefined,
    franchiseCentre: resolvedFranchiseCentre,
    createdByUserId: caller.id,
    createdByRole: caller.role,
  };

  db.members.unshift(member);

  if (!isFranchisee && data.paymentAmount > 0) {
    const nextSr = db.payments.reduce((acc, p) => Math.max(acc, p.sr), 0) + 1;
    const refLower = (data.referredBy || '').toLowerCase();
    const amitPending = refLower.includes('amit');
    db.payments.unshift({
      id: `pay-${Date.now()}`,
      sr: nextSr,
      date: todayIso,
      memberNo,
      memberName: member.name,
      serviceTaken: member.serviceTaken || 'EKASA Seed',
      amount: data.paymentAmount,
      modeOfPayment: data.modeOfPayment,
      remark: data.referredBy ? `Ref: ${data.referredBy}` : 'Intake receipt',
      paymentStatus: amitPending ? 'Amit Sir to pay' : 'Paid',
      amitSirPaid: false,
    });
  }

  addAudit(
    caller.name,
    caller.role,
    isFranchisee ? 'FRANCHISE_CREATE_MEMBER' : 'CREATE_MEMBER',
    'Member',
    member.id,
    `Created member ${member.name} (${member.memberNo}) for ${member.serviceTaken}${
      resolvedFranchiseCentre ? ` via ${resolvedFranchiseCentre}` : ''
    }`
  );
  saveDb(db);
  res.status(201).json({ member, exceptions: db.exceptions });
});

app.patch('/api/members/:id', requireAuth, requireCapability('member.edit'), (req: AuthenticatedRequest, res) => {
  const idx = db.members.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const existing = db.members[idx];
  const rawPatch = req.body as Partial<Member> & { actor?: string; actorRole?: UserRole };
  const {
    id: _dropId,
    sno: _dropSno,
    memberNo: _dropNo,
    dpdpDeleted: _dropDpdp,
    actor: _dropActor,
    actorRole: _dropRole,
    ...patch
  } = rawPatch;
  const nowIso = new Date().toISOString();
  const todayIso = toIsoDate(new Date());

  const updated: Member = {
    ...existing,
    ...patch,
    mobileNormalized: patch.mobile ? normalizeMobileIN(patch.mobile) : existing.mobileNormalized,
    updatedAt: nowIso,
  };

  if (patch.isClosed === true) {
    updated.isClosed = true;
    updated.closedAt = existing.closedAt || nowIso;
    updated.closedReason =
      patch.closedReason ||
      existing.closedReason ||
      'Closed client (no enquiry, action, or update needed)';
    const normNo = (updated.memberNo || '').trim().toUpperCase();
    db.activities = db.activities.map((a) => {
      const match =
        a.memberId === updated.id || (normNo && (a.memberNo || '').trim().toUpperCase() === normNo);
      if (match && a.status !== 'Done' && a.status !== 'Skipped') {
        return { ...a, status: 'Done' as const, completedDate: a.completedDate || todayIso };
      }
      return a;
    });
  } else if (patch.isClosed === false) {
    updated.isClosed = false;
    updated.closedAt = undefined;
    updated.closedReason = undefined;
  }

  const tat = computeTatMetrics(updated, db.settings.tatTargetDays, db.settings.tatPromiseDays);
  updated.tatDays = tat.tatDays;

  db.members[idx] = updated;
  addAudit(
    req.authUser!.name,
    req.authUser!.role,
    patch.isClosed === true
      ? 'CLOSE_MEMBER'
      : patch.isClosed === false
      ? 'REOPEN_MEMBER'
      : 'UPDATE_MEMBER',
    'Member',
    updated.id,
    patch.isClosed === true
      ? `Closed client ${updated.name} (${updated.memberNo}) — no pending action`
      : patch.isClosed === false
      ? `Reopened client ${updated.name} (${updated.memberNo})`
      : `Updated profile for ${updated.name} (${updated.memberNo})`
  );
  saveDb(db);
  res.json({ member: updated, activities: db.activities });
});

// DPDP Export
app.get('/api/members/:id/export', requireAuth, requireCapability('member.export'), (req, res) => {
  const member = db.members.find((m) => m.id === req.params.id);
  if (!member) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const assessments = db.assessments.filter((a) => a.memberId === member.id);
  const reports = db.reports.filter((r) => r.memberId === member.id);
  const activities = db.activities.filter((a) => a.memberId === member.id);
  const payments = db.payments.filter((p) => p.memberNo === member.memberNo);

  res.json({
    exportedAt: new Date().toISOString(),
    regulation: 'Digital Personal Data Protection Act (India, 2023)',
    member,
    assessments,
    reports,
    activities,
    payments,
  });
});

// DPDP Delete / Anonymize
app.delete('/api/members/:id', requireAuth, requireCapability('member.erase'), (req: AuthenticatedRequest, res) => {
  const idx = db.members.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const m = db.members[idx];
  db.members[idx] = {
    ...m,
    name: `Redacted Member (${m.memberNo})`,
    mobile: '',
    mobileNormalized: '',
    email: '',
    dob: undefined,
    tob: undefined,
    pob: undefined,
    photoDataUrl: undefined,
    notes: 'Erased under DPDP right to erasure.',
    dpdpDeleted: true,
    updatedAt: new Date().toISOString(),
  };
  // Strip raw biometric images from any assessments
  db.assessments = db.assessments.map((a) => {
    if (a.memberId !== m.id) return a;
    const cleanedFingers = { ...a.fingers };
    (Object.keys(cleanedFingers) as FingerCode[]).forEach((code) => {
      cleanedFingers[code] = {
        ...cleanedFingers[code],
        imageDataUrl: undefined,
        enhancedImageDataUrl: undefined,
      };
    });
    return {
      ...a,
      fingers: cleanedFingers,
      atd: { ...a.atd, leftImageDataUrl: undefined, rightImageDataUrl: undefined },
      handwriting: a.handwriting ? { ...a.handwriting, imageDataUrl: undefined } : undefined,
    };
  });
  addAudit(
    req.authUser?.name || 'Privacy Officer',
    req.authUser?.role || 'Admin',
    'DPDP_ERASURE',
    'Privacy',
    m.id,
    `Anonymized personal & biometric data for ${m.memberNo} under DPDP erasure request`
  );
  saveDb(db);
  res.json({ ok: true, member: db.members[idx] });
});

// Save or Lock Assessment + Run DMIT + Astro + Numerology (or Scan-Only Submission for Franchisee)
app.post('/api/assessments', requireAuth, requireStaff, (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const canWriteDmit = hasCapability(caller.role, 'assessment.write');
  const canSubmitScan = hasCapability(caller.role, 'scan.submit');
  if (!canWriteDmit && !canSubmitScan) {
    res.status(403).json({
      error: `Access denied: ${caller.role} portal does not have permission to submit scans or assessments.`,
    });
    return;
  }

  const {
    memberId,
    memberDetails,
    fingers,
    atd,
    dmitOptions,
    dmitInput,
    dmitReport,
    lock,
    handwriting,
  } = req.body as {
    memberId?: string;
    memberDetails?: {
      name?: string;
      gender?: 'Male' | 'Female';
      dob?: string;
      reportDate?: string;
      fatherName?: string;
      motherName?: string;
      mobile?: string;
      email?: string;
      address?: string;
      counsellor?: string;
      centre?: string;
    };
    fingers: Record<FingerCode, FingerInput>;
    atd: Assessment['atd'];
    dmitOptions?: { cqAqMode?: 'calculation' | 'values_tab' };
    dmitInput?: Assessment['dmitInput'];
    dmitReport?: Assessment['dmitReport'];
    lock?: boolean;
    handwriting?: Assessment['handwriting'];
    actor?: string;
    actorRole?: UserRole;
  };

  const nowIso = new Date().toISOString();
  const todayIso = toIsoDate(new Date());
  const isFranchiseScanOnly = !canWriteDmit;

  let memberIdx = memberId ? db.members.findIndex((m) => m.id === memberId) : -1;
  let createdNewMember = false;

  if (memberId && memberIdx === -1) {
    res.status(404).json({ error: 'Selected client record was not found.' });
    return;
  }

  if (memberIdx >= 0 && isFranchiseScanOnly && !isOwnedByFranchisee(db.members[memberIdx], caller)) {
    res.status(403).json({
      error: 'Access denied: Franchise partner can submit scans only for clients registered by their centre.',
    });
    return;
  }

  if (memberIdx === -1) {
    if (!memberDetails?.name?.trim()) {
      res.status(404).json({ error: 'Member not found and no client name provided.' });
      return;
    }
    const { memberNo } = nextMemberNo();
    const maxSno = db.members.reduce((acc, m) => Math.max(acc, m.sno), 0);
    const resolvedFranchiseCentre = isFranchiseScanOnly
      ? caller.franchiseCentre || memberDetails.centre?.trim() || caller.name
      : memberDetails.centre?.trim() || undefined;
    const newMember: Member = {
      id: `mem-${Date.now()}`,
      sno: maxSno + 1,
      memberNo,
      inquiryDate: todayIso,
      name: memberDetails.name.trim(),
      gender: memberDetails.gender === 'Female' ? 'Female' : 'Male',
      modeOfInquiry: isFranchiseScanOnly ? 'Franchise Partner' : 'Office',
      referredBy: isFranchiseScanOnly ? resolvedFranchiseCentre : undefined,
      role: 'Client',
      vertical: 'APW',
      serviceTaken: isFranchiseScanOnly ? 'EKASA Seed' : 'DMIT Report',
      mobile: memberDetails.mobile?.trim() || '',
      mobileNormalized: normalizeMobileIN(memberDetails.mobile),
      email: memberDetails.email?.trim() || '',
      dob: memberDetails.dob || undefined,
      address: memberDetails.address?.trim() || undefined,
      pob: memberDetails.address?.trim() || undefined,
      city: memberDetails.address?.split(',')[0]?.trim() || 'Jaipur',
      fatherName: memberDetails.fatherName?.trim() || undefined,
      motherName: memberDetails.motherName?.trim() || undefined,
      counsellor: isFranchiseScanOnly ? undefined : memberDetails.counsellor?.trim() || undefined,
      centre: resolvedFranchiseCentre,
      reportDate: isFranchiseScanOnly ? undefined : memberDetails.reportDate || todayIso,
      firstSessionDate: todayIso,
      counsellingCount: 0,
      brainTapCount: 0,
      consentSigned: true,
      consentSignedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      franchiseUserId: isFranchiseScanOnly ? caller.id : undefined,
      franchiseEmail: isFranchiseScanOnly ? caller.email : undefined,
      franchiseCentre: isFranchiseScanOnly ? resolvedFranchiseCentre : undefined,
      createdByUserId: caller.id,
      createdByRole: caller.role,
    };
    db.members.unshift(newMember);
    memberIdx = 0;
    createdNewMember = true;
  }

  let member = db.members[memberIdx];
  if (!createdNewMember && memberDetails) {
    const trimmedAddress = memberDetails.address !== undefined ? memberDetails.address.trim() : undefined;
    member = {
      ...member,
      name: memberDetails.name?.trim() || member.name,
      gender: memberDetails.gender || member.gender,
      dob: memberDetails.dob !== undefined ? memberDetails.dob || undefined : member.dob,
      reportDate:
        !isFranchiseScanOnly && memberDetails.reportDate !== undefined
          ? memberDetails.reportDate || undefined
          : member.reportDate,
      fatherName: memberDetails.fatherName !== undefined ? memberDetails.fatherName.trim() || undefined : member.fatherName,
      motherName: memberDetails.motherName !== undefined ? memberDetails.motherName.trim() || undefined : member.motherName,
      mobile: memberDetails.mobile !== undefined ? memberDetails.mobile.trim() : member.mobile,
      mobileNormalized:
        memberDetails.mobile !== undefined
          ? normalizeMobileIN(memberDetails.mobile)
          : member.mobileNormalized,
      email: memberDetails.email !== undefined ? memberDetails.email.trim() : member.email,
      address: trimmedAddress !== undefined ? trimmedAddress || undefined : member.address,
      pob: trimmedAddress ? trimmedAddress : member.pob,
      city: trimmedAddress ? trimmedAddress.split(',')[0].trim() || member.city : member.city,
      counsellor:
        !isFranchiseScanOnly && memberDetails.counsellor !== undefined
          ? memberDetails.counsellor.trim() || undefined
          : member.counsellor,
      centre:
        !isFranchiseScanOnly && memberDetails.centre !== undefined
          ? memberDetails.centre.trim() || undefined
          : member.centre,
      serviceTaken: !isFranchiseScanOnly && dmitReport ? 'DMIT Report' : member.serviceTaken,
    };
  }

  const existingIdx = db.assessments.findIndex((a) => a.memberId === member.id);
  const existing = existingIdx >= 0 ? db.assessments[existingIdx] : undefined;

  if (isFranchiseScanOnly) {
    if (existing?.locked) {
      res.status(409).json({
        error: 'Biometric scans for this client have already been locked by HQ for DMIT processing.',
      });
      return;
    }
    const sanitizedFingers = {} as Record<FingerCode, FingerInput>;
    (['L1', 'L2', 'L3', 'L4', 'L5', 'R1', 'R2', 'R3', 'R4', 'R5'] as FingerCode[]).forEach((code) => {
      const incoming = fingers?.[code];
      const prevF = existing?.fingers?.[code];
      sanitizedFingers[code] = {
        finger: code,
        pattern: prevF?.pattern || 'L',
        rc: prevF?.rc ?? 0,
        imageDataUrl: incoming?.imageDataUrl ?? prevF?.imageDataUrl,
        enhancedImageDataUrl: incoming?.enhancedImageDataUrl ?? prevF?.enhancedImageDataUrl,
        angles: incoming?.angles ?? prevF?.angles,
        activeAngle: incoming?.activeAngle ?? prevF?.activeAngle ?? 'C',
        quality: incoming?.quality ?? prevF?.quality,
      };
    });

    const savedScanAssessment: Assessment = {
      id: existing?.id || `asm-${member.id}`,
      memberId: member.id,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
      locked: false,
      fingers: sanitizedFingers,
      atd: {
        leftDeg: existing?.atd?.leftDeg ?? 40,
        rightDeg: existing?.atd?.rightDeg ?? 40,
        leftImageDataUrl: atd?.leftImageDataUrl ?? existing?.atd?.leftImageDataUrl,
        rightImageDataUrl: atd?.rightImageDataUrl ?? existing?.atd?.rightImageDataUrl,
      },
      dmitOptions: existing?.dmitOptions || { cqAqMode: db.settings.cqAqMode || 'calculation' },
      handwriting: handwriting?.imageDataUrl
        ? {
            imageDataUrl: handwriting.imageDataUrl,
            pressure: existing?.handwriting?.pressure || 'Medium',
            slant: existing?.handwriting?.slant || 'Vertical',
            baseline: existing?.handwriting?.baseline || 'Level',
            zoneBalance: existing?.handwriting?.zoneBalance || '',
            spacing: existing?.handwriting?.spacing || '',
            counsellorDraft: existing?.handwriting?.counsellorDraft || '',
            confirmed: existing?.handwriting?.confirmed || false,
          }
        : existing?.handwriting,
    };

    if (existingIdx >= 0) {
      db.assessments[existingIdx] = savedScanAssessment;
    } else {
      db.assessments.unshift(savedScanAssessment);
    }

    db.members[memberIdx] = {
      ...member,
      assessmentId: savedScanAssessment.id,
      updatedAt: nowIso,
    };

    addAudit(
      caller.name,
      caller.role,
      'SUBMIT_FRANCHISE_SCANS',
      'Assessment',
      savedScanAssessment.id,
      `Franchise partner ${caller.franchiseCentre || caller.name} submitted raw fingerprint/palm scans for ${member.name} (${member.memberNo})`
    );
    saveDb(db);

    const safeMember: Member = {
      ...db.members[memberIdx],
      paymentRaw: undefined,
      paymentAmount: undefined,
      paymentDue: undefined,
      personalityType: db.members[memberIdx].sharedWithFranchiseAt
        ? db.members[memberIdx].personalityType
        : undefined,
      dmitInput: db.members[memberIdx].sharedWithFranchiseAt ? db.members[memberIdx].dmitInput : undefined,
      dmitReport: db.members[memberIdx].sharedWithFranchiseAt ? db.members[memberIdx].dmitReport : undefined,
      ekasaReport: db.members[memberIdx].sharedWithFranchiseAt ? db.members[memberIdx].ekasaReport : undefined,
    };
    const safeAssessment: Assessment = {
      id: savedScanAssessment.id,
      memberId: savedScanAssessment.memberId,
      createdAt: savedScanAssessment.createdAt,
      updatedAt: savedScanAssessment.updatedAt,
      locked: false,
      fingers: Object.fromEntries(
        Object.entries(savedScanAssessment.fingers).map(([k, f]) => [
          k,
          {
            finger: f.finger,
            pattern: 'L' as PatternCode,
            rc: 0,
            imageDataUrl: f.imageDataUrl,
            enhancedImageDataUrl: f.enhancedImageDataUrl,
            angles: f.angles,
            activeAngle: f.activeAngle,
            quality: f.quality,
          },
        ])
      ) as Record<FingerCode, FingerInput>,
      atd: {
        leftDeg: 0,
        rightDeg: 0,
        leftImageDataUrl: savedScanAssessment.atd.leftImageDataUrl,
        rightImageDataUrl: savedScanAssessment.atd.rightImageDataUrl,
      },
      dmitOptions: savedScanAssessment.dmitOptions,
      handwriting: savedScanAssessment.handwriting?.imageDataUrl
        ? {
            imageDataUrl: savedScanAssessment.handwriting.imageDataUrl,
            pressure: 'Medium',
            slant: 'Vertical',
            baseline: 'Level',
            zoneBalance: '',
            spacing: '',
            counsellorDraft: '',
            confirmed: false,
          }
        : undefined,
    };

    res.json({ scanSubmitted: true, assessment: safeAssessment, member: safeMember, createdNewMember });
    return;
  }

  const cqAqMode = dmitOptions?.cqAqMode || db.settings.cqAqMode || 'calculation';
  const dmitInputFingers = {} as Record<FingerCode, { pattern: PatternCode; rc: number }>;
  (['L1', 'L2', 'L3', 'L4', 'L5', 'R1', 'R2', 'R3', 'R4', 'R5'] as FingerCode[]).forEach((code) => {
    dmitInputFingers[code] = {
      pattern: fingers?.[code]?.pattern || 'L',
      rc: Number(fingers?.[code]?.rc ?? 14),
    };
  });

  const dmitResults = runDmit({
    gender: member.gender || 'Male',
    fingers: dmitInputFingers,
    atdLeftDeg: Number(atd?.leftDeg ?? 40),
    atdRightDeg: Number(atd?.rightDeg ?? 40),
    options: { cqAqMode },
  });

  const astroResults = computeAstrology(
    member.dob,
    member.tob,
    member.pob || member.city,
    member.pobLat ?? 26.9124,
    member.pobLng ?? 75.7873
  );
  const numerologyResults = computeNumerology(member.name, member.dob);

  const assessment: Assessment = {
    id: existing?.id || `asm-${member.id}`,
    memberId: member.id,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    locked: Boolean(lock ?? existing?.locked),
    lockedAt: lock ? nowIso : existing?.lockedAt,
    lockedBy: lock ? req.authUser!.name : existing?.lockedBy,
    fingers,
    atd,
    dmitOptions: { cqAqMode },
    dmitInput: dmitInput ?? existing?.dmitInput,
    dmitReport: dmitReport ?? existing?.dmitReport,
    dmitResults,
    astroResults,
    numerologyResults,
    handwriting: handwriting ?? existing?.handwriting,
  };

  if (existingIdx >= 0) {
    db.assessments[existingIdx] = assessment;
  } else {
    db.assessments.unshift(assessment);
  }

  const enginePersonality =
    dmitReport?.byRow?.[25] && dmitReport?.byRow?.[26]
      ? `${String(dmitReport.byRow[25]).trim()}/${String(dmitReport.byRow[26]).trim()}`
      : dmitResults.disc.label;

  db.members[memberIdx] = {
    ...member,
    assessmentId: assessment.id,
    personalityType: enginePersonality,
    dmitInput: assessment.dmitInput,
    dmitReport: assessment.dmitReport,
    // Clear previously generated narrative EKASA report when assessment/details are recalculated so stale metrics are not shown
    ekasaReport: dmitReport ? undefined : member.ekasaReport,
    updatedAt: nowIso,
  };

  // Auto-ensure or refresh ReportRecord once assessment is locked or DMIT report is computed
  let savedReport: ReportRecord | undefined;
  if (assessment.locked || dmitReport) {
    const existingRepIdx = db.reports.findIndex((r) => r.memberId === member.id);
    const topMiLabels = [...dmitResults.multipleIntelligences]
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 2)
      .map((m) => m.label)
      .join(' and ');
    const autoNotes = `Strengths highlight ${enginePersonality} temperament with primary ${dmitResults.vak.primary} learning modality. Top intelligence areas: ${topMiLabels}.`;
    const autoRemedial = buildDefaultRemedialPlan(dmitResults);
    const targetTemplate = dmitReport
      ? ('DMIT Report' as const)
      : existingRepIdx >= 0
        ? db.reports[existingRepIdx].templateType
        : recommendTemplateForMember(member);

    if (existingRepIdx >= 0) {
      const prevRep = db.reports[existingRepIdx];
      const nextVer = (prevRep.versions[prevRep.versions.length - 1]?.version || 1) + 1;
      savedReport = {
        ...prevRep,
        memberName: member.name,
        templateType: targetTemplate,
        status: 'Draft',
        counsellorNotes: autoNotes,
        remedialPlan: autoRemedial,
        coverPhotoUrl: member.photoDataUrl || prevRep.coverPhotoUrl,
        updatedAt: nowIso,
        versions: [
          ...prevRep.versions,
          {
            version: nextVer,
            createdAt: nowIso,
            author: req.authUser!.name,
            status: 'Draft',
            counsellorNotes: `Refreshed from updated DMIT assessment (${enginePersonality}).`,
          },
        ],
      };
      db.reports[existingRepIdx] = savedReport;
      db.members[memberIdx].reportId = savedReport.id;
    } else {
      const seqPart = member.memberNo.replace(/[^0-9]/g, '') || String(member.sno);
      savedReport = {
        id: `rep-${member.id}`,
        reportNo: `EK-2026-${seqPart.padStart(4, '0')}`,
        memberId: member.id,
        memberNo: member.memberNo,
        memberName: member.name,
        templateType: targetTemplate,
        status: 'Draft',
        counsellorNotes: autoNotes,
        parentNote: 'Encourage rhythmic practice and celebrate genuine curiosity without comparison.',
        remedialPlan: autoRemedial,
        coverPhotoUrl: member.photoDataUrl,
        bannedTermWarnings: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        versions: [
          {
            version: 1,
            createdAt: nowIso,
            author: req.authUser!.name,
            status: 'Draft',
            counsellorNotes: 'Initial auto-draft generated from locked DMIT engine results.',
          },
        ],
      };
      db.reports.unshift(savedReport);
      db.members[memberIdx].reportId = savedReport.id;
    }
  }

  addAudit(
    req.authUser!.name,
    req.authUser!.role,
    assessment.locked ? 'LOCK_ASSESSMENT' : 'SAVE_ASSESSMENT',
    'Assessment',
    assessment.id,
    `${assessment.locked ? 'Locked & computed' : 'Saved'} assessment for ${member.name} (${member.memberNo})`
  );
  saveDb(db);
  res.json({ assessment, member: db.members[memberIdx], report: savedReport, createdNewMember });
});

// Create or Update Report
app.post('/api/reports', requireAuth, requireCapability('report.draft'), (req: AuthenticatedRequest, res) => {
  const {
    memberId,
    templateType,
    counsellorNotes,
    parentNote,
    remedialPlan,
    coverPhotoUrl,
    status,
    sentVia,
  } = req.body as Partial<ReportRecord> & {
    memberId: string;
    actor?: string;
    actorRole?: UserRole;
  };
  const caller = req.authUser!;
  if ((status === 'Approved' || status === 'Sent') && !hasCapability(caller.role, 'report.approve')) {
    res.status(403).json({ error: `${caller.role} portal cannot approve or dispatch final reports.` });
    return;
  }
  const actor = caller.name;
  const actorRole = caller.role;

  const memberIdx = db.members.findIndex((m) => m.id === memberId);
  if (memberIdx === -1) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const member = db.members[memberIdx];
  const existingIdx = db.reports.findIndex((r) => r.memberId === memberId);
  const nowIso = new Date().toISOString();
  const todayIso = toIsoDate(new Date());

  const combinedText = `${counsellorNotes || ''} ${parentNote || ''} ${(remedialPlan || []).join(' ')}`;
  const warnings = lintReportBannedTerms(combinedText, db.settings.bannedTerms || DEFAULT_BANNED_TERMS);

  if (existingIdx >= 0) {
    const prev = db.reports[existingIdx];
    const nextStatus = status || prev.status;
    const nextVerNum = (prev.versions[prev.versions.length - 1]?.version || 1) + 1;
    const updated: ReportRecord = {
      ...prev,
      templateType: templateType || prev.templateType,
      counsellorNotes: counsellorNotes ?? prev.counsellorNotes,
      parentNote: parentNote ?? prev.parentNote,
      remedialPlan: remedialPlan ?? prev.remedialPlan,
      coverPhotoUrl: coverPhotoUrl ?? prev.coverPhotoUrl,
      status: nextStatus,
      bannedTermWarnings: warnings,
      updatedAt: nowIso,
      approvedAt: nextStatus === 'Approved' ? nowIso : prev.approvedAt,
      approvedBy: nextStatus === 'Approved' ? actor || 'Counsellor' : prev.approvedBy,
      sentAt: nextStatus === 'Sent' ? nowIso : prev.sentAt,
      sentVia: sentVia || prev.sentVia,
      versions: [
        ...prev.versions,
        {
          version: nextVerNum,
          createdAt: nowIso,
          author: actor || 'Counsellor',
          status: nextStatus,
          counsellorNotes: counsellorNotes ?? prev.counsellorNotes,
          approvedBy: nextStatus === 'Approved' ? actor || 'Counsellor' : undefined,
        },
      ],
    };
    db.reports[existingIdx] = updated;

    if (nextStatus === 'Sent') {
      const reportDate = member.reportGivenDate || todayIso;
      db.members[memberIdx].reportGivenDate = reportDate;
      const tat = computeTatMetrics(
        db.members[memberIdx],
        db.settings.tatTargetDays,
        db.settings.tatPromiseDays
      );
      db.members[memberIdx].tatDays = tat.tatDays;
      ensureFollowUpsForReportSent(db.members[memberIdx], reportDate);
    }

    if (
      (req.body as { shareWithFranchise?: boolean })?.shareWithFranchise === true &&
      hasCapability(caller.role, 'report.share_franchise') &&
      (nextStatus === 'Approved' || nextStatus === 'Sent')
    ) {
      db.members[memberIdx].sharedWithFranchiseAt = nowIso;
      db.members[memberIdx].sharedWithFranchiseBy = caller.name;
    }

    addAudit(
      actor || 'Counsellor',
      actorRole || 'Counsellor',
      `REPORT_${nextStatus.toUpperCase()}`,
      'Report',
      updated.id,
      `Report ${updated.reportNo} for ${member.name} updated to ${nextStatus}`
    );
    saveDb(db);
    res.json({ report: updated, member: db.members[memberIdx], activities: db.activities });
    return;
  }

  const seqPart = member.memberNo.replace(/[^0-9]/g, '') || String(member.sno);
  const created: ReportRecord = {
    id: `rep-${member.id}`,
    reportNo: `EK-2026-${seqPart.padStart(4, '0')}`,
    memberId: member.id,
    memberNo: member.memberNo,
    memberName: member.name,
    templateType: templateType || recommendTemplateForMember(member),
    status: status || 'Draft',
    counsellorNotes: counsellorNotes || '',
    parentNote: parentNote || '',
    remedialPlan: remedialPlan || buildDefaultRemedialPlan(),
    coverPhotoUrl,
    bannedTermWarnings: warnings,
    createdAt: nowIso,
    updatedAt: nowIso,
    versions: [
      {
        version: 1,
        createdAt: nowIso,
        author: actor || 'Counsellor',
        status: status || 'Draft',
        counsellorNotes: counsellorNotes || '',
      },
    ],
  };
  db.reports.unshift(created);
  db.members[memberIdx].reportId = created.id;
  addAudit(
    actor || 'Counsellor',
    actorRole || 'Counsellor',
    'CREATE_REPORT',
    'Report',
    created.id,
    `Created report ${created.reportNo} for ${member.name}`
  );
  saveDb(db);
  res.status(201).json({ report: created, member: db.members[memberIdx] });
});

// Share or unshare finalized report with the originating Franchise Partner
app.post(
  '/api/members/:id/share-franchise',
  requireAuth,
  requireCapability('report.share_franchise'),
  (req: AuthenticatedRequest, res) => {
    const caller = req.authUser!;
    const idx = db.members.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const member = db.members[idx];
    const shouldShare = (req.body as { share?: boolean })?.share !== false;
    const nowIso = new Date().toISOString();

    if (shouldShare) {
      const hasAnyReport = Boolean(
        member.dmitReport ||
          member.ekasaReport ||
          db.reports.some((r) => r.memberId === member.id) ||
          db.assessments.some((a) => a.memberId === member.id && Boolean(a.dmitReport))
      );
      if (!hasAnyReport) {
        res.status(400).json({
          error: 'Compute DMIT or generate the EKASA report at HQ before sharing with the Franchise partner.',
        });
        return;
      }
      db.members[idx] = {
        ...member,
        sharedWithFranchiseAt: nowIso,
        sharedWithFranchiseBy: caller.name,
        updatedAt: nowIso,
      };
      addAudit(
        caller.name,
        caller.role,
        'SHARE_FRANCHISE_REPORT',
        'Report',
        member.id,
        `Shared completed report for ${member.name} (${member.memberNo}) with Franchise (${
          member.franchiseCentre || 'Partner Centre'
        })`
      );
    } else {
      db.members[idx] = {
        ...member,
        sharedWithFranchiseAt: undefined,
        sharedWithFranchiseBy: undefined,
        updatedAt: nowIso,
      };
      addAudit(
        caller.name,
        caller.role,
        'UNSHARE_FRANCHISE_REPORT',
        'Report',
        member.id,
        `Revoked Franchise report visibility for ${member.name} (${member.memberNo})`
      );
    }

    saveDb(db);
    res.json({ member: db.members[idx] });
  }
);

// Activities & Follow-ups
app.post('/api/activities', requireAuth, requireCapability('activity.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const item: ActivityItem = {
    id: `act-${Date.now()}`,
    ...req.body,
  };
  db.activities.unshift(item);
  addAudit(
    caller.name,
    caller.role,
    'CREATE_ACTIVITY',
    'Member',
    item.memberId || item.id,
    `Scheduled ${item.type} for ${item.memberName}`
  );
  saveDb(db);
  res.status(201).json({ activity: item });
});

app.patch('/api/activities/:id', requireAuth, requireCapability('activity.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const idx = db.activities.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Activity not found' });
    return;
  }
  const updated: ActivityItem = {
    ...db.activities[idx],
    ...req.body,
  };
  db.activities[idx] = updated;
  addAudit(
    caller.name,
    caller.role,
    'UPDATE_ACTIVITY',
    'Member',
    updated.memberId || updated.id,
    `${updated.type} marked ${updated.status} for ${updated.memberName}`
  );
  saveDb(db);
  res.json({ activity: updated });
});

// Integrated Google Meet Online Counselling Sessions
app.get('/api/counselling-sessions', requireAuth, requireCapability('counselling.read'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const sessions = db.counsellingSessions || [];
  if (caller.role === 'Franchisee') {
    const ownedIds = new Set(db.members.filter((m) => isOwnedByFranchisee(m, caller)).map((m) => m.id));
    res.json({ counsellingSessions: sessions.filter((s) => ownedIds.has(s.memberId)) });
    return;
  }
  res.json({ counsellingSessions: sessions });
});

const createCounsellingSessionSchema = z.object({
  memberId: z.string().min(1),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.number().int().min(15).max(180).default(45),
  counsellorName: z.string().min(1).max(120),
  counsellorEmail: z.string().optional(),
  meetUrl: z.string().url(),
  meetingCode: z.string().optional(),
  meetSpaceName: z.string().optional(),
  calendarEventId: z.string().optional(),
  calendarHtmlLink: z.string().optional(),
  sessionNumber: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  notes: z.string().max(4000).optional(),
  status: z.enum(['Scheduled', 'In Progress', 'Completed', 'Cancelled']).optional(),
});

app.post('/api/counselling-sessions', requireAuth, requireCapability('counselling.schedule'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const parsed = createCounsellingSessionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join('; ') });
    return;
  }
  const data = parsed.data;
  const memberIdx = db.members.findIndex((m) => m.id === data.memberId);
  if (memberIdx === -1) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }
  const member = db.members[memberIdx];
  const nowIso = new Date().toISOString();
  const nextSessionNum =
    data.sessionNumber || (Math.min(3, Math.max(1, (member.counsellingCount || 0) + 1)) as 1 | 2 | 3);

  const session: CounsellingSession = {
    id: `csess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: member.id,
    memberNo: member.memberNo,
    memberName: member.name,
    clientEmail: member.email,
    clientMobile: member.mobileNormalized || member.mobile,
    franchiseCentre: member.franchiseCentre,
    franchiseEmail: member.franchiseEmail,
    counsellorName: data.counsellorName.trim(),
    counsellorEmail: data.counsellorEmail?.trim() || caller.email,
    scheduledDate: data.scheduledDate,
    scheduledTime: data.scheduledTime,
    durationMinutes: data.durationMinutes,
    status: data.status || 'Scheduled',
    sessionNumber: nextSessionNum,
    meetUrl: data.meetUrl.trim(),
    meetingCode: data.meetingCode?.trim() || undefined,
    meetSpaceName: data.meetSpaceName?.trim() || undefined,
    calendarEventId: data.calendarEventId?.trim() || undefined,
    calendarHtmlLink: data.calendarHtmlLink?.trim() || undefined,
    notes: data.notes?.trim() || undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: caller.name,
  };

  db.counsellingSessions = [session, ...(db.counsellingSessions || [])];
  db.members[memberIdx] = {
    ...member,
    modeOfCounselling: 'Online',
    updatedAt: nowIso,
  };

  const actType = `Counselling ${nextSessionNum}` as ActivityItem['type'];
  db.activities.unshift({
    id: `act-${session.id}`,
    memberId: member.id,
    memberNo: member.memberNo,
    memberName: member.name,
    mobile: member.mobileNormalized || member.mobile,
    type: actType,
    status: 'Pending',
    dueDate: data.scheduledDate,
    mode: 'Online',
    assignedTo: data.counsellorName.trim(),
    remark: `Google Meet (${data.scheduledTime}) · ${session.meetUrl}`,
    calendarEventId: data.calendarEventId,
  });

  addAudit(
    caller.name,
    caller.role,
    'SCHEDULE_GOOGLE_MEET',
    'Member',
    member.id,
    `Scheduled Google Meet Counselling #${nextSessionNum} for ${member.name} (${data.scheduledDate} ${data.scheduledTime})`
  );
  saveDb(db);
  res.status(201).json({ session, member: db.members[memberIdx], activities: db.activities });
});

app.patch('/api/counselling-sessions/:id', requireAuth, requireCapability('counselling.schedule'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const sessions = db.counsellingSessions || [];
  const idx = sessions.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Counselling session not found.' });
    return;
  }
  const existing = sessions[idx];
  const {
    status,
    notes,
    scheduledDate,
    scheduledTime,
    durationMinutes,
    counsellorName,
    incrementMilestone,
  } = req.body as {
    status?: CounsellingSession['status'];
    notes?: string;
    scheduledDate?: string;
    scheduledTime?: string;
    durationMinutes?: number;
    counsellorName?: string;
    incrementMilestone?: boolean;
  };

  const nowIso = new Date().toISOString();
  const nextStatus = status || existing.status;
  const justCompleted = nextStatus === 'Completed' && !existing.completedAt;

  const updated: CounsellingSession = {
    ...existing,
    status: nextStatus,
    notes: notes !== undefined ? notes : existing.notes,
    scheduledDate: scheduledDate || existing.scheduledDate,
    scheduledTime: scheduledTime || existing.scheduledTime,
    durationMinutes: durationMinutes ?? existing.durationMinutes,
    counsellorName: counsellorName?.trim() || existing.counsellorName,
    completedAt: justCompleted ? nowIso : existing.completedAt,
    updatedAt: nowIso,
  };
  sessions[idx] = updated;
  db.counsellingSessions = sessions;

  const mIdx = db.members.findIndex((m) => m.id === existing.memberId);
  if (mIdx >= 0 && justCompleted && incrementMilestone !== false) {
    const m = db.members[mIdx];
    const nextCount = Math.min(3, (m.counsellingCount || 0) + 1);
    const doneDate = toIsoDate(new Date());
    const datePatch: Partial<Member> = {
      counsellingCount: nextCount,
      updatedAt: nowIso,
    };
    if (nextCount === 1) {
      datePatch.counselling1Date = doneDate;
      datePatch.counselling1Status = 'Done (Google Meet)';
      if (updated.notes) datePatch.counselling1Remark = updated.notes;
    } else if (nextCount === 2) {
      datePatch.counselling2Date = doneDate;
      datePatch.counselling2Status = 'Done (Google Meet)';
    } else {
      datePatch.counselling3Date = doneDate;
      datePatch.counselling3Status = 'Done (Google Meet)';
    }
    db.members[mIdx] = { ...m, ...datePatch };

    db.activities = db.activities.map((a) =>
      a.id === `act-${existing.id}`
        ? { ...a, status: 'Done', completedDate: doneDate, remark: updated.notes || a.remark }
        : a
    );
  }

  addAudit(
    caller.name,
    caller.role,
    'UPDATE_GOOGLE_MEET',
    'Member',
    existing.memberId,
    `Google Meet session for ${existing.memberName} marked ${updated.status}`
  );
  saveDb(db);
  res.json({
    session: updated,
    member: mIdx >= 0 ? db.members[mIdx] : undefined,
    activities: db.activities,
  });
});

// Client Portal Slot Booking Requests (disabled — Team & Franchise access only)
app.post('/api/client/slot-requests', requireAuth, (_req: AuthenticatedRequest, res) => {
  res.status(403).json({ error: 'Client portal access is currently disabled.' });
});

app.get('/api/slot-requests', requireAuth, requireCapability('counselling.read'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const all = db.slotRequests || [];
  if (caller.role === 'Franchisee') {
    const ownedIds = new Set(db.members.filter((m) => isOwnedByFranchisee(m, caller)).map((m) => m.id));
    res.json({ slotRequests: all.filter((r) => ownedIds.has(r.memberId)) });
    return;
  }
  res.json({ slotRequests: all });
});

app.patch('/api/slot-requests/:id', requireAuth, requireCapability('counselling.schedule'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  db.slotRequests = db.slotRequests || [];
  const idx = db.slotRequests.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Slot booking request not found.' });
    return;
  }

  const existing = db.slotRequests[idx];
  const { status, staffNote, linkedSessionId, linkedMeetUrl } = (req.body || {}) as {
    status?: SlotBookingRequest['status'];
    staffNote?: string;
    linkedSessionId?: string;
    linkedMeetUrl?: string;
  };

  const nextStatus: SlotBookingRequest['status'] =
    status === 'Confirmed' || status === 'Declined' || status === 'Pending'
      ? status
      : existing.status;

  const nowIso = new Date().toISOString();
  const updated: SlotBookingRequest = {
    ...existing,
    status: nextStatus,
    staffNote: staffNote !== undefined ? String(staffNote).trim().slice(0, 400) || undefined : existing.staffNote,
    linkedSessionId: linkedSessionId || existing.linkedSessionId,
    linkedMeetUrl: linkedMeetUrl || existing.linkedMeetUrl,
    reviewedBy: caller.name,
    reviewedAt: nowIso,
    updatedAt: nowIso,
  };
  db.slotRequests[idx] = updated;

  // Keep matching activity in sync
  db.activities = db.activities.map((a) => {
    if (a.id !== `act-${existing.id}`) return a;
    if (nextStatus === 'Confirmed') {
      return {
        ...a,
        remark: `Confirmed (${updated.preferredTime} IST · ${updated.mode})${updated.staffNote ? ` — ${updated.staffNote}` : ''}`,
      };
    }
    if (nextStatus === 'Declined') {
      return {
        ...a,
        status: 'Skipped',
        remark: `Declined by ${caller.name}${updated.staffNote ? ` — ${updated.staffNote}` : ''}`,
      };
    }
    return a;
  });

  addAudit(
    caller.name,
    caller.role,
    'UPDATE_SLOT_REQUEST',
    'Member',
    existing.memberId,
    `Marked ${existing.serviceType} slot request for ${existing.memberName} as ${nextStatus}`
  );
  saveDb(db);

  res.json({ request: updated, activities: db.activities });
});

// Payments
app.post('/api/payments', requireAuth, requireCapability('payment.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const nextSr = db.payments.reduce((acc, p) => Math.max(acc, p.sr), 0) + 1;
  const payment: PaymentRecord = {
    id: `pay-${Date.now()}`,
    sr: nextSr,
    date: req.body.date || toIsoDate(new Date()),
    memberNo: req.body.memberNo || 'Pending ID',
    memberName: req.body.memberName,
    serviceTaken: req.body.serviceTaken || 'EKASA Seed',
    amount: Number(req.body.amount || 0),
    modeOfPayment: req.body.modeOfPayment || 'Cash',
    remark: req.body.remark || '',
    paymentStatus: req.body.paymentStatus || 'Paid',
    amitSirPaid: Boolean(req.body.amitSirPaid),
  };
  db.payments.unshift(payment);
  addAudit(
    caller.name,
    caller.role,
    'CREATE_PAYMENT',
    'Payment',
    payment.id,
    `Recorded ₹${payment.amount} (${payment.modeOfPayment}) for ${payment.memberName}`
  );
  saveDb(db);
  res.status(201).json({ payment });
});

app.patch('/api/payments/:id', requireAuth, requireCapability('payment.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const idx = db.payments.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Payment not found' });
    return;
  }
  const existing = db.payments[idx];
  const nextAmitPaid =
    typeof req.body.amitSirPaid === 'boolean' ? req.body.amitSirPaid : existing.amitSirPaid;
  const updated: PaymentRecord = {
    ...existing,
    ...req.body,
    amitSirPaid: nextAmitPaid,
    paymentStatus:
      req.body.paymentStatus ||
      (existing.paymentStatus === 'Paid'
        ? 'Paid'
        : nextAmitPaid
        ? 'Received from Amit Sir'
        : 'Amit Sir to pay'),
  };
  db.payments[idx] = updated;
  addAudit(
    caller.name,
    caller.role,
    'UPDATE_PAYMENT',
    'Payment',
    updated.id,
    `Updated payment for ${updated.memberName} (${updated.paymentStatus})`
  );
  saveDb(db);
  res.json({ payment: updated });
});

// Prospects + Convert to Member
app.post('/api/prospects', requireAuth, requireCapability('prospect.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const nextSr = db.prospects.reduce((acc, p) => Math.max(acc, p.sr), 0) + 1;
  const prospect: ProspectRecord = {
    id: `pros-${Date.now()}`,
    sr: nextSr,
    name: req.body.name,
    mobile: req.body.mobile || '',
    mobileNormalized: normalizeMobileIN(req.body.mobile),
    organisation: req.body.organisation || '',
    location: req.body.location || 'Jaipur, Rajasthan',
    lat: req.body.lat ?? 26.9124,
    lng: req.body.lng ?? 75.7873,
    interestedIn: req.body.interestedIn || 'EKASA',
    type: req.body.type || 'Prospect',
    notes: req.body.notes || '',
    nextFollowUp: req.body.nextFollowUp || '',
    status: 'Active',
  };
  db.prospects.unshift(prospect);
  addAudit(
    caller.name,
    caller.role,
    'CREATE_PROSPECT',
    'Prospect',
    prospect.id,
    `Added prospect ${prospect.name}`
  );
  saveDb(db);
  res.status(201).json({ prospect });
});

app.patch('/api/prospects/:id', requireAuth, requireCapability('prospect.write'), (req, res) => {
  const idx = db.prospects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Prospect not found' });
    return;
  }
  db.prospects[idx] = { ...db.prospects[idx], ...req.body };
  saveDb(db);
  res.json({ prospect: db.prospects[idx] });
});

app.post('/api/prospects/:id/convert', requireAuth, requireCapability('prospect.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const idx = db.prospects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Prospect not found' });
    return;
  }
  const pros = db.prospects[idx];
  const { memberNo } = nextMemberNo();
  const todayIso = toIsoDate(new Date());
  const maxSno = db.members.reduce((acc, m) => Math.max(acc, m.sno), 0);

  const member: Member = {
    id: `mem-${Date.now()}`,
    sno: maxSno + 1,
    memberNo,
    inquiryDate: todayIso,
    name: pros.name,
    gender: req.body.gender || 'Male',
    modeOfInquiry: pros.type === 'School' ? 'School Visit' : 'Enquiry',
    referredBy: req.body.referredBy || 'Direct',
    role: pros.type === 'School' ? 'Student' : 'Client',
    vertical: 'APW',
    serviceTaken: req.body.serviceTaken || pros.interestedIn || 'EKASA Seed',
    mobile: pros.mobile,
    mobileNormalized: pros.mobileNormalized || normalizeMobileIN(pros.mobile),
    city: pros.location?.split(',')[0] || 'Jaipur',
    pob: pros.location || 'Jaipur, Rajasthan',
    pobLat: pros.lat ?? 26.9124,
    pobLng: pros.lng ?? 75.7873,
    pobTz: 'Asia/Kolkata',
    firstSessionDate: todayIso,
    counsellingCount: 0,
    brainTapCount: 0,
    consentSigned: true,
    consentSignedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    notes: pros.notes,
  };

  db.members.unshift(member);
  db.prospects[idx] = {
    ...pros,
    status: 'Converted',
    convertedMemberNo: memberNo,
  };

  addAudit(
    caller.name,
    caller.role,
    'CONVERT_PROSPECT',
    'Prospect',
    pros.id,
    `Converted prospect ${pros.name} to member ${memberNo}`
  );
  saveDb(db);
  res.json({ member, prospect: db.prospects[idx], exceptions: db.exceptions });
});

// Weekly Thursday Overview
app.post('/api/weekly-overview', requireAuth, requireCapability('weekly.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const row = req.body as WeeklyOverviewRow;
  const idx = db.weeklyOverview.findIndex((w) => w.thursdayDate === row.thursdayDate);
  if (idx >= 0) {
    db.weeklyOverview[idx] = { ...db.weeklyOverview[idx], ...row };
  } else {
    db.weeklyOverview.unshift({ ...row, id: `wk-${row.thursdayDate}` });
  }
  addAudit(caller.name, caller.role, 'UPDATE_THURSDAY', 'Settings', row.thursdayDate, `Updated Thursday overview for ${row.thursdayDate}`);
  saveDb(db);
  res.json({ weeklyOverview: db.weeklyOverview });
});

// Settings & Workspace audit logging
app.patch('/api/settings', requireAuth, requireCapability('settings.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  const { actor: _a, actorRole: _r, ...settingsPatch } = req.body || {};
  db.settings = { ...db.settings, ...settingsPatch };
  addAudit(
    caller.name,
    caller.role,
    'UPDATE_SETTINGS',
    'Settings',
    'settings',
    'Updated platform settings'
  );
  saveDb(db);
  res.json({ settings: db.settings });
});

app.get('/api/settings/sample-ekasa-report', requireAuth, requireStaff, (_req, res) => {
  const filePath = fs.existsSync(SAMPLE_EKASA_CUSTOM_PATH)
    ? SAMPLE_EKASA_CUSTOM_PATH
    : fs.existsSync(SAMPLE_EKASA_DEFAULT_PATH)
      ? SAMPLE_EKASA_DEFAULT_PATH
      : null;

  if (!filePath) {
    res.status(404).json({ error: 'No sample EKASA report PDF is currently stored.' });
    return;
  }

  const downloadName = (db.settings.sampleEkasaReportName || 'ekasa_sample_report.pdf').replace(
    /[^a-zA-Z0-9._-]/g,
    '_'
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
  fs.createReadStream(filePath).pipe(res);
});

app.post('/api/settings/sample-ekasa-report', requireAuth, requireCapability('settings.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  try {
    const { filename, dataBase64 } = req.body as {
      filename?: string;
      dataBase64?: string;
    };

    if (!dataBase64 || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'PDF file payload is required.' });
      return;
    }

    const cleanedBase64 = dataBase64.replace(/^data:application\/pdf;base64,/i, '').replace(/^data:[^;]+;base64,/i, '');
    const buffer = Buffer.from(cleanedBase64, 'base64');

    if (buffer.length < 100 || buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
      res.status(400).json({ error: 'Uploaded file must be a valid PDF document.' });
      return;
    }
    if (buffer.length > 35 * 1024 * 1024) {
      res.status(400).json({ error: 'Sample EKASA PDF must be 35 MB or smaller.' });
      return;
    }

    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPdf = `${SAMPLE_EKASA_CUSTOM_PATH}.tmp`;
    fs.writeFileSync(tmpPdf, buffer);
    fs.renameSync(tmpPdf, SAMPLE_EKASA_CUSTOM_PATH);

    const safeBase = path.basename(String(filename || 'sample-ekasa-report.pdf')).replace(/[^a-zA-Z0-9._ -]/g, '_');
    const safeName = safeBase.toLowerCase().endsWith('.pdf') ? safeBase : `${safeBase}.pdf`;

    db.settings = {
      ...db.settings,
      sampleEkasaReportName: safeName,
      sampleEkasaReportSize: buffer.length,
      sampleEkasaReportUploadedAt: new Date().toISOString(),
    };

    addAudit(
      caller.name,
      caller.role,
      'UPLOAD_SAMPLE_EKASA_PDF',
      'Settings',
      'sample-ekasa-report',
      `Stored Sample EKASA report PDF (${safeName}, ${Math.round(buffer.length / 1024)} KB)`
    );
    saveDb(db);
    res.json({ settings: db.settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save Sample EKASA PDF';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/settings/sample-ekasa-report', requireAuth, requireCapability('settings.write'), (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  try {
    if (fs.existsSync(SAMPLE_EKASA_CUSTOM_PATH)) {
      fs.unlinkSync(SAMPLE_EKASA_CUSTOM_PATH);
    }
    db.settings = {
      ...db.settings,
      sampleEkasaReportName: undefined,
      sampleEkasaReportSize: undefined,
      sampleEkasaReportUploadedAt: undefined,
    };
    addAudit(caller.name, caller.role, 'CLEAR_SAMPLE_EKASA_PDF', 'Settings', 'sample-ekasa-report', 'Cleared uploaded custom Sample EKASA PDF');
    saveDb(db);
    res.json({ settings: db.settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to remove Sample EKASA PDF';
    res.status(500).json({ error: message });
  }
});

app.post('/api/audit', requireAuth, requireStaff, (req: AuthenticatedRequest, res) => {
  const caller = req.authUser!;
  addAudit(
    caller.name,
    caller.role,
    req.body.action || 'WORKSPACE_ACTION',
    req.body.targetType || 'Workspace',
    req.body.targetId || 'google',
    req.body.summary || 'Google Workspace action completed'
  );
  saveDb(db);
  res.json({ ok: true, auditLog: hasCapability(caller.role, 'audit.read') ? db.auditLog : [] });
});

// Server-side Gemini AI: Fingerprint pattern + core/delta/RC analysis (Arch Point Wellness 20-code biometric rules)
app.post('/api/ai/fingerprint-analyze', requireAuth, requireCapability('assessment.write'), async (req, res) => {
  try {
    const { imageBase64, mimeType, fingerCode, ruleHint, angles } = req.body as {
      imageBase64: string;
      mimeType?: string;
      fingerCode: FingerCode;
      ruleHint?: string;
      angles?: Array<{ angle: 'C' | 'L' | 'R'; imageBase64: string; mimeType?: string }>;
    };
    if (!imageBase64) {
      res.status(400).json({ error: 'Fingerprint image is required.' });
      return;
    }

    const ai = getGeminiClient();
    const mimeMatch = imageBase64.match(/^data:(image\/[^;]+);base64,/i);
    const resolvedMime = mimeMatch?.[1] || mimeType || 'image/png';
    const cleanedBase64 = imageBase64.replace(/^data:image\/[^;]+;base64,/i, '');

    const isLeftHand = fingerCode.startsWith('L');
    const handOrientationRule = isLeftHand
      ? `THIS IS LEFT HAND (${fingerCode}):
   - Pinky/Ulnar edge is on the LEFT side of the image; Thumb/Radial edge is on the RIGHT side of the image.
   - Loop opening/exiting toward the LEFT side of the image = ULNAR (L, L1, X3, W8, W9).
   - Loop opening/exiting toward the RIGHT side of the image = RADIAL (R, R1, X4, W10, W11).`
      : `THIS IS RIGHT HAND (${fingerCode}):
   - Thumb/Radial edge is on the LEFT side of the image; Pinky/Ulnar edge is on the RIGHT side of the image.
   - Loop opening/exiting toward the RIGHT side of the image = ULNAR (L, L1, X3, W8, W9).
   - Loop opening/exiting toward the LEFT side of the image = RADIAL (R, R1, X4, W10, W11).`;

    const parts: Array<
      | { inlineData: { mimeType: string; data: string } }
      | { text: string }
    > = [
      { text: `Primary active scan for finger ${fingerCode} (use this coordinate space 0..100% for coreXY and deltaXY):` },
      {
        inlineData: {
          mimeType: resolvedMime,
          data: cleanedBase64,
        },
      },
    ];

    if (Array.isArray(angles) && angles.length > 0) {
      for (const ang of angles.slice(0, 3)) {
        if (!ang?.imageBase64 || ang.imageBase64 === imageBase64) continue;
        const aMime = ang.imageBase64.match(/^data:(image\/[^;]+);base64,/i)?.[1] || ang.mimeType || 'image/png';
        const aClean = ang.imageBase64.replace(/^data:image\/[^;]+;base64,/i, '');
        const angTitle = ang.angle === 'C' ? 'Center roll' : ang.angle === 'L' ? 'Left roll (check left delta/side)' : 'Right roll (check right delta/side)';
        parts.push({ text: `Additional rolled angle for same finger ${fingerCode} — ${angTitle}:` });
        parts.push({ inlineData: { mimeType: aMime, data: aClean } });
      }
    }

    parts.push({
      text: `Perform a high-precision biometric classification for finger ${fingerCode} into the official 20-code EKASA/DMIT set: W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, L, R, L1, R1, X1, X2, X3, X4, W.

${handOrientationRule}

${ruleHint ? `Counsellor observation hint: ${ruleHint}\n` : ''}
STRICT STEP-BY-STEP CLASSIFICATION TREE (follow in order):
STEP 1 — COUNT TRIRADIUS DELTAS (check across primary & any additional rolled angles):
  - A Delta is a triangular Y-shaped junction where 3 ridge systems diverge. Look carefully near lower-left and lower-right margins.
  - 0 DELTAS -> ARCH FAMILY:
    * X1 (Plain/Simple Arch): Smooth flat/gentle water-wave curvature from side to side. No sharp central spike, no closed loop. suggestedRc = 0.
    * X2 (Tented Arch): Sharp elevated central tent spike / vertical upthrust pushing ridges upward like a tent pole, no closed loop. suggestedRc = 0.
  - 1 DELTA -> LOOP OR TENTED-LOOP-ARCH FAMILY:
    * First locate Center (coreXY) and the single Delta (deltaXY), then count exact ridge lines crossing between them.
    * CRITICAL RC < 5 RULE: If there is a loop flow with 1 delta BUT Ridge Count between Center and Delta is STRICTLY LESS THAN 5 (1–4 ridges), classify as:
      - X3 (Tented Arch with Ulnar Loop) if opening toward Ulnar side.
      - X4 (Tented Arch with Radial Loop) if opening toward Radial side.
    * If Ridge Count >= 5:
      - Check curvature shape: If the loop head/ridges form a drooping HEART SHAPE curving steeply downward (>45 deg slant), classify as L1 (Ulnar Falling Loop) or R1 (Radial Falling Loop).
      - Otherwise standard hairpin recurve: L (Ulnar Loop) if opening toward Ulnar side; R (Radial Loop) if opening toward Radial side.
  - 2 OR MORE DELTAS -> WHORL FAMILY (remember: a whorl with 1 close delta + 1 far delta is often Peacock's Eye, NOT a simple loop!):
    * Check Core Geometry:
      1) S-FAMILY (2 core centers interlocking in an S/yin-yang):
         - W5 (Double Loop): Wide, spacious S-interlocking twin loops sweeping outward.
         - W6 (Imploding Whorl): Twin S-cores pressed tightly inward at the center with compressed inner spacing.
         - W7 (Composite Whorl): Small tight S-shape at center enclosed by surrounding cap/ridges (2–3 deltas).
      2) PEACOCK'S EYE / CENTRAL POCKET (1 small bullseye/spiral pocket enclosed in an outer loop, 1 delta VERY CLOSE to the eye and 1 delta FAR):
         - Check Center type + Outer flow side:
           * W8: Independent closed dot/circle eye + flows toward ULNAR side.
           * W9: Connected/joined spiral eye + flows toward ULNAR side.
           * W10: Independent closed dot/circle eye + flows toward RADIAL side.
           * W11: Connected/joined spiral eye + flows toward RADIAL side.
      3) SYMMETRIC / ELONGATED SINGLE-CORE WHORLS (2 lateral deltas left & right):
         - Check aspect ratio (height vs width of core rings):
           * Round / near-1:1 aspect:
             - W1 (Target Centric): Closed independent dot/circle ("dart game") center with concentric non-joining rings.
             - W2 (Spiral): Continuous joined spiral unwinding outward from center.
           * Vertically Stretched Elliptical (>1.4x height vs width):
             - W3 (Elongated Target Centric): Stretched elliptical independent closed rings.
             - W4 (Elongated Spiral): Stretched elliptical joined spiral center.
      4) ACCIDENTAL WHORL (W): Rare irregular fusion of 2+ distinct patterns (e.g., whorl + arch) with 2–3 deltas that does not fit W1–W11.

STEP 2 — BIOMETRIC COORDINATES & RIDGE COUNT (in primary image 0..100% space):
1. Locate coreXY (Center of Finger, 0..100%).
2. Locate ONLY the SINGLE FARTHEST Delta from coreXY as deltaXY (0..100%). Even for W1–W11 with 2 deltas, select ONLY the delta at the greatest Euclidean distance from coreXY.
3. Count suggestedRc = exact number of dark/bright friction ridge lines crossed by the straight line connecting coreXY and that farthest deltaXY (excluding the endpoints; 0 if X1/X2).

In each candidate's 'reason', briefly state: (a) how many deltas were seen, (b) core shape (independent target vs connected spiral vs S-loop vs hairpin vs wave/tent), (c) flow direction (left/right side of image -> Ulnar/Radial for ${fingerCode}), and (d) approximate ridge count.`,
    });

    const { response } = await generateContentWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.5-flash-lite',
      contents: { parts },
      config: {
        systemInstruction:
          'You are a senior biometric dermatoglyphics analyst trained in the Arch Point Wellness / DMIT 20-code protocol. Never guess blindly—examine core center structure, delta count, hand-specific ulnar/radial flow side, and ridge count carefully. Reflect any blur or cropped delta honestly in confidence and warnings.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deltaCountObserved: { type: Type.INTEGER },
            flowDirectionObserved: { type: Type.STRING },
            top3: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  reason: { type: Type.STRING },
                },
                required: ['code', 'confidence', 'reason'],
              },
            },
            detectedRuleHint: { type: Type.STRING },
            coreXY: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ['x', 'y'],
            },
            deltaXY: {
              type: Type.OBJECT,
              properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } },
              required: ['x', 'y'],
            },
            suggestedRc: { type: Type.INTEGER },
            warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['top3', 'detectedRuleHint', 'coreXY', 'deltaXY', 'suggestedRc', 'warnings'],
        },
      },
    });

    const jsonText = (response.text || '{}').trim();
    const raw = JSON.parse(jsonText) as {
      deltaCountObserved?: number;
      flowDirectionObserved?: string;
      top3?: Array<{ code: string; confidence: number; reason: string }>;
      detectedRuleHint?: string;
      coreXY?: { x: number; y: number };
      deltaXY?: { x: number; y: number };
      suggestedRc?: number;
      warnings?: string[];
    };

    const clampPct = (n: unknown, def: number) =>
      typeof n === 'number' && Number.isFinite(n) ? Math.max(2, Math.min(98, Math.round(n * 10) / 10)) : def;

    const coreXY = { x: clampPct(raw.coreXY?.x, 50), y: clampPct(raw.coreXY?.y, 48) };
    const deltaXY = { x: clampPct(raw.deltaXY?.x, 24), y: clampPct(raw.deltaXY?.y, 70) };
    const top3 = Array.isArray(raw.top3)
      ? raw.top3.slice(0, 3).map((item) => ({
          code: String(item.code || 'L').trim().toUpperCase(),
          confidence: Math.max(0.05, Math.min(0.99, Number(item.confidence || 0.7))),
          reason: String(item.reason || ''),
        }))
      : [];

    const primaryCode = top3[0]?.code || 'L';
    let suggestedRc = Math.max(0, Math.min(40, Math.round(Number(raw.suggestedRc ?? 12))));
    const warnings = Array.isArray(raw.warnings) ? [...raw.warnings] : [];

    if (primaryCode === 'X1' || primaryCode === 'X2') {
      suggestedRc = 0;
    } else if ((primaryCode === 'L' || primaryCode === 'R' || primaryCode === 'L1' || primaryCode === 'R1') && suggestedRc > 0 && suggestedRc < 5) {
      // Per SoftInput & DMIT training rules: 1-delta loop with RC < 5 is X3 (Ulnar) or X4 (Radial)
      const converted = primaryCode.startsWith('R') ? 'X4' : 'X3';
      top3[0] = {
        ...top3[0],
        code: converted,
        reason: `${top3[0].reason} [Auto-adjusted ${primaryCode} -> ${converted} because RC=${suggestedRc} < 5]`.trim(),
      };
      warnings.push(`Ridge count ${suggestedRc} < 5 detected: classified as ${converted} per DMIT <5 RC rule.`);
    }

    res.json({
      deltaCountObserved: raw.deltaCountObserved,
      flowDirectionObserved: raw.flowDirectionObserved,
      top3,
      detectedRuleHint: raw.detectedRuleHint || '',
      coreXY,
      deltaXY,
      suggestedRc,
      warnings,
    });
  } catch (err) {
    const info = parseGeminiErrorDetails(err);
    res.status(info.status).json({ error: info.message, code: info.isQuota ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_ERROR' });
  }
});

// Server-side Gemini AI: Handwriting graphology analysis
app.post('/api/ai/handwriting-analyze', requireAuth, requireCapability('assessment.write'), async (req, res) => {
  try {
    const { imageBase64, mimeType, memberName } = req.body as {
      imageBase64: string;
      mimeType?: string;
      memberName?: string;
    };
    if (!imageBase64) {
      res.status(400).json({ error: 'Handwriting sample image is required.' });
      return;
    }
    const ai = getGeminiClient();
    const mimeMatch = imageBase64.match(/^data:(image\/[^;]+);base64,/i);
    const resolvedMime = mimeMatch?.[1] || mimeType || 'image/png';
    const cleanedBase64 = imageBase64.replace(/^data:image\/[^;]+;base64,/i, '');

    const { response } = await generateContentWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.5-flash-lite',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: resolvedMime,
              data: cleanedBase64,
            },
          },
          {
            text: `Analyze this handwriting sample for holistic EKASA counselling (${memberName || 'Client'}). Observe pen pressure (Light/Medium/Heavy), slant (Leftward/Vertical/Rightward/Variable), baseline (Ascending/Level/Descending/Wavy), zone balance (upper/middle/lower loops), spacing, and draft a warm 3-sentence non-diagnostic counsellor reflection.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'Provide supportive, non-medical graphology observations suitable for an EKASA holistic wellness report.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pressure: { type: Type.STRING },
            slant: { type: Type.STRING },
            baseline: { type: Type.STRING },
            zoneBalance: { type: Type.STRING },
            spacing: { type: Type.STRING },
            counsellorDraft: { type: Type.STRING },
          },
          required: ['pressure', 'slant', 'baseline', 'zoneBalance', 'spacing', 'counsellorDraft'],
        },
      },
    });

    const result = JSON.parse((response.text || '{}').trim());
    res.json(result);
  } catch (err) {
    const info = parseGeminiErrorDetails(err);
    res.status(info.status).json({ error: info.message, code: info.isQuota ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_ERROR' });
  }
});

// Server-side Gemini AI: Counsellor report notes assist
app.post('/api/ai/notes-assist', requireAuth, requireCapability('report.draft'), async (req, res) => {
  try {
    const { memberName, templateType, discLabel, vakPrimary, topMi, stream, bannedTerms } = req.body as {
      memberName: string;
      templateType: string;
      discLabel?: string;
      vakPrimary?: string;
      topMi?: string[];
      stream?: string;
      bannedTerms?: string[];
    };
    const ai = getGeminiClient();
    const { response } = await generateContentWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.5-flash-lite',
      contents: `Write a warm, practical 2-paragraph EKASA ${templateType} counsellor summary and 3 practical daily habit recommendations for ${memberName}.
Profile highlights:
- DISC Personality: ${discLabel || 'Balanced'}
- Primary Learning Style (VAK): ${vakPrimary || 'Visual'}
- Top Multiple Intelligences: ${(topMi || []).join(', ') || 'Balanced'}
- Stream Affinity: ${stream || 'Balanced'}
CRITICAL RULE: Never mention specific exam names or rigid job titles such as ${(bannedTerms || DEFAULT_BANNED_TERMS).join(', ')}. Use broad exploratory directions only.`,
      config: {
        systemInstruction:
          'You are an experienced EKASA holistic counsellor at Arch Point Wellness, Jaipur. Warm, encouraging, culturally grounded in Indian family dialogue, and non-prescriptive.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            counsellorNotes: { type: Type.STRING },
            parentNote: { type: Type.STRING },
            remedialPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['counsellorNotes', 'parentNote', 'remedialPlan'],
        },
      },
    });

    const result = JSON.parse((response.text || '{}').trim());
    res.json(result);
  } catch (err) {
    const info = parseGeminiErrorDetails(err);
    res.status(info.status).json({ error: info.message, code: info.isQuota ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_ERROR' });
  }
});

function formatDmitValueForPrompt(row: number, label: string, value: string | number): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if ((row === 7 || row === 13) && value > 10000 && value < 100000) {
      const iso = new Date(Math.round((value - 25569) * 86400 * 1000)).toISOString().slice(0, 10);
      return `${value} (date: ${formatIsoDDMMYYYY(iso)})`;
    }
    const lowerLabel = label.toLowerCase();
    const isLikelyPct =
      row === 22 ||
      row === 23 ||
      (row >= 33 && row <= 40) ||
      (row >= 43 && row <= 46) ||
      (row >= 49 && row <= 51) ||
      (row >= 54 && row <= 57) ||
      (row >= 60 && row <= 64) ||
      (row >= 74 && row <= 76) ||
      (row >= 84 && row <= 106) ||
      (row >= 109 && row <= 113) ||
      (row >= 116 && row <= 135 && row % 2 === 1) ||
      (row >= 151 && row <= 155) ||
      (row >= 180 && row <= 229) ||
      (row >= 232 && row <= 252) ||
      (row >= 389 && row <= 435) ||
      lowerLabel.includes('%');
    if (isLikelyPct && value >= 0 && value <= 1.5) {
      return `${(value * 100).toFixed(2)}% (raw decimal ${value})`;
    }
  }
  return String(value ?? '');
}

function formatIsoDDMMYYYY(iso?: string): string {
  if (!iso) return '—';
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

// Server-side Gemini AI: Generate full editable EKASA report from saved DMIT results + Sample EKASA PDF
app.post('/api/ai/generate-ekasa-report', requireAuth, requireCapability('report.ekasa_generate'), async (req: AuthenticatedRequest, res) => {
  try {
    const { memberId, reportNo, actor, actorRole } = req.body as {
      memberId?: string;
      reportNo?: string;
      actor?: string;
      actorRole?: UserRole;
    };

    if (!memberId) {
      res.status(400).json({ error: 'memberId is required to generate an EKASA report.' });
      return;
    }

    const memberIdx = db.members.findIndex((m) => m.id === memberId);
    if (memberIdx === -1) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }

    const member = db.members[memberIdx];
    const assessment = db.assessments.find((a) => a.memberId === memberId);
    const dmitReport = assessment?.dmitReport || member.dmitReport;
    const dmitInput = assessment?.dmitInput || member.dmitInput;

    if (!dmitReport || !Array.isArray(dmitReport.values) || dmitReport.values.length === 0) {
      res.status(400).json({
        error: 'This member does not have finished DMIT results yet. Calculate and save a DMIT Assessment first.',
      });
      return;
    }

    const samplePdfPath = fs.existsSync(SAMPLE_EKASA_CUSTOM_PATH)
      ? SAMPLE_EKASA_CUSTOM_PATH
      : fs.existsSync(SAMPLE_EKASA_DEFAULT_PATH)
        ? SAMPLE_EKASA_DEFAULT_PATH
        : null;

    if (!samplePdfPath) {
      res.status(400).json({
        error: 'No Sample EKASA report PDF is uploaded. Upload a Sample EKASA report (PDF) in Settings first.',
      });
      return;
    }

    const samplePdfBase64 = fs.readFileSync(samplePdfPath).toString('base64');
    const sampleReportName =
      db.settings.sampleEkasaReportName || path.basename(samplePdfPath);

    const formattedDmitRows = dmitReport.values
      .filter((item) => item && (item.label || item.value !== ''))
      .map((item) => `Row ${item.row} | ${item.label || '(no label)'} : ${formatDmitValueForPrompt(item.row, item.label || '', item.value)}`)
      .join('\n');

    const clientName = String(dmitReport.byRow[4] || dmitInput?.name || member.name || 'Client').trim();
    const firstName = clientName.split(/\s+/)[0] || clientName;
    const resolvedDob = formatDmitValueForPrompt(7, 'Date Of Birth', dmitReport.byRow[7] ?? '').includes('date:')
      ? formatDmitValueForPrompt(7, 'Date Of Birth', dmitReport.byRow[7] ?? '').replace(/.*date:\s*([^)]+)\)/, '$1')
      : formatIsoDDMMYYYY(dmitInput?.dob || member.dob);
    const resolvedAssessDate = formatDmitValueForPrompt(13, 'Report Date', dmitReport.byRow[13] ?? '').includes('date:')
      ? formatDmitValueForPrompt(13, 'Report Date', dmitReport.byRow[13] ?? '').replace(/.*date:\s*([^)]+)\)/, '$1')
      : formatIsoDDMMYYYY(dmitInput?.reportDate || member.reportDate || new Date().toISOString().slice(0, 10));
    const resolvedBirthPlace = member.pob || member.city || dmitInput?.address || 'India';
    const resolvedAssessPlace = dmitInput?.centreAddress1 || member.city || 'Jaipur';
    const activeReportNo =
      reportNo ||
      String(dmitReport.byRow[1] || '').trim() ||
      `EK-2026-${(member.memberNo?.replace(/[^0-9]/g, '') || String(member.sno || 1)).padStart(4, '0')}`;

    // Deterministic Astrology & Numerology engines (use saved assessment data or compute cleanly)
    const astroResults =
      assessment?.astroResults ||
      computeAstrology(
        dmitInput?.dob || member.dob,
        member.tob,
        member.pob || member.city,
        member.pobLat,
        member.pobLng
      );
    const numerologyResults =
      assessment?.numerologyResults ||
      computeNumerology(clientName, dmitInput?.dob || member.dob);

    // Deterministic DMIT derivations so zero metrics are ever altered or invented
    const pctNumFromRow = (rowNum: number): number => {
      const val = Number(dmitReport.byRow[rowNum]);
      return Number.isFinite(val) ? val * 100 : 0;
    };
    const pctFromRow = (rowNum: number, fallback = '0.00%'): string => {
      const val = Number(dmitReport.byRow[rowNum]);
      if (Number.isFinite(val)) return `${(val * 100).toFixed(2)}%`;
      return fallback;
    };

    const leftBrainNum = pctNumFromRow(22);
    const rightBrainNum = pctNumFromRow(23);
    const dominantBrainSide =
      leftBrainNum >= rightBrainNum ? 'Left Brain Dominance' : 'Right Brain Dominance';

    const discToBird = (raw: unknown): { bird: string; trait: string } => {
      const s = String(raw || '').trim();
      const l = s.toLowerCase();
      if (l.includes('dominant') || l.includes('eagle')) return { bird: 'Eagle', trait: s || 'Dominant' };
      if (l.includes('influential') || l.includes('peacock')) return { bird: 'Peacock', trait: s || 'Influential' };
      if (l.includes('compliant') || l.includes('owl')) return { bird: 'Owl', trait: s || 'Compliant' };
      return { bird: 'Dove', trait: s || 'Steady' };
    };
    const primaryDisc = discToBird(dmitReport.byRow[25]);
    const secondaryDisc = discToBird(dmitReport.byRow[26]);

    // IEACQ sorted descending
    const quotientList = [
      { key: 'EQ', label: 'Emotional (EQ)', num: pctNumFromRow(44), pct: pctFromRow(44) },
      { key: 'IQ', label: 'Intelligence (IQ)', num: pctNumFromRow(43), pct: pctFromRow(43) },
      { key: 'AQ', label: 'Adversity (AQ)', num: pctNumFromRow(46), pct: pctFromRow(46) },
      { key: 'CQ', label: 'Creativity (CQ)', num: pctNumFromRow(45), pct: pctFromRow(45) },
    ].sort((a, b) => b.num - a.num);
    const ieacqOrder = quotientList.map((q) => q.key).join(' > ');

    // VAK sorted descending
    const vakList = [
      { label: 'Visual', num: pctNumFromRow(49), pct: pctFromRow(49) },
      { label: 'Auditory', num: pctNumFromRow(50), pct: pctFromRow(50) },
      { label: 'Kinesthetic', num: pctNumFromRow(51), pct: pctFromRow(51) },
    ].sort((a, b) => b.num - a.num);

    // Fingerprint Acquiring profile (Rows 151-155)
    const cognitiveWhorlNum = pctNumFromRow(151) + pctNumFromRow(155);
    const ulnarLoopNum = pctNumFromRow(152);
    const radialCriticalNum = pctNumFromRow(153);
    const archReflectiveNum = pctNumFromRow(154);

    // Leadership Style (Rows 54-57) sorted descending
    const leadershipList = [
      { label: 'Concept-Driven Thought Leading', rawLabel: 'Concept Driven', num: pctNumFromRow(55), pct: pctFromRow(55) },
      { label: 'Task-Oriented Leading', rawLabel: 'Task Oriented', num: pctNumFromRow(56), pct: pctFromRow(56) },
      { label: 'Object-Driven Motive Leading', rawLabel: 'Object Driven', num: pctNumFromRow(54), pct: pctFromRow(54) },
      { label: 'Relationship-Oriented Leading', rawLabel: 'Relationship Oriented', num: pctNumFromRow(57), pct: pctFromRow(57) },
    ].sort((a, b) => b.num - a.num);

    // Top 5 Hobbies (Rows 389-410) normalized to 100.0% for Page 17 pie chart
    const hobbyRows = dmitReport.values
      .filter((v) => v.row >= 389 && v.row <= 410 && v.label && Number.isFinite(Number(v.value)))
      .map((v) => ({ label: v.label, num: Number(v.value) * 100, rawPct: `${(Number(v.value) * 100).toFixed(2)}%` }))
      .sort((a, b) => b.num - a.num)
      .slice(0, 5);
    const top5Sum = hobbyRows.reduce((s, h) => s + h.num, 0) || 1;
    const hobbySkillsTop5 = hobbyRows.map((h) => ({
      label: h.label,
      rawPct: h.rawPct,
      sharePct: Number(((h.num / top5Sum) * 100).toFixed(1)),
    }));
    if (hobbySkillsTop5.length > 0) {
      const roundedSum = hobbySkillsTop5.reduce((s, h) => s + h.sharePct, 0);
      const diff = Number((100 - roundedSum).toFixed(1));
      if (Math.abs(diff) > 0) {
        hobbySkillsTop5[0].sharePct = Number((hobbySkillsTop5[0].sharePct + diff).toFixed(1));
      }
    }

    const brainLobesSummary = [109, 110, 111, 112, 113]
      .map((r) => {
        const found = dmitReport.values.find((x) => x.row === r);
        return `${found?.label || r}: ${pctFromRow(r)}`;
      })
      .join(', ');
    const topCareerDomainsSummary = dmitReport.values
      .filter((v) => v.row >= 232 && v.row <= 252 && v.label && v.label !== '0')
      .sort((a, b) => Number(b.value) - Number(a.value))
      .slice(0, 6)
      .map((v) => `${v.label} (${(Number(v.value) * 100).toFixed(2)}%)`)
      .join(', ');

    const handwritingContext = assessment?.handwriting?.confirmed
      ? `Confirmed Handwriting Observations: Pressure=${assessment.handwriting.pressure}, Slant=${assessment.handwriting.slant}, Baseline=${assessment.handwriting.baseline}, Zone Balance=${assessment.handwriting.zoneBalance}, Spacing=${assessment.handwriting.spacing}. Counsellor Reflection: ${assessment.handwriting.counsellorDraft}`
      : 'No standalone handwriting specimen image was scored during this session — provide gentle, honest Personality Traits and Emotional Stability handwriting guidance grounded in the client’s DMIT personality/EQ/brain balance and note handwriting alignment as an integrative observation without inventing fake test numbers.';

    const ai = getGeminiClient();

    const promptText = `Write this person's full 28-page EKASA Holistic Flower Report. Use ONLY the provided DMIT, Astrology, Numerology, and Handwriting results as facts. Follow the exact structure, section names, warmth, Indian cultural wisdom, and practical style of the attached Sample EKASA Flower report PDF. Keep the language warm, simple, clear, and encouraging. Every percentage and date/number must strictly match the data provided below. Do not invent numbers.

CLIENT METADATA:
- Full Name: ${clientName}
- First Name: ${firstName}
- Gender: ${dmitInput?.gender || member.gender || 'Not specified'}
- Date of Birth: ${resolvedDob}
- Birth Place: ${resolvedBirthPlace}
- Assessment Date: ${resolvedAssessDate}
- Assessment Place / Centre: ${resolvedAssessPlace} (${dmitInput?.centre || member.centre || 'Arch Point Wellness'})
- Counsellor: ${dmitInput?.counsellor || member.counsellor || 'EKASA Assessment Team'}
- Report No: ${activeReportNo}

COMPUTED PERSONALITY & CORTICAL HIGHLIGHTS:
- Primary Bird / DISC: ${primaryDisc.bird} (${primaryDisc.trait})
- Secondary Bird / DISC: ${secondaryDisc.bird} (${secondaryDisc.trait})
- Brain Dominance: Left ${pctFromRow(22)} | Right ${pctFromRow(23)} (${dominantBrainSide})
- Brain Lobes: ${brainLobesSummary}
- VAK Learning: 1st ${vakList[0].label} (${vakList[0].pct}), 2nd ${vakList[1].label} (${vakList[1].pct}), 3rd ${vakList[2].label} (${vakList[2].pct})
- Fingerprint Learning Acquiring Profile: Whorl/Cognitive=${cognitiveWhorlNum.toFixed(2)}%, Ulnar Loop/Affective=${ulnarLoopNum.toFixed(2)}%, Arch/Reflective=${archReflectiveNum.toFixed(2)}%${radialCriticalNum > 0 ? `, Radial/Critical=${radialCriticalNum.toFixed(2)}%` : ''}
- Leadership Order: ${leadershipList.map((l) => `${l.label} (${l.pct})`).join(' | ')}
- IEACQ Order: ${ieacqOrder} (EQ=${pctFromRow(44)}, IQ=${pctFromRow(43)}, AQ=${pctFromRow(46)}, CQ=${pctFromRow(45)})
- Top 5 Hobby Skills (pie shares summing to 100%): ${hobbySkillsTop5.map((h) => `${h.label}: pie ${h.sharePct}% (raw DMIT ${h.rawPct})`).join(' | ')}
- Top Career Domains: ${topCareerDomainsSummary}

HANDWRITING CONTEXT:
- ${handwritingContext}

ASTROLOGY ENGINE RESULTS (exact facts):
- Moon Rashi: ${astroResults.rashi}
- Nakshatra: ${astroResults.nakshatra} (Pada ${astroResults.pada}, Lord: ${astroResults.nakshatraLord})
- Element: ${astroResults.element}
- Lagna Hint: ${astroResults.lagnaHint}
- Active Vimshottari Mahadasha: ${astroResults.currentMahadasha} (through ${astroResults.dashaEndYear})
- Sade Sati Status: ${astroResults.sadeSatiStatus}
- Lucky Colour / Gems: ${astroResults.luckyColour} · ${astroResults.luckyGemGuidance}
- Astro Summary: ${astroResults.summary}

NUMEROLOGY ENGINE RESULTS (exact facts):
- Psychic Number (Moolank): ${numerologyResults.moolank}
- Life Path Number (Bhagyank): ${numerologyResults.bhagyank}
- Chaldean Naamank: ${numerologyResults.naamankChaldean} (Compound ${numerologyResults.chaldeanCompound})
- Personal Year (2026): ${numerologyResults.personalYear}
- Lucky Numbers: ${astroResults.luckyNumbers.join(', ')}
- Strengths / Planes: ${numerologyResults.arrowsOfStrength.join(' ; ') || 'Balanced self-cultivation'}
- Missing Lo Shu Numbers: ${numerologyResults.missingNumbers.join(', ') || 'None'}
- Summary: ${numerologyResults.summary}

COMPLETE DMIT ENGINE RESULTS (439 rows — use ONLY these exact metrics):
${formattedDmitRows}

REQUIRED CONTENT GUIDE (matching every page of the attached EKASA Flower sample PDF):
1. Welcome, Congratulations, Vision, Disclaimer (personalized warmly for ${firstName}).
2. Page 11 Mind Map (6 branches around "${primaryDisc.bird} Personality"): Challenges, Core Nature, Communication/Social Style, Work & Pace, Emotional Drivers, Core Strengths (3–4 short phrases each) + 6-row personalityCharacteristics table + 12 concise trait tiles (1–3 words each) for Page 12.
3. Page 13 Brain Dominance ("You Have" for dominant side, "You Also Have" for balancing side).
4. Page 14 Learning Type Blocks (3 concise blocks matching Ulnar Loop Affective / Whorl Cognitive / Arch Reflective ordered strongest to supportive).
5. Page 15 VAK breakdown + Page 16 Leadership 4 quadrant notes (3 concise bullet notes inside each description separated by newlines).
6. Page 17 hobbySkillsIntro + Page 18 subjectiveSkills: MUST contain these exact 12 skillArea titles with warm 1-sentence insight and rating out of 5 like "(4/5)" or "(4.5/5)":
   Leadership, Visionary Thinking, Research & Awareness, Management, Marketing & Branding, Sales & Negotiation, Operations & Execution, Project Management, Crisis Management, Work Ethic & Stamina, Risk-Taking & Boldness, Analytical & Problem-Solving.
7. Page 19 IEACQ descriptions (EQ, IQ, AQ, CQ).
8. Page 20 Handwriting Awareness: concise "personalityTraits" paragraph & "emotionalStability" paragraph plus a short warm sampleQuote sentence.
9. Page 21 7 Chakras Assessment: assess balancePct (0–100 integer) and concise 2-line practical insight for all 7 chakras (Sahasrara, Ajna, Vishuddha, Anahata, Manipura, Svadhishthana, Muladhara) synthesizing Brain Lobes + Quotients + Astro/Numerology, plus totalEnergyPct (average).
10. Page 22 Astrological Awareness: 4 clear "characteristics" points reflecting ${astroResults.rashi}, ${astroResults.nakshatra}, ${astroResults.element}, and DMIT personality; plus 6–7 practical "dashaAwareness" bullets referencing ${astroResults.currentMahadasha} Mahadasha through ${astroResults.dashaEndYear}, learning/career phases, and emotional alignment.
11. Page 23 Psychic & Life Path Number: archetypeTitle (e.g. The Pioneer / The Harmonizer / The Builder), traits, keyStrengths, challenges, luckyAlphabets, luckyDays, and a warm inspiring 1-sentence quote matching Moolank ${numerologyResults.moolank} & Bhagyank ${numerologyResults.bhagyank}.
12. Page 24 EKASA Growth Message: introLine ("${firstName} Ji's life journey unfolds best when ${dmitInput?.gender === 'Female' ? 'she' : 'he'}:"), 3 actionable imperatives, 1-line affirmation, and coreLifeTheme paragraph.
13. Page 25: 3 concise careerWorkDirection bullets + 3 concise relationshipsLifeSkills bullets.
14. Page 26: wordPictureBody (warm 5–7 sentence integrative life story weaving DMIT + Astro + Numerology), wordPictureEssenceLine (1 short poetic quote), gratitudeWish.`;

    let modelUsed = 'gemini-4-hydrogen';
    const baseConfig = {
      systemInstruction:
        'You are the Senior Holistic EKASA Report Writer for Arch Point Wellness Pvt. Ltd., Jaipur. Replicate the exact editorial tone, headings, warmth, Indian cultural wisdom, and visual structure of the attached EKASA Flower sample PDF while keeping every single number, percentage, planetary period, and numerology figure strictly faithful to the provided DMIT, Astrology, and Numerology engine outputs.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          welcomeIntro: { type: Type.STRING },
          congratulationsHeadline: { type: Type.STRING },
          congratulationsBody: { type: Type.STRING },
          founderMessage1Title: { type: Type.STRING },
          founderMessage1Body: { type: Type.STRING },
          founderMessage2Title: { type: Type.STRING },
          founderMessage2Body: { type: Type.STRING },
          visionText: { type: Type.STRING },
          disclaimerText: { type: Type.STRING },
          personalityComboTitle: { type: Type.STRING },
          personalitySummary: { type: Type.STRING },
          personalityCharacteristics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                characteristic: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['characteristic', 'description'],
            },
          },
          personalityMindMap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['title', 'items'],
            },
          },
          personalityTraits: { type: Type.ARRAY, items: { type: Type.STRING } },
          brainYouHaveTitle: { type: Type.STRING },
          brainYouHaveBody: { type: Type.STRING },
          brainYouAlsoHaveTitle: { type: Type.STRING },
          brainYouAlsoHaveBody: { type: Type.STRING },
          learningTypeBlocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['title', 'description'],
            },
          },
          vakPrimaryDescription: { type: Type.STRING },
          vakBreakdown: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                pct: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['label', 'pct', 'description'],
            },
          },
          vakSecondarySummary: { type: Type.STRING },
          leadershipQuadrantNotes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['title', 'description'],
            },
          },
          hobbySkillsIntro: { type: Type.STRING },
          subjectiveSkills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skillArea: { type: Type.STRING },
                rating: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ['skillArea', 'rating', 'description'],
            },
          },
          eqDescription: { type: Type.STRING },
          iqDescription: { type: Type.STRING },
          aqDescription: { type: Type.STRING },
          cqDescription: { type: Type.STRING },
          handwritingAwarenessTitle: { type: Type.STRING },
          handwritingAwarenessBody: { type: Type.STRING },
          handwritingTraits: {
            type: Type.OBJECT,
            properties: {
              personalityTraits: { type: Type.STRING },
              emotionalStability: { type: Type.STRING },
              sampleQuote: { type: Type.STRING },
            },
            required: ['personalityTraits', 'emotionalStability', 'sampleQuote'],
          },
          chakras7: {
            type: Type.OBJECT,
            properties: {
              totalEnergyPct: { type: Type.INTEGER },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    key: { type: Type.STRING },
                    name: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    beej: { type: Type.STRING },
                    balancePct: { type: Type.INTEGER },
                    insight: { type: Type.STRING },
                  },
                  required: ['key', 'name', 'subtitle', 'beej', 'balancePct', 'insight'],
                },
              },
            },
            required: ['totalEnergyPct', 'items'],
          },
          astrologyAwareness: {
            type: Type.OBJECT,
            properties: {
              characteristics: { type: Type.ARRAY, items: { type: Type.STRING } },
              dashaAwareness: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['characteristics', 'dashaAwareness'],
          },
          numerologyProfile: {
            type: Type.OBJECT,
            properties: {
              archetypeTitle: { type: Type.STRING },
              traits: { type: Type.STRING },
              keyStrengths: { type: Type.STRING },
              challenges: { type: Type.STRING },
              luckyAlphabets: { type: Type.STRING },
              luckyDays: { type: Type.STRING },
              quote: { type: Type.STRING },
            },
            required: ['archetypeTitle', 'traits', 'keyStrengths', 'challenges', 'luckyAlphabets', 'luckyDays', 'quote'],
          },
          growthMessage: {
            type: Type.OBJECT,
            properties: {
              introLine: { type: Type.STRING },
              imperatives: { type: Type.ARRAY, items: { type: Type.STRING } },
              affirmation: { type: Type.STRING },
              coreLifeTheme: { type: Type.STRING },
            },
            required: ['introLine', 'imperatives', 'affirmation', 'coreLifeTheme'],
          },
          careerWorkDirection: { type: Type.ARRAY, items: { type: Type.STRING } },
          relationshipsLifeSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          wordPictureTitle: { type: Type.STRING },
          wordPictureBody: { type: Type.STRING },
          wordPictureEssenceLine: { type: Type.STRING },
          affirmationText: { type: Type.STRING },
          gratitudeWish: { type: Type.STRING },
        },
        required: [
          'welcomeIntro',
          'congratulationsBody',
          'personalityComboTitle',
          'personalitySummary',
          'personalityCharacteristics',
          'personalityMindMap',
          'personalityTraits',
          'brainYouHaveBody',
          'brainYouAlsoHaveBody',
          'learningTypeBlocks',
          'vakPrimaryDescription',
          'vakBreakdown',
          'leadershipQuadrantNotes',
          'subjectiveSkills',
          'eqDescription',
          'iqDescription',
          'aqDescription',
          'cqDescription',
          'handwritingAwarenessBody',
          'handwritingTraits',
          'chakras7',
          'astrologyAwareness',
          'numerologyProfile',
          'growthMessage',
          'careerWorkDirection',
          'relationshipsLifeSkills',
          'wordPictureBody',
          'wordPictureEssenceLine',
          'affirmationText',
        ],
      },
    };

    const contentsPayload = {
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: samplePdfBase64,
          },
        },
        {
          text: promptText,
        },
      ],
    };

    const { response, modelUsed: resolvedModel } = await generateContentWithFallback(ai, {
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.5-flash-lite',
      contents: contentsPayload,
      fallbackContents: promptText,
      config: baseConfig,
      retryPrimaryAttempts: 2,
    });
    modelUsed = resolvedModel;

    const rawJson = (response.text || '').trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty EKASA report response.' });
      return;
    }

    const generated = JSON.parse(rawJson) as Partial<GeneratedEkasaReport>;
    const nowIso = new Date().toISOString();

    // Ensure VAK breakdown keeps exact DMIT percentages
    const rawVakDescs = new Map(
      (generated.vakBreakdown || []).map((v) => [String(v.label || '').toLowerCase(), v.description || ''])
    );
    const mergedVakBreakdown = vakList.map((v) => ({
      label: v.label,
      pct: v.pct,
      description:
        rawVakDescs.get(v.label.toLowerCase()) ||
        (v.label === vakList[0].label ? generated.vakPrimaryDescription || '' : ''),
    }));

    // Ensure Chakras average matches items cleanly
    const rawChakras = Array.isArray(generated.chakras7?.items) ? generated.chakras7!.items : [];
    const safeChakraTotal =
      rawChakras.length > 0
        ? Math.round(rawChakras.reduce((s, c) => s + Math.max(30, Math.min(100, Number(c.balancePct) || 75)), 0) / rawChakras.length)
        : 76;

    const ekasaReport: GeneratedEkasaReport = {
      id: `ekasa-${member.id}-${Date.now()}`,
      memberId: member.id,
      reportNo: activeReportNo,
      generatedAt: nowIso,
      updatedAt: nowIso,
      modelUsed,
      sampleReportName,
      fullName: clientName,
      firstName,
      gender: dmitInput?.gender || member.gender || '',
      dob: resolvedDob,
      birthPlace: resolvedBirthPlace,
      assessmentDate: resolvedAssessDate,
      assessmentPlace: resolvedAssessPlace,
      counsellorName: dmitInput?.counsellor || member.counsellor || 'EKASA Assessment Team',
      centreName: dmitInput?.centre || member.centre || 'Arch Point Wellness',
      coverPhotoUrl: member.photoDataUrl || undefined,
      welcomeIntro: generated.welcomeIntro || '',
      congratulationsHeadline: generated.congratulationsHeadline || 'CONGRATULATIONS',
      congratulationsBody: generated.congratulationsBody || '',
      founderMessage1Title: generated.founderMessage1Title || 'Ar. Amit Khandelwal (Founder, Arch Point Wellness)',
      founderMessage1Body: generated.founderMessage1Body || '',
      founderMessage2Title: generated.founderMessage2Title || 'Ar. Poonam Jain (Co-Founder, Arch Point Wellness)',
      founderMessage2Body: generated.founderMessage2Body || '',
      visionText:
        generated.visionText ||
        'Our vision is to empower individuals with self-awareness so they can identify their innate capabilities, strengths, and life challenges. We strive to build a compassionate society that encourages mindfulness, resilience, and purposeful growth.',
      disclaimerText: generated.disclaimerText || db.settings.disclaimerText,
      primaryPersonalityBird: primaryDisc.bird,
      secondaryPersonalityBird: secondaryDisc.bird,
      primaryTraitWord: primaryDisc.trait,
      secondaryTraitWord: secondaryDisc.trait,
      personalityComboTitle:
        generated.personalityComboTitle || `${primaryDisc.bird} + ${secondaryDisc.bird} (${primaryDisc.trait})`,
      personalitySummary: generated.personalitySummary || '',
      personalityCharacteristics: Array.isArray(generated.personalityCharacteristics)
        ? generated.personalityCharacteristics
        : [],
      personalityMindMap: Array.isArray(generated.personalityMindMap)
        ? generated.personalityMindMap.slice(0, 6)
        : [],
      personalityTraits: Array.isArray(generated.personalityTraits)
        ? generated.personalityTraits.slice(0, 12)
        : [],
      leftBrainPct: pctFromRow(22, '50.00%'),
      rightBrainPct: pctFromRow(23, '50.00%'),
      dominantBrainSide,
      brainYouHaveTitle: generated.brainYouHaveTitle || 'You Have:',
      brainYouHaveBody: generated.brainYouHaveBody || '',
      brainYouAlsoHaveTitle: generated.brainYouAlsoHaveTitle || 'You Also Have:',
      brainYouAlsoHaveBody: generated.brainYouAlsoHaveBody || '',
      learningAcquiringMetrics: [
        { label: 'Whorl Type (Cognitive)', pct: `${cognitiveWhorlNum.toFixed(2)}%` },
        { label: 'Ulnar Loop (Affective)', pct: `${ulnarLoopNum.toFixed(2)}%` },
        { label: 'Arch Type (Reflective)', pct: `${archReflectiveNum.toFixed(2)}%` },
        ...(radialCriticalNum > 0
          ? [{ label: 'Radial Loop (Critical)', pct: `${radialCriticalNum.toFixed(2)}%` }]
          : []),
      ],
      learningTypeFingerprint: {
        ulnarPct: `${ulnarLoopNum.toFixed(2)}%`,
        archPct: `${archReflectiveNum.toFixed(2)}%`,
        whorlPct: `${cognitiveWhorlNum.toFixed(2)}%`,
        criticalPct: radialCriticalNum > 0 ? `${radialCriticalNum.toFixed(2)}%` : undefined,
        integratedPct: pctNumFromRow(155) > 0 ? pctFromRow(155) : undefined,
      },
      learningTypeBlocks: Array.isArray(generated.learningTypeBlocks) ? generated.learningTypeBlocks : [],
      vakPrimaryStyle: vakList[0].label,
      vakPrimaryPct: vakList[0].pct,
      vakPrimaryDescription: generated.vakPrimaryDescription || '',
      vakBreakdown: mergedVakBreakdown,
      vakSecondarySummary:
        generated.vakSecondarySummary ||
        `${vakList[1].label} (${vakList[1].pct}) and ${vakList[2].label} (${vakList[2].pct})`,
      leadershipMetrics: leadershipList.map((l) => ({ label: l.label, pct: l.pct })),
      leadershipQuadrantNotes: Array.isArray(generated.leadershipQuadrantNotes)
        ? generated.leadershipQuadrantNotes
        : [],
      hobbySkillsIntro: generated.hobbySkillsIntro || '',
      hobbySkills: hobbyRows.map((h) => ({ label: h.label, pct: h.rawPct })),
      hobbySkillsTop5,
      subjectiveSkills: Array.isArray(generated.subjectiveSkills) ? generated.subjectiveSkills : [],
      ieacqOrder,
      eqPct: pctFromRow(44),
      iqPct: pctFromRow(43),
      aqPct: pctFromRow(46),
      cqPct: pctFromRow(45),
      eqDescription: generated.eqDescription || '',
      iqDescription: generated.iqDescription || '',
      aqDescription: generated.aqDescription || '',
      cqDescription: generated.cqDescription || '',
      handwritingAwarenessTitle: generated.handwritingAwarenessTitle || 'Handwriting Awareness',
      handwritingAwarenessBody: generated.handwritingAwarenessBody || '',
      handwritingTraits: {
        personalityTraits:
          generated.handwritingTraits?.personalityTraits || generated.handwritingAwarenessBody || '',
        emotionalStability: generated.handwritingTraits?.emotionalStability || '',
        sampleImageDataUrl: assessment?.handwriting?.imageDataUrl || undefined,
        sampleQuote:
          generated.handwritingTraits?.sampleQuote ||
          `I trust my unique strengths and move forward with clarity, calm, and purpose.`,
      },
      chakras7: {
        totalEnergyPct: generated.chakras7?.totalEnergyPct || safeChakraTotal,
        items: rawChakras.map((c) => ({
          ...c,
          balancePct: Math.max(30, Math.min(100, Number(c.balancePct) || 75)),
        })),
      },
      astrologyAwareness: {
        rashi: astroResults.rashi,
        nakshatra: `${astroResults.nakshatra} (Pada ${astroResults.pada})`,
        element: astroResults.element,
        lagnaHint: astroResults.lagnaHint,
        currentMahadasha: astroResults.currentMahadasha,
        dashaEndYear: astroResults.dashaEndYear,
        sadeSatiStatus: astroResults.sadeSatiStatus,
        characteristics: Array.isArray(generated.astrologyAwareness?.characteristics)
          ? generated.astrologyAwareness!.characteristics
          : [],
        dashaAwareness: Array.isArray(generated.astrologyAwareness?.dashaAwareness)
          ? generated.astrologyAwareness!.dashaAwareness
          : [],
      },
      numerologyProfile: {
        moolank: numerologyResults.moolank,
        bhagyank: numerologyResults.bhagyank,
        naamankChaldean: numerologyResults.naamankChaldean,
        personalYear: numerologyResults.personalYear,
        archetypeTitle: generated.numerologyProfile?.archetypeTitle || `Number ${numerologyResults.moolank}`,
        traits: generated.numerologyProfile?.traits || '',
        keyStrengths: generated.numerologyProfile?.keyStrengths || '',
        challenges: generated.numerologyProfile?.challenges || '',
        luckyNumbers: astroResults.luckyNumbers.join(', '),
        luckyAlphabets: generated.numerologyProfile?.luckyAlphabets || 'A, E, M, S',
        luckyColor: astroResults.luckyColour,
        luckyDays: generated.numerologyProfile?.luckyDays || 'Monday, Thursday, Friday',
        quote: generated.numerologyProfile?.quote || '',
      },
      growthMessage: {
        introLine:
          generated.growthMessage?.introLine ||
          `${firstName} Ji's life journey unfolds best when ${dmitInput?.gender === 'Female' ? 'she' : 'he'}:`,
        imperatives: Array.isArray(generated.growthMessage?.imperatives)
          ? generated.growthMessage!.imperatives
          : [],
        affirmation: generated.growthMessage?.affirmation || generated.affirmationText || '',
        coreLifeTheme: generated.growthMessage?.coreLifeTheme || '',
      },
      careerWorkDirection: Array.isArray(generated.careerWorkDirection) ? generated.careerWorkDirection : [],
      relationshipsLifeSkills: Array.isArray(generated.relationshipsLifeSkills)
        ? generated.relationshipsLifeSkills
        : [],
      wordPictureTitle: generated.wordPictureTitle || 'Word Picture & Life Story',
      wordPictureBody: generated.wordPictureBody || '',
      wordPictureEssenceLine:
        generated.wordPictureEssenceLine || generated.affirmationText || '',
      affirmationText: generated.affirmationText || generated.growthMessage?.affirmation || '',
      gratitudeWish: generated.gratitudeWish || 'सबका अपना पथ, सबकी अपनी मंजिल',
    };

    db.members[memberIdx] = {
      ...member,
      ekasaReport,
      updatedAt: nowIso,
    };

    addAudit(
      req.authUser!.name,
      req.authUser!.role,
      'GENERATE_EKASA_REPORT',
      'Member',
      member.id,
      `Generated EKASA narrative report for ${member.name} using ${sampleReportName}`
    );
    saveDb(db);

    res.json({ ekasaReport, member: db.members[memberIdx] });
  } catch (err) {
    const info = parseGeminiErrorDetails(err);
    res.status(info.status).json({ error: info.message, code: info.isQuota ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_ERROR' });
  }
});

// Create an editable 28-page EKASA report scaffold directly from DMIT + Astrology + Numerology (No AI required)
app.post('/api/members/:id/ekasa-report/manual-scaffold', requireAuth, requireCapability('report.draft'), (req: AuthenticatedRequest, res) => {
  const memberIdx = db.members.findIndex((m) => m.id === req.params.id);
  if (memberIdx === -1) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }

  const member = db.members[memberIdx];
  const assessment = db.assessments.find((a) => a.memberId === member.id);
  const dmitReport = assessment?.dmitReport || member.dmitReport;
  const dmitInput = assessment?.dmitInput || member.dmitInput;
  const { reportNo } = (req.body || {}) as { reportNo?: string };

  const clientName = String(dmitReport?.byRow?.[4] || dmitInput?.name || member.name || 'Client').trim();
  const firstName = clientName.split(/\s+/)[0] || clientName;
  const resolvedDob = dmitReport?.byRow?.[7]
    ? formatDmitValueForPrompt(7, 'Date Of Birth', dmitReport.byRow[7]).includes('date:')
      ? formatDmitValueForPrompt(7, 'Date Of Birth', dmitReport.byRow[7]).replace(/.*date:\s*([^)]+)\)/, '$1')
      : formatIsoDDMMYYYY(dmitInput?.dob || member.dob)
    : formatIsoDDMMYYYY(dmitInput?.dob || member.dob);
  const resolvedAssessDate = dmitReport?.byRow?.[13]
    ? formatDmitValueForPrompt(13, 'Report Date', dmitReport.byRow[13]).includes('date:')
      ? formatDmitValueForPrompt(13, 'Report Date', dmitReport.byRow[13]).replace(/.*date:\s*([^)]+)\)/, '$1')
      : formatIsoDDMMYYYY(dmitInput?.reportDate || member.reportDate || new Date().toISOString().slice(0, 10))
    : formatIsoDDMMYYYY(dmitInput?.reportDate || member.reportDate || new Date().toISOString().slice(0, 10));
  const resolvedBirthPlace = member.pob || member.city || dmitInput?.address || 'India';
  const resolvedAssessPlace = dmitInput?.centreAddress1 || member.city || 'Jaipur';
  const activeReportNo =
    reportNo ||
    String(dmitReport?.byRow?.[1] || '').trim() ||
    `EK-2026-${(member.memberNo?.replace(/[^0-9]/g, '') || String(member.sno || 1)).padStart(4, '0')}`;

  const astroResults =
    assessment?.astroResults ||
    computeAstrology(
      dmitInput?.dob || member.dob,
      member.tob,
      member.pob || member.city,
      member.pobLat,
      member.pobLng
    );
  const numerologyResults =
    assessment?.numerologyResults ||
    computeNumerology(clientName, dmitInput?.dob || member.dob);

  const pctNumFromRow = (rowNum: number, fallback = 0): number => {
    const val = Number(dmitReport?.byRow?.[rowNum]);
    return Number.isFinite(val) ? val * 100 : fallback;
  };
  const pctFromRow = (rowNum: number, fallback = '0.00%'): string => {
    const val = Number(dmitReport?.byRow?.[rowNum]);
    if (Number.isFinite(val)) return `${(val * 100).toFixed(2)}%`;
    return fallback;
  };

  const leftBrainNum = dmitReport ? pctNumFromRow(22, 50) : assessment?.dmitResults?.leftBrainPct ?? 50;
  const rightBrainNum = dmitReport ? pctNumFromRow(23, 50) : assessment?.dmitResults?.rightBrainPct ?? 50;
  const leftBrainPct = dmitReport ? pctFromRow(22, `${leftBrainNum.toFixed(2)}%`) : `${leftBrainNum.toFixed(2)}%`;
  const rightBrainPct = dmitReport ? pctFromRow(23, `${rightBrainNum.toFixed(2)}%`) : `${rightBrainNum.toFixed(2)}%`;
  const dominantBrainSide = leftBrainNum >= rightBrainNum ? 'Left Brain Dominance' : 'Right Brain Dominance';

  const discToBird = (raw: unknown): { bird: string; trait: string } => {
    const s = String(raw || '').trim();
    const l = s.toLowerCase();
    if (l.includes('dominant') || l.includes('eagle')) return { bird: 'Eagle', trait: s || 'Dominant' };
    if (l.includes('influential') || l.includes('peacock')) return { bird: 'Peacock', trait: s || 'Influential' };
    if (l.includes('compliant') || l.includes('owl')) return { bird: 'Owl', trait: s || 'Compliant' };
    return { bird: 'Dove', trait: s || 'Steady' };
  };
  const primaryDisc = discToBird(dmitReport?.byRow?.[25] || assessment?.dmitResults?.disc?.primary);
  const secondaryDisc = discToBird(dmitReport?.byRow?.[26] || assessment?.dmitResults?.disc?.secondary);

  const quotientList = [
    { key: 'EQ', num: pctNumFromRow(44, 25), pct: pctFromRow(44, '25.00%') },
    { key: 'IQ', num: pctNumFromRow(43, 25), pct: pctFromRow(43, '25.00%') },
    { key: 'AQ', num: pctNumFromRow(46, 25), pct: pctFromRow(46, '25.00%') },
    { key: 'CQ', num: pctNumFromRow(45, 25), pct: pctFromRow(45, '25.00%') },
  ].sort((a, b) => b.num - a.num);
  const ieacqOrder = quotientList.map((q) => q.key).join(' > ');

  const vakList = [
    { label: 'Visual', num: pctNumFromRow(49, 34), pct: pctFromRow(49, '34.00%') },
    { label: 'Auditory', num: pctNumFromRow(50, 33), pct: pctFromRow(50, '33.00%') },
    { label: 'Kinesthetic', num: pctNumFromRow(51, 33), pct: pctFromRow(51, '33.00%') },
  ].sort((a, b) => b.num - a.num);

  const cognitiveWhorlNum = pctNumFromRow(151, 25) + pctNumFromRow(155, 0);
  const ulnarLoopNum = pctNumFromRow(152, 50);
  const radialCriticalNum = pctNumFromRow(153, 15);
  const archReflectiveNum = pctNumFromRow(154, 10);
  const integratedNum = pctNumFromRow(155, 0);

  const leadershipList = [
    { label: 'Concept-Driven Thought Leading', num: pctNumFromRow(55, 25), pct: pctFromRow(55, '25.00%') },
    { label: 'Task-Oriented Leading', num: pctNumFromRow(56, 25), pct: pctFromRow(56, '25.00%') },
    { label: 'Object-Driven Motive Leading', num: pctNumFromRow(54, 25), pct: pctFromRow(54, '25.00%') },
    { label: 'Relationship-Oriented Leading', num: pctNumFromRow(57, 25), pct: pctFromRow(57, '25.00%') },
  ].sort((a, b) => b.num - a.num);

  const hobbyRows = (dmitReport?.values || [])
    .filter((v) => v.row >= 389 && v.row <= 410 && v.label && Number.isFinite(Number(v.value)))
    .map((v) => ({ label: v.label, num: Number(v.value) * 100, rawPct: `${(Number(v.value) * 100).toFixed(2)}%` }))
    .sort((a, b) => b.num - a.num)
    .slice(0, 5);
  const top5Sum = hobbyRows.reduce((s, h) => s + h.num, 0) || 1;
  const hobbySkillsTop5 = hobbyRows.map((h) => ({
    label: h.label,
    rawPct: h.rawPct,
    sharePct: Number(((h.num / top5Sum) * 100).toFixed(1)),
  }));
  if (hobbySkillsTop5.length > 0) {
    const roundedSum = hobbySkillsTop5.reduce((s, h) => s + h.sharePct, 0);
    const diff = Number((100 - roundedSum).toFixed(1));
    if (Math.abs(diff) > 0) {
      hobbySkillsTop5[0].sharePct = Number((hobbySkillsTop5[0].sharePct + diff).toFixed(1));
    }
  }

  const topCareers = (dmitReport?.values || [])
    .filter((v) => v.row >= 232 && v.row <= 252 && v.label && v.label !== '0')
    .sort((a, b) => Number(b.value) - Number(a.value))
    .slice(0, 5)
    .map((v) => `${v.label} (${(Number(v.value) * 100).toFixed(1)}%)`);

  const nowIso = new Date().toISOString();
  const ekasaReport: GeneratedEkasaReport = {
    id: `ekasa-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    memberId: member.id,
    reportNo: activeReportNo,
    generatedAt: nowIso,
    updatedAt: nowIso,
    modelUsed: 'manual-counsellor-editor',
    sampleReportName: 'Manual Counsellor Editor (No AI)',
    fullName: clientName,
    firstName,
    gender: dmitInput?.gender || member.gender || 'Not specified',
    dob: resolvedDob,
    birthPlace: resolvedBirthPlace,
    assessmentDate: resolvedAssessDate,
    assessmentPlace: resolvedAssessPlace,
    counsellorName: dmitInput?.counsellor || member.counsellor || req.authUser?.name || 'EKASA Counsellor',
    centreName: dmitInput?.centre || member.centre || 'Arch Point Wellness Pvt. Ltd.',
    coverPhotoUrl: member.photoDataUrl || undefined,
    welcomeIntro: `Warm greetings ${firstName} Ji. This EKASA Holistic Flower Report brings together your innate dermatoglyphic patterns, learning rhythm, Vedic awareness, and numerology profile as a practical mirror for conscious growth.`,
    congratulationsHeadline: `Celebrating Your Unique Path, ${firstName} Ji`,
    congratulationsBody: `Every individual carries a distinct blend of strengths, perception styles, and life rhythms. Use these pages during your guided EKASA counselling dialogue to nurture clarity, balance, and purposeful action.`,
    founderMessage1Title: 'Message from Arch Point Wellness',
    founderMessage1Body: `EKASA is designed to move beyond labels and help each individual understand how they naturally learn, connect, lead, and thrive. Our goal is calm self-awareness paired with grounded everyday habits.`,
    founderMessage2Title: 'How to Read Your EKASA Flower Report',
    founderMessage2Body: `Read this report as a supportive compass rather than a rigid box. Every percentage reflects an innate inclination that can be balanced and strengthened through mindful routines and supportive relationships.`,
    visionText: 'Sabka apna path, sabki apni manzil — empowering every individual to walk their authentic path with awareness, harmony, and confidence.',
    disclaimerText: db.settings.disclaimerText,
    primaryPersonalityBird: primaryDisc.bird,
    secondaryPersonalityBird: secondaryDisc.bird,
    primaryTraitWord: primaryDisc.trait,
    secondaryTraitWord: secondaryDisc.trait,
    personalityComboTitle: `${primaryDisc.bird} + ${secondaryDisc.bird} Blend`,
    personalitySummary: `${firstName} Ji reflects a primary ${primaryDisc.bird} (${primaryDisc.trait}) orientation supported by a secondary ${secondaryDisc.bird} (${secondaryDisc.trait}) rhythm. Edit this summary to capture your personal counselling observations.`,
    personalityCharacteristics: [
      { characteristic: 'Core Natural Strength', description: `Brings ${primaryDisc.trait.toLowerCase()} energy with steady attention to personal goals and meaningful outcomes.` },
      { characteristic: 'Communication & Connection', description: `Balances ${primaryDisc.bird} drive with ${secondaryDisc.bird} interpersonal adaptability when environments feel respectful and clear.` },
      { characteristic: 'Stress & Recovery Rhythm', description: `Thrives best with structured pauses, transparent expectations, and calm reflection before major decisions.` },
    ],
    personalityTraits: [primaryDisc.bird, secondaryDisc.bird, primaryDisc.trait, secondaryDisc.trait],
    leftBrainPct,
    rightBrainPct,
    dominantBrainSide,
    brainYouHaveTitle: `Your Primary Rhythm: ${dominantBrainSide}`,
    brainYouHaveBody: `With Left Brain at ${leftBrainPct} and Right Brain at ${rightBrainPct}, ${firstName} Ji naturally leads with ${dominantBrainSide.toLowerCase()} processing. Edit this section with counsellor examples from the client's day-to-day life.`,
    brainYouAlsoHaveTitle: 'Integrating Both Hemispheres',
    brainYouAlsoHaveBody: `Pairing structured planning with creative reflection helps harmonize both hemispheres for sustainable performance and emotional ease.`,
    learningAcquiringMetrics: [
      { label: 'Cognitive / Self-Driven', pct: `${cognitiveWhorlNum.toFixed(1)}%` },
      { label: 'Affective / Imitative', pct: `${ulnarLoopNum.toFixed(1)}%` },
      { label: 'Reverse / Critical', pct: `${radialCriticalNum.toFixed(1)}%` },
      { label: 'Reflective / Open', pct: `${archReflectiveNum.toFixed(1)}%` },
    ],
    learningTypeFingerprint: {
      ulnarPct: `${ulnarLoopNum.toFixed(1)}%`,
      archPct: `${archReflectiveNum.toFixed(1)}%`,
      whorlPct: `${cognitiveWhorlNum.toFixed(1)}%`,
      criticalPct: `${radialCriticalNum.toFixed(1)}%`,
      integratedPct: `${integratedNum.toFixed(1)}%`,
    },
    learningTypeBlocks: [
      { title: 'Optimal Study & Work Rhythm', description: `Combine short focused sprints with active recall and ${vakList[0].label.toLowerCase()} cues.` },
      { title: 'Mentorship & Feedback Style', description: 'Responds warmly to appreciative, specific feedback rather than abrupt pressure.' },
    ],
    vakPrimaryStyle: vakList[0].label,
    vakPrimaryPct: vakList[0].pct,
    vakPrimaryDescription: `${firstName} Ji's strongest sensory gateway is ${vakList[0].label} (${vakList[0].pct}). Tailor learning, note-taking, and workplace explanations around this channel first.`,
    vakBreakdown: vakList.map((v) => ({ label: v.label, pct: v.pct })),
    vakSecondarySummary: `Secondary learning channels (${vakList[1].label} ${vakList[1].pct} and ${vakList[2].label} ${vakList[2].pct}) reinforce comprehension when blended with primary ${vakList[0].label} cues.`,
    leadershipMetrics: leadershipList.map((l) => ({ label: l.label, pct: l.pct })),
    leadershipQuadrantNotes: [
      { title: `Primary Style: ${leadershipList[0].label}`, description: `Naturally leads from ${leadershipList[0].label.toLowerCase()} (${leadershipList[0].pct}). Add counsellor observations here.` },
      { title: `Supporting Style: ${leadershipList[1].label}`, description: `Balances leadership with ${leadershipList[1].label.toLowerCase()} (${leadershipList[1].pct}).` },
    ],
    hobbySkillsIntro: `These top innate interest clusters reflect areas where ${firstName} Ji can recharge energy and express natural flow.`,
    hobbySkills: hobbyRows.map((h) => ({ label: h.label, pct: h.rawPct })),
    hobbySkillsTop5,
    subjectiveSkills: [
      { skillArea: 'Core Analytical & Logical', rating: 'Strong', description: 'Build step-by-step clarity using visual maps and real-world problem solving.' },
      { skillArea: 'Language & Expression', rating: 'Balanced', description: 'Encourage structured speaking, journaling, and storytelling exercises.' },
      { skillArea: 'Creative & Exploratory', rating: 'Growing', description: 'Provide open-ended projects that connect imagination with practical delivery.' },
    ],
    ieacqOrder,
    eqPct: pctFromRow(44, '25.00%'),
    iqPct: pctFromRow(43, '25.00%'),
    aqPct: pctFromRow(46, '25.00%'),
    cqPct: pctFromRow(45, '25.00%'),
    eqDescription: `Emotional Quotient (${pctFromRow(44, '25.00%')}) shapes empathy, relationship warmth, and self-regulation.`,
    iqDescription: `Intelligence Quotient (${pctFromRow(43, '25.00%')}) reflects structured reasoning, analysis, and conceptual grasp.`,
    aqDescription: `Adversity Quotient (${pctFromRow(46, '25.00%')}) reflects resilience, endurance, and steadiness through change.`,
    cqDescription: `Creativity Quotient (${pctFromRow(45, '25.00%')}) supports original thinking, synthesis, and innovation.`,
    handwritingAwarenessTitle: 'Handwriting & Emotional Expression Awareness',
    handwritingAwarenessBody: assessment?.handwriting?.counsellorDraft ||
      `Use this section to capture handwriting observations (pressure, slant, baseline, spacing) and how they complement ${firstName} Ji's biometric temperament.`,
    handwritingTraits: {
      personalityTraits: assessment?.handwriting?.counsellorDraft || 'Balanced expression with clear personal rhythm — edit with specimen observations.',
      emotionalStability: assessment?.handwriting?.confirmed
        ? `Pressure: ${assessment.handwriting.pressure} · Slant: ${assessment.handwriting.slant} · Baseline: ${assessment.handwriting.baseline}`
        : 'Steady emotional awareness supported by calm daily reflection.',
      sampleImageDataUrl: assessment?.handwriting?.imageDataUrl || undefined,
      sampleQuote: 'I trust my unique strengths and move forward with clarity, calm, and purpose.',
    },
    chakras7: {
      totalEnergyPct: 76,
      items: [
        { key: 'root', name: 'Muladhara', subtitle: 'Root Chakra', beej: 'LAM', balancePct: 78, insight: 'Grounding, stability & daily rhythm' },
        { key: 'sacral', name: 'Svadhisthana', subtitle: 'Sacral Chakra', beej: 'VAM', balancePct: 76, insight: 'Creativity, adaptability & joyful flow' },
        { key: 'solar', name: 'Manipura', subtitle: 'Solar Plexus Chakra', beej: 'RAM', balancePct: 77, insight: 'Confidence, initiative & clarity' },
        { key: 'heart', name: 'Anahata', subtitle: 'Heart Chakra', beej: 'YAM', balancePct: 79, insight: 'Warmth, empathy & harmonious bonds' },
        { key: 'throat', name: 'Vishuddha', subtitle: 'Throat Chakra', beej: 'HAM', balancePct: 74, insight: 'Authentic communication & listening' },
        { key: 'third-eye', name: 'Ajna', subtitle: 'Third Eye Chakra', beej: 'OM', balancePct: 76, insight: 'Intuition, focus & discernment' },
        { key: 'crown', name: 'Sahasrara', subtitle: 'Crown Chakra', beej: 'AUM', balancePct: 74, insight: 'Calm perspective & inner stillness' },
      ],
    },
    astrologyAwareness: {
      rashi: astroResults.rashi,
      nakshatra: `${astroResults.nakshatra} (Pada ${astroResults.pada})`,
      element: astroResults.element,
      lagnaHint: astroResults.lagnaHint,
      currentMahadasha: astroResults.currentMahadasha,
      dashaEndYear: astroResults.dashaEndYear,
      sadeSatiStatus: astroResults.sadeSatiStatus,
      characteristics: [
        `${astroResults.rashi} Rashi (${astroResults.element} element) brings a distinctive emotional rhythm and sensitivity.`,
        `Birth Nakshatra ${astroResults.nakshatra} (Pada ${astroResults.pada}) highlights natural gifts that flourish with mindful routine.`,
      ],
      dashaAwareness: [
        `Current Mahadasha: ${astroResults.currentMahadasha} (through ${astroResults.dashaEndYear}) — focus on steady learning, patience, and alignment.`,
        `Transit Note: ${astroResults.sadeSatiStatus}`,
      ],
    },
    numerologyProfile: {
      moolank: numerologyResults.moolank,
      bhagyank: numerologyResults.bhagyank,
      naamankChaldean: numerologyResults.naamankChaldean,
      personalYear: numerologyResults.personalYear,
      archetypeTitle: `Moolank ${numerologyResults.moolank} · Bhagyank ${numerologyResults.bhagyank}`,
      traits: `Moolank ${numerologyResults.moolank} shapes core personal drive while Bhagyank ${numerologyResults.bhagyank} reflects longer-term life direction.`,
      keyStrengths: `Personal Year ${numerologyResults.personalYear} invites intentional action aligned with core strengths.`,
      challenges: 'Watch against over-commitment or rushing decisions during busy phases.',
      luckyNumbers: astroResults.luckyNumbers.join(', '),
      luckyAlphabets: 'A, E, M, S',
      luckyColor: astroResults.luckyColour,
      luckyDays: 'Monday, Thursday, Friday',
      quote: 'Clarity in thought and steadiness in action create quiet, lasting success.',
    },
    growthMessage: {
      introLine: `${firstName} Ji's life journey unfolds best when supported with:`,
      imperatives: [
        `Honouring primary ${vakList[0].label} learning and communication rhythms.`,
        `Balancing ${primaryDisc.bird} initiative with calm rest and BrainTap decompression.`,
        'Reviewing goals weekly with supportive mentors and family dialogue.',
      ],
      affirmation: `I honour my unique design, learn with joy, and walk my path with calm confidence.`,
      coreLifeTheme: `${primaryDisc.bird}–${secondaryDisc.bird} clarity guided by ${ieacqOrder} strengths`,
    },
    careerWorkDirection:
      topCareers.length > 0
        ? topCareers.map((c) => `Broad exploratory alignment with ${c}`)
        : [
            'Roles combining structured problem solving with meaningful human connection.',
            'Environments that reward steady growth, clarity of purpose, and creative ownership.',
          ],
    relationshipsLifeSkills: [
      'Practice unhurried listening and clear, warm expression of needs.',
      'Protect daily recharge time through breathwork, movement, or BrainTap mindfulness.',
    ],
    wordPictureTitle: `${firstName} Ji's Word Picture & Life Story`,
    wordPictureBody: `Edit this closing reflection with personal takeaways from ${firstName} Ji's counselling session so the family receives a heartfelt, practical keepsake.`,
    wordPictureEssenceLine: `Walk gently, build steadily, and trust your own natural rhythm.`,
    affirmationText: `I honour my unique design, learn with joy, and walk my path with calm confidence.`,
    gratitudeWish: 'सबका अपना पथ, सबकी अपनी मंजिल',
  };

  db.members[memberIdx] = {
    ...member,
    ekasaReport,
    updatedAt: nowIso,
  };

  addAudit(
    req.authUser!.name,
    req.authUser!.role,
    'INIT_MANUAL_EKASA_REPORT',
    'Member',
    member.id,
    `Initialized editable manual 28-page EKASA report scaffold for ${member.name}`
  );
  saveDb(db);

  res.json({ ekasaReport, member: db.members[memberIdx] });
});

// Save counsellor edits to generated EKASA report on member record
app.patch('/api/members/:id/ekasa-report', requireAuth, requireCapability('report.draft'), (req: AuthenticatedRequest, res) => {
  const memberIdx = db.members.findIndex((m) => m.id === req.params.id);
  if (memberIdx === -1) {
    res.status(404).json({ error: 'Member not found.' });
    return;
  }

  const { ekasaReport, actor, actorRole } = req.body as {
    ekasaReport?: GeneratedEkasaReport;
    actor?: string;
    actorRole?: UserRole;
  };

  if (!ekasaReport || typeof ekasaReport !== 'object') {
    res.status(400).json({ error: 'ekasaReport payload is required.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const updatedEkasa: GeneratedEkasaReport = {
    ...ekasaReport,
    memberId: db.members[memberIdx].id,
    updatedAt: nowIso,
  };

  db.members[memberIdx] = {
    ...db.members[memberIdx],
    ekasaReport: updatedEkasa,
    updatedAt: nowIso,
  };

  addAudit(
    req.authUser!.name,
    req.authUser!.role,
    'UPDATE_EKASA_REPORT',
    'Member',
    db.members[memberIdx].id,
    `Saved edits to EKASA report for ${db.members[memberIdx].name}`
  );
  saveDb(db);

  res.json({ ekasaReport: updatedEkasa, member: db.members[memberIdx] });
});

const PERSONA_INSTRUCTIONS: Record<string, string> = {
  counsellor:
    'You are an experienced EKASA Holistic Counsellor at Arch Point Wellness, Jaipur. Explain DMIT brain dominance, DISC personality (Eagle/Peacock/Dove/Owl), VAK learning styles, and Multiple Intelligences warmly in practical, non-diagnostic language suitable for Indian parents, students, and adults. Never cite rigid competitive exam names or narrow job titles as prescriptions.',
  biometrics:
    'You are an EKASA Biometric Dermatoglyphics Specialist. Guide operators and clients on identifying the 20 pattern codes (W1-W11, L, R, L1, R1, X1-X4, W), locating Center of Finger (Core) and Delta (Triradius) landmarks, handling ulnar vs radial orientation on left/right hands, and interpreting ATD angles.',
  followup:
    'You are an EKASA Member Journey & Follow-up Coach. Craft warm, concise WhatsApp and phone call follow-up messages for 7/15/21/30/60/90/120-day check-ins, Counselling 1-3, BrainTap 1-3, and empathetic prospect conversion.',
  astrology:
    'You are an EKASA Vedic Astrology & Lo Shu Numerology Advisor. Interpret Moon Rashi, Nakshatra, Mahadasha, Moolank, Bhagyank, and Lo Shu Grid numbers constructively alongside DMIT strengths without fatalism.',
};

const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().min(1).max(12000),
      })
    )
    .min(1)
    .max(50),
  persona: z.enum(['counsellor', 'biometrics', 'followup', 'astrology']).default('counsellor'),
  modelTier: z.enum(['deep', 'complex', 'general', 'fast']).default('general'),
  memberContext: z.string().max(2500).optional(),
});

// Server-side Gemini AI: Multi-turn Counsellor & Specialist Chat
app.post('/api/ai/chat', requireAuth, requireCapability('ai.chat'), async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues.map((i) => i.message).join('; ') });
    return;
  }

  try {
    const { messages, persona, modelTier, memberContext } = parsed.data;
    const ai = getGeminiClient();

    let model = 'gemini-4-hydrogen';
    let thinkingLevel: ThinkingLevel | undefined;
    let tierLabel = 'General · Gemini 4 Hydrogen';

    if (modelTier === 'deep') {
      model = 'gemini-4-hydrogen';
      thinkingLevel = ThinkingLevel.XHIGH;
      tierLabel = 'Deep Reasoning · Gemini 4 Hydrogen (XHigh)';
    } else if (modelTier === 'complex') {
      model = 'gemini-4-hydrogen';
      thinkingLevel = ThinkingLevel.HIGH;
      tierLabel = 'Complex Interactive · Gemini 4 Hydrogen (High)';
    } else if (modelTier === 'fast') {
      model = 'gemini-3.5-flash-lite';
      tierLabel = 'Fast · Gemini 3.5 Flash Lite';
    }

    const baseInstruction = PERSONA_INSTRUCTIONS[persona] || PERSONA_INSTRUCTIONS.counsellor;
    const systemInstruction = memberContext
      ? `${baseInstruction}\n\nActive Member Context (for tailored guidance):\n${memberContext}`
      : baseInstruction;

    const chatContents = messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const { response, modelUsed: finalModel } = await generateContentWithFallback(ai, {
      primaryModel: model,
      fallbackModel: 'gemini-3.5-flash-lite',
      contents: chatContents,
      config: {
        systemInstruction,
        ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
      },
      retryPrimaryAttempts: 1,
    });
    const reply = (response.text || '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    res.json({
      reply,
      modelUsed: finalModel,
      tierLabel: finalModel !== model ? 'Fallback · Gemini 3.5 Flash Lite' : tierLabel,
    });
  } catch (err) {
    const info = parseGeminiErrorDetails(err);
    res.status(info.status).json({ error: info.message, code: info.isQuota ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_ERROR' });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const allowedVoices = new Set(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir']);

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      if (url.pathname === '/api/live-voice') {
        const wsToken = url.searchParams.get('token') || '';
        const wsUser = verifyAuthToken(wsToken, db);
        if (!wsUser || !hasCapability(wsUser.role, 'ai.chat')) {
          socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
          socket.destroy();
          return;
        }
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (clientWs, req) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const persona = url.searchParams.get('persona') || 'counsellor';
      const voiceParam = url.searchParams.get('voice') || 'Zephyr';
      const voiceName = allowedVoices.has(voiceParam) ? voiceParam : 'Zephyr';
      const memberHint = (url.searchParams.get('member') || '').slice(0, 300);

      const ai = getGeminiClient();
      const baseInstruction = PERSONA_INSTRUCTIONS[persona] || PERSONA_INSTRUCTIONS.counsellor;
      const systemInstruction = `${baseInstruction} Keep spoken answers clear, warm, and conversational (2-4 sentences at a time unless asked for detail).${
        memberHint ? ` Current member focus: ${memberHint}.` : ''
      }`;

      liveSession = await ai.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'ready', voiceName, model: 'gemini-4-live' }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ type: 'inputTranscript', text: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ type: 'outputTranscript', text: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ type: 'audio', data: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (err: unknown) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              const msg = err instanceof Error ? err.message : 'Live voice stream error';
              clientWs.send(JSON.stringify({ type: 'error', message: msg }));
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
            }
          },
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start Gemini Live session';
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', message: msg }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; data?: string; text?: string };
        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          liveSession.sendRealtimeInput({
            text: msg.text.trim(),
          });
        }
      } catch {
        // Ignore malformed client audio packet
      }
    });

    clientWs.on('close', () => {
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`EKASA platform server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
