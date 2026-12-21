import type { Member, TatBucket } from '../types/ekasa.ts';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateIN(isoOrRaw?: string | null): string {
  if (!isoOrRaw) return '—';
  const parsed = parseFlexibleDate(isoOrRaw);
  if (!parsed) return isoOrRaw.trim() || '—';
  const [y, m, d] = parsed.split('-').map(Number);
  if (!y || !m || !d) return '—';
  return `${String(d).padStart(2, '0')}-${MONTHS_SHORT[m - 1]}-${y}`;
}

export function parseFlexibleDate(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === '--') return undefined;

  // Already YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // DD-MMM-YYYY or DD-MMM-YY or "26 March,26" or "4, May, 2026" or "24th april 1981"
  const normalized = cleaned
    .replace(/(\d+)(st|nd|rd|th)/gi, '$1')
    .replace(/,/g, ' ')
    .replace(/\./g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  const textMatch = normalized.match(/^(\d{1,2})[\s\-/]+([A-Za-z]+)[\s\-/]+(\d{2,4})$/);
  if (textMatch) {
    const d = Number(textMatch[1]);
    const monIdx = MONTH_MAP[textMatch[2].toLowerCase()];
    let y = Number(textMatch[3]);
    if (y < 100) y += y > 40 ? 1900 : 2000;
    if (y > 2100 && String(y).startsWith('202')) y = 2026; // fix typo like 17-07-20226
    if (monIdx !== undefined && d >= 1 && d <= 31) {
      return `${y}-${String(monIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY or DD.MM.YY
  const numMatch = normalized.match(/^(\d{1,2})[\-/](\d{1,2})[\-/](\d{2,5})$/);
  if (numMatch) {
    const d = Number(numMatch[1]);
    const m = Number(numMatch[2]);
    let y = Number(numMatch[3]);
    if (y < 100) y += y > 40 ? 1900 : 2000;
    if (y === 20226) y = 2026;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return undefined;
}

export function normalizeMobileIN(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return undefined;
  const ten = digits.length >= 10 ? digits.slice(-10) : digits;
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  }
  return raw.trim();
}

export function mobileDigits10(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function formatCurrencyINR(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return '₹0';
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function parseCurrencyINR(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/,/g, '');
  const match = cleaned.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

export function titleCase(str?: string | null): string {
  if (!str) return '';
  return str
    .trim()
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export function diffDaysISO(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeTatMetrics(
  member: Pick<Member, 'firstSessionDate' | 'reportGivenDate' | 'serviceTaken' | 'isClosed'>,
  targetDays = 3,
  promiseDays = 5,
  referenceTodayIso = toIsoDate(new Date())
): { tatDays: number | null; bucket: TatBucket; label: string } {
  if (member.isClosed) {
    return { tatDays: null, bucket: 'CLOSED', label: 'Closed · No Action' };
  }

  const service = (member.serviceTaken || '').toLowerCase();
  const isReportService =
    !service ||
    service.includes('ekasa') ||
    service.includes('dmit') ||
    service.includes('seed') ||
    service.includes('flower') ||
    service.includes('holistic') ||
    service.includes('elite') ||
    service.includes('blossom');

  if (!isReportService) {
    return { tatDays: null, bucket: 'PENDING', label: 'Session service' };
  }

  if (!member.firstSessionDate) {
    return { tatDays: null, bucket: 'PENDING', label: 'No session date' };
  }

  if (member.reportGivenDate) {
    const days = Math.max(0, diffDaysISO(member.firstSessionDate, member.reportGivenDate));
    if (days <= targetDays) {
      return { tatDays: days, bucket: 'BEFORE', label: `Before Time (${days}d)` };
    }
    if (days <= promiseDays) {
      return { tatDays: days, bucket: 'ON_TIME', label: `On Time (${days}d)` };
    }
    return { tatDays: days, bucket: 'DELAYED', label: `Delayed (${days}d)` };
  }

  const elapsed = Math.max(0, diffDaysISO(member.firstSessionDate, referenceTodayIso));
  if (elapsed <= promiseDays) {
    return { tatDays: elapsed, bucket: 'IN_PROGRESS', label: `In Progress (${elapsed}d)` };
  }
  return { tatDays: elapsed, bucket: 'OVERDUE', label: `Overdue (${elapsed}d)` };
}

export function calculateAgeYears(dobIso?: string, refDateIso = toIsoDate(new Date())): number | null {
  if (!dobIso) return null;
  const dob = new Date(`${dobIso}T00:00:00Z`);
  const ref = new Date(`${refDateIso}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) return null;
  let age = ref.getUTCFullYear() - dob.getUTCFullYear();
  const mDiff = ref.getUTCMonth() - dob.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && ref.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
}
