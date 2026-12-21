import type { PatternCode } from '../types/ekasa.ts';

export interface PatternReferenceAsset {
  code: PatternCode;
  imageUrl: string;
  transformCss?: string;
  pptSlideRef: string;
  coreCountLabel: string;
  deltaCountLabel: string;
  howToIdentify: string[];
  handOrientationNote: string;
  lookalikes: PatternCode[];
  sampleCore: { x: number; y: number };
  sampleDeltas: Array<{ x: number; y: number; label: string }>;
}

/**
 * Selects the single Delta farthest from the Center (Core) point.
 * In EKASA / DMIT ridge counting, only the one farthest delta is calculated with Center.
 */
export function pickFarthestDelta(
  core: { x: number; y: number },
  candidates: Array<{ x: number; y: number } | null | undefined>
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestDist = -1;
  for (const cand of candidates) {
    if (!cand) continue;
    const dist = Math.hypot(cand.x - core.x, cand.y - core.y);
    if (dist > bestDist) {
      bestDist = dist;
      best = { x: cand.x, y: cand.y };
    }
  }
  return best;
}

// High-resolution 500-DPI optical/inked reference scans generated for EKASA pattern families
const IMG_WHORL_CONCENTRIC = '/src/assets/images/pattern_whorl_concentric_1796024862282.jpg';
const IMG_WHORL_SPIRAL = '/src/assets/images/pattern_whorl_spiral_1796024862551.jpg';
const IMG_DOUBLE_LOOP = '/src/assets/images/pattern_double_loop_1796024863576.jpg';
const IMG_PEACOCK_EYE = '/src/assets/images/pattern_peacock_eye_1796024863790.jpg';
const IMG_LOOP_ULNAR = '/src/assets/images/pattern_loop_ulnar_1796024864539.jpg';
const IMG_ARCH_TENTED = '/src/assets/images/pattern_arch_tented_1796024864692.jpg';

// Newly generated dedicated rare pattern plates for member education & rare identification
const IMG_RARE_ACCIDENTAL = '/src/assets/images/rare_accidental_whorl_1796029266974.jpg';
const IMG_RARE_DEEP_POCKET = '/src/assets/images/rare_deep_pocket_loop_1796029267299.jpg';
const IMG_RARE_IMPLODING = '/src/assets/images/rare_imploding_whorl_1796029267231.jpg';
const IMG_RARE_COMPOSITE = '/src/assets/images/rare_composite_whorl_1796029267626.jpg';
const IMG_RARE_FALLING_LOOP = '/src/assets/images/rare_falling_loop_1796029268470.jpg';
const IMG_RARE_TENTED_HOOK = '/src/assets/images/rare_tented_hook_arch_1796029268754.jpg';

export const PATTERN_GUIDANCE_ASSETS: Record<PatternCode, PatternReferenceAsset> = {
  W1: {
    code: 'W1',
    imageUrl: IMG_WHORL_CONCENTRIC,
    pptSlideRef: 'PPT Slides 6–8 · Concentric Whorls',
    coreCountLabel: '1 Bullseye Center (Core)',
    deltaCountLabel: '2 Deltas (Left & Right)',
    howToIdentify: [
      'Complete closed circular/oval rings around a crisp central dot.',
      'No spiralling break — each ring closes back onto itself.',
      'Two clear triradius deltas sit near bottom-left and bottom-right.',
    ],
    handOrientationNote: 'Symmetric on both hands; calculate ridge lines from Center to the single farthest Delta.',
    lookalikes: ['W2', 'W3', 'W8'],
    sampleCore: { x: 50, y: 50 },
    sampleDeltas: [
      { x: 21, y: 69, label: 'Δ1' },
      { x: 80, y: 68, label: 'Δ2' },
    ],
  },
  W2: {
    code: 'W2',
    imageUrl: IMG_WHORL_SPIRAL,
    pptSlideRef: 'PPT Slides 9–10 · Spiral Whorls',
    coreCountLabel: '1 Spiral Center (Core)',
    deltaCountLabel: '2 Deltas (Farthest Used)',
    howToIdentify: [
      'Trace the central ridge: it unwinds continuously outward in a spiral.',
      'At least one complete 360° spiral turn before meeting outer recurves.',
      'Two lateral deltas at lower left and lower right shoulders.',
    ],
    handOrientationNote: 'Clockwise or counter-clockwise spiral; count ridge lines from Center to the single farthest Delta.',
    lookalikes: ['W1', 'W4', 'W9'],
    sampleCore: { x: 52, y: 49 },
    sampleDeltas: [
      { x: 21, y: 69, label: 'Δ1' },
      { x: 80, y: 69, label: 'Δ2' },
    ],
  },
  W3: {
    code: 'W3',
    imageUrl: IMG_WHORL_CONCENTRIC,
    transformCss: 'scaleX(0.78) scaleY(1.14)',
    pptSlideRef: 'PPT Slide 11 · Elongated Target Centric',
    coreCountLabel: '1 Tall Elliptical Center',
    deltaCountLabel: '2 Deltas (Left & Right)',
    howToIdentify: [
      'Closed concentric rings stretched vertically (>1.5× height vs width).',
      'Core is an elongated vertical oval/line inside closed loops.',
      'Two deltas sit lower and closer to the vertical axis than W1.',
    ],
    handOrientationNote: 'Multiplier ×1.04 — distinguish carefully from round W1.',
    lookalikes: ['W1', 'W4', 'W8'],
    sampleCore: { x: 50, y: 49 },
    sampleDeltas: [
      { x: 25, y: 70, label: 'Δ1' },
      { x: 75, y: 70, label: 'Δ2' },
    ],
  },
  W4: {
    code: 'W4',
    imageUrl: IMG_WHORL_SPIRAL,
    transformCss: 'scaleX(0.78) scaleY(1.14)',
    pptSlideRef: 'PPT Slide 12 · Elongated Spiral Whorl',
    coreCountLabel: '1 Tall Spiral Center',
    deltaCountLabel: '2 Deltas (Left & Right)',
    howToIdentify: [
      'Vertically stretched oval spiral unwinding from a tall central axis.',
      'Tighter lateral curvature than W2 with narrow horizontal diameter.',
      'Two distinct deltas flanking the lower sides.',
    ],
    handOrientationNote: 'Check height-to-width ratio before choosing W4 over W2.',
    lookalikes: ['W2', 'W3', 'W5'],
    sampleCore: { x: 51, y: 49 },
    sampleDeltas: [
      { x: 25, y: 70, label: 'Δ1' },
      { x: 76, y: 70, label: 'Δ2' },
    ],
  },
  W5: {
    code: 'W5',
    imageUrl: IMG_DOUBLE_LOOP,
    pptSlideRef: 'PPT Slides 13–14 · Double Loop (Twin Loop)',
    coreCountLabel: '2 Interlocked Loop Centers',
    deltaCountLabel: '2 Opposing Deltas',
    howToIdentify: [
      'Two separate S-shaped loop shoulders curving around each other like yin-yang.',
      'Both loops open toward opposite sides (one left, one right).',
      'Two clear deltas on lower left and lower right margins.',
    ],
    handOrientationNote: 'Compliant (Owl) group — mark the central S-junction as Center of Finger.',
    lookalikes: ['W6', 'W7', 'W2'],
    sampleCore: { x: 53, y: 47 },
    sampleDeltas: [
      { x: 20, y: 72, label: 'Δ1' },
      { x: 80, y: 72, label: 'Δ2' },
    ],
  },
  W6: {
    code: 'W6',
    imageUrl: IMG_RARE_IMPLODING,
    pptSlideRef: 'PPT Slide 15 · Imploding Whorl',
    coreCountLabel: '2 Tight Inward Centers',
    deltaCountLabel: '2 Deltas (Tightly Enclosed)',
    howToIdentify: [
      'Twin loops curl tightly inward into a compact central spiral pocket.',
      'Ridges appear compressed at the middle without sweeping outward exits.',
      'Two deltas remain visible on the lower flanks.',
    ],
    handOrientationNote: 'Compare with W5: W6 shoulders collapse inward rather than exiting wide.',
    lookalikes: ['W5', 'W7', 'W2'],
    sampleCore: { x: 51, y: 49 },
    sampleDeltas: [
      { x: 22, y: 70, label: 'Δ1' },
      { x: 78, y: 70, label: 'Δ2' },
    ],
  },
  W7: {
    code: 'W7',
    imageUrl: IMG_RARE_COMPOSITE,
    pptSlideRef: 'PPT Slide 16 · Composite Whorl',
    coreCountLabel: '2+ Mixed Cores',
    deltaCountLabel: '2–3 Deltas',
    howToIdentify: [
      'Hybrid central zone mixing a loop pocket and a concentric/spiral cap.',
      'At least two distinct pattern formations inside the pattern area.',
      'Two or more deltas separating the pattern area from type lines.',
    ],
    handOrientationNote: 'Compliant (Owl) — use most prominent inner core as Center of Finger.',
    lookalikes: ['W5', 'W6', 'W'],
    sampleCore: { x: 49, y: 44 },
    sampleDeltas: [
      { x: 21, y: 71, label: 'Δ1' },
      { x: 78, y: 70, label: 'Δ2' },
    ],
  },
  W8: {
    code: 'W8',
    imageUrl: IMG_RARE_DEEP_POCKET,
    pptSlideRef: 'PPT Slides 17–18 · Deep Central Pocket / Ulnar Peacock Eye',
    coreCountLabel: '1 Small Closed Eye Core',
    deltaCountLabel: '2 Asymmetric Deltas (1 Near, 1 Far)',
    howToIdentify: [
      'Tiny closed circular pocket ("deep pocket / peacock eye") nested inside an ulnar loop.',
      'At least one closed circuit inside the eye before sweeping loop shoulders.',
      'One delta sits very close to the eye pocket; second delta sits further out.',
    ],
    handOrientationNote: 'Outer loop opens toward pinky (ulnar side). Calculate ridge lines from Center to the single farthest Delta.',
    lookalikes: ['W9', 'W10', 'L'],
    sampleCore: { x: 50, y: 49 },
    sampleDeltas: [
      { x: 25, y: 67, label: 'Δ1' },
      { x: 78, y: 68, label: 'Δ2' },
    ],
  },
  W9: {
    code: 'W9',
    imageUrl: IMG_PEACOCK_EYE,
    pptSlideRef: 'PPT Slide 19 · Spiral Ulnar Peacock Eye',
    coreCountLabel: '1 Small Spiral Eye Core',
    deltaCountLabel: '2 Asymmetric Deltas',
    howToIdentify: [
      'Small spiral pocket inside overarching ulnar loop ridges.',
      'Distinguished from W8 by the spiral center instead of a closed bullseye.',
      'Outer ridges flow toward the little-finger (ulnar) margin.',
    ],
    handOrientationNote: 'Ulnar flow direction: Left hand exits left; Right hand exits right.',
    lookalikes: ['W8', 'W11', 'W2'],
    sampleCore: { x: 52, y: 49 },
    sampleDeltas: [
      { x: 23, y: 68, label: 'Δ1' },
      { x: 79, y: 68, label: 'Δ2' },
    ],
  },
  W10: {
    code: 'W10',
    imageUrl: IMG_RARE_DEEP_POCKET,
    transformCss: 'scaleX(-1)',
    pptSlideRef: 'PPT Slide 20 · Target Radial Deep Pocket / Peacock Eye',
    coreCountLabel: '1 Small Closed Eye Core',
    deltaCountLabel: '2 Asymmetric Deltas (Thumb Flow)',
    howToIdentify: [
      'Closed concentric deep pocket surrounded by radial-flowing loop ridges.',
      'Outer loop shoulders slant and exit toward the thumb side of that hand.',
      'Two deltas: one close to the eye, one on the opposite side.',
    ],
    handOrientationNote: 'Radial direction = exits toward thumb (opposite of Ulnar W8).',
    lookalikes: ['W11', 'W8', 'R'],
    sampleCore: { x: 50, y: 49 },
    sampleDeltas: [
      { x: 22, y: 68, label: 'Δ1' },
      { x: 75, y: 67, label: 'Δ2' },
    ],
  },
  W11: {
    code: 'W11',
    imageUrl: IMG_PEACOCK_EYE,
    transformCss: 'scaleX(-1)',
    pptSlideRef: 'PPT Slide 21 · Spiral Radial Peacock Eye',
    coreCountLabel: '1 Small Spiral Eye Core',
    deltaCountLabel: '2 Asymmetric Deltas (Thumb Flow)',
    howToIdentify: [
      'Small spiral eye wrapped inside a loop opening toward the thumb.',
      'Count ridges from spiral eye center to the outer delta.',
      'Check hand side carefully before picking W11 vs W9.',
    ],
    handOrientationNote: 'Radial direction = exits toward thumb side.',
    lookalikes: ['W10', 'W9', 'R'],
    sampleCore: { x: 48, y: 49 },
    sampleDeltas: [
      { x: 21, y: 68, label: 'Δ1' },
      { x: 77, y: 68, label: 'Δ2' },
    ],
  },
  L: {
    code: 'L',
    imageUrl: IMG_LOOP_ULNAR,
    pptSlideRef: 'PPT Slides 22–24 · Ulnar Loop',
    coreCountLabel: '1 Loop Center (Core Rod)',
    deltaCountLabel: '1 Delta (Opposite Open Side)',
    howToIdentify: [
      'Parallel hairpin ridges enter from one side, recurve around a core rod, and exit the same side.',
      'Ridges open toward the pinky (ulnar) edge of the hand.',
      'Exactly 1 triangular delta sits opposite the open loop exit.',
    ],
    handOrientationNote: 'Left hand: opens Left = L. Right hand: opens Right = L.',
    lookalikes: ['R', 'L1', 'W8'],
    sampleCore: { x: 52, y: 46 },
    sampleDeltas: [{ x: 28, y: 74, label: 'Δ' }],
  },
  R: {
    code: 'R',
    imageUrl: IMG_LOOP_ULNAR,
    transformCss: 'scaleX(-1)',
    pptSlideRef: 'PPT Slides 25–26 · Radial Loop',
    coreCountLabel: '1 Loop Center (Core Rod)',
    deltaCountLabel: '1 Delta (Thumb-Opposite Side)',
    howToIdentify: [
      'Hairpin loop ridges enter and exit toward the thumb (radial) edge.',
      'Most common on index fingers (L2 / R2); rare on other fingers.',
      'Exactly 1 delta on the pinky side of the core.',
    ],
    handOrientationNote: 'Left hand: opens Right = R. Right hand: opens Left = R.',
    lookalikes: ['L', 'R1', 'W10'],
    sampleCore: { x: 48, y: 46 },
    sampleDeltas: [{ x: 72, y: 74, label: 'Δ' }],
  },
  L1: {
    code: 'L1',
    imageUrl: IMG_RARE_FALLING_LOOP,
    pptSlideRef: 'PPT Slide 27 · Ulnar Falling Loop',
    coreCountLabel: '1 Steeply Tilted Core (>45°)',
    deltaCountLabel: '1 Low Lateral Delta',
    howToIdentify: [
      'Loop core drops steeply (>45° downward slant) toward the ulnar margin.',
      'Lower shoulder curves down sharply instead of rising vertically.',
      '1 core + 1 delta; verify ridge count along the slanted axis.',
    ],
    handOrientationNote: 'Droops toward pinky side. Multiplier ×0.82.',
    lookalikes: ['L', 'R1', 'X3'],
    sampleCore: { x: 52, y: 50 },
    sampleDeltas: [{ x: 29, y: 72, label: 'Δ' }],
  },
  R1: {
    code: 'R1',
    imageUrl: IMG_RARE_FALLING_LOOP,
    transformCss: 'scaleX(-1)',
    pptSlideRef: 'PPT Slide 28 · Radial Falling Loop',
    coreCountLabel: '1 Steeply Tilted Core (>45°)',
    deltaCountLabel: '1 Low Lateral Delta',
    howToIdentify: [
      'Steeply downward-slanting loop opening toward the thumb side.',
      'Axis tilts >45° away from vertical.',
      '1 core + 1 delta opposite the thumb exit.',
    ],
    handOrientationNote: 'Droops toward thumb side. Multiplier ×0.825.',
    lookalikes: ['R', 'L1', 'X4'],
    sampleCore: { x: 48, y: 50 },
    sampleDeltas: [{ x: 71, y: 72, label: 'Δ' }],
  },
  X1: {
    code: 'X1',
    imageUrl: IMG_ARCH_TENTED,
    transformCss: 'scaleY(0.76)',
    pptSlideRef: 'PPT Slides 29–30 · Plain Arch',
    coreCountLabel: '0 Cores',
    deltaCountLabel: '0 Deltas (RC = 0)',
    howToIdentify: [
      'Smooth gentle wave-like ridges entering one side and exiting the other.',
      'No upward tent spike, no recurving loop head, no triradius delta.',
      'Ridge Count is always 0 (SoftInput uses avgRC or 14 fallback).',
    ],
    handOrientationNote: 'Symmetric; confirm zero recurving ridges before choosing X1 over L.',
    lookalikes: ['X2', 'X3', 'L'],
    sampleCore: { x: 50, y: 52 },
    sampleDeltas: [],
  },
  X2: {
    code: 'X2',
    imageUrl: IMG_ARCH_TENTED,
    pptSlideRef: 'PPT Slides 31–32 · Tented Arch',
    coreCountLabel: '0 Recurving Cores (Central Spine)',
    deltaCountLabel: '0 External Deltas (RC = 0)',
    howToIdentify: [
      'Ridges near the center push sharply upward like a tent pole / vertical spike.',
      'Angle between left and right slopes is steep (≤90°).',
      'No true recurving loop enclosing a delta; Ridge Count = 0.',
    ],
    handOrientationNote: 'Check central spine: if no full recurving ridge exits cleanly, mark X2.',
    lookalikes: ['X1', 'X3', 'L'],
    sampleCore: { x: 50, y: 48 },
    sampleDeltas: [],
  },
  X3: {
    code: 'X3',
    imageUrl: IMG_RARE_TENTED_HOOK,
    pptSlideRef: 'PPT Slide 33 · Tented Arch with Ulnar Loop',
    coreCountLabel: '1 Emerging Ulnar Hook',
    deltaCountLabel: '0–1 Near Spine Delta',
    howToIdentify: [
      'Vertical tented upthrust ridge whose tip hooks into a small ulnar loop.',
      'Short ridge count (typically 1–4 ridges) between nascent core and spine delta.',
      'Opens slightly toward the pinky (ulnar) side.',
    ],
    handOrientationNote: 'High multiplier (×1.05) — check carefully vs plain X2 or small L.',
    lookalikes: ['X2', 'L', 'X4'],
    sampleCore: { x: 52, y: 44 },
    sampleDeltas: [{ x: 48, y: 69, label: 'Δ' }],
  },
  X4: {
    code: 'X4',
    imageUrl: IMG_RARE_TENTED_HOOK,
    transformCss: 'scaleX(-1)',
    pptSlideRef: 'PPT Slide 33 · Tented Arch with Radial Loop',
    coreCountLabel: '1 Emerging Radial Hook',
    deltaCountLabel: '0–1 Near Spine Delta',
    howToIdentify: [
      'Tented arch spine turning slightly into a miniature radial loop toward thumb.',
      'Very small pattern core resting directly above tent base.',
      'Verify thumb-side hook direction against X3.',
    ],
    handOrientationNote: 'Opens toward thumb side. Multiplier ×1.04.',
    lookalikes: ['X2', 'R', 'X3'],
    sampleCore: { x: 48, y: 44 },
    sampleDeltas: [{ x: 52, y: 69, label: 'Δ' }],
  },
  W: {
    code: 'W',
    imageUrl: IMG_RARE_ACCIDENTAL,
    pptSlideRef: 'PPT Slide 34 · Accidental Whorl',
    coreCountLabel: '2+ Combined Pattern Cores',
    deltaCountLabel: '2–3 Deltas',
    howToIdentify: [
      'Rare irregular combination of two unrelated patterns (e.g. loop + tented arch or whorl + loop).',
      'Does not fit standard concentric (W1), spiral (W2), or twin loop (W5) shapes.',
      'Usually presents 2 or 3 distinct triradius deltas.',
    ],
    handOrientationNote: 'Mark primary Center and the single farthest Delta from Center for ridge line counting.',
    lookalikes: ['W7', 'W5', 'W1'],
    sampleCore: { x: 48, y: 49 },
    sampleDeltas: [
      { x: 23, y: 69, label: 'Δ1' },
      { x: 75, y: 69, label: 'Δ2' },
    ],
  },
};

export interface PatternEducationEntry {
  rarityTier: 'Very Rare' | 'Rare' | 'Uncommon' | 'Classic';
  prevalence: string;
  memberHeadline: string;
  memberPlainEnglish: string;
  counsellorTalkingPoint: string;
  learningTakeaway: string;
}

export const PATTERN_EDUCATION_META: Record<PatternCode, PatternEducationEntry> = {
  W: {
    rarityTier: 'Very Rare',
    prevalence: '< 1% of fingerprints',
    memberHeadline: 'Two distinct brain-wiring styles fused in one fingertip',
    memberPlainEnglish:
      'An Accidental Whorl combines two separate ridge structures (for example, a sharp whorl ring next to a tented arch peak). People with this rare print often think across boundaries and refuse one-size-fits-all rules.',
    counsellorTalkingPoint:
      'Highlight how rare (<1%) this formation is—frame it as unconventional originality paired with strong independent drive that flourishes with clear milestones.',
    learningTakeaway: 'Give creative autonomy with structured checkpoints rather than rigid micromanagement.',
  },
  W8: {
    rarityTier: 'Rare',
    prevalence: '~2–3% of fingerprints',
    memberHeadline: 'Deep Central Pocket Loop (Ulnar Peacock Eye)',
    memberPlainEnglish:
      'Looks like a calm flowing loop from the outside, yet hides a tight bullseye pocket inside. Members with a Deep Pocket Loop blend social ease with extraordinarily high inner standards and eye for detail.',
    counsellorTalkingPoint:
      'Show the tiny "eye" tucked inside the sweeping loop—explain how this person notices subtle details others miss and appreciates beauty and precision.',
    learningTakeaway: 'Ideal for fine craftsmanship, design, quality review, and expressive leadership.',
  },
  W10: {
    rarityTier: 'Rare',
    prevalence: '~1–2% of fingerprints',
    memberHeadline: 'Deep Radial Pocket Loop (Thumb-Facing Peacock Eye)',
    memberPlainEnglish:
      'A tight bullseye pocket nested inside a reverse-direction loop pointing toward the thumb. Combines keen aesthetic perfectionism with bold, independent curiosity.',
    counsellorTalkingPoint:
      'Point out both the inner pocket and thumb-side flow—explain why they question convention politely while keeping high personal standards.',
    learningTakeaway: 'Thrives when invited to propose original improvements to existing systems.',
  },
  W9: {
    rarityTier: 'Rare',
    prevalence: '~2% of fingerprints',
    memberHeadline: 'Spiral Ulnar Peacock Eye',
    memberPlainEnglish:
      'A delicate spiral pocket enclosed inside an outward-flowing loop. Blends creative intuition, observational depth, and persuasive communication.',
    counsellorTalkingPoint:
      'Use this pattern to explain why the member can quickly read a room while quietly tracking fine details.',
    learningTakeaway: 'Responds well to visual examples and purposeful creative briefs.',
  },
  W11: {
    rarityTier: 'Rare',
    prevalence: '~1% of fingerprints',
    memberHeadline: 'Spiral Radial Peacock Eye',
    memberPlainEnglish:
      'A tiny spiral core nested inside a thumb-facing loop. Reflects inventive problem-solving, lateral curiosity, and an eye for hidden patterns.',
    counsellorTalkingPoint:
      'Emphasize original thinking—help parents or managers see curiosity and questioning as analytical strength rather than stubbornness.',
    learningTakeaway: 'Excels in exploratory projects, research, and strategic innovation.',
  },
  W6: {
    rarityTier: 'Rare',
    prevalence: '~2–3% of fingerprints',
    memberHeadline: 'Imploding Twin-Loop Whorl',
    memberPlainEnglish:
      'Two opposing loops curl tightly inward around one another. This member gathers perspectives from multiple angles carefully before committing, aiming for thoughtful precision.',
    counsellorTalkingPoint:
      'Show the inward-curling spiral knot—reassure parents/members that slower decision time means deep careful weighing, not indecision.',
    learningTakeaway: 'Needs balanced pros-and-cons framing and calm preparation time.',
  },
  W7: {
    rarityTier: 'Rare',
    prevalence: '~2% of fingerprints',
    memberHeadline: 'Composite Multi-Core Whorl',
    memberPlainEnglish:
      'Combines two separate formations (a circular cap interlocked with a sweeping side loop). Reflects versatile thinking and comfort synthesizing complex or competing ideas.',
    counsellorTalkingPoint:
      'Point to the two distinct zones in the print—explain their ability to switch mental gears rapidly between analytical and collaborative modes.',
    learningTakeaway: 'Best engaged through multi-disciplinary challenges rather than repetitive single drills.',
  },
  L1: {
    rarityTier: 'Uncommon',
    prevalence: '~4–6% of fingerprints',
    memberHeadline: 'Steep Falling Ulnar Loop',
    memberPlainEnglish:
      'A gentle hairpin loop tilted sharply downward (>45°). Indicates heightened empathy, emotional sensitivity to environments, and sincere dedication to harmonious teamwork.',
    counsellorTalkingPoint:
      'Explain how tone of voice and encouragement matter deeply—harsh criticism shuts down focus, whereas warm mentorship unlocks remarkable loyalty.',
    learningTakeaway: 'Learns fastest in supportive, encouraging mentorship settings.',
  },
  R1: {
    rarityTier: 'Rare',
    prevalence: '~1–2% of fingerprints',
    memberHeadline: 'Steep Falling Radial Loop',
    memberPlainEnglish:
      'A downward-slanted reverse loop opening toward the thumb. Reflects quiet independence, deep observation, and an instinct to solve problems differently from the crowd.',
    counsellorTalkingPoint:
      'Celebrate constructive non-conformity—explain that asking "why?" is how this learner naturally builds understanding.',
    learningTakeaway: 'Needs clear logic behind rules rather than blind instruction.',
  },
  X3: {
    rarityTier: 'Rare',
    prevalence: '~1–2% of fingerprints',
    memberHeadline: 'Tented Arch with Ulnar Loop Hook',
    memberPlainEnglish:
      'Starts with an energetic vertical tent spike that curves into a small loop hook. Combines sponge-like absorption capacity with warm social expressiveness.',
    counsellorTalkingPoint:
      'Show how the upright spike transitions into a small loop—explain rapid hands-on absorption paired with expressive enthusiasm.',
    learningTakeaway: 'Give experiential, activity-led learning with immediate positive feedback.',
  },
  X4: {
    rarityTier: 'Very Rare',
    prevalence: '< 1% of fingerprints',
    memberHeadline: 'Tented Arch with Radial Loop Hook',
    memberPlainEnglish:
      'A vertical arch spine tipping into a thumb-facing hook. Signals vivid imagination, experiential speed, and bold creative originality.',
    counsellorTalkingPoint:
      'Reassure parents that high energy and restless curiosity stem from fast sensory absorption needing active hands-on outlets.',
    learningTakeaway: 'Thrives on prototyping, physical demonstrations, and open creative labs.',
  },
  X2: {
    rarityTier: 'Uncommon',
    prevalence: '~3–5% of fingerprints',
    memberHeadline: 'Tented Arch (High-Absorption Spine)',
    memberPlainEnglish:
      'Sharp ridges rising to a central tent pole without closed rings. Represents immense enthusiasm, strong gut intuition, and rapid learning through doing.',
    counsellorTalkingPoint:
      'Explain "zero ridge count" positively: no mental wall—information enters directly when experienced hands-on.',
    learningTakeaway: 'Pair short conceptual bursts with practical real-world practice.',
  },
  W3: {
    rarityTier: 'Uncommon',
    prevalence: '~5–7% of fingerprints',
    memberHeadline: 'Elongated Concentric Whorl',
    memberPlainEnglish:
      'Tall oval bullseye rings reflecting sustained focus, high endurance, and competitive goal orientation.',
    counsellorTalkingPoint:
      'Point out the tall oval geometry—relate it to long-distance stamina toward meaningful targets.',
    learningTakeaway: 'Sets ambitious personal benchmarks; thrives on clear progress metrics.',
  },
  W4: {
    rarityTier: 'Uncommon',
    prevalence: '~4–6% of fingerprints',
    memberHeadline: 'Elongated Spiral Whorl',
    memberPlainEnglish:
      'Tall spiral rings showing intense concentration, relentless curiosity, and strong self-direction.',
    counsellorTalkingPoint:
      'Emphasize independent analytical drive paired with determination to finish tough puzzles.',
    learningTakeaway: 'Works best with deep-dive projects and uninterrupted focus blocks.',
  },
  W1: {
    rarityTier: 'Classic',
    prevalence: '~15–18% of fingerprints',
    memberHeadline: 'Target Concentric Whorl (Eagle)',
    memberPlainEnglish:
      'Clean circular bullseye rings around a center point. Reflects clear goal orientation, self-discipline, and decisive independent judgement.',
    counsellorTalkingPoint:
      'Show the closed rings—explain self-contained motivation and why setting clear "why & target" works far better than nagging.',
    learningTakeaway: 'Responds well to measurable goals and ownership.',
  },
  W2: {
    rarityTier: 'Classic',
    prevalence: '~12–15% of fingerprints',
    memberHeadline: 'Spiral Whorl (Eagle)',
    memberPlainEnglish:
      'Continuous spiral expanding outward from the core. Reflects energetic drive, curiosity, and structured persistence.',
    counsellorTalkingPoint:
      'Trace the expanding spiral—explain how momentum builds rapidly once interest is sparked.',
    learningTakeaway: 'Encourage systematic inquiry and step-up challenge goals.',
  },
  W5: {
    rarityTier: 'Classic',
    prevalence: '~8–10% of fingerprints',
    memberHeadline: 'Double Loop Whorl (Owl)',
    memberPlainEnglish:
      'Two interlocking S-loops wrapping around each other. Indicates adaptability, balanced judgement, and ease seeing both sides of any situation.',
    counsellorTalkingPoint:
      'Use the yin-yang loop visual to explain versatility and analytical caution before major commitments.',
    learningTakeaway: 'Appreciates clear comparisons, structured options, and logical rationale.',
  },
  L: {
    rarityTier: 'Classic',
    prevalence: '~55–60% of fingerprints',
    memberHeadline: 'Ulnar Loop (Dove)',
    memberPlainEnglish:
      'Graceful hairpin ridges flowing toward the pinky side. Reflects warm empathy, cooperative teamwork, observational learning, and steady consistency.',
    counsellorTalkingPoint:
      'Explain why Ulnar Loops are the social bridge-builders—they learn brilliantly by observing role models and working alongside supportive peers.',
    learningTakeaway: 'Thrives with collaborative study, mentorship, and real-world examples.',
  },
  R: {
    rarityTier: 'Uncommon',
    prevalence: '~4–6% of fingerprints',
    memberHeadline: 'Radial Loop (Thumb-Side Dove)',
    memberPlainEnglish:
      'Hairpin loop flowing opposite the norm toward the thumb. Signals fresh perspective, inquisitive spirit, and lateral problem-solving.',
    counsellorTalkingPoint:
      'Note how rare R is outside index fingers—highlight independent curiosity and willingness to test alternative approaches.',
    learningTakeaway: 'Encourage debate, questioning, and reverse-engineering exercises.',
  },
  X1: {
    rarityTier: 'Uncommon',
    prevalence: '~4–6% of fingerprints',
    memberHeadline: 'Plain Arch (Peacock)',
    memberPlainEnglish:
      'Smooth gentle wave-like ridges flowing straight across. Represents grounded practicality, open sponge-like learning capacity, and honest directness.',
    counsellorTalkingPoint:
      'Reassure members that Arches have near-limitless learning potential when taught step-by-step from fundamentals.',
    learningTakeaway: 'Build step-by-step mastery with hands-on repetition and clear foundations.',
  },
};

