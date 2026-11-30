import type { AstroResults, NumerologyResults } from '../types/ekasa.ts';

const CHALDEAN_MAP: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

const RASHIS = [
  { name: 'Mesha (Aries)', element: 'Fire', lord: 'Mars' },
  { name: 'Vrishabha (Taurus)', element: 'Earth', lord: 'Venus' },
  { name: 'Mithuna (Gemini)', element: 'Air', lord: 'Mercury' },
  { name: 'Karka (Cancer)', element: 'Water', lord: 'Moon' },
  { name: 'Simha (Leo)', element: 'Fire', lord: 'Sun' },
  { name: 'Kanya (Virgo)', element: 'Earth', lord: 'Mercury' },
  { name: 'Tula (Libra)', element: 'Air', lord: 'Venus' },
  { name: 'Vrishchika (Scorpio)', element: 'Water', lord: 'Mars' },
  { name: 'Dhanu (Sagittarius)', element: 'Fire', lord: 'Jupiter' },
  { name: 'Makara (Capricorn)', element: 'Earth', lord: 'Saturn' },
  { name: 'Kumbha (Aquarius)', element: 'Air', lord: 'Saturn' },
  { name: 'Meena (Pisces)', element: 'Water', lord: 'Jupiter' },
];

const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const VIMSHOTTARI_ORDER = [
  { planet: 'Ketu', years: 7 },
  { planet: 'Venus', years: 20 },
  { planet: 'Sun', years: 6 },
  { planet: 'Moon', years: 10 },
  { planet: 'Mars', years: 7 },
  { planet: 'Rahu', years: 18 },
  { planet: 'Jupiter', years: 16 },
  { planet: 'Saturn', years: 19 },
  { planet: 'Mercury', years: 17 },
];

const PLANET_GUIDANCE: Record<number, { colour: string; gem: string }> = {
  1: { colour: 'Warm Saffron & Sun Gold', gem: 'Ruby / Red Garnet (with guidance)' },
  2: { colour: 'Pearl Cream & Soft Silver', gem: 'Natural Pearl / Moonstone' },
  3: { colour: 'Turmeric Yellow & Ochre', gem: 'Yellow Sapphire / Citrine' },
  4: { colour: 'Muted Slate & Sandalwood', gem: 'Hessonite (Gomed) / Hessonite tone' },
  5: { colour: 'Sage Green & Emerald', gem: 'Emerald / Peridot' },
  6: { colour: 'Ivory White & Pastel Rose', gem: 'Diamond / White Topaz' },
  7: { colour: 'Earthy Taupe & Mist Blue', gem: "Cat's Eye / Smoky Quartz" },
  8: { colour: 'Deep Indigo & Charcoal', gem: 'Blue Sapphire / Amethyst' },
  9: { colour: 'Deep Maroon & Terracotta', gem: 'Red Coral / Carnelian' },
};

function reduceToSingleDigit(n: number): number {
  let sum = Math.abs(Math.floor(n));
  while (sum > 9) {
    sum = String(sum)
      .split('')
      .reduce((acc, d) => acc + Number(d), 0);
  }
  return sum === 0 ? 9 : sum;
}

export function computeNumerology(name: string, dobIso?: string, refYear = 2026): NumerologyResults {
  const cleanDob = (dobIso || '1995-01-01').split('-').map(Number);
  const year = cleanDob[0] || 1995;
  const month = cleanDob[1] || 1;
  const day = cleanDob[2] || 1;

  const moolank = reduceToSingleDigit(day);
  const allDigits = `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`
    .split('')
    .map(Number);
  const bhagyank = reduceToSingleDigit(allDigits.reduce((a, b) => a + b, 0));

  const upper = (name || 'EKASA').toUpperCase().replace(/[^A-Z]/g, '');
  const chaldeanCompound = upper
    .split('')
    .reduce((acc, ch) => acc + (CHALDEAN_MAP[ch] || 0), 0);
  const naamankChaldean = reduceToSingleDigit(chaldeanCompound || moolank);
  const pythagoreanSum = upper
    .split('')
    .reduce((acc, ch) => acc + (PYTHAGOREAN_MAP[ch] || 0), 0);
  const naamankPythagorean = reduceToSingleDigit(pythagoreanSum || bhagyank);

  const personalYear = reduceToSingleDigit(day + month + refYear);

  // 3x3 Lo Shu Grid (numbers 1..9 from full DOB)
  const loshuCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const d of allDigits) {
    if (d >= 1 && d <= 9) loshuCounts[d] += 1;
  }
  const missingNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => loshuCounts[n] === 0);

  const planes: Array<{ nums: number[]; label: string }> = [
    { nums: [4, 9, 2], label: 'Mental Plane (4-9-2): Sharp memory & analytical clarity' },
    { nums: [3, 5, 7], label: 'Emotional Plane (3-5-7): Empathy, intuition & warmth' },
    { nums: [8, 1, 6], label: 'Practical Plane (8-1-6): Grounded execution & stewardship' },
    { nums: [4, 3, 8], label: 'Thought Plane (4-3-8): Structured ideation & planning' },
    { nums: [9, 5, 1], label: 'Willpower Plane (9-5-1): Determination & persistence' },
    { nums: [2, 7, 6], label: 'Action Plane (2-7-6): Initiative & hands-on follow-through' },
    { nums: [4, 5, 6], label: 'Golden Raj Yog (4-5-6): Balanced abundance & leadership' },
    { nums: [2, 5, 8], label: 'Silver Raj Yog (2-5-8): Stability, patience & property' },
  ];

  const arrowsOfStrength = planes
    .filter((p) => p.nums.every((n) => loshuCounts[n] > 0))
    .map((p) => p.label);

  const summary = `Moolank ${moolank} with Bhagyank ${bhagyank} and Chaldean Naamank ${naamankChaldean} (${chaldeanCompound}) points toward ${
    arrowsOfStrength.length > 0 ? arrowsOfStrength[0].split(':')[0] : 'balanced self-cultivation'
  }. Personal Year ${personalYear} in ${refYear} favours steady rhythmic habits and reflective alignment.`;

  return {
    moolank,
    bhagyank,
    naamankPythagorean,
    naamankChaldean,
    chaldeanCompound,
    personalYear,
    loshuCounts,
    missingNumbers,
    arrowsOfStrength,
    summary,
  };
}

export function computeAstrology(
  dobIso?: string,
  tob?: string,
  pob?: string,
  lat = 26.9124,
  lng = 75.7873,
  refYear = 2026
): AstroResults {
  const parts = (dobIso || '1995-06-15').split('-').map(Number);
  const y = parts[0] || 1995;
  const m = parts[1] || 6;
  const d = parts[2] || 15;

  const tobParts = (tob || '10:30').split(':').map(Number);
  const hours = Number.isFinite(tobParts[0]) ? tobParts[0] : 10;
  const minutes = Number.isFinite(tobParts[1]) ? tobParts[1] : 30;

  // Deterministic sidereal lunar longitude approximation using J2000 epoch (Lahiri ayanamsa ~24°)
  const jd =
    Date.UTC(y, m - 1, d, hours - 5, minutes - 30) / 86400000 + 2440587.5;
  const daysSinceJ2000 = jd - 2451545.0;
  const meanTropicalMoon = (218.3164477 + 13.17639648 * daysSinceJ2000) % 360;
  const ayanamsa = 23.85 + (y - 2000) * 0.0139;
  const siderealMoon = ((meanTropicalMoon - ayanamsa) % 360 + 360) % 360;

  const rashiIdx = Math.floor(siderealMoon / 30) % 12;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(siderealMoon / nakSpan) % 27;
  const nakProgress = (siderealMoon % nakSpan) / nakSpan;
  const pada = Math.min(4, Math.floor(nakProgress * 4) + 1);

  const dashaStartIdx = nakIdx % 9;
  const startLord = VIMSHOTTARI_ORDER[dashaStartIdx];
  const elapsedYearsInStart = nakProgress * startLord.years;

  let cursorAge = -elapsedYearsInStart;
  const targetAge = Math.max(0, refYear - y);
  let activeDasha = startLord;
  let dashaEndYear = y + Math.round(startLord.years - elapsedYearsInStart);

  for (let i = 0; i < 18; i++) {
    const lord = VIMSHOTTARI_ORDER[(dashaStartIdx + i) % 9];
    const nextAge = cursorAge + lord.years;
    if (nextAge >= targetAge) {
      activeDasha = lord;
      dashaEndYear = Math.round(y + nextAge);
      break;
    }
    cursorAge = nextAge;
  }

  // Approximate Lagna shift by birth time & longitude
  const lagnaShift = Math.floor((hours + lng / 15) / 2) % 12;
  const lagnaHint = RASHIS[(rashiIdx + lagnaShift) % 12].name;
  const rashiObj = RASHIS[rashiIdx];

  // Sade Sati check for 2026 (Saturn transiting Meena / Pisces = index 11)
  const saturnTransitIdx = 11;
  const diffFromSaturn = (rashiIdx - saturnTransitIdx + 12) % 12;
  let sadeSatiStatus = 'Not currently in Sade Sati';
  if (diffFromSaturn === 11) sadeSatiStatus = 'Rising Phase (1st Dhaiya) — steady patience advised';
  else if (diffFromSaturn === 0) sadeSatiStatus = 'Peak Phase (2nd Dhaiya) — focus on discipline & grounding';
  else if (diffFromSaturn === 1) sadeSatiStatus = 'Setting Phase (3rd Dhaiya) — consolidation & closure';

  const moolank = reduceToSingleDigit(d);
  const guidance = PLANET_GUIDANCE[moolank] ?? PLANET_GUIDANCE[1];
  const luckyNumbers = Array.from(
    new Set([moolank, reduceToSingleDigit(y + m + d), reduceToSingleDigit(rashiIdx + 1)])
  );

  const locationLabel = pob ? pob.split(',')[0] : `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;

  return {
    rashi: rashiObj.name,
    nakshatra: NAKSHATRAS[nakIdx],
    pada,
    nakshatraLord: startLord.planet,
    currentMahadasha: activeDasha.planet,
    dashaEndYear,
    sadeSatiStatus,
    luckyColour: guidance.colour,
    luckyNumbers,
    luckyGemGuidance: guidance.gem,
    element: rashiObj.element,
    lagnaHint,
    summary: `Moon in ${rashiObj.name} (${NAKSHATRAS[nakIdx]} Pada ${pada}, ${rashiObj.element} element) recorded for ${locationLabel}. Active ${activeDasha.planet} Mahadasha through ${dashaEndYear}; ${sadeSatiStatus.toLowerCase()}.`,
  };
}
