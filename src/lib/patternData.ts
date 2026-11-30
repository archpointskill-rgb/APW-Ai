import type { DiscGroup, PatternCode } from '../types/ekasa.ts';

export interface PatternMeta {
  code: PatternCode;
  name: string;
  family: 'Whorl' | 'Loop' | 'Arch';
  multiplier: number;
  discGroup: DiscGroup;
  discTrait: 'Dominant' | 'Influential' | 'Steady' | 'Compliant';
  coreDeltaRule: string;
  identificationCue: string;
  personalityNote: string;
  ridgeStyle:
    | 'concentric'
    | 'spiral'
    | 'elongated_concentric'
    | 'elongated_spiral'
    | 'double_loop'
    | 'imploding'
    | 'composite'
    | 'peacock_ulnar'
    | 'peacock_radial'
    | 'ulnar_loop'
    | 'radial_loop'
    | 'falling_ulnar'
    | 'falling_radial'
    | 'plain_arch'
    | 'tented_arch'
    | 'tented_ulnar'
    | 'tented_radial'
    | 'accidental';
}

export const PATTERN_CODES: PatternCode[] = [
  'W1',
  'W2',
  'W3',
  'W4',
  'W5',
  'W6',
  'W7',
  'W8',
  'W9',
  'W10',
  'W11',
  'L',
  'R',
  'L1',
  'R1',
  'X1',
  'X2',
  'X3',
  'X4',
  'W',
];

export const PATTERN_CATALOG: Record<PatternCode, PatternMeta> = {
  W1: {
    code: 'W1',
    name: 'Target Centric Whorl',
    family: 'Whorl',
    multiplier: 1.0,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: '1 central concentric bullseye core + 2 symmetrical deltas',
    identificationCue: 'Closed circular/oval rings around a crisp central dot without spiralling.',
    personalityNote: 'Self-driven, goal-focused, independent decision-maker.',
    ridgeStyle: 'concentric',
  },
  W2: {
    code: 'W2',
    name: 'Spiral Whorl',
    family: 'Whorl',
    multiplier: 0.97,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: '1 spiral core unwinding outward + 2 deltas',
    identificationCue: 'Continuous single/double ridge spiralling outward from centre.',
    personalityNote: 'Driven and persistent with strong analytical curiosity.',
    ridgeStyle: 'spiral',
  },
  W3: {
    code: 'W3',
    name: 'Elongated Target Centric',
    family: 'Whorl',
    multiplier: 1.04,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Elliptical closed rings stretched vertically + 2 deltas',
    identificationCue: 'Tall oval bullseye rings (>1.5× height vs width) and two clear deltas.',
    personalityNote: 'High-drive achiever with strong stamina and competitive focus.',
    ridgeStyle: 'elongated_concentric',
  },
  W4: {
    code: 'W4',
    name: 'Elongated Spiral',
    family: 'Whorl',
    multiplier: 0.98,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Tall oval spiral core + 2 deltas',
    identificationCue: 'Vertically stretched spiral rings with distinct left & right deltas.',
    personalityNote: 'Determined self-starter with intense concentration.',
    ridgeStyle: 'elongated_spiral',
  },
  W5: {
    code: 'W5',
    name: 'Double Loop Whorl',
    family: 'Whorl',
    multiplier: 0.95,
    discGroup: 'Owl',
    discTrait: 'Compliant',
    coreDeltaRule: '2 separate S-interlocked cores + 2 deltas',
    identificationCue: 'Two distinct loop shoulders wrapping around each other like a yin-yang.',
    personalityNote: 'Multi-perspective thinker, adaptable, weighs pros and cons thoroughly.',
    ridgeStyle: 'double_loop',
  },
  W6: {
    code: 'W6',
    name: 'Imploding Whorl',
    family: 'Whorl',
    multiplier: 0.92,
    discGroup: 'Owl',
    discTrait: 'Compliant',
    coreDeltaRule: 'Tight inward-collapsing double loop + 2 deltas',
    identificationCue: 'Twin loops that curve tightly inward toward a dense central pocket.',
    personalityNote: 'Detail-oriented, diplomatic, sees nuance from multiple sides.',
    ridgeStyle: 'imploding',
  },
  W7: {
    code: 'W7',
    name: 'Composite Whorl',
    family: 'Whorl',
    multiplier: 0.91,
    discGroup: 'Owl',
    discTrait: 'Compliant',
    coreDeltaRule: '2+ mixed whorl/loop cores + 2–3 deltas',
    identificationCue: 'Complex central pattern combining concentric and looping ridges.',
    personalityNote: 'Flexible strategist who synthesizes conflicting inputs well.',
    ridgeStyle: 'composite',
  },
  W8: {
    code: 'W8',
    name: "Target Centric Ulnar Peacock's Eye",
    family: 'Whorl',
    multiplier: 0.89,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Small closed bullseye pocket inside an ulnar loop + 2 deltas (1 close)',
    identificationCue: 'Peacock-eye ring cluster nested inside ridges flowing toward pinky side.',
    personalityNote: 'Perfectionist aesthetic sense with expressive communication.',
    ridgeStyle: 'peacock_ulnar',
  },
  W9: {
    code: 'W9',
    name: "Spiral Ulnar Peacock's Eye",
    family: 'Whorl',
    multiplier: 0.88,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Small spiral pocket inside ulnar flow + 2 deltas',
    identificationCue: 'Tiny spiral eye enveloped by ulnar-flowing ridges.',
    personalityNote: 'Observant, original, blends leadership with artistic sensitivity.',
    ridgeStyle: 'peacock_ulnar',
  },
  W10: {
    code: 'W10',
    name: "Target Centric Radial Peacock's Eye",
    family: 'Whorl',
    multiplier: 0.885,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Small concentric pocket inside a radial loop (flows toward thumb) + 2 deltas',
    identificationCue: 'Peacock eye leaning/opening toward thumb side of that hand.',
    personalityNote: 'Independent thinker who questions convention creatively.',
    ridgeStyle: 'peacock_radial',
  },
  W11: {
    code: 'W11',
    name: "Spiral Radial Peacock's Eye",
    family: 'Whorl',
    multiplier: 0.87,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: 'Small spiral pocket inside radial flow + 2 deltas',
    identificationCue: 'Spiral peacock eye opening toward thumb side.',
    personalityNote: 'Inventive, independent, perceptive problem solver.',
    ridgeStyle: 'peacock_radial',
  },
  L: {
    code: 'L',
    name: 'Ulnar Loop',
    family: 'Loop',
    multiplier: 0.85,
    discGroup: 'Dove',
    discTrait: 'Steady',
    coreDeltaRule: '1 core + 1 delta; ridges enter & exit toward little finger (ulnar side)',
    identificationCue: 'Hairpin ridges opening toward pinky side; single delta on opposite side.',
    personalityNote: 'Warm, collaborative, steady learner who thrives in harmony.',
    ridgeStyle: 'ulnar_loop',
  },
  R: {
    code: 'R',
    name: 'Radial Loop',
    family: 'Loop',
    multiplier: 0.84,
    discGroup: 'Dove',
    discTrait: 'Steady',
    coreDeltaRule: '1 core + 1 delta; ridges enter & exit toward thumb (radial side)',
    identificationCue: 'Hairpin ridges opening toward thumb side; single delta.',
    personalityNote: 'Curious, lateral thinker, questions norms constructively.',
    ridgeStyle: 'radial_loop',
  },
  L1: {
    code: 'L1',
    name: 'Ulnar Falling Loop',
    family: 'Loop',
    multiplier: 0.82,
    discGroup: 'Dove',
    discTrait: 'Steady',
    coreDeltaRule: '1 steep downward-slanting core (>45° tilt) + 1 delta toward pinky',
    identificationCue: 'Pronounced drooping/falling loop core leaning steeply to ulnar side.',
    personalityNote: 'Empathetic, gentle, deeply receptive to surroundings.',
    ridgeStyle: 'falling_ulnar',
  },
  R1: {
    code: 'R1',
    name: 'Radial Falling Loop',
    family: 'Loop',
    multiplier: 0.825,
    discGroup: 'Dove',
    discTrait: 'Steady',
    coreDeltaRule: '1 steep downward-slanting core + 1 delta toward thumb',
    identificationCue: 'Steeply angled loop core opening toward thumb side.',
    personalityNote: 'Unconventional, observant, independently motivated.',
    ridgeStyle: 'falling_radial',
  },
  X1: {
    code: 'X1',
    name: 'Plain Arch',
    family: 'Arch',
    multiplier: 0.68,
    discGroup: 'Peacock',
    discTrait: 'Influential',
    coreDeltaRule: '0 cores · 0 deltas (use avgRC or 14 fallback)',
    identificationCue: 'Smooth wave-like ridges entering one side and exiting the other.',
    personalityNote: 'Grounded, absorbent sponge-like learning capacity, practical.',
    ridgeStyle: 'plain_arch',
  },
  X2: {
    code: 'X2',
    name: 'Tented Arch',
    family: 'Arch',
    multiplier: 0.72,
    discGroup: 'Peacock',
    discTrait: 'Influential',
    coreDeltaRule: '0 cores · central vertical tent spike (RC = 0)',
    identificationCue: 'Sharp central upthrust spike pushing ridges upward like a tent pole.',
    personalityNote: 'Enthusiastic, high-energy absorber, expressive and responsive.',
    ridgeStyle: 'tented_arch',
  },
  X3: {
    code: 'X3',
    name: 'Tented Arch with Ulnar Loop',
    family: 'Arch',
    multiplier: 1.05,
    discGroup: 'Peacock',
    discTrait: 'Influential',
    coreDeltaRule: 'Tented spine transitioning into ulnar loop curve (low/0 RC)',
    identificationCue: 'Central tented ridge cresting into a slight ulnar-side hook.',
    personalityNote: 'Expressive communicator with high absorption and social warmth.',
    ridgeStyle: 'tented_ulnar',
  },
  X4: {
    code: 'X4',
    name: 'Tented Arch with Radial Loop',
    family: 'Arch',
    multiplier: 1.04,
    discGroup: 'Peacock',
    discTrait: 'Influential',
    coreDeltaRule: 'Tented spine transitioning into radial loop curve (thumb side)',
    identificationCue: 'Central tented ridge cresting into a slight radial-side hook.',
    personalityNote: 'Vivid imagination, expressive originality, rapid experiential learner.',
    ridgeStyle: 'tented_radial',
  },
  W: {
    code: 'W',
    name: 'Accidental Whorl',
    family: 'Whorl',
    multiplier: 1.0,
    discGroup: 'Eagle',
    discTrait: 'Dominant',
    coreDeltaRule: '2+ unrelated patterns combined · 2–3 deltas',
    identificationCue: 'Rare combination of arch/loop/whorl cores with multiple deltas.',
    personalityNote: 'Unique, multifaceted perspective with bold leadership drive.',
    ridgeStyle: 'accidental',
  },
};

export function discTraitForGroup(group: DiscGroup): 'Dominant' | 'Influential' | 'Steady' | 'Compliant' {
  switch (group) {
    case 'Eagle':
      return 'Dominant';
    case 'Peacock':
      return 'Influential';
    case 'Dove':
      return 'Steady';
    case 'Owl':
      return 'Compliant';
  }
}

export function isArchPattern(code: PatternCode): boolean {
  return code === 'X1' || code === 'X2' || code === 'X3' || code === 'X4';
}
