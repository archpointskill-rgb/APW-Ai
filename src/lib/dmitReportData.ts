import type {
  DmitEngineInputPayload,
  DmitEngineOutputPayload,
  Member,
} from '../types/ekasa.ts';
import { formatDateIN } from './formatters.ts';
import {
  SPLIT_LOBES_META,
  type BirdKey,
} from './dmitExactReportText.ts';

export interface LabeledMetricRow {
  row: number;
  label: string;
  rawValue: string | number;
  numericValue: number;
  pctText: string;
}

export interface SubIntelligenceGroup {
  headerLabel: string;
  rank: number;
  pctRow: LabeledMetricRow;
  subFactors: LabeledMetricRow[];
}

export interface HollandGroup {
  main: LabeledMetricRow;
  subFactors: LabeledMetricRow[];
}

export interface StarCareerRow {
  row: number;
  label: string;
  starsText: string;
  starCount: number;
}

export interface SplitLobeRow {
  row: number;
  fingerLabel: string;
  pattern: string;
  pctLabel: string;
  numericValue: number;
  pctText: string;
}

export function formatPct2(val: string | number | undefined): string {
  if (val === undefined || val === null || val === '') return '0.00%';
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val);
  return `${(num * 100).toFixed(2)}%`;
}

export function formatEngineDate(
  val: string | number | undefined,
  fallbackIso?: string
): string {
  if (typeof val === 'number' && Number.isFinite(val) && val > 10000 && val < 100000) {
    const iso = new Date(Math.round((val - 25569) * 86400 * 1000))
      .toISOString()
      .slice(0, 10);
    return formatDateIN(iso);
  }
  const s = String(val ?? '').trim();
  if (s && s !== '0') {
    const asNum = Number(s);
    if (Number.isFinite(asNum) && asNum > 10000 && asNum < 100000) {
      const iso = new Date(Math.round((asNum - 25569) * 86400 * 1000))
        .toISOString()
        .slice(0, 10);
      return formatDateIN(iso);
    }
    return formatDateIN(s);
  }
  return fallbackIso ? formatDateIN(fallbackIso) : '—';
}

export function cleanProfileFieldLabel(rawLabel: string): string {
  return rawLabel.replace(/\s*:\s*$/, '').replace(/\s+/g, ' ').trim();
}


export function resolveBirdKey(val: string | undefined): BirdKey {
  const s = String(val ?? '').trim().toLowerCase();
  if (s.includes('dominant') || s.includes('eagle')) return 'eagle';
  if (s.includes('influential') || s.includes('peacock')) return 'peacock';
  if (s.includes('compliant') || s.includes('owl')) return 'owl';
  return 'dove';
}

export function getSplitLobeBand(pctDecimal: number, pattern: string): {
  label: string;
  bg: string;
  fg: string;
} {
  const p = String(pattern || '').trim().toUpperCase();
  if (p.startsWith('X')) {
    return { label: 'UL (Arch)', bg: '#84CC16', fg: '#1A2E05' };
  }
  const pct = pctDecimal * 100;
  if (pct >= 13) return { label: 'Strong', bg: '#16A34A', fg: '#FFFFFF' };
  if (pct >= 10) return { label: 'Good', bg: '#F97316', fg: '#FFFFFF' };
  if (pct >= 7) return { label: 'Average', bg: '#2563EB', fg: '#FFFFFF' };
  return { label: 'Weak', bg: '#DC2626', fg: '#FFFFFF' };
}

export function extractDmitReportViewModel(
  report: DmitEngineOutputPayload,
  dmitInput?: DmitEngineInputPayload,
  member?: Member,
  reportNoFallback?: string
) {
  const rowMap = new Map<number, { row: number; label: string; value: string | number }>();
  report.values.forEach((item) => {
    rowMap.set(item.row, item);
  });

  const getRow = (r: number) =>
    rowMap.get(r) || { row: r, label: '', value: report.byRow[r] ?? '' };

  const toMetric = (r: number): LabeledMetricRow => {
    const item = getRow(r);
    const num = Number(item.value);
    const safeNum = Number.isFinite(num) ? num : 0;
    return {
      row: r,
      label: item.label || `Row ${r}`,
      rawValue: item.value,
      numericValue: safeNum,
      pctText: formatPct2(safeNum),
    };
  };

  const toText = (r: number, fallback = '—'): string => {
    const val = String(getRow(r).value ?? '').trim();
    return val || fallback;
  };

  const isTicked = (r: number): boolean => String(getRow(r).value ?? '').includes('√');

  const coverProfile = [
    {
      row: 1,
      label: cleanProfileFieldLabel(getRow(1).label || 'Report No.'),
      value: toText(1, reportNoFallback || dmitInput?.analysisNo || '—'),
    },
    {
      row: 4,
      label: cleanProfileFieldLabel(getRow(4).label || 'Name'),
      value: toText(4, dmitInput?.name || member?.name || '—'),
    },
    {
      row: 1001,
      label: 'Gender',
      value: dmitInput?.gender || member?.gender || '—',
    },
    {
      row: 7,
      label: cleanProfileFieldLabel(getRow(7).label || 'Date Of Birth'),
      value: formatEngineDate(getRow(7).value, dmitInput?.dob || member?.dob),
    },
    {
      row: 13,
      label: cleanProfileFieldLabel(getRow(13).label || 'Report Date'),
      value: formatEngineDate(
        getRow(13).value,
        dmitInput?.reportDate || member?.reportDate || new Date().toISOString().slice(0, 10)
      ),
    },
    {
      row: 5,
      label: cleanProfileFieldLabel(getRow(5).label || "Father's Name"),
      value: toText(5, dmitInput?.fatherName || member?.fatherName || '—'),
    },
    {
      row: 6,
      label: cleanProfileFieldLabel(getRow(6).label || "Mother's Name"),
      value: toText(6, dmitInput?.motherName || member?.motherName || '—'),
    },
    {
      row: 8,
      label: cleanProfileFieldLabel(getRow(8).label || 'Mobile'),
      value: toText(8, dmitInput?.mobile || member?.mobile || '—'),
    },
    {
      row: 12,
      label: cleanProfileFieldLabel(getRow(12).label || 'Email ID'),
      value: toText(12, dmitInput?.email || member?.email || '—'),
    },
    {
      row: 9,
      label: cleanProfileFieldLabel(getRow(9).label || 'Address'),
      value: toText(9, dmitInput?.address || member?.address || member?.city || '—'),
    },
  ];

  const counsellorDetails = [
    {
      row: 16,
      label: cleanProfileFieldLabel(getRow(16).label || 'Counsellor Name'),
      value: toText(16, dmitInput?.counsellor || member?.counsellor || '—'),
    },
    {
      row: 17,
      label: cleanProfileFieldLabel(getRow(17).label || 'Centre Name'),
      value: toText(17, dmitInput?.centre || member?.centre || 'Arch Point Wellness'),
    },
    {
      row: 18,
      label: cleanProfileFieldLabel(getRow(18).label || 'Address'),
      value:
        [toText(18, ''), toText(19, '')].filter(Boolean).join(', ') ||
        dmitInput?.centreAddress1 ||
        'Mansarovar, Jaipur',
    },
  ];

  const brainDominanceTitle = getRow(21).label || 'Brain Dominance';
  const brainDominance = [toMetric(22), toMetric(23)];

  const personality = {
    primaryLabel: getRow(25).label || 'Primary Personality',
    primaryValue: toText(25),
    secondaryLabel: getRow(26).label || 'Secondary Personality',
    secondaryValue: toText(26),
    primaryBird: resolveBirdKey(toText(25)),
    secondaryBird: resolveBirdKey(toText(26)),
    tickMarksTitle: getRow(78).label || 'Tick Marks',
    tickMarks: [79, 80, 81, 82].map((r) => ({
      row: r,
      label: getRow(r).label,
      selected: isTicked(r),
    })),
  };

  const learningPotential = {
    label: getRow(27).label || 'My Learning Potential',
    value: Number(getRow(27).value) || 0,
    ticksTitle: getRow(137).label || 'TRC Tick Marks',
    ticks: [138, 139, 140, 141].map((r) => ({
      row: r,
      label: getRow(r).label,
      selected: isTicked(r),
    })),
  };

  const atd = {
    title: getRow(28).label || 'My ATD',
    leftLabel: getRow(29).label || 'Left',
    leftValue: Number(getRow(29).value) || 0,
    rightLabel: getRow(30).label || 'Right',
    rightValue: Number(getRow(30).value) || 0,
    yourAtdLabel: getRow(144).label || 'Your ATD',
    yourAtdValue: Number(getRow(144).value) || 0,
    ticks: [145, 146, 147, 148].map((r) => ({
      row: r,
      label: getRow(r).label,
      selected: isTicked(r),
    })),
  };

  const multipleIntelligencesTitle = getRow(32).label || 'Multiple Intelligence';
  const multipleIntelligences = [33, 34, 35, 36, 37, 38, 39, 40].map(toMetric);
  const multipleIntelligencesChart = [169, 170, 171, 172, 173, 174, 175, 176].map(toMetric);

  const quotientsTitle = getRow(42).label || 'My Multiple Quotients';
  const quotients = [43, 44, 45, 46].map(toMetric);
  const quotientsPage24 = [163, 164, 165, 166].map(toMetric);

  const learningStyleTitle = getRow(48).label || 'My Learning Style';
  const learningStyle = [49, 50, 51].map(toMetric);

  const leadershipTitle = getRow(53).label || 'Leadership Style';
  const leadership = [54, 55, 56, 57].map(toMetric);

  const thinkingProcessTitle = getRow(59).label || 'Thinking Process';
  const thinkingProcess = [60, 61, 62, 63, 64].map(toMetric);

  const acquiringMethodTitle = getRow(150).label || 'Acquiring Method';
  const acquiringMethod = [151, 152, 153, 154, 155].map(toMetric);

  const brainLobesTitle = getRow(108).label || 'BRAIN Lobes';
  const brainLobes = [109, 110, 111, 112, 113].map(toMetric);

  const lobesBreakdown = [
    { name: 'Prefrontal Lobe', shortName: 'Prefrontal', total: toMetric(109), left: toMetric(127), right: toMetric(117) },
    { name: 'Frontal Lobe', shortName: 'Frontal', total: toMetric(110), left: toMetric(129), right: toMetric(119) },
    { name: 'Parietal Lobe', shortName: 'Parietal', total: toMetric(111), left: toMetric(131), right: toMetric(121) },
    { name: 'Temporal Lobe', shortName: 'Temporal', total: toMetric(112), left: toMetric(133), right: toMetric(123) },
    { name: 'Occipital Lobe', shortName: 'Occipital', total: toMetric(113), left: toMetric(135), right: toMetric(125) },
  ];

  const splitLobesTitle = getRow(115).label || 'Split Lobes Reading';
  const splitLobes: SplitLobeRow[] = [116, 118, 120, 122, 124, 126, 128, 130, 132, 134].map(
    (codeRow) => {
      const fingerItem = getRow(codeRow);
      const pctItem = getRow(codeRow + 1);
      const num = Number(pctItem.value);
      const safeNum = Number.isFinite(num) ? num : 0;
      return {
        row: codeRow,
        fingerLabel: fingerItem.label,
        pattern: String(fingerItem.value ?? '').trim() || '—',
        pctLabel: pctItem.label || 'Percentage',
        numericValue: safeNum,
        pctText: formatPct2(safeNum),
      };
    }
  );

  const contralateralSplitLobes = {
    leftBrain: SPLIT_LOBES_META.leftBrain.map((meta) => {
      const pattern = String(getRow(meta.engineCodeRow).value ?? '').trim() || '—';
      const num = Number(getRow(meta.enginePctRow).value) || 0;
      return {
        ...meta,
        pattern,
        numericValue: num,
        pctText: formatPct2(num),
        band: getSplitLobeBand(num, pattern),
      };
    }),
    rightBrain: SPLIT_LOBES_META.rightBrain.map((meta) => {
      const pattern = String(getRow(meta.engineCodeRow).value ?? '').trim() || '—';
      const num = Number(getRow(meta.enginePctRow).value) || 0;
      return {
        ...meta,
        pattern,
        numericValue: num,
        pctText: formatPct2(num),
        band: getSplitLobeBand(num, pattern),
      };
    }),
  };

  const subIntelligenceSpecs: Array<{
    headerRow: number;
    rankRow: number;
    pctRow: number;
    subRows: number[];
  }> = [
    { headerRow: 178, rankRow: 179, pctRow: 180, subRows: [181, 182, 183] },
    { headerRow: 185, rankRow: 186, pctRow: 187, subRows: [188, 189, 190] },
    { headerRow: 192, rankRow: 193, pctRow: 194, subRows: [195, 196] },
    { headerRow: 198, rankRow: 199, pctRow: 200, subRows: [201, 202] },
    { headerRow: 204, rankRow: 205, pctRow: 206, subRows: [207, 208] },
    { headerRow: 210, rankRow: 211, pctRow: 212, subRows: [213, 214] },
    { headerRow: 216, rankRow: 217, pctRow: 218, subRows: [219, 220] },
    { headerRow: 222, rankRow: 223, pctRow: 224, subRows: [] },
  ];

  const subIntelligences: SubIntelligenceGroup[] = subIntelligenceSpecs
    .map((spec) => ({
      headerLabel: getRow(spec.headerRow).label,
      rank: Number(getRow(spec.rankRow).value) || 0,
      pctRow: toMetric(spec.pctRow),
      subFactors: spec.subRows.map(toMetric),
    }))
    .sort((a, b) => a.rank - b.rank);

  const mckenzieTitle = getRow(226).label || 'McKanze Theory';
  const mckenzie = [227, 228, 229].map(toMetric);

  const holland: HollandGroup[] = [
    { main: toMetric(84), subFactors: [toMetric(85), toMetric(86)] },
    { main: toMetric(88), subFactors: [toMetric(89), toMetric(90)] },
    { main: toMetric(92), subFactors: [toMetric(93), toMetric(94)] },
    { main: toMetric(96), subFactors: [toMetric(97), toMetric(98)] },
    { main: toMetric(100), subFactors: [toMetric(101), toMetric(102)] },
    { main: toMetric(104), subFactors: [toMetric(105), toMetric(106)] },
  ];

  const streamSelectionTitle = getRow(73).label || 'Stream Selection';
  const streamSelection = [74, 75, 76].map(toMetric);

  const careerDomainsTitle = getRow(231).label || 'Carrier Domain';
  const careerDomains = report.values
    .filter((v) => v.row >= 232 && v.row <= 252 && v.label && v.label !== '0')
    .map((v) => toMetric(v.row));

  const starCareers: StarCareerRow[] = report.values
    .filter((v) => v.row >= 255 && v.row <= 387 && v.label && v.label !== '0')
    .map((v) => {
      const starsText = String(v.value ?? '').trim();
      const starCount = (starsText.match(/\*/g) || []).length;
      return {
        row: v.row,
        label: v.label,
        starsText,
        starCount,
      };
    });

  const hobbiesSports = report.values
    .filter((v) => v.row >= 389 && v.row <= 410 && v.label)
    .map((v) => toMetric(v.row));

  const subjects = report.values
    .filter((v) => v.row >= 412 && v.row <= 429 && v.label)
    .map((v) => toMetric(v.row));

  const sensesTitle = getRow(66).label || 'My Sense';
  const senses = [431, 432, 433, 434, 435].map(toMetric);

  const topMi4 = [...multipleIntelligences]
    .sort((a, b) => b.numericValue - a.numericValue)
    .slice(0, 4)
    .map((m) => m.label)
    .join(', ');
  const topQuotient = [...quotients].sort((a, b) => b.numericValue - a.numericValue)[0];
  const topVak = [...learningStyle].sort((a, b) => b.numericValue - a.numericValue)[0];
  const topAcquiring = [...acquiringMethod].sort((a, b) => b.numericValue - a.numericValue)[0];
  const topActivities = [...hobbiesSports]
    .sort((a, b) => b.numericValue - a.numericValue)
    .slice(0, 3)
    .map((h) => h.label)
    .join(', ');
  const topSubjects = [...subjects]
    .sort((a, b) => b.numericValue - a.numericValue)
    .slice(0, 4)
    .map((s) => s.label)
    .join(', ');
  const topDomains = [...careerDomains]
    .sort((a, b) => b.numericValue - a.numericValue)
    .slice(0, 3)
    .map((c) => c.label)
    .join(', ');
  const topStarCareers = [...starCareers]
    .sort((a, b) => b.starCount - a.starCount)
    .slice(0, 4)
    .map((c) => c.label)
    .join(', ');

  const summaryHighlights = [
    { highlight: 'Inborn Abilities', remark: topMi4 },
    { highlight: 'Higher Quotient', remark: topQuotient ? `${topQuotient.label} (${topQuotient.pctText})` : '—' },
    { highlight: 'Inborn Learning Style', remark: topVak ? `${topVak.label} (${topVak.pctText})` : '—' },
    {
      highlight: 'Inborn Communication Style',
      remark: topAcquiring ? `${topAcquiring.label} (${topAcquiring.pctText})` : '—',
    },
    {
      highlight: 'Inborn Personality type',
      remark: `${personality.primaryValue} / ${personality.secondaryValue}`,
    },
    { highlight: 'Suitable Activities', remark: topActivities || '—' },
    { highlight: 'Subject comfort', remark: topSubjects || '—' },
    { highlight: 'Suitable department for Job', remark: topDomains || '—' },
    { highlight: 'Suitable Career', remark: topStarCareers || '—' },
  ];

  return {
    getRow,
    toMetric,
    toText,
    isTicked,
    coverProfile,
    counsellorDetails,
    brainDominanceTitle,
    brainDominance,
    personality,
    learningPotential,
    atd,
    multipleIntelligencesTitle,
    multipleIntelligences,
    multipleIntelligencesChart,
    quotientsTitle,
    quotients,
    quotientsPage24,
    learningStyleTitle,
    learningStyle,
    leadershipTitle,
    leadership,
    thinkingProcessTitle,
    thinkingProcess,
    acquiringMethodTitle,
    acquiringMethod,
    brainLobesTitle,
    brainLobes,
    lobesBreakdown,
    splitLobesTitle,
    splitLobes,
    contralateralSplitLobes,
    subIntelligences,
    mckenzieTitle,
    mckenzie,
    holland,
    streamSelectionTitle,
    streamSelection,
    careerDomainsTitle,
    careerDomains,
    starCareers,
    hobbiesSports,
    subjects,
    sensesTitle,
    senses,
    summaryHighlights,
  };
}
