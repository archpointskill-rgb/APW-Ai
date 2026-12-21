import QRCode from 'qrcode';
import type {
  DmitResults,
  FingerCode,
  FingerInput,
  Member,
  ReportRecord,
  ReportTemplateType,
} from '../types/ekasa.ts';
import { formatDateIN } from './formatters.ts';
import { APW_LOGO_PRINT_SVG } from '../components/ApwLogo.tsx';
import {
  deriveCareerGuideFromPercentages,
  deriveHollandSubFactorsFromPercentages,
  deriveThoughtProcessLobes,
  getMiDominanceBand,
  getSplitLobeBand,
} from './dmitEngine.ts';
import {
  ACQUIRING_METHOD_PROFILES,
  ATD_BRACKETS,
  BRAIN_LOBES_CONTENT,
  DISC_BIRD_PROFILES,
  DMIT_CONFIDENTIAL_INDEX,
  LEADERSHIP_CONTENT,
  MCKENZIE_CONTENT,
  MULTIPLE_INTELLIGENCE_CONTENT,
  QUOTIENT_CONTENT,
  REPORT_INTRO_CONTENT,
  RIASEC_PROFILES,
  SENSES_CONTENT,
  SPLIT_BRAIN_CONTENT,
  TFRC_BRACKETS,
  VAK_CONTENT,
} from './dmitContentCatalog.ts';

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
  'EKASA Seed, EKASA Flower, and DMIT assessments are holistic developmental and self-awareness guidance tools combining dermatoglyphic pattern mapping with reflective counselling. They do not diagnose medical/psychiatric conditions or prescribe rigid life outcomes; broad exploratory directions and scientific developmental insights are offered for family dialogue and guided growth.';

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

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function starsHtml(stars: number): string {
  return `<span style="color:#C9A227;letter-spacing:1px">${'★'.repeat(stars)}</span><span style="color:#E7DFCF">${'★'.repeat(Math.max(0, 5 - stars))}</span>`;
}

function barRowHtml(label: string, valuePct: number, maxRef = 100, color = '#6B1E24'): string {
  const widthPct = Math.max(0, Math.min(100, (valuePct / maxRef) * 100));
  return `<div style="margin-bottom:6px">
    <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px">
      <span>${escapeHtml(label)}</span>
      <strong style="font-variant-numeric:tabular-nums;color:#4F1519">${valuePct}%</strong>
    </div>
    <div style="height:7px;background:#F3ECDD;border-radius:4px;overflow:hidden">
      <div style="height:100%;width:${widthPct.toFixed(1)}%;background:${color};border-radius:4px"></div>
    </div>
  </div>`;
}

const MI_SUB_GROUPS_PRINT: Record<string, string[]> = {
  linguistic: ['Linguistic'],
  logical: ['Logical'],
  visual: ['Visual', 'Imagination'],
  musical: ['Musical'],
  intra: ['Intrapersonal'],
  inter: ['Interpersonal'],
  kinesthetic: ['Kinesthetic'],
  naturalist: ['Naturalist'],
};

function buildFullDmitDossierSectionsHtml(
  member: Member,
  report: ReportRecord,
  dmit: DmitResults,
  qrSvg: string,
  fingers?: Record<FingerCode, FingerInput>
): string {
  const thought = dmit.thoughtProcessLobes || deriveThoughtProcessLobes(dmit.lobes);
  const hollandSubFactors =
    dmit.hollandSubFactors || deriveHollandSubFactorsFromPercentages(dmit.fingerPercentages);
  const careerGuideSections =
    dmit.careerGuideSections && dmit.careerGuideSections.length > 0
      ? dmit.careerGuideSections
      : deriveCareerGuideFromPercentages(dmit.fingerPercentages);
  const primaryDisc = DISC_BIRD_PROFILES[dmit.disc.primary] || DISC_BIRD_PROFILES.Dove;
  const secondaryDisc = DISC_BIRD_PROFILES[dmit.disc.secondary] || DISC_BIRD_PROFILES.Dove;
  const vakInfo = VAK_CONTENT[dmit.vak.primary] || VAK_CONTENT.Visual;
  const sortedMis = [...dmit.multipleIntelligences].sort((a, b) => a.rank - b.rank);
  const sortedCareers = [...dmit.careerDomains].sort((a, b) => b.score - a.score);
  const sortedSubjects = [...dmit.subjects].sort((a, b) => b.score - a.score);
  const sortedActivities = [...dmit.extraCurriculars].sort((a, b) => b.score - a.score);
  const quotientSorted = [
    { name: 'IQ', val: dmit.quotients.iq },
    { name: 'EQ', val: dmit.quotients.eq },
    { name: 'CQ', val: dmit.quotients.cq },
    { name: 'AQ', val: dmit.quotients.aq },
  ].sort((a, b) => b.val - a.val);

  const splitRows: Array<{ code: FingerCode; label: string; desc: string }> = [
    { code: 'R1', label: 'Intrapersonal (Left Prefrontal)', desc: 'Self-leadership, decision making & willpower' },
    { code: 'R2', label: 'Logical-Math (Left Frontal)', desc: 'Analytical reasoning, numbers & sequence' },
    { code: 'R3', label: 'Fine Motor (Left Parietal)', desc: 'Hand dexterity, writing & tool craft' },
    { code: 'R4', label: 'Linguistic (Left Temporal)', desc: 'Vocabulary, grammar & verbal memory' },
    { code: 'R5', label: 'Naturalist (Left Occipital)', desc: 'Environmental observation & sensory detail' },
    { code: 'L1', label: 'Interpersonal (Right Prefrontal)', desc: 'Empathy, rapport & social leadership' },
    { code: 'L2', label: 'Imagination (Right Frontal)', desc: 'Spatial ideation, visualization & creativity' },
    { code: 'L3', label: 'Gross Motor (Right Parietal)', desc: 'Physical agility, balance & stamina' },
    { code: 'L4', label: 'Musical (Right Temporal)', desc: 'Pitch, rhythm, voice tone & emotional cadence' },
    { code: 'L5', label: 'Visual (Right Occipital)', desc: 'Visual memory, aesthetics & pattern scanning' },
  ];

  const photoImg = report.coverPhotoUrl || member.photoDataUrl;

  return `
  <!-- PAGE 1: COVER + PERSONAL & COUNSELLOR DETAILS -->
  <div class="section" style="background:#FAF6EF;border:1.5px solid #6B1E24">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:16px">
      <div>
        <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;color:#6B1E24;text-transform:uppercase">Arch Point Wellness · EKASA Holistic Diagnostics</div>
        <h2 style="margin:6px 0 4px;font-size:24px;color:#4F1519">Dermatoglyphics Multiple Intelligence Test (DMIT)</h2>
        <div class="sub">Complete Biometric Brain, Personality, Quotient &amp; Career Discovery Dossier</div>
      </div>
      ${qrSvg ? `<div style="text-align:center">${qrSvg}<div style="font-size:9px;color:#6E655C">Verify ${escapeHtml(report.reportNo)}</div></div>` : ''}
    </div>

    <div style="margin-top:14px;display:flex;gap:16px;align-items:center;background:#fff;border:1px solid #E7DFCF;border-radius:8px;padding:12px">
      ${photoImg ? `<img src="${escapeHtml(photoImg)}" alt="${escapeHtml(member.name)}" style="width:78px;height:78px;border-radius:8px;object-fit:cover;border:1px solid #E7DFCF" />` : ''}
      <div style="flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:12px">
        <div><span class="sub">Client Name</span><br/><strong>${escapeHtml(member.name)}</strong></div>
        <div><span class="sub">Report / Member No.</span><br/><strong>${escapeHtml(report.reportNo)} · ${escapeHtml(member.memberNo)}</strong></div>
        <div><span class="sub">Report Date</span><br/><strong>${formatDateIN(report.updatedAt.slice(0, 10))}</strong></div>
        <div><span class="sub">Date of Birth / Gender</span><br/><strong>${formatDateIN(member.dob)} · ${escapeHtml(member.gender)}</strong></div>
        <div><span class="sub">Guardian / Parents</span><br/><strong>${escapeHtml(member.guardianName || '—')}</strong></div>
        <div><span class="sub">Mobile / Email / City</span><br/><strong>${escapeHtml(member.mobileNormalized || member.mobile || '—')} · ${escapeHtml(member.city || 'Jaipur')}</strong></div>
        <div><span class="sub">Counsellor</span><br/><strong>${escapeHtml(member.counselling1Responsible || report.approvedBy || 'EKASA Counselling Desk')}</strong></div>
        <div><span class="sub">Status</span><br/><strong>${escapeHtml(report.status)}</strong></div>
        <div><span class="sub">Center Address</span><br/><strong>Jaipur · Arch Point Wellness</strong></div>
      </div>
    </div>
  </div>

  <!-- SECTION 2: CONFIDENTIAL INDEX + INTERPRETATION + MESSAGE TO PARENTS -->
  <div class="section page-break">
    <h3>Confidential Index (Sections 1–24)</h3>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 18px;font-size:11.5px">
      ${DMIT_CONFIDENTIAL_INDEX.map(
        (idx) => `<div style="display:flex;justify-content:space-between;border-bottom:1px dotted #E7DFCF;padding:2px 0">
          <span><strong>${idx.num}.</strong> ${escapeHtml(idx.title)}</span>
          <span style="color:#6E655C">p.${escapeHtml(idx.pageRef)}</span>
        </div>`
      ).join('')}
    </div>
    <div style="margin-top:14px;border-top:1px solid #E7DFCF;padding-top:10px">
      <h4 style="margin:0 0 4px;color:#6B1E24;font-size:14px">${escapeHtml(REPORT_INTRO_CONTENT.welcomeHeadline)}</h4>
      <p style="margin:0;font-size:12px;line-height:1.5">${escapeHtml(REPORT_INTRO_CONTENT.welcomeBody)}</p>
      <p style="margin:8px 0 4px;font-size:12px;font-weight:700">How To Interpret This Report:</p>
      <ul style="margin:0;padding-left:18px;font-size:11.5px">
        ${REPORT_INTRO_CONTENT.interpretationGuidelines.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}
      </ul>
      <p style="margin:8px 0 0;font-size:11.5px;background:#FAF6EF;padding:8px 10px;border-radius:6px">
        <strong>Message to Parents &amp; Mentors:</strong> ${escapeHtml(REPORT_INTRO_CONTENT.messageToParents)}
      </p>
    </div>
  </div>

  <!-- SECTION 3: PAGE 4 SYNOPSIS DASHBOARD -->
  <div class="section page-break">
    <h3>Synopsis · Executive Cortical Dashboard</h3>
    <div class="grid">
      <div class="kpi"><div class="lbl">Brain Dominance</div><div class="val">${dmit.leftBrainPct}% L / ${dmit.rightBrainPct}% R</div></div>
      <div class="kpi"><div class="lbl">Personality (L1 / R1)</div><div class="val">${escapeHtml(dmit.disc.label)}</div></div>
      <div class="kpi"><div class="lbl">Learning Potential (TFRC)</div><div class="val">${dmit.tfrc} · ${escapeHtml(dmit.tfrcBand.split(' ')[0])}</div></div>
      <div class="kpi"><div class="lbl">My ATD Angle</div><div class="val">L ${dmit.atd.leftDeg}° / R ${dmit.atd.rightDeg}°</div></div>
    </div>
    <div class="two-col" style="margin-top:12px">
      <div>
        <div class="sub-hdr">My Multiple Intelligences</div>
        ${sortedMis.map((m) => barRowHtml(`#${m.rank} ${m.label}`, m.pct, 25)).join('')}
      </div>
      <div>
        <div class="sub-hdr">Multiple Quotients &amp; VAK &amp; Stream</div>
        ${barRowHtml('IQ (Intelligence)', dmit.quotients.iq, 50)}
        ${barRowHtml('EQ (Emotional)', dmit.quotients.eq, 50)}
        ${barRowHtml('CQ (Creativity)', dmit.quotients.cq, 50)}
        ${barRowHtml('AQ (Adversity)', dmit.quotients.aq, 50)}
        <p style="font-size:12px;margin:8px 0 0"><strong>VAK Style:</strong> Visual ${dmit.vak.visual}% · Auditory ${dmit.vak.auditory}% · Kinesthetic ${dmit.vak.kinesthetic}% (${escapeHtml(dmit.vak.primary)})</p>
        <p style="font-size:12px;margin:4px 0 0"><strong>Stream Selection:</strong> Science ${dmit.streams.science}% · Commerce ${dmit.streams.commerce}% · Arts ${dmit.streams.arts}% (${escapeHtml(dmit.streams.recommended)})</p>
      </div>
    </div>
  </div>

  <!-- SECTION 4: INBORN PERSONALITY & BEHAVIOUR (DISC), SWOT, COMPATIBILITY -->
  <div class="section page-break">
    <h3>Inborn Personality &amp; Behaviour · ${escapeHtml(primaryDisc.archetypeTitle)}</h3>
    <p style="margin:0 0 8px;font-size:12.5px">
      Primary Thumb (L1 ${escapeHtml(dmit.disc.primaryPattern)}): <strong>${escapeHtml(primaryDisc.bird)}</strong> · Secondary Thumb (R1 ${escapeHtml(dmit.disc.secondaryPattern)}): <strong>${escapeHtml(secondaryDisc.bird)}</strong> · <em>${escapeHtml(primaryDisc.tagline)}</em>
    </p>
    <div class="two-col" style="font-size:11.5px">
      <div class="box">
        <strong>Typical &amp; Extreme Behaviour</strong>
        <ul>${primaryDisc.typicalBehaviour.concat(primaryDisc.extremeBehaviour).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        <strong>What Desires / Motivated By</strong>
        <ul>${primaryDisc.whatDesires.concat(primaryDisc.motivatedBy).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
      </div>
      <div class="box">
        <strong>Loves / Prefers To</strong>
        <ul>${primaryDisc.loves.concat(primaryDisc.prefersTo).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        <strong>What Turns Off / Watch Out &amp; Success Tips</strong>
        <ul>${primaryDisc.whatTurnsOff.concat(primaryDisc.successTips).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
      </div>
    </div>

    <h4 style="margin:12px 0 6px;color:#4F1519;font-size:13px">SWOT Analysis (${escapeHtml(primaryDisc.bird)})</h4>
    <div class="two-col" style="font-size:11.5px">
      <div class="box"><strong style="color:#2E7D4F">Strengths</strong><ul>${primaryDisc.swot.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
      <div class="box"><strong style="color:#B7791F">Weaknesses</strong><ul>${primaryDisc.swot.weaknesses.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
      <div class="box"><strong style="color:#6B1E24">Opportunities</strong><ul>${primaryDisc.swot.opportunities.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
      <div class="box"><strong style="color:#B42318">Threats</strong><ul>${primaryDisc.swot.threats.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>
    </div>

    <h4 style="margin:12px 0 6px;color:#4F1519;font-size:13px">Relationship Compatibility &amp; Workplace Tips</h4>
    <div class="two-col" style="font-size:11.5px">
      ${(['Eagle', 'Peacock', 'Dove', 'Owl'] as const)
        .map((o) => {
          const rel = primaryDisc.compatibility[o];
          return `<div class="box"><strong>${escapeHtml(primaryDisc.bird)} &amp; ${o}</strong><p style="margin:3px 0">${escapeHtml(rel.dynamic)}</p><ul>${rel.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>`;
        })
        .join('')}
    </div>
  </div>

  <!-- SECTION 5: HOLLAND RIASEC & 12 SUB-FACTORS + MCKENZIE -->
  <div class="section page-break">
    <h3>R.I.A.S.E.C. Personality &amp; McKenzie’s Theory (Top Code: ${escapeHtml(dmit.holland.top3Code)})</h3>
    <div class="two-col">
      <div>
        <div class="sub-hdr">6 RIASEC Dimensions</div>
        ${RIASEC_PROFILES.map((rp) => barRowHtml(`${rp.name} (${rp.nickname})`, dmit.holland[rp.code], 35)).join('')}
      </div>
      <div>
        <div class="sub-hdr">12 RIASEC Sub-Factors</div>
        <table style="width:100%;border-collapse:collapse;font-size:11.5px">
          ${hollandSubFactors
            .map(
              (sf) => `<tr style="border-bottom:1px solid #F3ECDD"><td style="padding:3px 0"><strong>${sf.dimension}</strong> · ${escapeHtml(sf.label)}</td><td style="text-align:right;font-weight:700">${sf.pct}%</td></tr>`
            )
            .join('')}
        </table>
      </div>
    </div>
    <h4 style="margin:10px 0 6px;color:#4F1519;font-size:13px">McKenzie’s Theory</h4>
    <div class="three-col" style="font-size:11.5px">
      <div class="box"><strong>${escapeHtml(MCKENZIE_CONTENT.analytic.title)} · ${dmit.mckenzie.analytic}%</strong><p style="margin:3px 0">${escapeHtml(MCKENZIE_CONTENT.analytic.description)}</p></div>
      <div class="box"><strong>${escapeHtml(MCKENZIE_CONTENT.interactive.title)} · ${dmit.mckenzie.interactive}%</strong><p style="margin:3px 0">${escapeHtml(MCKENZIE_CONTENT.interactive.description)}</p></div>
      <div class="box"><strong>${escapeHtml(MCKENZIE_CONTENT.introspective.title)} · ${dmit.mckenzie.introspective}%</strong><p style="margin:3px 0">${escapeHtml(MCKENZIE_CONTENT.introspective.description)}</p></div>
    </div>
  </div>

  <!-- SECTION 6: SPLIT BRAIN, 5 BRAIN LOBES, 10-FINGER SPLIT LOBES MATRIX -->
  <div class="section page-break">
    <h3>Brain Dominance · 5 Cortical Lobes · 10-Finger Split Lobes Reading</h3>
    <p style="margin:0 0 8px;font-size:12px">${escapeHtml(SPLIT_BRAIN_CONTENT.theoryNote)}</p>
    <div class="two-col" style="font-size:11.5px">
      <div class="box"><strong>Left Brain (${dmit.leftBrainPct}%)</strong><ul>${SPLIT_BRAIN_CONTENT.leftBrainTraits.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>
      <div class="box"><strong>Right Brain (${dmit.rightBrainPct}%)</strong><ul>${SPLIT_BRAIN_CONTENT.rightBrainTraits.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>
    </div>

    <div style="margin-top:10px">
      <div class="sub-hdr">5 Brain Lobes</div>
      ${BRAIN_LOBES_CONTENT.map((l) => barRowHtml(`${l.name} (${l.thoughtAxis})`, dmit.lobes[l.key], 35)).join('')}
    </div>

    <div style="margin-top:10px">
      <div class="sub-hdr">10-Finger Split Lobes Reading (Strong ≥13% · Good 10–12.9% · Avg 7–9.9% · Weak &lt;7% · UL Arch)</div>
      <table style="width:100%;border-collapse:collapse;font-size:11.5px">
        <tr style="background:#FAF6EF;text-align:left"><th style="padding:4px">Finger / Lobe</th><th style="padding:4px">Pattern</th><th style="padding:4px">Share %</th><th style="padding:4px">Strength Band</th><th style="padding:4px">Function</th></tr>
        ${splitRows
          .map((row) => {
            const pct = dmit.fingerPercentages[row.code] ?? 10;
            const pat = fingers?.[row.code]?.pattern;
            const band = getSplitLobeBand(pct, pat);
            return `<tr style="border-bottom:1px solid #F3ECDD">
              <td style="padding:4px"><strong>${row.code}</strong> · ${escapeHtml(row.label)}</td>
              <td style="padding:4px">${escapeHtml(pat || '—')}</td>
              <td style="padding:4px;font-weight:700">${pct}%</td>
              <td style="padding:4px">${escapeHtml(band.label)}</td>
              <td style="padding:4px;color:#6E655C">${escapeHtml(row.desc)}</td>
            </tr>`;
          })
          .join('')}
      </table>
    </div>
  </div>

  <!-- SECTION 7: TFRC, ATD, ACQUIRING METHODS, VAK, QUOTIENTS -->
  <div class="section page-break">
    <h3>TFRC · ATD · Acquiring Methods · VAK Learning Style · Quotients</h3>
    <div class="two-col" style="font-size:11.5px">
      <div class="box">
        <strong>Inborn Potential (TFRC = ${dmit.tfrc} · ${escapeHtml(dmit.tfrcBand)})</strong>
        <ul>${TFRC_BRACKETS.map((b) => `<li><strong>${b.band}</strong>: ${escapeHtml(b.meaning)}</li>`).join('')}</ul>
      </div>
      <div class="box">
        <strong>Learning Sensitivity (ATD Avg ${dmit.atd.finalDeg}° · ${escapeHtml(dmit.atd.band)})</strong>
        <ul>${ATD_BRACKETS.map((b) => `<li><strong>${b.band} (${b.range})</strong>: ${escapeHtml(b.characteristics)}</li>`).join('')}</ul>
      </div>
    </div>

    <div class="two-col" style="margin-top:10px;font-size:11.5px">
      <div class="box">
        <strong>Learning Communication &amp; Acquiring Methods</strong>
        ${[
          { name: ACQUIRING_METHOD_PROFILES[0].title, pct: dmit.thinkingProcess.cognitive, tip: ACQUIRING_METHOD_PROFILES[0].guidingMethod },
          { name: ACQUIRING_METHOD_PROFILES[1].title, pct: dmit.thinkingProcess.affective, tip: ACQUIRING_METHOD_PROFILES[1].guidingMethod },
          { name: ACQUIRING_METHOD_PROFILES[2].title, pct: dmit.thinkingProcess.reverse, tip: ACQUIRING_METHOD_PROFILES[2].guidingMethod },
          { name: ACQUIRING_METHOD_PROFILES[3].title, pct: dmit.thinkingProcess.reflective, tip: ACQUIRING_METHOD_PROFILES[3].guidingMethod },
          { name: ACQUIRING_METHOD_PROFILES[4].title, pct: dmit.thinkingProcess.integrated, tip: ACQUIRING_METHOD_PROFILES[4].guidingMethod },
        ]
          .map((item) => `<div style="margin-top:4px"><strong>${escapeHtml(item.name)}: ${item.pct}%</strong> — ${escapeHtml(item.tip)}</div>`)
          .join('')}
      </div>
      <div class="box">
        <strong>Preferred Learning Style · ${escapeHtml(vakInfo.title)}</strong>
        <p style="margin:4px 0">${escapeHtml(vakInfo.description)}</p>
        <p style="margin:3px 0"><strong>Best Test Format:</strong> ${escapeHtml(vakInfo.bestTestType)}</p>
        <p style="margin:3px 0"><strong>Challenging Format:</strong> ${escapeHtml(vakInfo.worstTestType)}</p>
        <ul>${vakInfo.studyTips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </div>
    </div>
  </div>

  <!-- SECTION 8: 8 MULTIPLE INTELLIGENCES DEEP-DIVES -->
  <div class="section page-break">
    <h3>Multiple Intelligences · 8 Dedicated Intelligence Profiles</h3>
    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;font-size:11.5px">
      ${sortedMis
        .map((mi) => {
          const content = MULTIPLE_INTELLIGENCE_CONTENT[mi.key] || MULTIPLE_INTELLIGENCE_CONTENT.linguistic;
          const subs = dmit.subIntelligences.filter((s) => (MI_SUB_GROUPS_PRINT[mi.key] || []).includes(s.group));
          return `<div class="box">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="color:#6B1E24;font-size:12.5px">#${mi.rank} ${escapeHtml(content.title)}</strong>
              <strong style="color:#1A1A1A">${mi.pct}% (${escapeHtml(getMiDominanceBand(mi.pct).split(' ')[0])})</strong>
            </div>
            <div style="font-size:10.5px;color:#6E655C;margin-bottom:4px">${escapeHtml(content.brainLocation)}</div>
            <p style="margin:0 0 4px">${escapeHtml(content.definition)}</p>
            ${subs.length > 0 ? `<div style="margin-bottom:4px"><strong>Sub-Intelligences:</strong> ${subs.map((s) => `${escapeHtml(s.label)} ${s.pct}%`).join(' · ')}</div>` : ''}
            <div><strong>Careers:</strong> ${escapeHtml(content.careerInterests.join(', '))}</div>
            <div><strong>Personalities:</strong> ${escapeHtml(content.successfulPersonalities.join(', '))}</div>
            <div style="margin-top:3px"><strong>Remedies:</strong> ${escapeHtml(content.remedies.join(' '))}</div>
          </div>`;
        })
        .join('')}
    </div>
  </div>

  <!-- SECTION 9: EXTRA CURRICULARS, STREAM, 22 DOMAINS, 17-DOMAIN CAREER GUIDE -->
  <div class="section page-break">
    <h3>Stream Selection · 22 Career Domains · 22 Extra Curricular Activities</h3>
    <div class="two-col" style="font-size:11.5px">
      <div>
        <div class="sub-hdr">Top Career Domains (22 Ranked)</div>
        ${sortedCareers
          .map(
            (c) => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #F3ECDD;padding:2px 0"><span>${escapeHtml(c.name)}</span><span>${c.percent}% ${starsHtml(c.stars)}</span></div>`
          )
          .join('')}
      </div>
      <div>
        <div class="sub-hdr">Extra Curriculars (22) &amp; Academic Subjects (18)</div>
        ${sortedActivities
          .slice(0, 12)
          .map(
            (a) => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #F3ECDD;padding:2px 0"><span>${escapeHtml(a.name)}</span><span>${a.percent}% ${starsHtml(a.stars)}</span></div>`
          )
          .join('')}
        <div class="sub-hdr" style="margin-top:8px">Top Academic Subjects</div>
        ${sortedSubjects
          .slice(0, 10)
          .map(
            (s) => `<div style="display:flex;justify-content:space-between;border-bottom:1px solid #F3ECDD;padding:2px 0"><span>${escapeHtml(s.name)}</span><span>${s.percent}% ${starsHtml(s.stars)}</span></div>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <div class="section page-break">
    <h3>Career Guide Matrix · 17 Domains &amp; Specific Role Star Ratings</h3>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:11px">
      ${careerGuideSections
        .map(
          (sec) => `<div class="box">
            <strong style="color:#6B1E24;display:block;border-bottom:1px solid #E7DFCF;padding-bottom:2px;margin-bottom:4px">${escapeHtml(sec.domain)}</strong>
            ${[...sec.items]
              .sort((a, b) => b.score - a.score)
              .map((item) => `<div style="display:flex;justify-content:space-between;gap:4px"><span>${escapeHtml(item.name)}</span><span>${starsHtml(item.stars)}</span></div>`)
              .join('')}
          </div>`
        )
        .join('')}
    </div>
  </div>

  <!-- SECTION 10: LEADERSHIP, THOUGHT PROCESS, MAKING SENSE, SUMMARY & SIGN-OFF -->
  <div class="section page-break">
    <h3>Leadership Style · Thought Process · Making Sense · Report Summary</h3>
    <div class="three-col" style="font-size:11.5px">
      <div class="box">
        <strong>Leadership Style</strong>
        ${barRowHtml('Object / Motive Driven', dmit.leadership.object, 100)}
        ${barRowHtml('Concept / Thought Driven', dmit.leadership.concept, 100)}
        ${barRowHtml('Task Oriented', dmit.leadership.task, 100)}
        ${barRowHtml('Relationship Oriented', dmit.leadership.relationship, 100)}
        <p style="margin:4px 0 0;color:#6E655C">${escapeHtml(LEADERSHIP_CONTENT.axes[0].leftDesc)}</p>
      </div>
      <div class="box">
        <strong>Thought Process</strong>
        ${barRowHtml('Action (Prefrontal)', thought.action, 35)}
        ${barRowHtml('Thinking (Frontal)', thought.thinking, 35)}
        ${barRowHtml('Tactile (Parietal)', thought.tactile, 35)}
        ${barRowHtml('Auditory (Temporal)', thought.auditory, 35)}
        ${barRowHtml('Visual (Occipital)', thought.visual, 35)}
      </div>
      <div class="box">
        <strong>Making Sense (5 Senses)</strong>
        ${(['see', 'listen', 'touch', 'taste', 'smell'] as const)
          .map((sk) => `${barRowHtml(sk.toUpperCase(), dmit.senses[sk], 35)}<div style="font-size:10px;color:#6E655C;margin-bottom:4px">${escapeHtml(SENSES_CONTENT[sk])}</div>`)
          .join('')}
      </div>
    </div>

    <div style="margin-top:12px;border-top:1.5px solid #6B1E24;padding-top:10px">
      <h4 style="margin:0 0 6px;color:#4F1519;font-size:13px">Final DMIT Report Summary</h4>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;width:30%;color:#6E655C">Top 3 Inborn Abilities</td><td style="padding:4px;font-weight:700">${sortedMis.slice(0, 3).map((m) => `${escapeHtml(m.label)} (${m.pct}%)`).join(' · ')}</td></tr>
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;color:#6E655C">Higher Quotients</td><td style="padding:4px;font-weight:700">${quotientSorted.map((q) => `${q.name}: ${q.val}%`).join(' · ')}</td></tr>
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;color:#6E655C">Inborn Learning &amp; Acquiring Style</td><td style="padding:4px;font-weight:700">${escapeHtml(dmit.vak.primary)} · ${escapeHtml(dmit.acquiringMethod.dominant.toUpperCase())} · ATD ${dmit.atd.finalDeg}° (${escapeHtml(dmit.atd.band)})</td></tr>
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;color:#6E655C">Inborn Personality Type</td><td style="padding:4px;font-weight:700">${escapeHtml(dmit.disc.label)} · Holland ${escapeHtml(dmit.holland.top3Code)}</td></tr>
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;color:#6E655C">Suitable Stream &amp; Subjects</td><td style="padding:4px;font-weight:700">${escapeHtml(dmit.streams.recommended)} (${sortedSubjects.slice(0, 4).map((s) => escapeHtml(s.name)).join(', ')})</td></tr>
        <tr style="border-bottom:1px solid #E7DFCF"><td style="padding:4px;color:#6E655C">Recommended Activities</td><td style="padding:4px;font-weight:700">${sortedActivities.slice(0, 5).map((a) => escapeHtml(a.name)).join(', ')}</td></tr>
        <tr><td style="padding:4px;color:#6E655C">Suitable Career Domains</td><td style="padding:4px;font-weight:700">${sortedCareers.slice(0, 5).map((c) => escapeHtml(c.name)).join(' · ')}</td></tr>
      </table>
    </div>
  </div>`;
}

export function buildReportPrintHtml(
  member: Member,
  report: ReportRecord,
  dmit?: DmitResults,
  qrSvg = '',
  fingers?: Record<FingerCode, FingerInput>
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

  const isFullDmitReport = report.templateType === 'DMIT Report' && Boolean(dmit);

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(report.reportNo)} - ${escapeHtml(member.name)} (${escapeHtml(report.templateType)})</title>
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; color: #1A1A1A; margin: 0; padding: 26px; background: #fff; }
    .header { border-bottom: 2px solid #6B1E24; padding-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 22px; font-weight: 700; color: #6B1E24; letter-spacing: 0.04em; }
    .sub { font-size: 11.5px; color: #6E655C; }
    .section { margin-top: 16px; border: 1px solid #E7DFCF; border-radius: 10px; padding: 14px 16px; }
    .section h3 { margin: 0 0 10px; color: #4F1519; font-size: 13.5px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #E7DFCF; padding-bottom: 5px; }
    .sub-hdr { font-size: 12px; font-weight: 700; color: #6B1E24; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.03em; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .two-col { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .three-col { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .box { background: #FAF6EF; border: 1px solid #E7DFCF; border-radius: 8px; padding: 9px 11px; }
    .box ul { margin: 4px 0 0; padding-left: 16px; }
    .box li { margin-bottom: 2px; }
    .kpi { background: #FAF6EF; border: 1px solid #E7DFCF; border-radius: 8px; padding: 10px; }
    .kpi .lbl { font-size: 11px; color: #6E655C; }
    .kpi .val { font-size: 16px; font-weight: 700; color: #6B1E24; margin-top: 2px; }
    .footer { margin-top: 22px; border-top: 1px solid #E7DFCF; padding-top: 10px; font-size: 11px; color: #6E655C; }
    @media print { .page-break { page-break-before: always; } body { padding: 14px; } }
  </style>
</head>
<body>
  <div class="header">
    <div style="display:flex;align-items:center;gap:14px">
      ${APW_LOGO_PRINT_SVG}
      <div>
        <div class="brand">EKASA · ${escapeHtml(report.templateType)}</div>
        <div class="sub">Science, Soul &amp; Self in Harmony · Arch Point Wellness, Jaipur</div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-weight:700;color:#6B1E24">${escapeHtml(report.reportNo)}</div>
      <div class="sub">Member ${escapeHtml(member.memberNo)} · ${formatDateIN(report.updatedAt.slice(0, 10))}</div>
    </div>
  </div>

  ${
    isFullDmitReport && dmit
      ? buildFullDmitDossierSectionsHtml(member, report, dmit, qrSvg, fingers)
      : `<div class="section" style="display:flex;justify-content:space-between;align-items:center;gap:16px">
    <div>
      <div style="font-size:18px;font-weight:700">${escapeHtml(member.name)}</div>
      <div class="sub">DOB: ${formatDateIN(member.dob)} · City: ${escapeHtml(member.city || 'Jaipur')} · Personality: ${escapeHtml(dmit?.disc.label || member.personalityType || '—')}</div>
      <div class="sub">Status: ${escapeHtml(report.status)}${report.approvedBy ? ` · Approved by ${escapeHtml(report.approvedBy)}` : ''}</div>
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
      <div class="kpi"><div class="lbl">Primary Learning</div><div class="val">${escapeHtml(dmit.vak.primary)}</div></div>
      <div class="kpi"><div class="lbl">Stream Affinity</div><div class="val">${escapeHtml(dmit.streams.recommended)}</div></div>
    </div>
    <p style="margin:10px 0 0;font-size:13px"><strong>Top Multiple Intelligences:</strong> ${top3Mi.map((m) => `${escapeHtml(m.label)} (${m.pct}%)`).join(' · ')}</p>
    <p style="margin:6px 0 0;font-size:13px"><strong>Broad Exploratory Directions:</strong> ${top3Careers.map((c) => escapeHtml(c)).join(' · ')}</p>
  </div>`
      : ''
  }`
  }

  <div class="section">
    <h3>Counsellor Guidance Notes</h3>
    <p style="margin:0;white-space:pre-line;font-size:13px">${escapeHtml(report.counsellorNotes || 'Personalized guidance session completed.')}</p>
    ${
      report.parentNote
        ? `<p style="margin:10px 0 0;font-size:13px"><strong>Family &amp; Environment Note:</strong> ${escapeHtml(report.parentNote)}</p>`
        : ''
    }
  </div>
  <div class="section">
    <h3>Practical Integration Plan</h3>
    <ul style="margin:0;padding-left:18px;font-size:13px">
      ${report.remedialPlan.map((r) => `<li style="margin-bottom:4px">${escapeHtml(r)}</li>`).join('')}
    </ul>
  </div>
  <div class="footer">
    <div>${escapeHtml(EKASA_DISCLAIMER_TEXT)}</div>
    <div style="margin-top:6px;font-weight:600;color:#4F1519">${escapeHtml(EKASA_FOOTER_LINE)}</div>
  </div>
</body>
</html>`;
}

export function recommendTemplateForMember(member: Pick<Member, 'serviceTaken' | 'dob'>): ReportTemplateType {
  const s = (member.serviceTaken || '').toLowerCase();
  if (s.includes('dmit')) return 'DMIT Report';
  if (s.includes('flower') || s.includes('elite') || s.includes('blossom') || s.includes('holistic')) {
    return 'EKASA Flower';
  }
  return 'EKASA Seed';
}
