import QRCode from 'qrcode';
import type { DmitResults, Member, ReportRecord, ReportTemplateType } from '../types/ekasa.ts';
import { formatDateIN } from './formatters.ts';
import { APW_LOGO_PRINT_SVG } from '../components/ApwLogo.tsx';

export const DEFAULT_BANNED_TERMS = [
  'NEET',
  'JEE',
  'UPSC',
  'IAS',
  'IPS',
  'CA',
  'Chartered Accountant',
  'Doctor',
  'Surgeon',
  'Lawyer',
  'IIT',
  'AIIMS',
  'NDA',
  'MBBS',
];

export const EKASA_DISCLAIMER_TEXT =
  'EKASA Seed, EKASA Flower, and DMIT assessments are holistic developmental and self-awareness guidance tools combining dermatoglyphic pattern mapping with reflective counselling. They do not diagnose medical/psychiatric conditions or prescribe specific competitive exams or fixed job titles; broad exploratory directions are offered for family dialogue and guided growth.';

export const EKASA_FOOTER_LINE =
  'www.ekasa.life · contact@ekasa.in · +91 96943 00555 · Instagram @ekasa.life · 92/64, Patel Marg, Sector 9, Mansarovar, Jaipur 302020';

export function lintReportBannedTerms(
  text: string,
  bannedTerms: string[] = DEFAULT_BANNED_TERMS
): string[] {
  if (!text) return [];
  const found: string[] = [];
  for (const term of bannedTerms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(text)) {
      found.push(term);
    }
  }
  return found;
}

export function broadDirectionForCareer(rawCareer: string): string {
  const lower = rawCareer.toLowerCase();
  if (lower.includes('medical') || lower.includes('life science')) {
    return 'Healthcare, Life Sciences & Applied Research';
  }
  if (lower.includes('engineering') || lower.includes('computer')) {
    return 'Technology, Systems & Applied Engineering';
  }
  if (lower.includes('banking') || lower.includes('commerce')) {
    return 'Finance, Economic Strategy & Enterprise Stewardship';
  }
  if (lower.includes('law') || lower.includes('public')) {
    return 'Governance, Policy & Civic Leadership';
  }
  if (lower.includes('design') || lower.includes('music') || lower.includes('choreo')) {
    return 'Creative Arts, Design & Expressive Media';
  }
  if (lower.includes('psychology') || lower.includes('education')) {
    return 'Human Development, Education & Guidance';
  }
  return rawCareer;
}

export async function generateVerificationQrSvg(verifyUrl: string): Promise<string> {
  try {
    return await QRCode.toString(verifyUrl, {
      type: 'svg',
      margin: 1,
      width: 112,
      color: { dark: '#4F1519', light: '#FFFFFF' },
    });
  } catch {
    return '';
  }
}

export function buildDefaultRemedialPlan(dmit?: DmitResults): string[] {
  if (!dmit) {
    return [
      '20 minutes daily mindful breathing and structured journaling before evening study/work.',
      'Weekly 1-on-1 family reflection circle aligned to natural learning pace.',
      'BrainTap relaxation cadence paired with 7/15/30-day milestone check-ins.',
    ];
  }
  const vakTip =
    dmit.vak.primary === 'Visual'
      ? 'Use mind-maps, colour-coded flowcharts, and spatial sketches during core learning.'
      : dmit.vak.primary === 'Auditory'
      ? 'Use spoken summaries, peer discussion, and rhythmic recitation to anchor recall.'
      : 'Pair learning with hands-on models, movement breaks, and tactile prototyping.';

  const topMi = [...dmit.multipleIntelligences].sort((a, b) => a.rank - b.rank)[0];
  return [
    vakTip,
    `Cultivate top strength (${topMi?.label ?? 'Core Intelligence'} · ${topMi?.pct ?? 0}%) through weekly creative projects rather than rote pressure.`,
    `Perception cadence (${dmit.atd.band}, ATD ${dmit.atd.finalDeg}°): match session pacing with calm transition windows and BrainTap neural rest.`,
  ];
}

export function buildReportPrintHtml(
  member: Member,
  report: ReportRecord,
  dmit?: DmitResults,
  qrSvg = ''
): string {
  const top3Mi = dmit
    ? [...dmit.multipleIntelligences].sort((a, b) => a.rank - b.rank).slice(0, 3)
    : [];
  const top3Careers = dmit
    ? [...dmit.careerDomains]
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((c) => broadDirectionForCareer(c.name))
    : [];

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${report.reportNo} - ${member.name} (${report.templateType})</title>
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; color: #1A1A1A; margin: 0; padding: 28px; background: #fff; }
    .header { border-bottom: 2px solid #6B1E24; padding-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 22px; font-weight: 700; color: #6B1E24; letter-spacing: 0.04em; }
    .sub { font-size: 12px; color: #6E655C; }
    .section { margin-top: 18px; border: 1px solid #E7DFCF; border-radius: 10px; padding: 14px 16px; }
    .section h3 { margin: 0 0 8px; color: #4F1519; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .kpi { background: #FAF6EF; border: 1px solid #E7DFCF; border-radius: 8px; padding: 10px; }
    .kpi .lbl { font-size: 11px; color: #6E655C; }
    .kpi .val { font-size: 18px; font-weight: 700; color: #6B1E24; margin-top: 2px; }
    .footer { margin-top: 24px; border-top: 1px solid #E7DFCF; padding-top: 10px; font-size: 11px; color: #6E655C; }
  </style>
</head>
<body>
  <div class="header">
    <div style="display:flex;align-items:center;gap:14px">
      ${APW_LOGO_PRINT_SVG}
      <div>
        <div class="brand">EKASA · ${report.templateType}</div>
        <div class="sub">Science, Soul &amp; Self in Harmony · Jaipur</div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-weight:700;color:#6B1E24">${report.reportNo}</div>
      <div class="sub">Member ${member.memberNo} · ${formatDateIN(report.updatedAt.slice(0, 10))}</div>
    </div>
  </div>
  <div class="section" style="display:flex;justify-content:space-between;align-items:center;gap:16px">
    <div>
      <div style="font-size:18px;font-weight:700">${member.name}</div>
      <div class="sub">DOB: ${formatDateIN(member.dob)} · City: ${member.city || 'Jaipur'} · Personality: ${dmit?.disc.label || member.personalityType || '—'}</div>
      <div class="sub">Status: ${report.status}${report.approvedBy ? ` · Approved by ${report.approvedBy}` : ''}</div>
    </div>
    ${qrSvg ? `<div>${qrSvg}</div>` : ''}
  </div>
  ${
    dmit
      ? `<div class="section">
    <h3>Neural &amp; Quotient Profile</h3>
    <div class="grid">
      <div class="kpi"><div class="lbl">Left / Right Brain</div><div class="val">${dmit.leftBrainPct}% / ${dmit.rightBrainPct}%</div></div>
      <div class="kpi"><div class="lbl">TFRC · ATD</div><div class="val">${dmit.tfrc} · ${dmit.atd.finalDeg}°</div></div>
      <div class="kpi"><div class="lbl">Primary Learning</div><div class="val">${dmit.vak.primary}</div></div>
      <div class="kpi"><div class="lbl">Stream Affinity</div><div class="val">${dmit.streams.recommended}</div></div>
    </div>
    <p style="margin:10px 0 0;font-size:13px"><strong>Top Multiple Intelligences:</strong> ${top3Mi.map((m) => `${m.label} (${m.pct}%)`).join(' · ')}</p>
    <p style="margin:6px 0 0;font-size:13px"><strong>Broad Exploratory Directions:</strong> ${top3Careers.join(' · ')}</p>
  </div>`
      : ''
  }
  <div class="section">
    <h3>Counsellor Guidance Notes</h3>
    <p style="margin:0;white-space:pre-line;font-size:13px">${report.counsellorNotes || 'Personalized guidance session completed.'}</p>
    ${
      report.parentNote
        ? `<p style="margin:10px 0 0;font-size:13px"><strong>Family &amp; Environment Note:</strong> ${report.parentNote}</p>`
        : ''
    }
  </div>
  <div class="section">
    <h3>Practical Integration Plan</h3>
    <ul style="margin:0;padding-left:18px;font-size:13px">
      ${report.remedialPlan.map((r) => `<li style="margin-bottom:4px">${r}</li>`).join('')}
    </ul>
  </div>
  <div class="footer">
    <div>${EKASA_DISCLAIMER_TEXT}</div>
    <div style="margin-top:6px;font-weight:600;color:#4F1519">${EKASA_FOOTER_LINE}</div>
  </div>
</body>
</html>`;
}

export function recommendTemplateForMember(member: Pick<Member, 'serviceTaken' | 'dob'>): ReportTemplateType {
  const s = (member.serviceTaken || '').toLowerCase();
  if (s.includes('flower') || s.includes('elite') || s.includes('blossom') || s.includes('holistic')) {
    return 'EKASA Flower';
  }
  if (s.includes('dmit')) return 'DMIT Report';
  return 'EKASA Seed';
}
