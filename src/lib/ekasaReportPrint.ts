import type {
  EkasaHobbyTop5Item,
  EkasaMindMapBranch,
  GeneratedEkasaReport,
} from '../types/ekasa.ts';
import { APW_LOGO_PRINT_SVG } from '../components/ApwLogo.tsx';
import {
  ekasaApwWhiteMarkSvg,
  ekasaBackCoverIllustrationSvg,
  ekasaBirdBadgeSvg,
  ekasaBirdPairIllustrationSvg,
  ekasaBrainSplitSvg,
  ekasaBulbMagnifierIconSvg,
  ekasaCareerWateringSvg,
  ekasaChakrasDiagramSvg,
  ekasaClientLandscapeCircleSvg,
  ekasaCongratsBannerSvg,
  ekasaCoverLacyBorderSvg,
  ekasaCoverMandalaSvg,
  ekasaCreamFrameSvg,
  ekasaDoingGreatStickerSvg,
  ekasaFingerprintSvg,
  ekasaFleurDividerSvg,
  ekasaGarlandDividerSvg,
  ekasaGoldScrollSvg,
  ekasaGrowthArrowSvg,
  ekasaHobbiesPieSvg,
  ekasaIeacqHubSvg,
  ekasaJugglingCharacterSvg,
  ekasaLaurelPortraitSvg,
  ekasaLeadershipDiagramSvg,
  ekasaMasksBadgeSvg,
  ekasaOmSymbolSvg,
  ekasaPersonalityMindMapSvg,
  ekasaPsychicNumberBadgeSvg,
  ekasaQuillHandSvg,
  ekasaRelationshipTableSvg,
  ekasaTargetIconSvg,
  ekasaTwelvePetalFlowerSvg,
  ekasaVakPodiumSvg,
  ekasaZodiacWheelSvg,
} from './ekasaFlowerSvg.ts';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nl2br(value: unknown): string {
  return esc(value).replace(/\n/g, '<br/>');
}

function parsePctNum(pctText: unknown): number {
  const m = String(pctText ?? '').match(/([\d.]+)/);
  const num = m ? Number(m[1]) : 0;
  return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;
}

function reduceDigit(num: number): number {
  let n = Math.abs(Math.floor(num));
  while (n > 9) {
    n = String(n)
      .split('')
      .reduce((a, d) => a + Number(d), 0);
  }
  return n === 0 ? 9 : n;
}

export const EKASA_28_PAGE_LABELS: Array<{ page: number; title: string }> = [
  { page: 1, title: 'Cover — EKASA Personalized Flower Report' },
  { page: 2, title: 'Welcome & 12-Petal EKASA Flower' },
  { page: 3, title: 'Congratulations Letter' },
  { page: 4, title: "Founder's Message" },
  { page: 5, title: 'Voices of EKASA — Sh. Suresh Singh Rawat' },
  { page: 6, title: 'Voices of EKASA — Tanya Maniktala' },
  { page: 7, title: 'Voices of EKASA — Bhim Singh Kasnia' },
  { page: 8, title: 'Our Experts — Dr. Anil Sinha' },
  { page: 9, title: 'Our Experts — Dr. Vijay Goel' },
  { page: 10, title: 'Assessment Details, Vision & Disclaimer' },
  { page: 11, title: 'Personality Type & Mind Map' },
  { page: 12, title: 'Personality Traits Mosaic' },
  { page: 13, title: 'Brain Dominance Score' },
  { page: 14, title: 'Learning Type Profile' },
  { page: 15, title: 'Knowledge & Acquiring Method (VAK)' },
  { page: 16, title: 'Leadership Style' },
  { page: 17, title: 'Hobby Skills Pie Chart' },
  { page: 18, title: 'Subjective Skills Table' },
  { page: 19, title: 'IEACQ Score' },
  { page: 20, title: 'Handwriting Awareness' },
  { page: 21, title: '7 Chakras Assessment' },
  { page: 22, title: 'Astrological Awareness' },
  { page: 23, title: 'Psychic Number & Life Path Number' },
  { page: 24, title: 'EKASA Growth Message & Core Life Theme' },
  { page: 25, title: 'Career Direction & Relationships' },
  { page: 26, title: 'Word Picture & Life Story' },
  { page: 27, title: 'Counsellor & Client Notes' },
  { page: 28, title: 'Back Cover & Verification QR' },
];

export const EKASA_28_PAGE_CSS = `
  .ekasa28-root {
    font-family: Georgia, "Times New Roman", serif;
    color: #261A17;
    line-height: 1.45;
  }
  .ekasa28-root * {
    box-sizing: border-box;
  }
  .ekasa28-root .ekasa-cover,
  .ekasa28-root .ekasa-page,
  .ekasa28-root .ekasa-back {
    width: 794px;
    height: 1123px;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .ekasa28-root .ekasa-back {
    page-break-after: auto;
    break-after: auto;
  }
  .ekasa28-root .ekasa-cover,
  .ekasa28-root .ekasa-back {
    background: #65090D;
    color: #FDF7EC;
    display: flex;
    flex-direction: column;
  }
  .ekasa28-root .ekasa-page {
    background: #FBF3E4;
    color: #241816;
    display: flex;
    flex-direction: column;
    padding: 58px 66px 56px 66px;
  }
  .ekasa28-root .ekasa-page-inner {
    position: relative;
    z-index: 2;
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .ekasa28-root .ekasa-page-num {
    position: absolute;
    bottom: 22px;
    left: 0;
    right: 0;
    text-align: center;
    font-family: Georgia, serif;
    font-size: 13px;
    font-weight: 700;
    color: #5A3B2E;
    z-index: 3;
  }
  .ekasa28-root .ek-client-name {
    text-align: center;
    font-size: 20px;
    font-weight: 700;
    color: #781214;
    margin: 0;
  }
  .ekasa28-root .ek-page-title {
    text-align: center;
    font-size: 24px;
    font-weight: 700;
    color: #781214;
    margin: 4px 0 12px 0;
    line-height: 1.2;
  }
  .ekasa28-root .ek-section-heading {
    text-align: center;
    font-size: 24px;
    font-weight: 700;
    color: #781214;
    letter-spacing: 0.04em;
    margin: 0 0 12px 0;
  }
  .ekasa28-root .ek-lavender-box {
    background: #DFDAF8;
    border-radius: 16px;
    padding: 18px 22px;
    border: 1px solid #C8C0EB;
  }
  .ekasa28-root .ek-sky-box {
    background: #DCEEFF;
    border-radius: 14px;
    padding: 16px 20px;
    border: 1px solid #B6D8F6;
  }
  .ekasa28-root .ek-rose-pill {
    background: #ECCFD3;
    border-radius: 14px;
    padding: 10px 24px;
    text-align: center;
    border: 1px solid #D9AEB4;
  }
  .ekasa28-root .ek-gold-table {
    width: 100%;
    border-collapse: collapse;
    background: #FFFDF8;
  }
  .ekasa28-root .ek-gold-table th,
  .ekasa28-root .ek-gold-table td {
    border: 1px solid #785D44;
    padding: 6px 9px;
    font-size: 11.4px;
    line-height: 1.35;
    text-align: left;
    vertical-align: middle;
  }
  .ekasa28-root .ek-gold-table th {
    background: #F4E2B8;
    color: #4A1916;
    font-weight: 700;
    font-size: 11.8px;
  }
  .ekasa28-root .ek-numero-table {
    width: 100%;
    border-collapse: collapse;
    background: #FCE883;
  }
  .ekasa28-root .ek-numero-table th,
  .ekasa28-root .ek-numero-table td {
    border: 1.5px solid #B79326;
    padding: 10px 14px;
    font-size: 13px;
    line-height: 1.45;
    color: #1F1710;
    vertical-align: top;
  }
  .ekasa28-root .ek-numero-table th {
    background: #F4D24F;
    color: #5A1014;
    font-weight: 700;
    text-align: left;
  }
`;

function creamPage(pageNum: number, bodyHtml: string): string {
  return `
  <div class="ekasa-page" data-ekasa-page="${pageNum}">
    ${ekasaCreamFrameSvg()}
    <div class="ekasa-page-inner">
      ${bodyHtml}
    </div>
    <div class="ekasa-page-num">${pageNum}</div>
  </div>`;
}

export function buildEkasa28PagesInnerHtml(
  report: GeneratedEkasaReport,
  qrSvg?: string
): string {
  const firstName = (report.firstName || report.fullName.split(/\s+/)[0] || 'Client').trim();
  const fullName = (report.fullName || 'Client').trim();
  const primaryBird = report.primaryPersonalityBird || 'Dove';
  const secondaryBird = report.secondaryPersonalityBird || 'Dove';
  const primaryTrait = report.primaryTraitWord || 'Steady';
  const secondaryTrait = report.secondaryTraitWord || 'Steady';

  // Fallback Mind Map (Page 11)
  const mindMapBranches: EkasaMindMapBranch[] =
    Array.isArray(report.personalityMindMap) && report.personalityMindMap.length >= 6
      ? report.personalityMindMap.slice(0, 6)
      : [
          {
            title: 'Core Nature',
            items: (report.personalityCharacteristics || [])
              .slice(0, 2)
              .map((c) => c.characteristic)
              .concat(report.personalityTraits?.slice(0, 1) || ['Calm & Balanced']),
          },
          {
            title: 'Social Style',
            items: (report.personalityTraits || []).slice(1, 4),
          },
          {
            title: 'Work & Pace',
            items: (report.personalityTraits || []).slice(4, 7),
          },
          {
            title: 'Strengths',
            items: (report.personalityTraits || []).slice(7, 10),
          },
          {
            title: 'Drivers',
            items: [report.personalityComboTitle || `${primaryBird} + ${secondaryBird}`, 'Steady Purpose', 'Trust & Care'],
          },
          {
            title: 'Growth Area',
            items: ['Assertive Boundaries', 'Paced Decisions', 'Balanced Risk'],
          },
        ];

  // 12 Trait tiles (Page 12)
  const rawTraits = [...(report.personalityTraits || [])];
  const fallbackTraitBank = [
    'Compassionate', 'Patient', 'Dependable', 'Empathetic', 'Harmonious', 'Reflective',
    'Consistent', 'Observant', 'Warm-Hearted', 'Grounded', 'Thoughtful', 'Resilient',
  ];
  while (rawTraits.length < 12) {
    rawTraits.push(fallbackTraitBank[rawTraits.length] || 'Balanced');
  }
  const twelveTraits = rawTraits.slice(0, 12);

  // Brain Dominance (Page 13)
  const leftNum = parsePctNum(report.leftBrainPct) || 50;
  const rightNum = parsePctNum(report.rightBrainPct) || 50;
  const domBrainLabel =
    report.dominantBrainSide ||
    (leftNum >= rightNum ? 'Left Brain Dominance' : 'Right Brain Dominance');

  // Learning Type Fingerprint (Page 14)
  const fp = report.learningTypeFingerprint || {
    ulnarPct:
      report.learningAcquiringMetrics?.find((m) => m.label.toLowerCase().includes('affective'))?.pct ||
      '70.00%',
    archPct:
      report.learningAcquiringMetrics?.find((m) => m.label.toLowerCase().includes('reflective'))?.pct ||
      '10.00%',
    whorlPct:
      report.learningAcquiringMetrics?.find((m) => m.label.toLowerCase().includes('cognitive'))?.pct ||
      '20.00%',
  };

  // Learning Blocks (Page 14)
  const learningBlocks =
    Array.isArray(report.learningTypeBlocks) && report.learningTypeBlocks.length > 0
      ? report.learningTypeBlocks.slice(0, 3)
      : [
          {
            title: 'Affective / Relational Learning',
            description: 'Learns smoothly through emotional resonance, supportive mentorship, and real-life stories.',
          },
          {
            title: 'Cognitive / Concept Learning',
            description: 'Builds clarity by asking why, connecting patterns, and mastering structured principles.',
          },
          {
            title: 'Reflective / Step-by-Step Learning',
            description: 'Absorbs best at a calm, methodical pace with repetition and hands-on confirmation.',
          },
        ];

  // VAK Podium sorted descending (Page 15)
  const vakSorted = [...(report.vakBreakdown || [])].sort(
    (a, b) => parsePctNum(b.pct) - parsePctNum(a.pct)
  );
  if (vakSorted.length < 3) {
    const existing = new Set(vakSorted.map((v) => v.label.toLowerCase()));
    if (!existing.has('visual')) vakSorted.push({ label: 'Visual', pct: '33.33%', description: '' });
    if (!existing.has('auditory')) vakSorted.push({ label: 'Auditory', pct: '33.33%', description: '' });
    if (!existing.has('kinesthetic')) vakSorted.push({ label: 'Kinesthetic', pct: '33.34%', description: '' });
  }
  const vakTop = vakSorted[0];

  // Leadership (Page 16)
  const leadershipSorted = [...(report.leadershipMetrics || [])].sort(
    (a, b) => parsePctNum(b.pct) - parsePctNum(a.pct)
  );
  const leadershipNotes =
    Array.isArray(report.leadershipQuadrantNotes) && report.leadershipQuadrantNotes.length >= 4
      ? report.leadershipQuadrantNotes
      : [
          { title: 'Concept-Driven Thought Leading', description: 'Synthesizes ideas thoughtfully\nGuides teams with clear purpose\nEncourages reflective clarity' },
          { title: 'Task-Oriented Leading', description: 'Sets organized milestones\nMaintains steady follow-through\nTracks practical outcomes' },
          { title: 'Object-Driven Motive Leading', description: 'Focuses on measurable goals\nKeeps quality standards high\nActs decisively when needed' },
          { title: 'Relationship-Oriented Leading', description: 'Builds trust and harmony\nListens deeply to team voices\nNurtures long-term loyalty' },
        ];

  // Top 5 Hobbies (Page 17)
  let top5Hobbies: EkasaHobbyTop5Item[] =
    Array.isArray(report.hobbySkillsTop5) && report.hobbySkillsTop5.length > 0
      ? report.hobbySkillsTop5
      : [];
  if (top5Hobbies.length === 0) {
    const base = [...(report.hobbySkills || [])]
      .sort((a, b) => parsePctNum(b.pct) - parsePctNum(a.pct))
      .slice(0, 5);
    const total = base.reduce((s, h) => s + parsePctNum(h.pct), 0) || 1;
    top5Hobbies = base.map((h) => ({
      label: h.label,
      rawPct: h.pct,
      sharePct: Number(((parsePctNum(h.pct) / total) * 100).toFixed(1)),
    }));
    if (top5Hobbies.length === 0) {
      top5Hobbies = [
        { label: 'Book Reading', rawPct: '11.20%', sharePct: 24.0 },
        { label: 'Music', rawPct: '10.40%', sharePct: 22.0 },
        { label: 'Yoga', rawPct: '9.80%', sharePct: 20.0 },
        { label: 'Painting', rawPct: '8.40%', sharePct: 18.0 },
        { label: 'Outdoor Games', rawPct: '7.50%', sharePct: 16.0 },
      ];
    }
  }

  // Subjective Skills 12 rows (Page 18)
  const subjectiveRows = (report.subjectiveSkills || []).slice(0, 12);

  // Handwriting (Page 20)
  const hw = report.handwritingTraits || {
    personalityTraits: report.handwritingAwarenessBody || 'Shows balanced emotional rhythm, steady persistence, and thoughtful expression.',
    emotionalStability: 'Maintains gentle emotional grounding with capacity for steady inner composure.',
    sampleImageDataUrl: undefined,
    sampleQuote: 'I trust my path and move forward with clarity, patience, and joy.',
  };

  // 7 Chakras (Page 21)
  const chakrasData = report.chakras7 || {
    totalEnergyPct: 76,
    items: [
      { key: 'sahasrara', name: 'Sahasrara (Crown)', subtitle: 'Awareness', beej: 'ॐ', balancePct: 78, insight: 'Open to higher clarity and calm reflective wisdom.' },
      { key: 'ajna', name: 'Ajna (Third Eye)', subtitle: 'Intuition', beej: 'ॐ', balancePct: 76, insight: 'Strong inner observation and discerning judgment.' },
      { key: 'vishuddha', name: 'Vishuddha (Throat)', subtitle: 'Expression', beej: 'हं', balancePct: 74, insight: 'Clear, thoughtful communication thrives in calm settings.' },
      { key: 'anahata', name: 'Anahata (Heart)', subtitle: 'Compassion', beej: 'यं', balancePct: 82, insight: 'Warm empathy and loyal care enrich relationships.' },
      { key: 'manipura', name: 'Manipura (Solar Plexus)', subtitle: 'Willpower', beej: 'रं', balancePct: 72, insight: 'Steady confidence grows through structured daily action.' },
      { key: 'svadhishthana', name: 'Svadhishthana (Sacral)', subtitle: 'Creativity', beej: 'वं', balancePct: 75, insight: 'Balanced creative expression and emotional adaptability.' },
      { key: 'muladhara', name: 'Muladhara (Root)', subtitle: 'Grounding', beej: 'लं', balancePct: 77, insight: 'Grounded stability supports long-term consistency.' },
    ],
  };

  // Astrology (Page 22)
  const astro = report.astrologyAwareness || {
    rashi: 'Moon Rashi Recorded',
    nakshatra: 'Nakshatra Recorded',
    element: 'Balanced',
    lagnaHint: 'Ascendant Profile',
    currentMahadasha: 'Active Dasha',
    dashaEndYear: 2030,
    sadeSatiStatus: 'Steady planetary alignment',
    characteristics: [
      'Reflective temperament supported by mindful routine and calm self-discipline.',
      'Natural curiosity combined with steady emotional loyalty.',
    ],
    dashaAwareness: [
      'Current planetary period encourages steady skill refinement, learning focus, and grounded relationships.',
    ],
  };

  // Numerology (Page 23)
  const dobDigits = (report.dob || '').replace(/\D/g, '');
  const fallbackMoolank = reduceDigit(Number(dobDigits.slice(0, 2)) || 6);
  const numero = report.numerologyProfile || {
    moolank: fallbackMoolank,
    bhagyank: fallbackMoolank,
    naamankChaldean: fallbackMoolank,
    personalYear: 5,
    archetypeTitle: `The Harmonizer (Number ${fallbackMoolank})`,
    traits: 'Warm, responsible, thoughtful, and balanced.',
    keyStrengths: 'Empathy, reliability, steady follow-through, and creative discernment.',
    challenges: 'Overthinking decisions; needs clear boundaries while helping others.',
    luckyNumbers: `${fallbackMoolank}, 3, 6`,
    luckyAlphabets: 'A, M, S, V',
    luckyColor: 'Warm Cream, Sage & Indigo',
    luckyDays: 'Monday, Thursday, Friday',
    quote: 'When inner clarity meets steady effort, every step becomes meaningful.',
  };

  // Growth Message (Page 24)
  const growth = report.growthMessage || {
    introLine: `${firstName} Ji's life journey unfolds best when ${report.gender === 'Female' ? 'she' : 'he'}:`,
    imperatives: [
      'Honors both emotional warmth and clear personal boundaries.',
      'Channels natural curiosity into steady, milestone-based execution.',
      'Cultivates mindful daily rhythm for calm confidence.',
    ],
    affirmation: report.affirmationText || 'I grow with clarity, grace, and quiet courage every single day.',
    coreLifeTheme: report.wordPictureBody || report.personalitySummary || 'A harmonious blend of heart-led wisdom and purposeful growth.',
  };

  // Career & Relationships (Page 25)
  const careerBullets =
    Array.isArray(report.careerWorkDirection) && report.careerWorkDirection.length > 0
      ? report.careerWorkDirection
      : [
          'Thrives in roles combining human understanding, structured planning, and creative problem-solving.',
          `Uses ${report.vakPrimaryStyle || 'Auditory'} learning clarity to communicate ideas persuasively.`,
        ];
  const relationshipBullets =
    Array.isArray(report.relationshipsLifeSkills) && report.relationshipsLifeSkills.length > 0
      ? report.relationshipsLifeSkills
      : [
          'Deeply loyal, warm, and attentive in close family and professional bonds.',
          'Grows strongest by voicing personal needs gently and directly.',
        ];

  // ================= BUILD ALL 28 PAGES =================

  // PAGE 1 — COVER
  const page1 = `
  <div class="ekasa-cover" data-ekasa-page="1">
    ${ekasaCoverLacyBorderSvg('p1')}
    <div style="position:relative; z-index:2; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:space-between; padding:88px 72px 84px 72px; text-align:center;">
      <div style="margin-top:8px;">
        ${ekasaCoverMandalaSvg()}
      </div>

      <div style="margin-top:-12px;">
        <div style="font-family:Georgia, serif; font-size:84px; font-weight:700; letter-spacing:0.12em; color:#F5D47A; text-shadow:0 3px 8px rgba(0,0,0,0.45); line-height:1;">
          EKASA
        </div>
        <div style="margin-top:12px; font-size:13.5px; letter-spacing:0.22em; color:#FFFDF6; font-weight:600; text-transform:uppercase;">
          EMOTIONAL &bull; KNOWLEDGE &bull; APTITUDE &bull; STRENGTH &bull; AWARENESS
        </div>
      </div>

      <div style="width:100%; border-top:1px solid rgba(245,212,122,0.45); padding-top:26px; margin-bottom:14px;">
        <div style="font-family:Georgia, serif; font-size:32px; font-weight:700; letter-spacing:0.08em; color:#F5D47A; text-transform:uppercase; line-height:1.25;">
          ${esc(fullName)}
        </div>
        <div style="font-family:Georgia, serif; font-size:28px; font-weight:700; letter-spacing:0.09em; color:#F5D47A; margin-top:6px;">
          PERSONALIZED FLOWER REPORT
        </div>
        <div style="font-size:12px; letter-spacing:0.16em; color:#FBECC8; margin-top:14px; text-transform:uppercase;">
          Report No: ${esc(report.reportNo)} &nbsp;&bull;&nbsp; ${esc(report.assessmentDate)}
        </div>
      </div>
    </div>
  </div>`;

  // PAGE 2 — WELCOME & 12-PETAL EKASA FLOWER
  const page2 = creamPage(2, `
    <div style="text-align:center;">
      <div style="display:inline-flex; align-items:center; gap:10px; justify-content:center;">
        <div style="width:66px;">${APW_LOGO_PRINT_SVG}</div>
        <div style="text-align:left;">
          <div style="font-size:17px; font-weight:700; color:#1E2A3A; letter-spacing:0.06em;">ARCH POINT</div>
          <div style="font-size:10.5px; font-style:italic; color:#5A453C;">Your dream is our mission</div>
        </div>
      </div>
      <div style="font-size:16px; color:#781214; margin-top:10px; font-weight:600;">Welcomes you to</div>
      <div style="font-size:52px; font-weight:700; color:#781214; letter-spacing:0.08em; line-height:1.05;">EKASA</div>
      <div style="font-size:14px; color:#5A3B2E; font-weight:600; margin-top:4px;">
        Emotional, Knowledge, Aptitude &amp; Strength Awareness
      </div>
    </div>

    <p style="font-size:13.2px; text-align:center; color:#2B1E1A; margin:16px auto 14px auto; max-width:600px; line-height:1.55;">
      ${nl2br(
        report.welcomeIntro ||
          'Every individual is born with a distinct harmony of intellect, emotion, intuition, and practical strengths. EKASA brings scientific Dermatoglyphics (DMIT), holistic reflection, Vedic insight, and purposeful awareness together onto one unified canvas.'
      )}
    </p>

    <div style="margin:auto 0;">
      ${ekasaTwelvePetalFlowerSvg()}
    </div>
  `);

  // PAGE 3 — CONGRATULATIONS LETTER
  const page3 = creamPage(3, `
    <div style="text-align:center; font-size:21px; font-style:italic; font-weight:700; color:#781214; margin-top:8px;">
      Your Dream is our Mission...
    </div>

    <div style="margin-top:26px; font-size:16px; font-weight:700; color:#241816;">
      Dear ${esc(firstName)},
    </div>

    <div style="margin:18px 0 18px 0;">
      ${ekasaCongratsBannerSvg(report.congratulationsHeadline || 'CONGRATULATIONS')}
    </div>

    <p style="font-size:14.2px; line-height:1.68; color:#241816; text-align:justify; margin:8px 0;">
      ${nl2br(
        report.congratulationsBody ||
          'You have taken an extraordinary step toward understanding your authentic blueprint. Knowing your natural strengths, cognitive wiring, emotional rhythm, and life cycles empowers you to make calmer, wiser choices with confidence and self-respect.'
      )}
    </p>

    <p style="font-size:14px; line-height:1.65; color:#241816; text-align:justify; margin-top:14px;">
      The path to self-discovery begins with clarity. As you turn these pages, embrace your strengths with gratitude and treat every growth area as a gentle invitation to bloom at your own natural pace.
    </p>

    <div style="text-align:center; margin-top:34px;">
      <div style="font-size:38px; font-weight:700; color:#781214; letter-spacing:0.12em;">EKASA</div>
      <div style="font-size:11px; letter-spacing:0.14em; color:#5A3B2E; font-weight:700; text-transform:uppercase;">
        EMOTIONAL KNOWLEDGE APTITUDE &amp; STRENGTH AWARENESS
      </div>
    </div>

    <div style="margin-top:auto; display:flex; justify-content:space-between; align-items:flex-end; padding-top:20px; border-top:1px solid #DEC89E;">
      <div>
        <div style="font-size:14px; font-weight:700; color:#781214;">Founder</div>
        <div style="font-size:12.5px; color:#3D2922;">Arch Point Wellness Pvt. Ltd.</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:13px; font-style:italic; color:#5A3B2E;">Warm regards,</div>
        <div style="font-size:14px; font-weight:700; color:#781214;">Team Arch Point Wellness</div>
      </div>
    </div>
  `);

  // PAGE 4 — FOUNDER'S MESSAGE
  const page4 = creamPage(4, `
    <div class="ek-section-heading">FOUNDER&apos;S MESSAGE</div>

    <div style="display:flex; gap:20px; align-items:center; margin-top:12px;">
      <div style="flex:1;">
        <div style="font-size:16px; font-weight:700; color:#781214;">Ar. Amit Khandelwal</div>
        <div style="font-size:12px; font-weight:600; color:#6D5446; margin-bottom:8px;">Founder, Arch Point Wellness Pvt. Ltd.</div>
        <p style="font-size:13px; line-height:1.58; text-align:justify; margin:0;">
          ${nl2br(
            report.founderMessage1Body ||
              'At Arch Point Wellness, our lifelong purpose is to help individuals discover who they truly are beyond external noise. Every fingerprint, every life rhythm, and every spark of talent carries deep intelligence waiting to be understood with compassion and scientific rigor.'
          )}
        </p>
      </div>
      <div style="flex-shrink:0;">
        ${ekasaLaurelPortraitSvg('AK', '#781214', 'Ar. Amit Khandelwal')}
      </div>
    </div>

    <div style="margin:26px 0;">
      ${ekasaFleurDividerSvg()}
    </div>

    <div style="display:flex; gap:20px; align-items:center;">
      <div style="flex-shrink:0;">
        ${ekasaLaurelPortraitSvg('PJ', '#5C2232', 'Ar. Poonam Jain')}
      </div>
      <div style="flex:1;">
        <div style="font-size:16px; font-weight:700; color:#781214;">Ar. Poonam Jain</div>
        <div style="font-size:12px; font-weight:600; color:#6D5446; margin-bottom:8px;">Co-Founder, Arch Point Wellness Pvt. Ltd.</div>
        <p style="font-size:13px; line-height:1.58; text-align:justify; margin:0;">
          ${nl2br(
            report.founderMessage2Body ||
              'When awareness becomes clear and actionable, families grow closer, students choose careers without anxiety, and adults rediscover joy in their daily work. May this personalized EKASA Flower guide you toward calm mastery and fulfillment.'
          )}
        </p>
      </div>
    </div>
  `);

  // PAGES 5, 6, 7 — VOICES OF EKASA
  const voicePage = (
    pageNum: number,
    initials: string,
    accent: string,
    name: string,
    roleTitle: string,
    bioText: string,
    journeyTitle: string,
    journeyBody: string
  ) =>
    creamPage(pageNum, `
      <div class="ek-section-heading">Voices of EKASA</div>

      <div style="display:flex; gap:20px; align-items:center; margin:16px 0 22px 0;">
        <div style="flex-shrink:0;">${ekasaLaurelPortraitSvg(initials, accent, name)}</div>
        <div style="flex:1;">
          <div style="font-size:18px; font-weight:700; color:#781214;">${esc(name)}</div>
          <div style="font-size:12.5px; font-weight:600; color:#5A3B2E; margin-bottom:8px;">${esc(roleTitle)}</div>
          <p style="font-size:13.2px; line-height:1.55; margin:0; text-align:justify;">${esc(bioText)}</p>
        </div>
      </div>

      <div class="ek-lavender-box" style="margin-top:8px;">
        <div style="font-size:15.5px; font-weight:700; color:#4A1519; margin-bottom:10px;">
          ${esc(journeyTitle)}
        </div>
        <p style="font-size:13.6px; line-height:1.68; margin:0; text-align:justify; color:#1E1B24;">
          ${esc(journeyBody)}
        </p>
      </div>
    `);

  const page5 = voicePage(
    5,
    'SR',
    '#68090D',
    'Sh. Suresh Singh Rawat',
    'Cabinet Minister, Water Resources & Planning, Govt. of Rajasthan · MLA Pushkar',
    'Dedicated public leader serving Rajasthan with vision in water conservation, regional development, and civic planning across Pushkar and Ajmer.',
    "Sh. Suresh Singh Rawat's EKASA Journey",
    'Experiencing EKASA offered a remarkably accurate mirror of leadership instincts, decision balance, and interpersonal strength. Understanding how cognitive intuition and emotional stamina work together provides practical clarity not just for young learners, but for leaders carrying public responsibility every day.'
  );

  const page6 = voicePage(
    6,
    'TM',
    '#6B2D5C',
    'Tanya Maniktala',
    'Actress · Hindi Films & Web Series',
    'Acclaimed Indian performer recognized for expressive storytelling, emotional depth, and memorable lead roles across cinema and streaming series.',
    "Tanya Maniktala's EKASA Journey",
    'EKASA captured my creative temperament, auditory-emotional sensitivity, and inner rhythm with uncanny precision. Rather than putting people inside boxes, this holistic framework affirms your authentic gifts and gently shows how to keep growing with balance and joy.'
  );

  const page7 = voicePage(
    7,
    'BK',
    '#2E4F4F',
    'Bhim Singh Kasnia',
    'State Coordinator, Pravasi Sangh Rajasthan',
    'Community organizer and social bridge-builder uniting Rajasthani diaspora initiatives, entrepreneurship networks, and cultural outreach across India.',
    "Bhim Singh Kasnia's EKASA Journey",
    'What stands out in EKASA is its blend of scientific DMIT precision with grounded Indian wisdom. Seeing personality drivers, learning preferences, and timing insights presented in simple, warm language empowers every family member to collaborate better.'
  );

  // PAGES 8, 9 — OUR EXPERTS
  const expertPage = (
    pageNum: number,
    initials: string,
    accent: string,
    name: string,
    roleTitle: string,
    bioText: string,
    atEkasaTitle: string,
    atEkasaBody: string,
    expertise: string
  ) =>
    creamPage(pageNum, `
      <div class="ek-section-heading">Our Experts</div>

      <div style="display:flex; gap:20px; align-items:center; margin:16px 0 22px 0;">
        <div style="flex-shrink:0;">${ekasaLaurelPortraitSvg(initials, accent, name)}</div>
        <div style="flex:1;">
          <div style="font-size:18px; font-weight:700; color:#781214;">${esc(name)}</div>
          <div style="font-size:12.5px; font-weight:600; color:#5A3B2E; margin-bottom:8px;">${esc(roleTitle)}</div>
          <p style="font-size:13.2px; line-height:1.55; margin:0; text-align:justify;">${esc(bioText)}</p>
        </div>
      </div>

      <div class="ek-lavender-box" style="margin-top:8px;">
        <div style="font-size:15.5px; font-weight:700; color:#4A1519; margin-bottom:10px;">
          ${esc(atEkasaTitle)}
        </div>
        <p style="font-size:13.6px; line-height:1.65; margin:0 0 12px 0; text-align:justify; color:#1E1B24;">
          ${esc(atEkasaBody)}
        </p>
        <div style="font-size:12.8px; color:#4A1519; border-top:1px solid #C4BCE6; padding-top:10px;">
          <strong>Core Expertise:</strong> ${esc(expertise)}
        </div>
      </div>
    `);

  const page8 = expertPage(
    8,
    'AS',
    '#1D4E89',
    'Dr. Anil Sinha',
    'Quantum Healer & Consciousness Researcher · PhD in Quantum Science',
    'Pioneering researcher bridging subtle energy balance, chakra harmony, neuroscience, and holistic mind-body wellness practices.',
    'Dr. Anil Sinha at EKASA',
    'Dr. Sinha guides the 7-Chakra subtle energy framework inside EKASA, aligning cortical dominance and emotional quotients with practical breathwork, mindfulness habits, and energetic balance.',
    'Quantum Wellness · Chakra Diagnostics · Stress & Focus Alignment'
  );

  const page9 = expertPage(
    9,
    'VG',
    '#8B4513',
    'Dr. Vijay Goel',
    'Vedic Astrologer, Numerologist & Vastu Expert',
    'Seasoned scholar of Jyotish Shastra, Chaldean-Lo Shu Numerology, and environmental harmony advising professionals, families, and students worldwide.',
    'Dr. Vijay Goel at EKASA',
    'Dr. Goel integrates time-tested Vedic Dasha cycles, Moon Rashi psychology, and Psychic/Life-Path numbers with modern DMIT biometrics so every report reflects both innate wiring and life timing.',
    'Vedic Jyotish · Vimshottari Dasha · Numerology · Vastu Alignment'
  );

  // PAGE 10 — ASSESSMENT METADATA + VISION + DISCLAIMER (DYNAMIC)
  const rightCircleHtml = report.coverPhotoUrl
    ? `<div style="width:132px;height:132px;border-radius:999px;border:4px solid #C8A24A;overflow:hidden;background:#FFF8E8;"><img src="${esc(report.coverPhotoUrl)}" alt="${esc(fullName)}" style="width:100%;height:100%;object-fit:cover;"/></div>`
    : ekasaClientLandscapeCircleSvg();

  const page10 = creamPage(10, `
    <div style="text-align:center; margin-top:4px;">
      <div style="font-size:15px; font-weight:700; color:#781214;">Date &amp; Place of Assessment</div>
      <div style="font-size:16.5px; font-weight:700; color:#241816; margin-top:4px;">
        ${esc(report.assessmentDate)} &ndash; ${esc(report.assessmentPlace)}
      </div>
    </div>

    <div style="display:flex; align-items:center; justify-content:space-between; gap:14px; margin:22px 0 18px 0;">
      <div>${ekasaBirdBadgeSvg(primaryBird)}</div>
      <div style="flex:1; text-align:center;">
        <div style="font-size:21px; font-weight:700; color:#781214; text-transform:uppercase; line-height:1.2;">
          ${esc(fullName)}
        </div>
        <div style="font-size:14.5px; font-weight:600; color:#241816; margin-top:8px;">
          DOB: ${esc(report.dob)}
        </div>
        <div style="font-size:14px; color:#5A3B2E; margin-top:4px;">
          Birth Place: ${esc(report.birthPlace)}
        </div>
        ${report.counsellorName ? `<div style="font-size:12px; color:#6D5446; margin-top:6px;">Counsellor: ${esc(report.counsellorName)}</div>` : ''}
      </div>
      <div>${rightCircleHtml}</div>
    </div>

    <div style="text-align:center; font-size:15.5px; font-style:italic; font-weight:700; color:#781214; margin:4px 0 14px 0;">
      Smile brightly! Something fantastic is on its way
      <div style="color:#C8A24A; font-style:normal; letter-spacing:8px; margin-top:4px;">&mdash; &#9733; &#9733; &#9733; &mdash;</div>
    </div>

    <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:12px; padding:16px 20px; margin-bottom:14px;">
      <div style="text-align:center; font-size:17px; font-weight:700; color:#781214; margin-bottom:6px;">Vision</div>
      <p style="font-size:13px; line-height:1.56; text-align:justify; margin:0;">
        ${nl2br(
          report.visionText ||
            'Our vision is to empower individuals with deep self-awareness so they recognize their innate capabilities, strengths, and life rhythms with gratitude and confidence.'
        )}
      </p>
    </div>

    <div style="background:#F7EBCD; border:1.5px solid #C8A24A; border-radius:12px; padding:15px 20px;">
      <div style="text-align:center; font-size:16px; font-weight:700; color:#781214; margin-bottom:6px;">Disclaimer</div>
      <p style="font-size:12.2px; line-height:1.52; text-align:justify; margin:0; color:#3D2922;">
        ${nl2br(report.disclaimerText)}
      </p>
    </div>
  `);

  // PAGE 11 — PERSONALITY TYPE + 6-BRANCH MIND MAP
  const page11 = creamPage(11, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Personality Type is ${esc(primaryBird)}</h2>

    <div style="margin:4px 0 8px 0;">
      ${ekasaBirdPairIllustrationSvg(primaryBird, secondaryBird)}
    </div>

    <div class="ek-rose-pill" style="max-width:460px; margin:0 auto 10px auto;">
      <div style="font-size:13.5px; font-weight:700; color:#4A1519;">
        Primary Personality: ${esc(primaryBird)} (${esc(primaryTrait)})
      </div>
      <div style="font-size:13px; font-weight:600; color:#5E2428; margin-top:2px;">
        Secondary Personality: ${esc(secondaryBird)} (${esc(secondaryTrait)})
      </div>
    </div>

    <div style="text-align:center; font-size:16.5px; font-weight:700; color:#781214; margin:6px 0 4px 0;">
      ${esc(report.personalityComboTitle || `${primaryBird} + ${secondaryBird}`)}
    </div>
    <p style="text-align:center; font-size:12.4px; color:#3D2922; max-width:580px; margin:0 auto 10px auto;">
      ${nl2br(report.personalitySummary)}
    </p>

    <div style="margin-top:auto;">
      ${ekasaPersonalityMindMapSvg(primaryBird, mindMapBranches)}
    </div>
  `);

  // PAGE 12 — PERSONALITY TRAITS MOSAIC (3x4 Gold/Bronze Rounded Squares)
  const tileBgColors = [
    '#FDE68A', '#FBCFE8', '#BFDBFE', '#BBF7D0',
    '#DDD6FE', '#FED7AA', '#CCFBF1', '#FCE7F3',
    '#E0E7FF', '#FEF08A', '#D1FAE5', '#FFE4E6',
  ];
  const traitsGridHtml = twelveTraits
    .map(
      (trait, idx) => `
      <div style="border:2px solid #B88E38; background:#FFFDF7; border-radius:14px; padding:12px 10px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; min-height:112px; box-shadow:0 2px 6px rgba(120,18,20,0.08);">
        <div style="width:42px; height:42px; border-radius:999px; background:${tileBgColors[idx % tileBgColors.length]}; border:1.5px solid #B88E38; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; color:#68090D; margin-bottom:8px;">
          ${idx + 1}
        </div>
        <div style="font-size:13px; font-weight:700; color:#312420; line-height:1.25;">
          ${esc(trait)}
        </div>
      </div>`
    )
    .join('');

  const page12 = creamPage(12, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Personality Traits are</h2>

    <div style="margin:6px 0;">
      ${ekasaMasksBadgeSvg()}
      ${ekasaGarlandDividerSvg()}
    </div>

    <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin:16px 0;">
      ${traitsGridHtml}
    </div>

    <div style="margin-top:auto;">
      ${ekasaGarlandDividerSvg()}
    </div>
  `);

  // PAGE 13 — BRAIN DOMINANCE SCORE
  const page13 = creamPage(13, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Brain Dominance Score is</h2>

    <div style="margin:10px 0 8px 0;">
      ${ekasaBrainSplitSvg(report.leftBrainPct, report.rightBrainPct)}
    </div>

    <div style="text-align:center; font-size:19px; font-weight:700; color:#781214; margin:6px 0 18px 0;">
      ${esc(domBrainLabel)}
    </div>

    <div style="background:linear-gradient(135deg, #FBF0CC, #F6DD92); border:2px solid #C8A24A; border-radius:26px; padding:18px 24px; margin-bottom:16px;">
      <div style="font-size:16px; font-weight:700; color:#68090D; margin-bottom:6px;">
        ${esc(report.brainYouHaveTitle || 'You Have:')}
      </div>
      <p style="font-size:13.5px; line-height:1.58; margin:0; color:#241816;">
        ${nl2br(report.brainYouHaveBody)}
      </p>
    </div>

    <div style="background:linear-gradient(135deg, #EAF3FF, #C5E0FA); border:2px solid #7BAFE0; border-radius:26px; padding:18px 24px;">
      <div style="font-size:16px; font-weight:700; color:#1E3A8A; margin-bottom:6px;">
        ${esc(report.brainYouAlsoHaveTitle || 'You Also Have:')}
      </div>
      <p style="font-size:13.5px; line-height:1.58; margin:0; color:#1E293B;">
        ${nl2br(report.brainYouAlsoHaveBody)}
      </p>
    </div>
  `);

  // PAGE 14 — LEARNING TYPE (FINGERPRINT ACQUIRING PROFILE)
  const blockBg = ['#DCFCE7', '#E0F2FE', '#E5E0FF'];
  const blockBorder = ['#86EFAC', '#93C5FD', '#C4B5FD'];
  const learningBlocksHtml = learningBlocks
    .map(
      (b, idx) => `
      <div style="background:${blockBg[idx % 3]}; border:1.5px solid ${blockBorder[idx % 3]}; border-radius:16px; padding:14px 20px; margin-bottom:12px;">
        <div style="font-size:14.5px; font-weight:700; color:#1F2937; margin-bottom:4px;">
          ${esc(b.title)}
        </div>
        <div style="font-size:12.8px; line-height:1.5; color:#2B2523;">
          ${nl2br(b.description)}
        </div>
      </div>`
    )
    .join('');

  const page14 = creamPage(14, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Learning Type is</h2>

    <div style="margin:6px 0 8px 0;">
      ${ekasaFingerprintSvg(fp.ulnarPct, fp.archPct, fp.whorlPct)}
    </div>

    ${
      fp.criticalPct && parsePctNum(fp.criticalPct) > 0
        ? `<div style="text-align:center; font-size:12px; font-weight:700; color:#781214; margin-bottom:10px;">
            Radial Loop (Critical Learner): ${esc(fp.criticalPct)}
          </div>`
        : ''
    }

    <div style="margin-top:8px;">
      ${learningBlocksHtml}
    </div>
  `);

  // PAGE 15 — KNOWLEDGE & ACQUIRING METHOD (VAK PODIUM)
  const secondaryVak = vakSorted.slice(1);
  const page15 = creamPage(15, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Knowledge &amp; Acquiring Method is</h2>

    <div style="text-align:center; margin:10px 0 8px 0;">
      <div style="display:inline-block; font-size:15px; font-weight:700; color:#1F2937; border-bottom:2px solid #781214; padding-bottom:2px;">
        Primary Learning Style
      </div>
      <div style="font-size:26px; font-weight:700; color:#177A52; letter-spacing:0.06em; margin-top:8px; text-transform:uppercase;">
        ${esc(vakTop.label)} &middot; ${esc(vakTop.pct)}
      </div>
      <p style="font-size:13.2px; color:#312420; max-width:560px; margin:8px auto 12px auto;">
        ${nl2br(report.vakPrimaryDescription || vakTop.description || '')}
      </p>
    </div>

    <div style="margin:8px 0 14px 0;">
      ${ekasaVakPodiumSvg(vakSorted)}
    </div>

    <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:14px; padding:14px 18px; margin-top:auto;">
      <div style="text-align:center; font-size:14.5px; font-weight:700; color:#781214; text-decoration:underline; margin-bottom:8px;">
        Secondary Styles
      </div>
      ${secondaryVak
        .map(
          (v) => `
          <div style="font-size:12.6px; margin-bottom:5px; line-height:1.45;">
            <strong style="color:#4A1519;">${esc(v.label)} (${esc(v.pct)}):</strong> ${nl2br(v.description || '')}
          </div>`
        )
        .join('')}
      ${report.vakSecondarySummary ? `<div style="font-size:12px; color:#5A3B2E; margin-top:4px;">${nl2br(report.vakSecondarySummary)}</div>` : ''}
    </div>
  `);

  // PAGE 16 — LEADERSHIP STYLE
  const page16 = creamPage(16, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Leadership Style is</h2>

    <div style="margin-top:8px;">
      ${ekasaLeadershipDiagramSvg(leadershipSorted, leadershipNotes)}
    </div>

    <div class="ek-rose-pill" style="margin-top:16px;">
      <div style="font-size:13.5px; font-weight:700; color:#4A1519;">
        Dominant Leadership Mode: ${esc(leadershipSorted[0]?.label || 'Relationship-Oriented Leading')} (${esc(leadershipSorted[0]?.pct || '')})
      </div>
      <div style="font-size:12px; color:#5E2428; margin-top:3px;">
        ${leadershipSorted.map((l) => `${esc(l.label)}: ${esc(l.pct)}`).join(' &nbsp;|&nbsp; ')}
      </div>
    </div>
  `);

  // PAGE 17 — HOBBY SKILLS PIE CHART
  const page17 = creamPage(17, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Hobby Skills are</h2>

    ${report.hobbySkillsIntro ? `<p style="text-align:center; font-size:12.8px; color:#4A3530; max-width:560px; margin:0 auto 10px auto;">${nl2br(report.hobbySkillsIntro)}</p>` : ''}

    <div style="margin:12px 0;">
      ${ekasaHobbiesPieSvg(top5Hobbies)}
    </div>

    <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-bottom:10px;">
      ${top5Hobbies
        .map(
          (h) => `
          <span style="background:#FFFDF7; border:1px solid #C8A24A; border-radius:999px; padding:4px 12px; font-size:11.5px; font-weight:700; color:#4A1519;">
            ${esc(h.label)}: ${esc(h.rawPct)}
          </span>`
        )
        .join('')}
    </div>

    <div style="margin-top:auto;">
      ${ekasaJugglingCharacterSvg()}
    </div>
  `);

  // PAGE 18 — SUBJECTIVE SKILLS (12-ROW TABLE)
  const subjectiveRowsHtml = subjectiveRows
    .map(
      (s) => `
      <tr>
        <td style="width:27%; font-weight:700; color:#4A1519;">${esc(s.skillArea)}</td>
        <td style="width:13%; text-align:center; font-weight:700; color:#781214;">${esc(s.rating)}</td>
        <td>${nl2br(s.description)}</td>
      </tr>`
    )
    .join('');

  const page18 = creamPage(18, `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <div>${ekasaTargetIconSvg()}</div>
      <div style="text-align:center;">
        <p class="ek-client-name">${esc(firstName)}</p>
        <h2 class="ek-page-title" style="margin-bottom:0;">Your Subjective Skills are</h2>
      </div>
      <div>${ekasaBulbMagnifierIconSvg()}</div>
    </div>

    <table class="ek-gold-table" style="margin-top:6px;">
      <thead>
        <tr>
          <th>Skill Area</th>
          <th style="text-align:center;">Rating</th>
          <th>Insight</th>
        </tr>
      </thead>
      <tbody>
        ${subjectiveRowsHtml}
      </tbody>
    </table>
  `);

  // PAGE 19 — IEACQ SCORE
  const card = (bg: string, border: string, titleColor: string, label: string, pct: string, body: string) => `
    <div style="background:${bg}; border:1.5px solid ${border}; border-radius:16px; padding:14px 16px;">
      <div style="font-size:14.5px; font-weight:700; color:${titleColor}; margin-bottom:6px;">
        ${esc(label)} &ndash; ${esc(pct)}
      </div>
      <p style="font-size:12.2px; line-height:1.48; margin:0; color:#2B2523;">
        ${nl2br(body)}
      </p>
    </div>`;

  const page19 = creamPage(19, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your IEACQ Score is</h2>

    <div style="margin:8px 0 12px 0;">
      ${ekasaIeacqHubSvg()}
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:18px;">
      ${card('#FEF3C7', '#F59E0B', '#92400E', 'Emotional Strength (EQ)', report.eqPct, report.eqDescription)}
      ${card('#EDE9FE', '#8B5CF6', '#5B21B6', 'Intelligence Strength (IQ)', report.iqPct, report.iqDescription)}
      ${card('#FCE7F3', '#EC4899', '#9D174D', 'Adversity Strength (AQ)', report.aqPct, report.aqDescription)}
      ${card('#E0F2FE', '#0EA5E9', '#075985', 'Creativity Strength (CQ)', report.cqPct, report.cqDescription)}
    </div>

    <div class="ek-rose-pill" style="max-width:440px; margin:auto auto 8px auto;">
      <div style="font-size:17px; font-weight:700; color:#68090D;">
        Your ${esc(report.ieacqOrder)}
      </div>
    </div>
  `);

  // PAGE 20 — HANDWRITING AWARENESS
  const hwPreviewHtml = hw.sampleImageDataUrl
    ? `<img src="${esc(hw.sampleImageDataUrl)}" alt="Handwriting Sample" style="max-height:150px; max-width:100%; border-radius:8px; border:1px solid #D8C094; object-fit:contain;"/>`
    : `<div style="font-family:'Brush Script MT', Georgia, serif; font-style:italic; font-size:21px; color:#3E2A23; line-height:1.6; padding:10px 24px;">
        &ldquo;${esc(hw.sampleQuote || 'I trust my path and move forward with clarity and purpose.')}&rdquo;
      </div>`;

  const page20 = creamPage(20, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">${esc(report.handwritingAwarenessTitle || 'Your Handwriting Awareness')}</h2>

    ${ekasaGoldScrollSvg()}
    <div style="text-align:center; padding:18px 16px; min-height:140px; display:flex; align-items:center; justify-content:center;">
      ${hwPreviewHtml}
    </div>
    ${ekasaGoldScrollSvg()}

    <div class="ek-sky-box" style="margin-top:18px; position:relative;">
      <div style="font-size:15px; font-weight:700; color:#1E3A8A; margin-bottom:6px;">
        Personality Traits:
      </div>
      <p style="font-size:13.2px; line-height:1.58; margin:0 0 14px 0; color:#1E293B;">
        &bull; ${nl2br(hw.personalityTraits)}
      </p>

      <div style="font-size:15px; font-weight:700; color:#1E3A8A; margin-bottom:6px;">
        Emotional Stability:
      </div>
      <p style="font-size:13.2px; line-height:1.58; margin:0; color:#1E293B;">
        &bull; ${nl2br(hw.emotionalStability)}
      </p>

      <div style="display:flex; justify-content:flex-end; margin-top:10px;">
        ${ekasaQuillHandSvg()}
      </div>
    </div>
  `);

  // PAGE 21 — 7 CHAKRAS ASSESSMENT
  const page21 = creamPage(21, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title" style="margin-bottom:4px;">Your 7 Chakras Assessment</h2>

    <div style="text-align:center;">
      ${ekasaOmSymbolSvg()}
      <div style="font-size:18px; font-weight:700; color:#781214; margin:2px 0 8px 0;">
        Total Energy: ${chakrasData.totalEnergyPct}%
      </div>
    </div>

    <div style="margin-top:4px;">
      ${ekasaChakrasDiagramSvg(chakrasData.items)}
    </div>
  `);

  // PAGE 22 — ASTROLOGICAL AWARENESS
  const page22 = creamPage(22, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Astrological Awareness is</h2>

    <div style="display:flex; align-items:center; gap:18px; margin-bottom:10px;">
      <div>${ekasaZodiacWheelSvg(astro.rashi, astro.element)}</div>
      <div style="flex:1; background:#FFFDF7; border:1.5px solid #D8C094; border-radius:12px; padding:12px 16px; font-size:12.4px;">
        <div><strong>Moon Rashi:</strong> ${esc(astro.rashi)}</div>
        <div style="margin-top:4px;"><strong>Nakshatra:</strong> ${esc(astro.nakshatra)}</div>
        <div style="margin-top:4px;"><strong>Lagna Hint:</strong> ${esc(astro.lagnaHint)}</div>
        <div style="margin-top:4px;"><strong>Active Mahadasha:</strong> ${esc(astro.currentMahadasha)} (until ${astro.dashaEndYear})</div>
      </div>
    </div>

    <div style="text-align:center; font-size:15.5px; font-weight:700; color:#781214; margin:8px 0 6px 0;">
      Characteristics
    </div>
    <div class="ek-sky-box" style="margin-bottom:12px;">
      <ul style="margin:0; padding-left:18px; font-size:12.6px; line-height:1.52;">
        ${(astro.characteristics || []).map((c) => `<li style="margin-bottom:4px;">${esc(c)}</li>`).join('')}
      </ul>
    </div>

    <div style="text-align:center; font-size:15.5px; font-weight:700; color:#781214; margin:6px 0 6px 0;">
      Dasha Awareness
    </div>
    <div class="ek-sky-box">
      <ul style="margin:0; padding-left:18px; font-size:12.3px; line-height:1.5;">
        ${(astro.dashaAwareness || []).map((d) => `<li style="margin-bottom:4px;">${esc(d)}</li>`).join('')}
      </ul>
    </div>
  `);

  // PAGE 23 — PSYCHIC NUMBER & LIFE PATH NUMBER
  const page23 = creamPage(23, `
    <p class="ek-client-name">${esc(firstName)}</p>
    <h2 class="ek-page-title">Your Psychic Number &amp; Life Path Number is</h2>

    <div style="margin:4px 0 8px 0;">
      ${ekasaPsychicNumberBadgeSvg(numero.moolank, numero.bhagyank)}
    </div>

    <div style="text-align:center; font-size:18px; font-weight:700; color:#781214; margin-bottom:12px;">
      ${esc(numero.archetypeTitle)}
    </div>

    <table class="ek-numero-table">
      <thead>
        <tr>
          <th style="width:28%;">Aspect</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>Traits</strong></td><td>${esc(numero.traits)}</td></tr>
        <tr><td><strong>Key Strengths</strong></td><td>${esc(numero.keyStrengths)}</td></tr>
        <tr><td><strong>Challenges</strong></td><td>${esc(numero.challenges)}</td></tr>
        <tr><td><strong>Lucky Numbers</strong></td><td>${esc(numero.luckyNumbers)}</td></tr>
        <tr><td><strong>Lucky Alphabets</strong></td><td>${esc(numero.luckyAlphabets)}</td></tr>
        <tr><td><strong>Lucky Color</strong></td><td>${esc(numero.luckyColor)}</td></tr>
        <tr><td><strong>Lucky Days</strong></td><td>${esc(numero.luckyDays)}</td></tr>
      </tbody>
    </table>

    <div style="text-align:center; margin-top:auto; padding-top:14px;">
      <div style="font-size:14.5px; font-style:italic; font-weight:700; color:#68090D;">
        &ldquo;${esc(numero.quote)}&rdquo;
      </div>
    </div>
  `);

  // PAGE 24 — EKASA GROWTH MESSAGE & CORE LIFE THEME
  const page24 = creamPage(24, `
    <div class="ek-section-heading">EKASA Growth Message</div>

    <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:16px; padding:18px 24px; margin-top:6px;">
      <div style="font-size:15px; font-weight:700; color:#781214; margin-bottom:10px;">
        ${esc(growth.introLine)}
      </div>
      <ul style="margin:0; padding-left:20px; font-size:13.8px; line-height:1.65;">
        ${(growth.imperatives || []).map((imp) => `<li style="margin-bottom:6px;">${esc(imp)}</li>`).join('')}
      </ul>
    </div>

    <div style="margin:12px 0;">
      ${ekasaGrowthArrowSvg()}
    </div>

    <div style="text-align:center; margin:4px 0 18px 0;">
      <div style="font-size:14px; font-weight:700; color:#781214; text-transform:uppercase; letter-spacing:0.08em;">
        One-Line EKASA Future / Affirmation
      </div>
      <div style="font-size:17px; font-style:italic; font-weight:700; color:#241816; margin-top:8px; padding:0 20px;">
        &ldquo;${esc(growth.affirmation)}&rdquo;
      </div>
    </div>

    <div class="ek-lavender-box" style="margin-top:auto;">
      <div style="text-align:center; font-size:16px; font-weight:700; color:#4A1519; margin-bottom:8px; letter-spacing:0.06em;">
        CORE LIFE THEME
      </div>
      <p style="font-size:13.6px; line-height:1.64; margin:0; text-align:justify; color:#1E1B24;">
        ${nl2br(growth.coreLifeTheme)}
      </p>
    </div>
  `);

  // PAGE 25 — CAREER & WORK DIRECTION + RELATIONSHIPS & LIFE SKILLS
  const page25 = creamPage(25, `
    <div style="display:grid; grid-template-columns:1.25fr 0.95fr; gap:20px; align-items:center; margin-top:16px;">
      <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:16px; padding:20px;">
        <div style="font-size:16.5px; font-weight:700; color:#781214; margin-bottom:12px; letter-spacing:0.04em;">
          CAREER &amp; WORK DIRECTION
        </div>
        <ul style="margin:0; padding-left:18px; font-size:13.2px; line-height:1.6;">
          ${careerBullets.map((b) => `<li style="margin-bottom:8px;">${esc(b)}</li>`).join('')}
        </ul>
      </div>
      <div>${ekasaCareerWateringSvg()}</div>
    </div>

    <div style="margin:26px 0;">
      ${ekasaFleurDividerSvg()}
    </div>

    <div style="display:grid; grid-template-columns:0.95fr 1.25fr; gap:20px; align-items:center;">
      <div>${ekasaRelationshipTableSvg()}</div>
      <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:16px; padding:20px;">
        <div style="font-size:16.5px; font-weight:700; color:#781214; margin-bottom:12px; letter-spacing:0.04em;">
          RELATIONSHIPS &amp; LIFE SKILLS
        </div>
        <ul style="margin:0; padding-left:18px; font-size:13.2px; line-height:1.6;">
          ${relationshipBullets.map((b) => `<li style="margin-bottom:8px;">${esc(b)}</li>`).join('')}
        </ul>
      </div>
    </div>
  `);

  // PAGE 26 — WORD PICTURE & LIFE STORY
  const page26 = creamPage(26, `
    <div class="ek-section-heading">${esc(report.wordPictureTitle || 'Word Picture & Life Story')}</div>

    <div class="ek-lavender-box" style="text-align:center; padding:12px 20px; margin:8px 0 18px 0;">
      <div style="font-size:19px; font-weight:700; color:#4A1519; letter-spacing:0.05em;">
        ${esc(fullName)}
      </div>
    </div>

    <div style="background:#FFFDF7; border:1.5px solid #D8C094; border-radius:16px; padding:22px 24px; margin-bottom:18px;">
      <p style="font-size:13.8px; line-height:1.72; text-align:justify; margin:0; color:#241816;">
        ${nl2br(report.wordPictureBody)}
      </p>
    </div>

    <div style="text-align:center; margin:8px 0 18px 0;">
      <div style="font-size:13px; font-weight:700; color:#781214; text-transform:uppercase; letter-spacing:0.08em;">
        EKASA Essence Line:
      </div>
      <div style="font-size:16px; font-style:italic; font-weight:700; color:#241816; margin-top:6px;">
        &ldquo;${esc(report.wordPictureEssenceLine || growth.affirmation)}&rdquo;
      </div>
    </div>

    <div class="ek-lavender-box" style="margin-top:auto; text-align:center;">
      <div style="font-size:15px; font-weight:700; color:#4A1519; margin-bottom:6px;">
        Gratitude &amp; Best Wishes
      </div>
      <p style="font-size:13px; line-height:1.58; margin:0 0 10px 0;">
        Thank you for entrusting Arch Point Wellness with your holistic awareness journey. Walk gently, dream bravely, and stay rooted in your authentic wisdom.
      </p>
      <div style="font-size:16px; font-weight:700; color:#68090D;">
        ${esc(report.gratitudeWish || 'सबका अपना पथ, सबकी अपनी मंज़िल')}
      </div>
    </div>
  `);

  // PAGE 27 — NOTES
  const ruledLines = Array.from({ length: 16 })
    .map(() => `<div style="height:46px; border-bottom:1.4px solid #6E584B;"></div>`)
    .join('');

  const page27 = creamPage(27, `
    <div class="ek-section-heading" style="text-align:left; margin-bottom:18px;">Notes</div>
    <div style="flex:1;">
      ${ruledLines}
    </div>
  `);

  // PAGE 28 — BACK COVER
  const page28 = `
  <div class="ekasa-back" data-ekasa-page="28">
    ${ekasaCoverLacyBorderSvg('p28')}
    <div style="position:relative; z-index:2; flex:1; display:flex; flex-direction:column; justify-content:space-between; padding:66px 70px 66px 70px;">
      <!-- Top Row Brand Marks -->
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
          <div style="font-family:Georgia, serif; font-size:32px; font-weight:700; letter-spacing:0.12em; color:#F5D47A; line-height:1;">
            EKASA
          </div>
          <div style="font-size:8.5px; letter-spacing:0.15em; color:#FFFDF6; margin-top:4px; text-transform:uppercase;">
            EMOTIONAL &bull; KNOWLEDGE &bull; APTITUDE &bull; STRENGTH &bull; AWARENESS
          </div>
        </div>
        <div>${ekasaApwWhiteMarkSvg()}</div>
      </div>

      <!-- Center Botanical Mind & Slogan -->
      <div style="text-align:center; margin:auto 0;">
        ${ekasaBackCoverIllustrationSvg()}
        <p style="font-family:Georgia, serif; font-size:19px; font-style:italic; color:#FFFDF6; max-width:520px; margin:12px auto 16px auto; line-height:1.4;">
          &ldquo;Unlocking your path isn&apos;t magic &ndash; it&apos;s EKASA: Science, Soul &amp; Self in Harmony&rdquo;
        </p>

        <div style="margin:6px auto 14px auto; display:inline-block;">
          ${ekasaDoingGreatStickerSvg()}
        </div>

        <div style="display:flex; align-items:center; justify-content:center; gap:18px; margin-top:6px;">
          <span style="font-family:Georgia, serif; font-size:18px; font-weight:700; letter-spacing:0.18em; color:#F5D47A;">SCAN</span>
          <div style="background:#FFFFFF; padding:8px; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.35);">
            ${qrSvg || '<div style="width:92px;height:92px;display:flex;align-items:center;justify-content:center;color:#65090D;font-size:11px;font-weight:700;">EKASA QR</div>'}
          </div>
          <span style="font-family:Georgia, serif; font-size:18px; font-weight:700; letter-spacing:0.18em; color:#F5D47A;">NOW</span>
        </div>
      </div>

      <!-- Bottom Contact Footer -->
      <div style="border-top:1px solid rgba(245,212,122,0.45); padding-top:14px; text-align:center; font-size:12px; color:#FFFDF6; line-height:1.65;">
        <div>Plot No. 92/64, Patel Marg, Sector 9, Mansarovar, Jaipur, Rajasthan, 302020</div>
        <div style="color:#F5D47A; font-weight:600; margin-top:3px;">
          www.ekasa.life &nbsp;&bull;&nbsp; apw.ekasa@gmail.com &nbsp;&bull;&nbsp; 9694300555
        </div>
      </div>
    </div>
  </div>`;

  return `
  <div class="ekasa28-root">
    ${page1}
    ${page2}
    ${page3}
    ${page4}
    ${page5}
    ${page6}
    ${page7}
    ${page8}
    ${page9}
    ${page10}
    ${page11}
    ${page12}
    ${page13}
    ${page14}
    ${page15}
    ${page16}
    ${page17}
    ${page18}
    ${page19}
    ${page20}
    ${page21}
    ${page22}
    ${page23}
    ${page24}
    ${page25}
    ${page26}
    ${page27}
    ${page28}
  </div>`;
}

export function buildEkasaGeneratedPrintHtml(
  report: GeneratedEkasaReport,
  qrSvg?: string
): string {
  const inner = buildEkasa28PagesInnerHtml(report, qrSvg);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>EKASA Flower Report — ${esc(report.fullName)}</title>
<style>
  @page { size: A4; margin: 0; }
  html, body {
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  ${EKASA_28_PAGE_CSS}
</style>
</head>
<body>
${inner}
</body>
</html>`;
}
