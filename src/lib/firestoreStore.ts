import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  ActivityItem,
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

export type ChatPersonaId = 'counsellor' | 'biometrics' | 'followup' | 'astrology';
export type ChatModelTier = 'deep' | 'complex' | 'general' | 'fast';
export type LiveVoiceName = 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

export interface FirestoreChatSession {
  id: string;
  userId: string;
  persona: ChatPersonaId;
  modelTier: ChatModelTier;
  title: string;
  memberContextName?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FirestoreChatMessage {
  id: string;
  userId: string;
  sessionId: string;
  sender: 'user' | 'model';
  text: string;
  modelUsed: string;
  createdAt?: Timestamp | null;
}

export interface FirestoreVoiceLog {
  id: string;
  userId: string;
  persona: ChatPersonaId;
  voiceName: LiveVoiceName;
  durationSec: number;
  summary: string;
  transcriptCount: number;
  createdAt?: Timestamp | null;
}

export type WorkspaceRecordStatus =
  | 'New'
  | 'Captured'
  | 'Analysed'
  | 'Approved'
  | 'Report Sent'
  | 'Closed';

export interface FirestoreWorkspaceRecord {
  id: string;
  ownerId: string;
  memberNo: string;
  name: string;
  city: string;
  serviceTaken: string;
  status: WorkspaceRecordStatus;
  assessmentSummary?: string;
  tfrc?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
}

export function sanitizeFirestoreId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

const userProfilePromises = new Map<string, Promise<void>>();

export async function upsertUserProfile(user: User, preferredRole?: UserRole): Promise<void> {
  const userId = sanitizeFirestoreId(user.uid);
  const inflight = userProfilePromises.get(userId);
  if (inflight) return inflight;

  const task = (async () => {
    const path = `users/${userId}`;
    const ref = doc(db, 'users', userId);
    try {
      const snap = await getDoc(ref);
      const isBootstrapAdmin = user.email?.toLowerCase() === 'archpointskill@gmail.com';
      const safeRole: UserRole = isBootstrapAdmin
        ? preferredRole === 'Super Admin'
          ? 'Super Admin'
          : 'Admin'
        : preferredRole === 'Viewer'
          ? 'Viewer'
          : 'Counsellor';
      const cleanEmail = clampStr(user.email || 'user@ekasa.local', 180, 'user@ekasa.local');
      const cleanName = clampStr(user.displayName || user.email || 'EKASA User', 120, 'EKASA User');
      const cleanPhoto = user.photoURL ? clampStr(user.photoURL, 500) : '';

      if (!snap.exists()) {
        const payload: Record<string, unknown> = {
          uid: userId,
          email: cleanEmail,
          displayName: cleanName,
          role: safeRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanPhoto) {
          payload.photoURL = cleanPhoto;
        }
        await setDoc(ref, payload);
      } else {
        const prev = snap.data() as Record<string, unknown>;
        const validRoles = new Set([
          'Super Admin',
          'Admin',
          'Counsellor',
          'Operator',
          'Front desk',
          'Accounts',
          'Franchisee',
          'Viewer',
        ]);
        const hasTimestampCreatedAt = Boolean(
          prev.createdAt && typeof prev.createdAt === 'object' && 'seconds' in (prev.createdAt as object)
        );
        const allowedKeys = new Set(['uid', 'email', 'displayName', 'photoURL', 'role', 'createdAt', 'updatedAt']);
        const hasExtraKeys = Object.keys(prev).some((k) => !allowedKeys.has(k));
        const needsSchemaRepair =
          prev.uid !== userId ||
          !hasTimestampCreatedAt ||
          typeof prev.role !== 'string' ||
          !validRoles.has(prev.role) ||
          hasExtraKeys;

        if (needsSchemaRepair) {
          const repaired: Record<string, unknown> = {
            uid: userId,
            email: cleanEmail,
            displayName: cleanName,
            role: typeof prev.role === 'string' && validRoles.has(prev.role) ? prev.role : safeRole,
            createdAt: hasTimestampCreatedAt ? prev.createdAt : serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (cleanPhoto) {
            repaired.photoURL = cleanPhoto;
          }
          await setDoc(ref, repaired);
        } else {
          const patch: Record<string, unknown> = {
            displayName: cleanName,
            email: cleanEmail,
            updatedAt: serverTimestamp(),
          };
          if (cleanPhoto) {
            patch.photoURL = cleanPhoto;
          }
          await updateDoc(ref, patch);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      userProfilePromises.delete(userId);
    }
  })();

  userProfilePromises.set(userId, task);
  return task;
}

export function subscribeChatSessions(
  userId: string,
  onData: (sessions: FirestoreChatSession[]) => void
): () => void {
  const safeUid = sanitizeFirestoreId(userId);
  const path = `users/${safeUid}/chatSessions`;
  const q = query(collection(db, 'users', safeUid, 'chatSessions'), where('userId', '==', safeUid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as FirestoreChatSession)
        .sort((a, b) => {
          const ta = a.updatedAt?.toMillis?.() ?? 0;
          const tb = b.updatedAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeChatMessages(
  userId: string,
  sessionId: string,
  onData: (messages: FirestoreChatMessage[]) => void
): () => void {
  const safeUid = sanitizeFirestoreId(userId);
  const safeSid = sanitizeFirestoreId(sessionId);
  const path = `users/${safeUid}/chatSessions/${safeSid}/messages`;
  const q = query(
    collection(db, 'users', safeUid, 'chatSessions', safeSid, 'messages'),
    where('userId', '==', safeUid),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as FirestoreChatMessage)
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createChatSession(
  userId: string,
  persona: ChatPersonaId,
  modelTier: ChatModelTier,
  title: string,
  memberContextName?: string
): Promise<string> {
  const safeUid = sanitizeFirestoreId(userId);
  const sessionId = sanitizeFirestoreId(`chat_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${safeUid}/chatSessions/${sessionId}`;
  const payload: Record<string, unknown> = {
    id: sessionId,
    userId: safeUid,
    persona,
    modelTier,
    title: clampStr(title, 140, 'EKASA Session'),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (memberContextName) {
    payload.memberContextName = clampStr(memberContextName, 120);
  }
  try {
    await setDoc(doc(db, 'users', safeUid, 'chatSessions', sessionId), payload);
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChatSessionMeta(
  userId: string,
  sessionId: string,
  patch: Partial<Pick<FirestoreChatSession, 'title' | 'persona' | 'modelTier' | 'memberContextName'>>
): Promise<void> {
  const safeUid = sanitizeFirestoreId(userId);
  const safeSid = sanitizeFirestoreId(sessionId);
  const path = `users/${safeUid}/chatSessions/${safeSid}`;
  const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.title !== undefined) cleanPatch.title = clampStr(patch.title, 140, 'EKASA Session');
  if (patch.persona !== undefined) cleanPatch.persona = patch.persona;
  if (patch.modelTier !== undefined) cleanPatch.modelTier = patch.modelTier;
  if (patch.memberContextName !== undefined) {
    cleanPatch.memberContextName = clampStr(patch.memberContextName, 120);
  }
  try {
    await updateDoc(doc(db, 'users', safeUid, 'chatSessions', safeSid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function appendChatMessage(
  userId: string,
  sessionId: string,
  sender: 'user' | 'model',
  text: string,
  modelUsed: string
): Promise<string> {
  const safeUid = sanitizeFirestoreId(userId);
  const safeSid = sanitizeFirestoreId(sessionId);
  const msgId = sanitizeFirestoreId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${safeUid}/chatSessions/${safeSid}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'chatSessions', safeSid, 'messages', msgId), {
      id: msgId,
      userId: safeUid,
      sessionId: safeSid,
      sender,
      text: clampStr(text, 12000, '…'),
      modelUsed: clampStr(modelUsed, 64, 'gemini-4-hydrogen'),
      createdAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeVoiceLogs(
  userId: string,
  onData: (logs: FirestoreVoiceLog[]) => void
): () => void {
  const safeUid = sanitizeFirestoreId(userId);
  const path = `users/${safeUid}/voiceLogs`;
  const q = query(collection(db, 'users', safeUid, 'voiceLogs'), where('userId', '==', safeUid), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as FirestoreVoiceLog)
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveVoiceLog(
  userId: string,
  persona: ChatPersonaId,
  voiceName: LiveVoiceName,
  durationSec: number,
  summary: string,
  transcriptCount: number
): Promise<string> {
  const safeUid = sanitizeFirestoreId(userId);
  const logId = sanitizeFirestoreId(`vlog_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${safeUid}/voiceLogs/${logId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'voiceLogs', logId), {
      id: logId,
      userId: safeUid,
      persona,
      voiceName,
      durationSec: Math.max(0, Math.min(7200, Math.round(durationSec))),
      summary: clampStr(summary, 4000, 'Live voice session completed.'),
      transcriptCount: Math.max(0, Math.min(500, Math.round(transcriptCount))),
      createdAt: serverTimestamp(),
    });
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeWorkspaceRecords(
  userId: string,
  onData: (records: FirestoreWorkspaceRecord[]) => void
): () => void {
  const safeUid = sanitizeFirestoreId(userId);
  const path = 'workspaceRecords';
  const q = query(collection(db, 'workspaceRecords'), where('ownerId', '==', safeUid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as FirestoreWorkspaceRecord)
        .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
      onData(rows);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function deriveMemberStatus(m: Member, assess?: Assessment): WorkspaceRecordStatus {
  if (m.isClosed || m.counselling1Status?.trim().toLowerCase() === 'done') return 'Closed';
  if (m.reportGivenDate) return 'Report Sent';
  if (assess?.locked) return 'Approved';
  if (assess?.dmitResults) return 'Analysed';
  if (assess) return 'Captured';
  return 'New';
}

export async function syncMembersToFirestore(
  userId: string,
  members: Member[],
  assessments: Assessment[]
): Promise<number> {
  const safeUid = sanitizeFirestoreId(userId);
  const subset = members.filter((m) => !m.dpdpDeleted).slice(0, 20);
  let synced = 0;

  for (const m of subset) {
    const recordId = sanitizeFirestoreId(`${safeUid}_${m.id}`);
    const path = `workspaceRecords/${recordId}`;
    const ref = doc(db, 'workspaceRecords', recordId);
    const assess = assessments.find((a) => a.memberId === m.id);
    const status = deriveMemberStatus(m, assess);
    const topMiText = assess?.dmitResults
      ? assess.dmitResults.multipleIntelligences
          .slice(0, 2)
          .map((mi) => mi.label)
          .join(', ')
      : '';
    const summaryText = assess?.dmitResults
      ? clampStr(
          `${assess.dmitResults.disc.primary} · VAK ${assess.dmitResults.vak.primary} · Top MI ${topMiText}`,
          500
        )
      : '';
    const tfrcVal =
      typeof assess?.dmitResults?.tfrc === 'number'
        ? Math.max(0, Math.min(600, Math.round(assess.dmitResults.tfrc)))
        : undefined;

    try {
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        const docPayload: Record<string, unknown> = {
          id: recordId,
          ownerId: safeUid,
          memberNo: clampStr(m.memberNo || m.id, 40, 'APG/NEW'),
          name: clampStr(m.name, 120, 'Member'),
          city: clampStr(m.city || 'Jaipur', 80),
          serviceTaken: clampStr(m.serviceTaken || 'EKASA Seed', 80, 'EKASA Seed'),
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (summaryText) docPayload.assessmentSummary = summaryText;
        if (tfrcVal !== undefined) docPayload.tfrc = tfrcVal;
        await setDoc(ref, docPayload);
        synced += 1;
      } else {
        const cur = existingSnap.data() as FirestoreWorkspaceRecord;
        if (cur.status === 'Closed') continue;
        const patch: Record<string, unknown> = {
          name: clampStr(m.name, 120, 'Member'),
          city: clampStr(m.city || 'Jaipur', 80),
          serviceTaken: clampStr(m.serviceTaken || 'EKASA Seed', 80, 'EKASA Seed'),
          status,
          updatedAt: serverTimestamp(),
        };
        if (summaryText) patch.assessmentSummary = summaryText;
        if (tfrcVal !== undefined) patch.tfrc = tfrcVal;
        await updateDoc(ref, patch);
        synced += 1;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return synced;
}

export type EkasaCloudCollection =
  | 'members'
  | 'assessments'
  | 'reports'
  | 'sessions'
  | 'slotRequests'
  | 'activities'
  | 'payments'
  | 'prospects'
  | 'settings';

export interface CloudWorkspaceSnapshot {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  counsellingSessions: CounsellingSession[];
  slotRequests: SlotBookingRequest[];
  activities: ActivityItem[];
  payments: PaymentRecord[];
  prospects: ProspectRecord[];
  settings?: SettingsConfig;
}

const ensuredWorkspaceRoots = new Set<string>();
const workspaceRootPromises = new Map<string, Promise<string>>();

function isLargeDataUrl(value: string): boolean {
  return /^data:[a-z0-9/+.-]+;base64,/i.test(value) || (value.startsWith('data:') && value.length > 500);
}

function cleanForFirestore(value: unknown, depth = 0): unknown {
  if (value === undefined || depth > 20) return undefined;
  if (value === null) return null;
  if (typeof value === 'string') {
    if (isLargeDataUrl(value)) return undefined;
    return value.length > 35000 ? value.slice(0, 35000) : value;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const item of value) {
      const cleaned = cleanForFirestore(item, depth + 1);
      if (cleaned !== undefined) out.push(cleaned);
    }
    return out;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (
        k === 'photoDataUrl' ||
        k === 'coverPhotoUrl' ||
        k === 'imageDataUrl' ||
        k === 'enhancedImageDataUrl' ||
        k === 'leftImageDataUrl' ||
        k === 'rightImageDataUrl' ||
        k === 'sampleImageDataUrl'
      ) {
        if (typeof v === 'string' && isLargeDataUrl(v)) {
          continue;
        }
      }
      const cleaned = cleanForFirestore(v, depth + 1);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

export async function ensureEkasaWorkspaceRoot(user: User): Promise<string> {
  const safeUid = sanitizeFirestoreId(user.uid);
  if (ensuredWorkspaceRoots.has(safeUid)) return safeUid;
  const inflight = workspaceRootPromises.get(safeUid);
  if (inflight) return inflight;

  const promise = (async () => {
    const path = `ekasaWorkspaces/${safeUid}`;
    const ref = doc(db, 'ekasaWorkspaces', safeUid);
    try {
      const snap = await getDoc(ref);
      const email = clampStr(user.email || 'admin@ekasa.local', 180, 'admin@ekasa.local');
      const displayName = clampStr(user.displayName || user.email || 'EKASA Workspace', 120, 'EKASA Workspace');
      if (!snap.exists()) {
        await setDoc(ref, {
          id: safeUid,
          ownerId: safeUid,
          email,
          displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          email,
          displayName,
          updatedAt: serverTimestamp(),
        });
      }
      ensuredWorkspaceRoots.add(safeUid);
      return safeUid;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      workspaceRootPromises.delete(safeUid);
    }
  })();

  workspaceRootPromises.set(safeUid, promise);
  return promise;
}

async function upsertEkasaCloudDoc(
  user: User,
  subCollection: EkasaCloudCollection,
  rawId: string,
  label: string,
  clientUpdatedAt: string,
  payload: unknown
): Promise<void> {
  const safeUid = await ensureEkasaWorkspaceRoot(user);
  const safeId = sanitizeFirestoreId(rawId);
  const path = `ekasaWorkspaces/${safeUid}/${subCollection}/${safeId}`;
  const ref = doc(db, 'ekasaWorkspaces', safeUid, subCollection, safeId);
  const cleaned = cleanForFirestore(payload) as Record<string, unknown> | undefined;
  if (!cleaned || Object.keys(cleaned).length === 0) return;

  const safeLabel = clampStr(label, 160, safeId);
  const safeClientUpdatedAt = clampStr(clientUpdatedAt || new Date().toISOString(), 64, new Date().toISOString());

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: safeId,
        ownerId: safeUid,
        label: safeLabel,
        clientUpdatedAt: safeClientUpdatedAt,
        record: cleaned,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        label: safeLabel,
        clientUpdatedAt: safeClientUpdatedAt,
        record: cleaned,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMemberToFirestore(user: User, member: Member): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'members',
    member.id,
    `${member.memberNo || 'APG'} · ${member.name}`,
    member.updatedAt || member.createdAt || new Date().toISOString(),
    member
  );
}

export async function saveAssessmentToFirestore(user: User, assessment: Assessment): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'assessments',
    assessment.id,
    `Assessment · ${assessment.memberId}`,
    assessment.updatedAt || assessment.createdAt || new Date().toISOString(),
    assessment
  );
}

export async function saveReportToFirestore(user: User, report: ReportRecord): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'reports',
    report.id,
    `${report.reportNo} · ${report.memberName}`,
    report.updatedAt || report.createdAt || new Date().toISOString(),
    report
  );
}

export async function saveCounsellingSessionToFirestore(
  user: User,
  session: CounsellingSession
): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'sessions',
    session.id,
    `${session.memberName} · ${session.scheduledDate}`,
    session.updatedAt || session.createdAt || new Date().toISOString(),
    session
  );
}

export async function saveActivityToFirestore(user: User, activity: ActivityItem): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'activities',
    activity.id,
    `${activity.type} · ${activity.memberName}`,
    activity.completedDate || activity.dueDate || new Date().toISOString(),
    activity
  );
}

export async function savePaymentToFirestore(user: User, payment: PaymentRecord): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'payments',
    payment.id,
    `${payment.memberName} · ₹${payment.amount}`,
    payment.date || new Date().toISOString(),
    payment
  );
}

export async function saveProspectToFirestore(user: User, prospect: ProspectRecord): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'prospects',
    prospect.id,
    `${prospect.name} (${prospect.status})`,
    prospect.nextFollowUp || new Date().toISOString(),
    prospect
  );
}

export async function saveSlotRequestToFirestore(
  user: User,
  request: SlotBookingRequest
): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'slotRequests',
    request.id,
    `${request.serviceType} · ${request.memberName} (${request.status})`,
    request.updatedAt || request.createdAt || new Date().toISOString(),
    request
  );
}

export async function saveSettingsToFirestore(user: User, settings: SettingsConfig): Promise<void> {
  await upsertEkasaCloudDoc(
    user,
    'settings',
    'platform',
    'EKASA Platform Settings',
    new Date().toISOString(),
    settings
  );
}

async function readCloudCollection<T>(
  safeUid: string,
  subCollection: EkasaCloudCollection
): Promise<T[]> {
  const path = `ekasaWorkspaces/${safeUid}/${subCollection}`;
  try {
    const q = query(
      collection(db, 'ekasaWorkspaces', safeUid, subCollection),
      where('ownerId', '==', safeUid),
      limit(500)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => (d.data() as { record?: T })?.record)
      .filter((r): r is T => Boolean(r));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllCloudRecordsFromFirestore(user: User): Promise<CloudWorkspaceSnapshot> {
  const safeUid = sanitizeFirestoreId(user.uid);
  await ensureEkasaWorkspaceRoot(user);

  const [
    members,
    assessments,
    reports,
    counsellingSessions,
    slotRequests,
    activities,
    payments,
    prospects,
    settingsList,
  ] = await Promise.all([
    readCloudCollection<Member>(safeUid, 'members'),
    readCloudCollection<Assessment>(safeUid, 'assessments'),
    readCloudCollection<ReportRecord>(safeUid, 'reports'),
    readCloudCollection<CounsellingSession>(safeUid, 'sessions'),
    readCloudCollection<SlotBookingRequest>(safeUid, 'slotRequests'),
    readCloudCollection<ActivityItem>(safeUid, 'activities'),
    readCloudCollection<PaymentRecord>(safeUid, 'payments'),
    readCloudCollection<ProspectRecord>(safeUid, 'prospects'),
    readCloudCollection<SettingsConfig>(safeUid, 'settings'),
  ]);

  return {
    members,
    assessments,
    reports,
    counsellingSessions,
    slotRequests,
    activities,
    payments,
    prospects,
    settings: settingsList[0],
  };
}
