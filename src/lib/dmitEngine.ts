import type {
  CareerGuideDomain,
  DiscGroup,
  DmitOptions,
  DmitResults,
  FingerCode,
  HollandSubFactor,
  PatternCode,
  StarScoreItem,
  ThoughtProcessLobes,
} from '../types/ekasa.ts';
import { PATTERN_CATALOG, discTraitForGroup, isArchPattern } from './patternData.ts';

export interface DmitFingerInputItem {
  pattern: PatternCode;
  rc: number;
}

export interface DmitEngineInput {
  gender: 'Female' | 'Male' | 'Other' | 'FEMALE' | 'MALE';
  fingers: Record<FingerCode, DmitFingerInputItem>;
  atdLeftDeg: number;
  atdRightDeg: number;
  options?: Partial<DmitOptions>;
}

const FEMALE_WEIGHTS: Record<FingerCode, number> = {
  L1: 1.36, // AJ209 Inter
  L2: 1.35, // AJ210 Imagination
  L3: 1.33, // AJ212 Gross Motors
  L4: 1.4, // AJ205 Music
  L5: 1.38, // AJ207 Visual
  R1: 1.32, // AJ213 Intra
  R2: 1.31, // AJ214 Logic
  R3: 1.37, // AJ208 Fine Motors
  R4: 1.39, // AJ206 Linguistic
  R5: 1.34, // AJ211 Naturalist
};

const MALE_WEIGHTS: Record<FingerCode, number> = {
  L1: 1.35, // AK209 Inter
  L2: 1.36, // AK210 Imagination
  L3: 1.38, // AK212 Gross Motors
  L4: 1.31, // AK205 Music
  L5: 1.33, // AK207 Visual
  R1: 1.39, // AK213 Intra
  R2: 1.4, // AK214 Logic
  R3: 1.34, // AK208 Fine Motors
  R4: 1.32, // AK206 Linguistic
  R5: 1.37, // AK211 Naturalist
};

const FINGER_ORDER: FingerCode[] = ['L1', 'L2', 'L3', 'L4', 'L5', 'R1', 'R2', 'R3', 'R4', 'R5'];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function toStars(val: number): 1 | 2 | 3 | 4 | 5 {
  if (val >= 0.11) return 5;
  if (val >= 0.1) return 4;
  if (val >= 0.09) return 3;
  if (val >= 0.08) return 2;
  return 1;
}

function starItem(name: string, score: number): StarScoreItem {
  return {
    name,
    score: round4(score),
    percent: round2(score * 100),
    stars: toStars(score),
  };
}

export function getSplitLobeBand(
  pct: number,
  pattern?: PatternCode
): { label: 'Unlimited Potential (UL)' | 'Strong' | 'Good' | 'Average' | 'Weak'; tier: 'ul' | 'strong' | 'good' | 'avg' | 'weak' } {
  if (pattern && isArchPattern(pattern)) {
    return { label: 'Unlimited Potential (UL)', tier: 'ul' };
  }
  if (pct >= 13) return { label: 'Strong', tier: 'strong' };
  if (pct >= 10) return { label: 'Good', tier: 'good' };
  if (pct >= 7) return { label: 'Average', tier: 'avg' };
  return { label: 'Weak', tier: 'weak' };
}

export function getMiDominanceBand(pct: number): 'High Dominant (>13%)' | 'Dominant (11–13%)' | 'Average Dominant (9–11%)' | 'Less Dominant (<9%)' {
  if (pct >= 13) return 'High Dominant (>13%)';
  if (pct >= 11) return 'Dominant (11–13%)';
  if (pct >= 9) return 'Average Dominant (9–11%)';
  return 'Less Dominant (<9%)';
}

export function deriveThoughtProcessLobes(lobes: DmitResults['lobes']): ThoughtProcessLobes {
  return {
    action: lobes.prefrontal,
    thinking: lobes.frontal,
    tactile: lobes.parietal,
    auditory: lobes.temporal,
    visual: lobes.occipital,
  };
}

export function deriveHollandSubFactorsFromPercentages(
  fingerPercentages: Record<FingerCode, number>
): HollandSubFactor[] {
  const p = (f: FingerCode) => (fingerPercentages[f] ?? 10) / 100;
  const raw: Array<{ dimension: HollandSubFactor['dimension']; label: string; score: number }> = [
    { dimension: 'R', label: 'Physical & Outdoor Activities', score: (p('L3') + p('R5')) / 2 },
    { dimension: 'R', label: 'Working with Tools / Hands-on', score: (p('R3') + p('R2')) / 2 },
    { dimension: 'I', label: 'Research & Intellectual Inquiry', score: (p('R2') + p('R1')) / 2 },
    { dimension: 'I', label: 'Science, Maths & Technology', score: (p('R2') + p('R5')) / 2 },
    { dimension: 'A', label: 'Aesthetic Expression & Fine Arts', score: (p('L2') + p('L5') + p('L4')) / 3 },
    { dimension: 'A', label: 'Creativity, Feeling & Performing', score: (p('L2') + p('L3') + p('R3')) / 3 },
    { dimension: 'S', label: 'Conveying Ideas & Understanding', score: (p('R4') + p('L1')) / 2 },
    { dimension: 'S', label: 'Personal & Helping Relationships', score: (p('L1') + p('R1')) / 2 },
    { dimension: 'E', label: 'Taking Action & Initiative', score: (p('L1') + p('L2')) / 2 },
    { dimension: 'E', label: 'Leading, Managing & Persuading', score: (p('L1') + p('R4') + p('L5')) / 3 },
    { dimension: 'C', label: 'Planning & Structuring', score: (p('R2') + p('R3')) / 2 },
    { dimension: 'C', label: 'Processing Data & Figures', score: (p('R2') + p('R4')) / 2 },
  ];
  const total = raw.reduce((s, r) => s + r.score, 0) || 1;
  return raw.map((r) => ({
    dimension: r.dimension,
    label: r.label,
    pct: round2((r.score / total) * 100),
  }));
}

export function deriveCareerGuideFromPercentages(
  fingerPercentages: Record<FingerCode, number>
): CareerGuideDomain[] {
  const l1 = (fingerPercentages.L1 ?? 10) / 100;
  const l2 = (fingerPercentages.L2 ?? 10) / 100;
  const l3 = (fingerPercentages.L3 ?? 10) / 100;
  const l4 = (fingerPercentages.L4 ?? 10) / 100;
  const l5 = (fingerPercentages.L5 ?? 10) / 100;
  const r1 = (fingerPercentages.R1 ?? 10) / 100;
  const r2 = (fingerPercentages.R2 ?? 10) / 100;
  const r3 = (fingerPercentages.R3 ?? 10) / 100;
  const r4 = (fingerPercentages.R4 ?? 10) / 100;
  const r5 = (fingerPercentages.R5 ?? 10) / 100;

  return [
    {
      domain: 'Medical',
      items: [
        starItem('Doctor / Physician', (r5 + r2 + r4) / 3),
        starItem('Surgeon', (r5 + r2 + r3) / 3),
        starItem('Dentist', (r5 + r3 + l5) / 3),
        starItem('Pharmacist', (r5 + r2) / 2),
        starItem('Physiotherapist', (l3 + r3 + r5) / 3),
        starItem('Nutritionist / Dietician', (r5 + l1 + r4) / 3),
        starItem('Psychiatrist', (r1 + l1 + r5 + r4) / 4),
        starItem('Veterinarian', (r5 + l3 + l1) / 3),
      ],
    },
    {
      domain: 'Engineering',
      items: [
        starItem('Aeronautical Engineering', (r2 + l5 + l2 + r3) / 4),
        starItem('Civil Engineering', (l5 + r2 + r3 + l2) / 4),
        starItem('Computer Science & IT', (r2 + l2 + r3) / 3),
        starItem('Electrical & Electronics', (r2 + r3 + l5) / 3),
        starItem('Mechanical Engineering', (l3 + r2 + l5 + r3) / 4),
        starItem('Chemical Engineering', (r5 + r2 + r3) / 3),
        starItem('Agricultural Engineering', (r5 + l3 + r2) / 3),
        starItem('Marine Engineering', (l3 + r2 + r5) / 3),
      ],
    },
    {
      domain: 'Music',
      items: [
        starItem('Vocalist / Singer', (l4 + r4) / 2),
        starItem('Instrumentalist', (l4 + r3 + l3) / 3),
        starItem('Music Composer', (l4 + l2 + r1) / 3),
        starItem('Sound Designer / Producer', (l4 + r2 + r3) / 3),
        starItem('Music Teacher / Mentor', (l4 + l1 + r4) / 3),
        starItem('Music Therapist', (l4 + l1 + r1) / 3),
      ],
    },
    {
      domain: 'Life Science',
      items: [
        starItem('Biologist', (r5 + r2) / 2),
        starItem('Biochemist', (r5 + r2 + r3) / 3),
        starItem('Biotechnologist', (r5 + r2 + l2) / 3),
        starItem('Microbiologist', (r5 + l5 + r2) / 3),
        starItem('Botanist', (r5 + l5) / 2),
        starItem('Zoologist', (r5 + l3) / 2),
        starItem('Geneticist', (r5 + r2 + r1) / 3),
        starItem('Agriculturist', (r5 + l3 + r3) / 3),
      ],
    },
    {
      domain: 'Designing',
      items: [
        starItem('Architect', (l5 + l2 + r3 + r2) / 4),
        starItem('Fashion Designer', (l5 + l2 + r3) / 3),
        starItem('Interior Designer', (l2 + l5 + r2) / 3),
        starItem('Graphic / Visual Designer', (l5 + l2) / 2),
        starItem('Web & UI/UX Designer', (l5 + l2 + r2) / 3),
        starItem('Product & Industrial Designer', (l2 + l5 + r3) / 3),
        starItem('Jewelry Designer', (l5 + r3 + l2) / 3),
        starItem('Animation & VFX Artist', (l2 + l5 + l4) / 3),
      ],
    },
    {
      domain: 'Weather & Environmental Science',
      items: [
        starItem('Environmental Scientist', (r5 + r2 + l1) / 3),
        starItem('Meteorologist', (r5 + r2 + l5) / 3),
        starItem('Geologist', (r5 + l5 + l3) / 3),
        starItem('Oceanographer', (r5 + l3 + r2) / 3),
        starItem('Astronomer / Astrophysicist', (r2 + l2 + l5) / 3),
        starItem('Geographer & Cartographer', (r5 + r4 + l5) / 3),
      ],
    },
    {
      domain: 'Banking & Finance',
      items: [
        starItem('Chartered Accountant', (r2 + r4 + l1) / 3),
        starItem('Financial Analyst', (r2 + r1 + r4) / 3),
        starItem('Investment Banker', (r2 + l1 + r4) / 3),
        starItem('Economist', (r2 + r4 + r5) / 3),
        starItem('Company Secretary', (r4 + r2 + r1) / 3),
        starItem('Actuary & Risk Analyst', (r2 + r1) / 2),
        starItem('Wealth & Portfolio Manager', (l1 + r2 + r4) / 3),
      ],
    },
    {
      domain: 'Mass & Media Communication',
      items: [
        starItem('Journalist / Reporter', (r4 + r2 + l3 + l1) / 4),
        starItem('News Anchor / Radio Jockey', (r4 + l1 + l4) / 3),
        starItem('Actor / Theatre Artist', (l1 + l3 + r4 + l2) / 4),
        starItem('Film & Creative Director', (l2 + l5 + l1 + r4) / 4),
        starItem('Photographer / Cinematographer', (l5 + l2 + r5) / 3),
        starItem('Public Relations Specialist', (l1 + r4 + l2) / 3),
        starItem('Advertising & Brand Strategist', (l2 + l1 + r4) / 3),
      ],
    },
    {
      domain: 'Literature',
      items: [
        starItem('Author / Novelist', (r4 + l2 + r1) / 3),
        starItem('Poet & Lyricist', (r4 + l4 + r5) / 3),
        starItem('Editor & Publisher', (r4 + r2 + r1) / 3),
        starItem('Content & Copy Strategist', (r4 + l2 + l1) / 3),
        starItem('Script & Screenplay Writer', (r4 + l2 + l5) / 3),
        starItem('Librarian & Archivist', (r4 + r1 + l5) / 3),
      ],
    },
    {
      domain: 'Mathematics & Analyst',
      items: [
        starItem('Mathematician', r2),
        starItem('Statistician', (r2 + r4) / 2),
        starItem('Data Scientist / AI Analyst', (r2 + l2 + r3) / 3),
        starItem('Operations Research Analyst', (r2 + r1 + l1) / 3),
        starItem('Quantitative Strategist', (r2 + r1) / 2),
      ],
    },
    {
      domain: 'Management',
      items: [
        starItem('Business Entrepreneur', (l1 + r1 + r2 + l2) / 4),
        starItem('Human Resource Manager', (l1 + r4 + r1) / 3),
        starItem('Marketing & Sales Leader', (l1 + r4 + l2) / 3),
        starItem('Operations & Supply Chain', (r2 + r3 + l1) / 3),
        starItem('Project & Program Manager', (l1 + r1 + r2) / 3),
        starItem('Hospitality & Hotel Management', (l1 + r4 + l3) / 3),
        starItem('Event & Experience Director', (l1 + l2 + r3) / 3),
      ],
    },
    {
      domain: 'Public & Political Affairs',
      items: [
        starItem('Civil & Administrative Services', (r2 + r4 + l1) / 3),
        starItem('Diplomat & Foreign Service', (r4 + l1 + r1) / 3),
        starItem('Lawyer & Legal Advisor', (r2 + r1 + r4 + l1) / 4),
        starItem('Public Policy & Governance', (r4 + l1 + r2) / 3),
        starItem('Political & Civic Leader', (l1 + r4 + l2) / 3),
        starItem('NGO & Social Sector Director', (l1 + r5 + r4) / 3),
      ],
    },
    {
      domain: 'Psychology',
      items: [
        starItem('Clinical Psychologist', (l1 + r1 + r4) / 3),
        starItem('Career & Life Counsellor', (l1 + r1 + l4 + r4 + r2) / 5),
        starItem('Organizational Psychologist', (l1 + r1 + r2) / 3),
        starItem('Child & Educational Therapist', (l1 + l4 + r4) / 3),
        starItem('Special Educator', (l1 + l3 + r1) / 3),
      ],
    },
    {
      domain: 'Foreign Language',
      items: [
        starItem('Translator & Localization', (r4 + r1) / 2),
        starItem('Simultaneous Interpreter', (r4 + l4 + l1) / 3),
        starItem('Foreign Correspondent', (r4 + l1 + r5) / 3),
        starItem('Language Professor / Linguist', (r4 + r2) / 2),
        starItem('International Liaison Officer', (r4 + l1) / 2),
      ],
    },
    {
      domain: 'Sports',
      items: [
        starItem('Competitive Athlete', (l3 + r3 + l5) / 3),
        starItem('Sports Coach & Tactician', (l3 + l1 + r2) / 3),
        starItem('Fitness & Conditioning Trainer', (l3 + r3 + r5) / 3),
        starItem('Sports Psychologist', (l1 + r1 + l3) / 3),
        starItem('Adventure & Mountaineering', (l3 + r5 + l5) / 3),
        starItem('Choreographer / Dance', (l4 + l3) / 2),
      ],
    },
    {
      domain: 'Defence & Security',
      items: [
        starItem('Army & Ground Forces Officer', (l3 + r3 + r2) / 3),
        starItem('Air Force Pilot & Aviation', (l5 + l3 + r2 + r3) / 4),
        starItem('Navy & Maritime Officer', (l3 + r5 + r2) / 3),
        starItem('Forensic & Crime Scientist', (r2 + r5 + l5) / 3),
        starItem('Intelligence & Cyber Defence', (r2 + r1 + r4) / 3),
      ],
    },
    {
      domain: 'Food, Culinary & Beverages',
      items: [
        starItem('Executive Chef / Culinary Arts', (r5 + r3 + l2) / 3),
        starItem('Food Technologist & Scientist', (r5 + r2) / 2),
        starItem('Bakery & Pastry Specialist', (r3 + r5 + l5) / 3),
        starItem('Nutrition & Culinary Curator', (r5 + l1 + r4) / 3),
        starItem('Restaurateur & Hospitality', (l1 + r5 + r2) / 3),
      ],
    },
  ];
}

export function runDmit(input: DmitEngineInput): DmitResults {
  const normalizedGender: 'FEMALE' | 'MALE' =
    String(input.gender).toUpperCase() === 'FEMALE' ? 'FEMALE' : 'MALE';
  const cqAqMode: 'calculation' | 'values_tab' = input.options?.cqAqMode ?? 'calculation';
  const baseWeights = normalizedGender === 'FEMALE' ? FEMALE_WEIGHTS : MALE_WEIGHTS;

  // Step 1: TFRC & avgRC fallback (M14 = IF(M18=0, 14, M18))
  let tfrc = 0;
  let zeroPatternCount = 0;
  for (const f of FINGER_ORDER) {
    const item = input.fingers[f];
    const rc = Number.isFinite(item?.rc) ? Math.max(0, item.rc) : 0;
    tfrc += rc;
    if (!item?.pattern || (item.pattern as string) === '0') {
      zeroPatternCount += 1;
    }
  }
  const nonArchCount = Math.max(1, 10 - zeroPatternCount);
  const beforeAvg = tfrc === 0 ? 0 : tfrc / nonArchCount;
  const avgRc = beforeAvg === 0 ? 14 : beforeAvg;

  // Step 2: Manifested Ridge Count per finger (Y13..AZ13)
  const manifested = {} as Record<FingerCode, number>;
  for (const f of FINGER_ORDER) {
    const item = input.fingers[f];
    const pattern: PatternCode = PATTERN_CATALOG[item?.pattern] ? item.pattern : 'L';
    const rawRc = Number.isFinite(item?.rc) ? Math.max(0, item.rc) : 0;
    const effectiveRc = rawRc === 0 ? avgRc : rawRc;
    const factor = baseWeights[f] * PATTERN_CATALOG[pattern].multiplier;
    manifested[f] = effectiveRc * factor;
  }

  const leftManifestedRc =
    manifested.L1 + manifested.L2 + manifested.L3 + manifested.L4 + manifested.L5;
  const rightManifestedRc =
    manifested.R1 + manifested.R2 + manifested.R3 + manifested.R4 + manifested.R5;
  const totalManifestedRc = leftManifestedRc + rightManifestedRc || 1;

  // Step 3: Finger Percentages (AA35..AC39)
  const pct = {} as Record<FingerCode, number>;
  for (const f of FINGER_ORDER) {
    pct[f] = manifested[f] / totalManifestedRc;
  }

  const fingerPercentages = {} as Record<FingerCode, number>;
  for (const f of FINGER_ORDER) {
    fingerPercentages[f] = round2(pct[f] * 100);
  }

  // Contralateral hemisphere totals: Right Brain = L1..L5, Left Brain = R1..R5
  const rightBrainDecimal = pct.L1 + pct.L2 + pct.L3 + pct.L4 + pct.L5;
  const leftBrainDecimal = pct.R1 + pct.R2 + pct.R3 + pct.R4 + pct.R5;

  // Step 4: 5 Brain Lobes (Y35..Y39)
  const lobes = {
    prefrontal: round2((pct.L1 + pct.R1) * 100),
    frontal: round2((pct.L2 + pct.R2) * 100),
    parietal: round2((pct.L3 + pct.R3) * 100),
    temporal: round2((pct.L4 + pct.R4) * 100),
    occipital: round2((pct.L5 + pct.R5) * 100),
  };

  // Step 5: 8 Multiple Intelligences (AD33..AK33)
  const miDenom =
    pct.L1 +
    pct.L4 +
    pct.R1 +
    pct.R2 +
    pct.R4 +
    pct.R5 +
    (pct.L2 + pct.L5) / 2 +
    (pct.L3 + pct.R3) / 2 || 1;

  const miRaw = [
    { key: 'inter', label: 'Interpersonal', val: pct.L1 / miDenom },
    { key: 'visual', label: 'Visual / Spatial', val: (pct.L2 + pct.L5) / 2 / miDenom },
    { key: 'kinesthetic', label: 'Bodily-Kinesthetic', val: (pct.L3 + pct.R3) / 2 / miDenom },
    { key: 'musical', label: 'Musical', val: pct.L4 / miDenom },
    { key: 'intra', label: 'Intrapersonal', val: pct.R1 / miDenom },
    { key: 'logical', label: 'Logical-Mathematical', val: pct.R2 / miDenom },
    { key: 'linguistic', label: 'Linguistic', val: pct.R4 / miDenom },
    { key: 'naturalist', label: 'Naturalist', val: pct.R5 / miDenom },
  ];
  const sortedForRank = [...miRaw].sort((a, b) => b.val - a.val);
  const multipleIntelligences = miRaw.map((m) => ({
    key: m.key,
    label: m.label,
    pct: round2(m.val * 100),
    rank: sortedForRank.findIndex((s) => s.key === m.key) + 1,
  }));

  // Step 6: 19 Sub-Intelligences (Q46..AI49)
  const p47 = pct.R1 + pct.L4 || 1;
  const q46 = (pct.R2 + pct.R4) / 2;
  const r46 = pct.R2;
  const s46 = (pct.R2 + pct.L2 + pct.L5) / 3;
  const r47 = q46 + r46 + s46 || 1;
  const u47 = pct.L3 + pct.R3 || 1;
  const v46 = (pct.L3 + pct.R3) / 2;
  const w46 = pct.R4;
  const x46 = (pct.R4 + pct.R3) / 2;
  const w47 = v46 + w46 + x46 || 1;
  const y46 = (pct.R5 + pct.L5) / 2;
  const z46 = pct.R5;
  const z47 = y46 + z46 || 1;
  const aa46 = (pct.L1 + pct.R4) / 2;
  const ab46 = (pct.R1 + pct.L1) / 2;
  const ab47 = aa46 + ab46 || 1;
  const ac46 = (pct.L2 + pct.L5) / 2;
  const ad46 = (pct.L2 + pct.R1) / 2;
  const ad47 = ac46 + ad46 || 1;
  const ae46 = (pct.R4 + pct.L4) / 2;
  const af46 = (pct.L4 + pct.R2) / 2;
  const ag46 = (pct.L4 + pct.R1) / 2;
  const ag47 = ae46 + af46 + ag46 || 1;
  const ah46 = pct.L5;
  const ai46 = (pct.L5 + pct.R2) / 2;
  const ai47 = ah46 + ai46 || 1;

  const subIntelligences = [
    { group: 'Intrapersonal', label: 'Planning', pct: round2((pct.R1 / p47) * 100) },
    { group: 'Intrapersonal', label: 'Emotion', pct: round2((pct.L4 / p47) * 100) },
    { group: 'Logical', label: 'Reasoning', pct: round2((q46 / r47) * 100) },
    { group: 'Logical', label: 'Numerical', pct: round2((r46 / r47) * 100) },
    { group: 'Logical', label: 'Geometry', pct: round2((s46 / r47) * 100) },
    { group: 'Kinesthetic', label: 'Fine Motor', pct: round2((pct.R3 / u47) * 100) },
    { group: 'Kinesthetic', label: 'Gross Motor', pct: round2((pct.L3 / u47) * 100) },
    { group: 'Linguistic', label: 'Non Verbal', pct: round2((v46 / w47) * 100) },
    { group: 'Linguistic', label: 'Verbal', pct: round2((w46 / w47) * 100) },
    { group: 'Linguistic', label: 'Writing', pct: round2((x46 / w47) * 100) },
    { group: 'Naturalist', label: 'Observation', pct: round2((y46 / z47) * 100) },
    { group: 'Naturalist', label: 'Senses', pct: round2((z46 / z47) * 100) },
    { group: 'Interpersonal', label: 'Social', pct: round2((aa46 / ab47) * 100) },
    { group: 'Interpersonal', label: 'Motivation', pct: round2((ab46 / ab47) * 100) },
    { group: 'Imagination', label: '3D Ideas', pct: round2((ac46 / ad47) * 100) },
    { group: 'Imagination', label: 'Spirituals', pct: round2((ad46 / ad47) * 100) },
    { group: 'Musical', label: 'Voice Tone', pct: round2((ae46 / ag47) * 100) },
    { group: 'Musical', label: 'Processing', pct: round2((af46 / ag47) * 100) },
    { group: 'Musical', label: 'Auditory', pct: round2((ag46 / ag47) * 100) },
    { group: 'Visual', label: 'Visual', pct: round2((ah46 / ai47) * 100) },
    { group: 'Visual', label: 'Spatial Insight', pct: round2((ai46 / ai47) * 100) },
  ];

  // Step 7: Quotients IQ, EQ, CQ, AQ (AE41..AH42)
  // Note: AB26 = (AB13 + AK13)/2 -> manifested average, equivalent in ratio to (L2+L5)/2
  const mL1 = manifested.L1;
  const mL2 = manifested.L2;
  const mL3 = manifested.L3;
  const mL4 = manifested.L4;
  const mL5 = manifested.L5;
  const mR1 = manifested.R1;
  const mR2 = manifested.R2;
  const mR3 = manifested.R3;
  const mR4 = manifested.R4;
  const mR5 = manifested.R5;
  const mImagination = (mL2 + mL5) / 2;
  const mMotors = (mL3 + mR3) / 2;

  const iqRaw = ((mR2 + mR4) / 2 / 2) * 10;
  const eqRaw = ((mL1 + mR1) / 2 / 2) * 10;
  const cqCalcRaw = ((mImagination + mL4) / 2 / 2) * 10;
  const aqCalcRaw = ((mMotors + mR5) / 2 / 2) * 10;

  const cqRaw = cqAqMode === 'values_tab' ? aqCalcRaw : cqCalcRaw;
  const aqRaw = cqAqMode === 'values_tab' ? cqCalcRaw : aqCalcRaw;
  const qTotal = iqRaw + eqRaw + cqRaw + aqRaw || 1;

  const quotients = {
    iq: round2((iqRaw / qTotal) * 100),
    eq: round2((eqRaw / qTotal) * 100),
    cq: round2((cqRaw / qTotal) * 100),
    aq: round2((aqRaw / qTotal) * 100),
    iqRaw: round2(iqRaw),
    eqRaw: round2(eqRaw),
    cqRaw: round2(cqRaw),
    aqRaw: round2(aqRaw),
  };

  // Step 8: VAK Learning Styles (AE36..AG37)
  const kRaw = (pct.L3 + pct.R3) / 2;
  const aRaw = (pct.L4 + pct.R4) / 2;
  const vRaw = (pct.L5 + pct.R5) / 2;
  const vakSum = kRaw + aRaw + vRaw || 1;
  const visualPct = round2((vRaw / vakSum) * 100);
  const auditoryPct = round2((aRaw / vakSum) * 100);
  const kinestheticPct = round2((kRaw / vakSum) * 100);
  const vakPrimary =
    visualPct >= auditoryPct && visualPct >= kinestheticPct
      ? 'Visual'
      : auditoryPct >= kinestheticPct
      ? 'Auditory'
      : 'Kinesthetic';

  // Step 9: Thinking Process & Integrated (AJ41..AQ60)
  const WHORL_DOMINANT = new Set<PatternCode>(['W', 'W1', 'W2', 'W3', 'W4', 'W8', 'W9', 'W10', 'W11']);
  const ULNAR_LOOP = new Set<PatternCode>(['L', 'L1']);
  const RADIAL_LOOP = new Set<PatternCode>(['R', 'R1']);
  const ARCH_SET = new Set<PatternCode>(['X1', 'X2', 'X3', 'X4']);
  const DOUBLE_WHORL = new Set<PatternCode>(['W5', 'W6', 'W7']);

  let cogCount = 0;
  let affCount = 0;
  let revCount = 0;
  let refCount = 0;
  let intCount = 0;
  let leftArches = 0;
  let rightArches = 0;

  for (const f of FINGER_ORDER) {
    const p = input.fingers[f]?.pattern ?? 'L';
    if (WHORL_DOMINANT.has(p)) cogCount += 10;
    if (ULNAR_LOOP.has(p)) affCount += 10;
    if (RADIAL_LOOP.has(p)) revCount += 10;
    if (ARCH_SET.has(p)) refCount += 10;
    if (DOUBLE_WHORL.has(p)) intCount += 10;
  }
  for (const f of ['L1', 'L2', 'L3', 'L4', 'L5'] as FingerCode[]) {
    if (ARCH_SET.has(input.fingers[f]?.pattern ?? 'L')) leftArches += 1;
  }
  for (const f of ['R1', 'R2', 'R3', 'R4', 'R5'] as FingerCode[]) {
    if (ARCH_SET.has(input.fingers[f]?.pattern ?? 'L')) rightArches += 1;
  }

  const thinkingProcess = {
    cognitive: round2(cogCount),
    affective: round2(affCount),
    reverse: round2(revCount),
    reflective: round2(refCount),
    integrated: round2(intCount),
    leftArches,
    rightArches,
  };

  // Step 10: 5 Senses (Y53..AC54)
  const tasteRaw = (pct.R5 + (pct.R3 + pct.L3) / 2) / 2;
  const smellRaw = pct.R5;
  const touchRaw = (pct.R5 + pct.R3) / 2;
  const listenRaw = (pct.R5 + pct.L4) / 2;
  const seeRaw = (pct.R5 + pct.L5) / 2;
  const senseSum = tasteRaw + smellRaw + touchRaw + listenRaw + seeRaw || 1;
  const senses = {
    taste: round2((tasteRaw / senseSum) * 100),
    smell: round2((smellRaw / senseSum) * 100),
    touch: round2((touchRaw / senseSum) * 100),
    listen: round2((listenRaw / senseSum) * 100),
    see: round2((seeRaw / senseSum) * 100),
  };

  // Step 11: DISC Personality (Primary = L1 thumb, Secondary = R1 thumb)
  const primaryPattern = input.fingers.L1?.pattern ?? 'L';
  const secondaryPattern = input.fingers.R1?.pattern ?? 'L';
  const primaryGroup = PATTERN_CATALOG[primaryPattern].discGroup;
  const secondaryGroup = PATTERN_CATALOG[secondaryPattern].discGroup;

  const discDistribution: Record<DiscGroup, number> = { Eagle: 0, Peacock: 0, Dove: 0, Owl: 0 };
  for (const f of FINGER_ORDER) {
    const g = PATTERN_CATALOG[input.fingers[f]?.pattern ?? 'L'].discGroup;
    discDistribution[g] += 10;
  }
  const discLabel = primaryGroup === secondaryGroup ? primaryGroup : `${primaryGroup}/${secondaryGroup}`;

  // Step 12: Acquiring Method (AJ51, AQ60, AN48..AP51)
  const k49_50 =
    (ARCH_SET.has(input.fingers.R4?.pattern ?? 'L') ? 1 : 0) +
    (ARCH_SET.has(input.fingers.R5?.pattern ?? 'L') ? 1 : 0);
  const v49_50 =
    (ARCH_SET.has(input.fingers.L5?.pattern ?? 'L') ? 1 : 0) +
    (ARCH_SET.has(input.fingers.R5?.pattern ?? 'L') ? 1 : 0);
  const a49_50 =
    (ARCH_SET.has(input.fingers.L3?.pattern ?? 'L') ? 1 : 0) +
    (ARCH_SET.has(input.fingers.R3?.pattern ?? 'L') ? 1 : 0);
  const acqRaw = {
    motive: cogCount,
    conceptual: intCount,
    visual: v49_50 * 25,
    auditory: a49_50 * 25,
    kinesthetic: k49_50 * 25,
  };
  const acqEntries = Object.entries(acqRaw).sort((a, b) => b[1] - a[1]);

  // Step 13: McKenzie (Z58..AB59)
  const mkAnalytic = (pct.R2 + pct.L4 + pct.R5) / 3;
  const mkIntro = (pct.R1 + pct.L2 + pct.L5) / 3;
  const mkInter = (pct.R4 + pct.L1 + pct.L3 + pct.R3) / 4;
  const mkSum = mkAnalytic + mkIntro + mkInter || 1;
  const mckenzie = {
    analytic: round2((mkAnalytic / mkSum) * 100),
    introspective: round2((mkIntro / mkSum) * 100),
    interactive: round2((mkInter / mkSum) * 100),
  };

  // Step 14: Holland RIASEC (AD58..AI59)
  const hR = (pct.R3 + pct.L3 + pct.R2) / 3;
  const hI = (pct.R2 + pct.R5 + pct.R1) / 3;
  const hA = (pct.L2 + pct.L5 + pct.L4 + pct.L3 + pct.R3) / 5;
  const hS = (pct.L1 + pct.R4 + pct.R2) / 3;
  const hE = (pct.L1 + pct.R4 + pct.L2 + pct.L5) / 4;
  const hC = (pct.R2 + pct.R4 + pct.R3) / 3;
  const hSum = hR + hI + hA + hS + hE + hC || 1;
  const hollandScores = {
    R: round2((hR / hSum) * 100),
    I: round2((hI / hSum) * 100),
    A: round2((hA / hSum) * 100),
    S: round2((hS / hSum) * 100),
    E: round2((hE / hSum) * 100),
    C: round2((hC / hSum) * 100),
  };
  const top3Code = Object.entries(hollandScores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k)
    .join('');

  // Step 15: Leadership (AJ39..AS39, AJ54..AK54)
  const objRaw = (pct.R2 + pct.R1) / 2;
  const conRaw = (pct.L5 + pct.L2 + pct.L1) / 3;
  const objConSum = objRaw + conRaw || 1;
  const exeRaw = (pct.L1 + pct.R1) / 2;
  const thkRaw = (pct.R2 + pct.R5) / 2;
  const exeThkSum = exeRaw + thkRaw || 1;
  const taskDec = cogCount / 100 + intCount / 100;
  const relDec = affCount / 100 + revCount / 100 + refCount / 100;
  const taskRelSum = taskDec + relDec || 1;

  const leadership = {
    object: round2((objRaw / objConSum) * 100),
    concept: round2((conRaw / objConSum) * 100),
    executor: round2((exeRaw / exeThkSum) * 100),
    thinker: round2((thkRaw / exeThkSum) * 100),
    task: round2((taskDec / taskRelSum) * 100),
    relationship: round2((relDec / taskRelSum) * 100),
  };

  // Step 16: 22 Career Domains (AG64..BB64)
  const af71 = pct.L1;
  const af72 = pct.L2;
  const af73 = pct.L3;
  const af74 = pct.L4;
  const af75 = pct.L5;
  const ah71 = pct.R1;
  const ah72 = pct.R2;
  const ah73 = pct.R3;
  const ah74 = pct.R4;
  const ah75 = pct.R5;

  const careerDomains: StarScoreItem[] = [
    starItem('Medical', (ah75 + ah72) / 2),
    starItem('Engineering', (ah72 + af75 + af72 + af73 + ah73) / 5),
    starItem('Music', af74),
    starItem('Life Science', (ah75 + ah72) / 2),
    starItem('Designing', (af72 + af75) / 2),
    starItem('Weather & Environment Science', (ah75 + ah72) / 2),
    starItem('Banking & Finance', (ah74 + af71 + ah72) / 3),
    starItem('Mass & Media Communication', (ah74 + af71) / 2),
    starItem('Literature', ah74),
    starItem('Mathematics', ah72),
    starItem('Management', (af71 + ah71 + ah72 + ah74) / 4),
    starItem('Public & Political Affairs', (ah74 + af71) / 2),
    starItem('Psychology', (af71 + ah71 + af74 + ah74) / 4),
    starItem('Foreign Language', ah74),
    starItem('Sports', (af73 + af75 + af72 + ah73) / 4),
    starItem('Defense', (af73 + ah73 + ah72) / 3),
    starItem('Entrepreneur', (af71 + ah71 + ah72 + af72) / 4),
    starItem('Consultancy Services', (ah71 + ah74 + ah72) / 3),
    starItem('Computers', (ah72 + af73) / 2),
    starItem('Law', (ah72 + ah71 + ah74 + af71) / 4),
    starItem('Choreographer', (af74 + af73) / 2),
    starItem('Education', (ah72 + af71 + ah74) / 3),
  ];

  // Key Career Specialties & Subjects for Stream calculation (AM95..AN112 & AF54..AH55)
  const subChemistry = (ah75 + ah72 + ah73) / 3; // AD66
  const subBiology = ah75; // AD75
  const subWebDesign = (af75 + af72) / 2; // AD80
  const subGeography = (ah75 + ah74) / 2; // AD82
  const subAccounting = (ah72 + ah74 + af71) / 3; // AD85
  const subPolitician = (ah74 + af71) / 2; // AD103
  const subPsychologist = (af71 + ah74) / 2; // AD107
  const subNewsReader = (ah74 + af75 + ah75) / 3; // AD112
  const subArchaeology = (ah75 + af72) / 2; // AD144
  const subPhysicist = (ah75 + ah72) / 2; // AD157

  const commerceSub = (ah74 + af71 + ah72) / 3; // AM64
  const computerSub = (ah72 + af73) / 2; // AY64
  const economicsSub = commerceSub;
  const mathSub = ah72; // AD95
  const physicsSub = subPhysicist;
  const chemistrySub = subChemistry;
  const biologySub = subBiology;

  const geographySub = subGeography;
  const historySub = subArchaeology;
  const englishSub = subNewsReader;
  const civicsSub = subPolitician;
  const humanitiesSub = subPsychologist;
  const accountingSub = subAccounting;
  const lawSub = (ah72 + ah71 + ah74 + af71) / 4; // AZ64
  const journalismSub = (ah74 + af71) / 2; // AN64
  const managementSub = (af71 + ah71 + ah72 + ah74) / 4; // AQ64
  const foreignLangSub = ah74;
  const visualArtsSub = subWebDesign;

  const subjects: StarScoreItem[] = [
    starItem('Mathematics', mathSub),
    starItem('Physics', physicsSub),
    starItem('Chemistry', chemistrySub),
    starItem('Biology', biologySub),
    starItem('Computer', computerSub),
    starItem('Commerce', commerceSub),
    starItem('Economics', economicsSub),
    starItem('Accounting', accountingSub),
    starItem('Management', managementSub),
    starItem('Law', lawSub),
    starItem('Journalism', journalismSub),
    starItem('English', englishSub),
    starItem('History', historySub),
    starItem('Geography', geographySub),
    starItem('Civics', civicsSub),
    starItem('Humanities', humanitiesSub),
    starItem('Foreign Language', foreignLangSub),
    starItem('Visual Arts', visualArtsSub),
  ];

  // Stream calculation (AF54..AH55)
  const sciRaw = (computerSub + mathSub + chemistrySub + physicsSub + biologySub) / 5;
  const comRaw = (commerceSub + economicsSub + accountingSub) / 3;
  const artRaw = (geographySub + historySub + civicsSub + humanitiesSub + visualArtsSub) / 5;
  const streamSum = sciRaw + comRaw + artRaw || 1;
  const sciencePct = round2((sciRaw / streamSum) * 100);
  const commercePct = round2((comRaw / streamSum) * 100);
  const artsPct = round2((artRaw / streamSum) * 100);
  const recommendedStream =
    sciencePct >= commercePct && sciencePct >= artsPct
      ? 'Science'
      : commercePct >= artsPct
      ? 'Commerce'
      : 'Arts';

  // Step 17: 22 Extra-Curricular Activities (AN70..AN91)
  const extraCurriculars: StarScoreItem[] = [
    starItem('Singing', (ah74 + af74) / 2),
    starItem('Acting / Drama', (af71 + ah74) / 2),
    starItem('Swimming', (af73 + ah75) / 2),
    starItem('Horse Riding', (ah75 + af73 + ah73) / 3),
    starItem('Chess', (ah72 + ah71) / 2),
    starItem('Yoga', (ah75 + ah71 + af73) / 3),
    starItem('Foreign Language', ah74),
    starItem('Painting', (af72 + af75 + ah71) / 3),
    starItem('Cycling', (af73 + ah73) / 2),
    starItem('Trekking', (ah75 + af73) / 2),
    starItem('Outdoor Games', af73),
    starItem('Photography', (af72 + af71 + ah75) / 3),
    starItem('Musical Instrument', (af74 + ah73) / 2),
    starItem('Debate', (ah74 + af71) / 2),
    starItem('Cookery', (ah75 + ah73) / 2),
    starItem('Writing / Blogging', (ah74 + af71) / 2),
    starItem('Aerobics', (af73 + ah73) / 2),
    starItem('Poetry', (ah75 + af71 + ah74) / 3),
    starItem('Politics', (ah74 + af71) / 2),
    starItem('Spiritual', (af71 + ah75) / 2),
    starItem('Social Activities', ah75),
    starItem('Book Reading', ah74),
  ];

  // Key specialty careers sample (from AD62..AD184)
  const careerSpecialties: StarScoreItem[] = [
    starItem('Doctor', (ah75 + ah72 + ah74) / 3),
    starItem('Architect', (af75 + af72 + ah73) / 3),
    starItem('Software Designer', (ah72 + af72) / 2),
    starItem('Chartered Accountant', (ah72 + ah74 + af71) / 3),
    starItem('Psychologist', (af71 + ah74) / 2),
    starItem('Counsellor', (af71 + ah71 + af74 + ah74 + ah72) / 5),
    starItem('Civil / Administrative Services', (ah72 + ah74) / 2),
    starItem('Business Management', (af71 + ah71 + ah72 + ah74) / 4),
    starItem('Fashion Designer', (af75 + af72 + ah73) / 3),
    starItem('Interior Designer', (af72 + af75 + ah72) / 3),
    starItem('Journalist', (ah74 + ah72 + af73 + af71) / 4),
    starItem('Mechanical Engineering', (af73 + ah72 + af75) / 3),
  ];

  // Step 18: ATD & TFRC Bands
  const leftDeg = Number.isFinite(input.atdLeftDeg) ? input.atdLeftDeg : 40;
  const rightDeg = Number.isFinite(input.atdRightDeg) ? input.atdRightDeg : 40;
  const finalDeg = round2((leftDeg + rightDeg) / 2);
  let atdBand: DmitResults['atd']['band'] = 'Quick Perception';
  if (finalDeg < 35) atdBand = 'Very High Perception';
  else if (finalDeg <= 40) atdBand = 'High Perception';
  else if (finalDeg <= 45) atdBand = 'Quick Perception';
  else atdBand = 'Slow Perception';

  let tfrcBand: DmitResults['tfrcBand'] = 'Normal (101–140)';
  if (tfrc < 101) tfrcBand = 'Adequate (60–100)';
  else if (tfrc <= 140) tfrcBand = 'Normal (101–140)';
  else if (tfrc <= 180) tfrcBand = 'High (141–180)';
  else tfrcBand = 'Excellent (181–220)';

  const thoughtProcessLobes = deriveThoughtProcessLobes(lobes);
  const hollandSubFactors = deriveHollandSubFactorsFromPercentages(fingerPercentages);
  const careerGuideSections = deriveCareerGuideFromPercentages(fingerPercentages);

  return {
    genderUsed: normalizedGender,
    cqAqModeUsed: cqAqMode,
    tfrc: round2(tfrc),
    avgRc: round2(avgRc),
    nonArchCount,
    leftManifestedRc: round2(leftManifestedRc),
    rightManifestedRc: round2(rightManifestedRc),
    totalManifestedRc: round2(totalManifestedRc),
    leftBrainPct: round2(leftBrainDecimal * 100),
    rightBrainPct: round2(rightBrainDecimal * 100),
    fingerPercentages,
    lobes,
    multipleIntelligences,
    subIntelligences,
    quotients,
    vak: {
      visual: visualPct,
      auditory: auditoryPct,
      kinesthetic: kinestheticPct,
      primary: vakPrimary,
    },
    thinkingProcess,
    thoughtProcessLobes,
    senses,
    disc: {
      primary: primaryGroup,
      primaryTrait: discTraitForGroup(primaryGroup),
      primaryPattern,
      secondary: secondaryGroup,
      secondaryTrait: discTraitForGroup(secondaryGroup),
      secondaryPattern,
      label: discLabel,
      distribution: discDistribution,
    },
    acquiringMethod: {
      ...acqRaw,
      dominant: acqEntries[0]?.[0] ?? 'motive',
    },
    mckenzie,
    holland: {
      ...hollandScores,
      top3Code,
    },
    hollandSubFactors,
    streams: {
      science: sciencePct,
      commerce: commercePct,
      arts: artsPct,
      recommended: recommendedStream,
    },
    leadership,
    atd: {
      leftDeg: round2(leftDeg),
      rightDeg: round2(rightDeg),
      finalDeg,
      band: atdBand,
    },
    tfrcBand,
    extraCurriculars,
    careerDomains,
    careerSpecialties,
    careerGuideSections,
    subjects,
  };
}
