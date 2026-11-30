import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { buildSeedDatabase } from './server/seedParser.ts';
import type {
  ActivityItem,
  Assessment,
  AuditLogEntry,
  EkasaDatabase,
  FingerCode,
  FingerInput,
  Member,
  PatternCode,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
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

function ensureDb(): EkasaDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seeded = buildSeedDatabase();
    saveDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as EkasaDatabase;
  } catch {
    const seeded = buildSeedDatabase();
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
  actor: z.string().optional().default('Front desk'),
  actorRole: z.string().optional().default('Front desk'),
});

const app = express();
app.use(express.json({ limit: '25mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, membersCount: db.members.length });
});

// Public Maps browser config (only public browser key)
app.get('/api/config/maps', (_req, res) => {
  const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
  res.json({ apiKey });
});

// Bootstrap entire workspace state
app.get('/api/bootstrap', (_req, res) => {
  res.json(db);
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
app.post('/api/members', (req, res) => {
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
      res.status(409).json({
        error: `Potential duplicate member found: ${existing.name} (${existing.memberNo}) with same mobile and DOB.`,
        existingMember: existing,
      });
      return;
    }
  }

  const { memberNo } = nextMemberNo();
  const todayIso = toIsoDate(new Date());
  const firstSession = data.firstSessionDate || todayIso;
  const maxSno = db.members.reduce((acc, m) => Math.max(acc, m.sno), 0);

  const member: Member = {
    id: `mem-${Date.now()}`,
    sno: maxSno + 1,
    memberNo,
    inquiryDate: todayIso,
    name: data.name.trim(),
    gender: data.gender,
    modeOfInquiry: data.modeOfInquiry,
    referredBy: data.referredBy,
    role: data.role,
    vertical: data.vertical,
    serviceTaken: data.serviceTaken,
    paymentAmount: data.paymentAmount,
    paymentDue: data.paymentDue,
    paymentRaw: data.paymentDue > 0 ? `${data.paymentAmount} paid / ${data.paymentDue} due` : String(data.paymentAmount || ''),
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
  };

  db.members.unshift(member);

  if (data.paymentAmount > 0) {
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
    data.actor,
    (data.actorRole as UserRole) || 'Front desk',
    'CREATE_MEMBER',
    'Member',
    member.id,
    `Created member ${member.name} (${member.memberNo}) for ${member.serviceTaken}`
  );
  saveDb(db);
  res.status(201).json({ member, exceptions: db.exceptions });
});

app.patch('/api/members/:id', (req, res) => {
  const idx = db.members.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const existing = db.members[idx];
  const patch = req.body as Partial<Member> & { actor?: string; actorRole?: UserRole };
  const updated: Member = {
    ...existing,
    ...patch,
    mobileNormalized: patch.mobile ? normalizeMobileIN(patch.mobile) : existing.mobileNormalized,
    updatedAt: new Date().toISOString(),
  };

  const tat = computeTatMetrics(updated, db.settings.tatTargetDays, db.settings.tatPromiseDays);
  updated.tatDays = tat.tatDays;

  db.members[idx] = updated;
  addAudit(
    patch.actor || 'EKASA Staff',
    patch.actorRole || 'Counsellor',
    'UPDATE_MEMBER',
    'Member',
    updated.id,
    `Updated profile for ${updated.name} (${updated.memberNo})`
  );
  saveDb(db);
  res.json({ member: updated });
});

// DPDP Export
app.get('/api/members/:id/export', (req, res) => {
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
app.delete('/api/members/:id', (req, res) => {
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
    'Privacy Officer',
    'Admin',
    'DPDP_ERASURE',
    'Privacy',
    m.id,
    `Anonymized personal & biometric data for ${m.memberNo} under DPDP erasure request`
  );
  saveDb(db);
  res.json({ ok: true, member: db.members[idx] });
});

// Save or Lock Assessment + Run DMIT + Astro + Numerology
app.post('/api/assessments', (req, res) => {
  const { memberId, fingers, atd, dmitOptions, lock, handwriting, actor, actorRole } = req.body as {
    memberId: string;
    fingers: Record<FingerCode, FingerInput>;
    atd: Assessment['atd'];
    dmitOptions?: { cqAqMode?: 'calculation' | 'values_tab' };
    lock?: boolean;
    handwriting?: Assessment['handwriting'];
    actor?: string;
    actorRole?: UserRole;
  };

  const memberIdx = db.members.findIndex((m) => m.id === memberId);
  if (memberIdx === -1) {
    res.status(404).json({ error: 'Member not found' });
    return;
  }
  const member = db.members[memberIdx];
  const existingIdx = db.assessments.findIndex((a) => a.memberId === memberId);
  const existing = existingIdx >= 0 ? db.assessments[existingIdx] : undefined;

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

  const nowIso = new Date().toISOString();
  const assessment: Assessment = {
    id: existing?.id || `asm-${member.id}`,
    memberId: member.id,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    locked: Boolean(lock ?? existing?.locked),
    lockedAt: lock ? nowIso : existing?.lockedAt,
    lockedBy: lock ? actor || 'Operator' : existing?.lockedBy,
    fingers,
    atd,
    dmitOptions: { cqAqMode },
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

  db.members[memberIdx] = {
    ...member,
    assessmentId: assessment.id,
    personalityType: dmitResults.disc.label,
    updatedAt: nowIso,
  };

  // Auto-ensure draft report exists once locked
  if (assessment.locked && !db.reports.some((r) => r.memberId === member.id)) {
    const templateType = recommendTemplateForMember(member);
    const seqPart = member.memberNo.replace(/[^0-9]/g, '') || String(member.sno);
    const rep: ReportRecord = {
      id: `rep-${member.id}`,
      reportNo: `EK-2026-${seqPart.padStart(4, '0')}`,
      memberId: member.id,
      memberNo: member.memberNo,
      memberName: member.name,
      templateType,
      status: 'Draft',
      counsellorNotes: `Strengths highlight ${dmitResults.disc.label} temperament with primary ${dmitResults.vak.primary} learning modality. Top intelligence areas: ${[
        ...dmitResults.multipleIntelligences,
      ]
        .sort((a, b) => a.rank - b.rank)
        .slice(0, 2)
        .map((m) => m.label)
        .join(' and ')}.`,
      parentNote: 'Encourage rhythmic practice and celebrate genuine curiosity without comparison.',
      remedialPlan: buildDefaultRemedialPlan(dmitResults),
      coverPhotoUrl: member.photoDataUrl,
      bannedTermWarnings: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      versions: [
        {
          version: 1,
          createdAt: nowIso,
          author: actor || 'Operator',
          status: 'Draft',
          counsellorNotes: 'Initial auto-draft generated from locked DMIT engine results.',
        },
      ],
    };
    db.reports.unshift(rep);
    db.members[memberIdx].reportId = rep.id;
  }

  addAudit(
    actor || 'Operator',
    actorRole || 'Operator',
    assessment.locked ? 'LOCK_ASSESSMENT' : 'SAVE_ASSESSMENT',
    'Assessment',
    assessment.id,
    `${assessment.locked ? 'Locked & computed' : 'Saved'} assessment for ${member.name} (${member.memberNo})`
  );
  saveDb(db);
  res.json({ assessment, member: db.members[memberIdx] });
});

// Create or Update Report
app.post('/api/reports', (req, res) => {
  const {
    memberId,
    templateType,
    counsellorNotes,
    parentNote,
    remedialPlan,
    coverPhotoUrl,
    status,
    sentVia,
    actor,
    actorRole,
  } = req.body as Partial<ReportRecord> & {
    memberId: string;
    actor?: string;
    actorRole?: UserRole;
  };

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

// Activities & Follow-ups
app.post('/api/activities', (req, res) => {
  const item: ActivityItem = {
    id: `act-${Date.now()}`,
    ...req.body,
  };
  db.activities.unshift(item);
  addAudit(
    req.body.actor || 'Team',
    req.body.actorRole || 'Counsellor',
    'CREATE_ACTIVITY',
    'Member',
    item.memberId || item.id,
    `Scheduled ${item.type} for ${item.memberName}`
  );
  saveDb(db);
  res.status(201).json({ activity: item });
});

app.patch('/api/activities/:id', (req, res) => {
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
    req.body.actor || 'Team',
    req.body.actorRole || 'Counsellor',
    'UPDATE_ACTIVITY',
    'Member',
    updated.memberId || updated.id,
    `${updated.type} marked ${updated.status} for ${updated.memberName}`
  );
  saveDb(db);
  res.json({ activity: updated });
});

// Payments
app.post('/api/payments', (req, res) => {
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
    req.body.actor || 'Accounts',
    req.body.actorRole || 'Accounts',
    'CREATE_PAYMENT',
    'Payment',
    payment.id,
    `Recorded ₹${payment.amount} (${payment.modeOfPayment}) for ${payment.memberName}`
  );
  saveDb(db);
  res.status(201).json({ payment });
});

app.patch('/api/payments/:id', (req, res) => {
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
    req.body.actor || 'Accounts',
    req.body.actorRole || 'Accounts',
    'UPDATE_PAYMENT',
    'Payment',
    updated.id,
    `Updated payment for ${updated.memberName} (${updated.paymentStatus})`
  );
  saveDb(db);
  res.json({ payment: updated });
});

// Prospects + Convert to Member
app.post('/api/prospects', (req, res) => {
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
    req.body.actor || 'Front desk',
    req.body.actorRole || 'Front desk',
    'CREATE_PROSPECT',
    'Prospect',
    prospect.id,
    `Added prospect ${prospect.name}`
  );
  saveDb(db);
  res.status(201).json({ prospect });
});

app.patch('/api/prospects/:id', (req, res) => {
  const idx = db.prospects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Prospect not found' });
    return;
  }
  db.prospects[idx] = { ...db.prospects[idx], ...req.body };
  saveDb(db);
  res.json({ prospect: db.prospects[idx] });
});

app.post('/api/prospects/:id/convert', (req, res) => {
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
    req.body.actor || 'Front desk',
    req.body.actorRole || 'Front desk',
    'CONVERT_PROSPECT',
    'Prospect',
    pros.id,
    `Converted prospect ${pros.name} to member ${memberNo}`
  );
  saveDb(db);
  res.json({ member, prospect: db.prospects[idx], exceptions: db.exceptions });
});

// Weekly Thursday Overview
app.post('/api/weekly-overview', (req, res) => {
  const row = req.body as WeeklyOverviewRow;
  const idx = db.weeklyOverview.findIndex((w) => w.thursdayDate === row.thursdayDate);
  if (idx >= 0) {
    db.weeklyOverview[idx] = { ...db.weeklyOverview[idx], ...row };
  } else {
    db.weeklyOverview.unshift({ ...row, id: `wk-${row.thursdayDate}` });
  }
  addAudit('Admin', 'Admin', 'UPDATE_THURSDAY', 'Settings', row.thursdayDate, `Updated Thursday overview for ${row.thursdayDate}`);
  saveDb(db);
  res.json({ weeklyOverview: db.weeklyOverview });
});

// Settings & Workspace audit logging
app.patch('/api/settings', (req, res) => {
  db.settings = { ...db.settings, ...req.body };
  addAudit(
    req.body.actor || 'Admin',
    req.body.actorRole || 'Admin',
    'UPDATE_SETTINGS',
    'Settings',
    'settings',
    'Updated platform settings'
  );
  saveDb(db);
  res.json({ settings: db.settings });
});

app.post('/api/audit', (req, res) => {
  addAudit(
    req.body.actor || 'Workspace User',
    req.body.role || 'Counsellor',
    req.body.action || 'WORKSPACE_ACTION',
    req.body.targetType || 'Workspace',
    req.body.targetId || 'google',
    req.body.summary || 'Google Workspace action completed'
  );
  saveDb(db);
  res.json({ ok: true, auditLog: db.auditLog });
});

// Server-side Gemini AI: Fingerprint pattern + core/delta/RC analysis
app.post('/api/ai/fingerprint-analyze', async (req, res) => {
  try {
    const { imageBase64, mimeType, fingerCode, ruleHint } = req.body as {
      imageBase64: string;
      mimeType?: string;
      fingerCode: FingerCode;
      ruleHint?: string;
    };
    if (!imageBase64) {
      res.status(400).json({ error: 'Fingerprint image is required.' });
      return;
    }

    const ai = getGeminiClient();
    const cleanedBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/png',
              data: cleanedBase64,
            },
          },
          {
            text: `Analyze this dermatoglyphic fingerprint scan for finger ${fingerCode}.
Classify it into the EKASA 20-code pattern set: W1, W2, W3, W4, W5, W6, W7, W8, W9, W10, W11, L, R, L1, R1, X1, X2, X3, X4, W.
Note hand orientation rule: L=Ulnar Loop (opens toward pinky), R=Radial Loop (opens toward thumb).
${ruleHint ? `Operator note/hint: ${ruleHint}` : ''}
Provide top 3 candidate codes with confidence (0..1), normalized coreXY and deltaXY coordinates (0..100 percent within image), suggested ridge count (integer 0..35, 0 if Arch X1/X2), a short rule hint, and any scan quality warnings.`,
          },
        ],
      },
      config: {
        systemInstruction:
          'You are an expert biometric dermatoglyphics analyst assisting a trained EKASA operator. Never invent certainty when image contrast is poor; reflect true uncertainty in confidence and warnings.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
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
    const result = JSON.parse(jsonText);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini fingerprint analysis failed';
    res.status(502).json({ error: message });
  }
});

// Server-side Gemini AI: Handwriting graphology analysis
app.post('/api/ai/handwriting-analyze', async (req, res) => {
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
    const cleanedBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/png',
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
    const message = err instanceof Error ? err.message : 'Gemini handwriting analysis failed';
    res.status(502).json({ error: message });
  }
});

// Server-side Gemini AI: Counsellor report notes assist
app.post('/api/ai/notes-assist', async (req, res) => {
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
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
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
    const message = err instanceof Error ? err.message : 'Gemini notes assist failed';
    res.status(502).json({ error: message });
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

  app.listen(port, '0.0.0.0', () => {
    console.log(`EKASA platform server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
