import type { DiscGroup, FingerCode } from '../types/ekasa.ts';

export const DMIT_CONFIDENTIAL_INDEX: Array<{ num: number; title: string; pageRef: string }> = [
  { num: 1, title: 'Confidential Index & How to Interpret This Report', pageRef: '1–3' },
  { num: 2, title: 'Synopsis Dashboard (Inborn Profile Summary)', pageRef: '4' },
  { num: 3, title: 'Inborn Personality & Behaviour (DISC Bird Profiling)', pageRef: '5–7' },
  { num: 4, title: 'SWOT Analysis (Strengths, Weaknesses, Opportunities, Threats)', pageRef: '8' },
  { num: 5, title: 'Relationship Compatibility & Workplace Synergy', pageRef: '9–10' },
  { num: 6, title: 'R.I.A.S.E.C. Theory of Personality (Holland Codes & 12 Sub-Factors)', pageRef: '11–13' },
  { num: 7, title: 'Brain Dominance (Left vs. Right Hemisphere)', pageRef: '14' },
  { num: 8, title: 'Central Nervous System & 5 Brain Lobes', pageRef: '15' },
  { num: 9, title: 'Split Lobes Reading (10-Finger Cortical Matrix)', pageRef: '16' },
  { num: 10, title: 'Inborn Potential (TFRC Scale)', pageRef: '17' },
  { num: 11, title: 'Learning Sensitivity (ATD Angle Perception)', pageRef: '18–19' },
  { num: 12, title: 'Learning Communication & Acquiring Method', pageRef: '20–21' },
  { num: 13, title: 'Preferred Learning Style (VAK Theory & Study Tips)', pageRef: '22–23' },
  { num: 14, title: 'Multiple Quotients (IQ, EQ, AQ, CQ)', pageRef: '24' },
  { num: 15, title: 'Multiple Intelligence Overview & 8 Deep-Dive Intelligence Pages', pageRef: '25–33' },
  { num: 16, title: "McKenzie's Theory (Analytical, Interactive, Introspective)", pageRef: '34' },
  { num: 17, title: 'Extra Curricular Activities Profile (22 Activities)', pageRef: '35' },
  { num: 18, title: 'Stream Selection (Science, Commerce, Arts)', pageRef: '36' },
  { num: 19, title: 'Career Domain by Multiple Intelligence (22 Domains)', pageRef: '37' },
  { num: 20, title: 'Career Guide Matrix (17 Domains · Star Ratings)', pageRef: '38–39' },
  { num: 21, title: 'Leadership Style (Motive/Thought & Task/Relationship)', pageRef: '40' },
  { num: 22, title: 'Thought Process (Action, Thinking, Tactile, Auditory, Visual)', pageRef: '41' },
  { num: 23, title: 'Making Sense (5 Sensory Modalities)', pageRef: '42' },
  { num: 24, title: 'Report Summary & Counsellor Sign-Off', pageRef: '43' },
];

export const REPORT_INTRO_CONTENT = {
  welcomeHeadline: 'Be What You Want To Be',
  welcomeBody:
    'Dermatoglyphics Multiple Intelligence Test (DMIT) studies the genetically mapped ridge patterns across all ten fingertips alongside palmar ATD angles to illuminate natural cortical strengths, temperament tendencies, learning modalities, and lifelong potential. Every individual carries a distinct cognitive blueprint—understanding it replaces comparison with purposeful alignment.',
  interpretationGuidelines: [
    'Review Dominant vs. Sub-Dominant lobes in proportion rather than treating any single percentage in isolation.',
    'Combine Primary (Left Thumb) and Secondary (Right Thumb) personality profiles to understand both instinctive reactions and outward decisions.',
    'Match VAK study strategies, Acquiring Method cues, and ATD learning cadence before increasing workload or study hours.',
    'Use Multiple Intelligence rankings, Holland RIASEC alignment, and Career Guide star ratings for guided dialogue—supported by consistent effort and mentoring.',
  ],
  messageToParents:
    'No fingerprint profile indicates limitation—each mind simply absorbs, processes, and excels through different gateways. Encourage strengths consistently while gently scaffolding weaker lobes through patient, low-pressure practice.',
};

export interface DiscBirdProfile {
  bird: DiscGroup;
  trait: 'Dominant' | 'Influential' | 'Steady' | 'Compliant';
  archetypeTitle: string;
  tagline: string;
  typicalBehaviour: string[];
  extremeBehaviour: string[];
  whatDesires: string[];
  whatTurnsOff: string[];
  loves: string[];
  hates: string[];
  motivatedBy: string[];
  prefersTo: string[];
  watchOutFor: string[];
  successTips: string[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  compatibility: Record<
    DiscGroup,
    {
      dynamic: string;
      tips: string[];
    }
  >;
  workplaceTips: string[];
}

export const DISC_BIRD_PROFILES: Record<DiscGroup, DiscBirdProfile> = {
  Eagle: {
    bird: 'Eagle',
    trait: 'Dominant',
    archetypeTitle: 'Eagle (Dominant · D)',
    tagline: 'Goal-oriented, independent, decisive pioneer driven by achievement and clear vision.',
    typicalBehaviour: [
      'Direct, decisive, self-motivated, and focused on measurable outcomes.',
      'Prefers autonomy, ownership of challenges, and fast-paced execution.',
      'Confident voicing clear opinions and leading initiatives from the front.',
    ],
    extremeBehaviour: [
      'May appear overly blunt, impatient with slow consensus, or reluctant to delegate.',
      'Can become rigid or argumentative when micromanaged or boxed into routine.',
    ],
    whatDesires: ['Autonomy & authority', 'Clear targets & measurable progress', 'Respect for competence', 'Speed and efficiency'],
    whatTurnsOff: ['Micromanagement', 'Indecision & rambling explanations', 'Being controlled without logic', 'Repetitive busywork'],
    loves: ['Winning tough challenges', 'Taking initiative', 'Direct honest answers', 'Constructive competition'],
    hates: ['Losing control', 'Time-wasting meetings', 'Vague instructions', 'Unnecessary bureaucracy'],
    motivatedBy: ['Stretch goals', 'Merit recognition', 'Leadership responsibility', 'Tangible impact'],
    prefersTo: ['Make the final call quickly', 'See the big picture first', 'Work with bullet-point clarity'],
    watchOutFor: ['Overlooking others’ emotional cues under stress', 'Rushing finer details in a hurry to finish'],
    successTips: [
      'Pause to listen actively before concluding—collaboration multiplies your vision.',
      'Practice delegating routine execution while setting clear milestone checkpoints.',
      'Frame feedback with warmth alongside directness to inspire steady team buy-in.',
    ],
    swot: {
      strengths: ['Courageous decision-making', 'High self-belief and persistence', 'Results-driven focus', 'Natural crisis leadership'],
      weaknesses: ['Impatience with slower pacing', 'Can resist advice when under pressure', 'Tendency to take on too much alone'],
      opportunities: ['Entrepreneurship, strategic leadership, competitive innovation', 'Mentoring others through decisive action'],
      threats: ['Burnout from over-extension', 'Friction with sensitivity-oriented peers if tone feels sharp'],
    },
    compatibility: {
      Eagle: {
        dynamic: 'High-energy power duo when domains of ownership are clear; clashes occur if both try to steer the exact same wheel.',
        tips: ['Split ownership cleanly by goal/domain', 'Debate ideas objectively without ego'],
      },
      Peacock: {
        dynamic: 'Eagle drives execution while Peacock brings charisma, ideas, and warmth—an energetic creative partnership.',
        tips: ['Value Peacock’s enthusiasm before jumping straight to timelines', 'Agree on clear milestones'],
      },
      Dove: {
        dynamic: 'Eagle provides direction and protection; Dove supplies steady loyalty and thoughtful follow-through.',
        tips: ['Soften directives into supportive requests', 'Give Dove calm time to process transitions'],
      },
      Owl: {
        dynamic: 'Eagle sets bold vision while Owl stress-tests accuracy and risk—balanced strategic pairing.',
        tips: ['Respect Owl’s need for data and preparation', 'Set firm timelines for analysis closure'],
      },
    },
    workplaceTips: [
      'Lead with objectives and desired outcomes within the first 60 seconds.',
      'Offer two clear strategic options rather than open-ended ambiguity.',
      'Schedule quiet reflection blocks to review fine-print details before launch.',
    ],
  },
  Peacock: {
    bird: 'Peacock',
    trait: 'Influential',
    archetypeTitle: 'Peacock (Influential · I)',
    tagline: 'Expressive, enthusiastic, socially magnetic communicator who sparks energy and creativity.',
    typicalBehaviour: [
      'Warm, optimistic, conversational, and quick to build rapport with new people.',
      'Brings imaginative ideas, storytelling flair, and emotional vitality to groups.',
      'Thinks out loud and enjoys variety, collaboration, and lively feedback.',
    ],
    extremeBehaviour: [
      'May over-commit in excitement or drift off-schedule during long solo tasks.',
      'Can feel deflated by harsh, cold criticism or isolated routine work.',
    ],
    whatDesires: ['Warm appreciation & social belonging', 'Creative freedom', 'Interactive variety', 'Positive recognition'],
    whatTurnsOff: ['Social isolation', 'Dry rigid rules without engagement', 'Public humiliation', 'Monotonous repetition'],
    loves: ['Brainstorming & inspiring others', 'Celebrations & visual aesthetics', 'Storytelling and stage expression'],
    hates: ['Long solitary spreadsheets', 'Cold skepticism', 'Being ignored or dismissed'],
    motivatedBy: ['Public praise & encouragement', 'Collaborative energy', 'Creative novelty', 'Meaningful human connection'],
    prefersTo: ['Talk ideas through aloud', 'Learn visually and experientially', 'Keep schedules flexible and vibrant'],
    watchOutFor: ['Over-promising timelines', 'Skipping systematic follow-through when novelty fades'],
    successTips: [
      'Pair your big creative spark with simple written checklists and time blocks.',
      'Channel vocal warmth into structured presentations with concise key takeaways.',
      'Partner with detail-focused peers to polish execution without losing flair.',
    ],
    swot: {
      strengths: ['Charismatic persuasion & empathy', 'Out-of-the-box creative ideation', 'Infectious optimism and adaptability'],
      weaknesses: ['Distractibility on repetitive details', 'Sensitivity to emotional atmosphere'],
      opportunities: ['Media, communication, leadership, design, counselling, community building'],
      threats: ['Unfinished projects when juggling too many exciting commitments'],
    },
    compatibility: {
      Eagle: {
        dynamic: 'Dynamic catalyst pairing—Peacock sparks vision and buy-in while Eagle drives swift execution.',
        tips: ['Summarize updates concisely', 'Commit realistically to deadlines'],
      },
      Peacock: {
        dynamic: 'Vibrant, joyful synergy full of ideas; needs a shared tracker so tasks reach completion.',
        tips: ['Assign clear owners for follow-through', 'Keep focus on 1–2 top priorities at a time'],
      },
      Dove: {
        dynamic: 'Warm, trusting harmony—Peacock energizes while Dove grounds and stabilizes.',
        tips: ['Give Dove space to speak calmly', 'Follow through steadily on shared promises'],
      },
      Owl: {
        dynamic: 'Complementary balance—Peacock imagines possibilities while Owl ensures logical soundness.',
        tips: ['Bring concrete facts alongside enthusiasm', 'Give Owl notice before spontaneous changes'],
      },
    },
    workplaceTips: [
      'Open conversations warmly before moving into checklists or critiques.',
      'Use visual storyboards, short sprints, and verbal check-ins to sustain momentum.',
    ],
  },
  Dove: {
    bird: 'Dove',
    trait: 'Steady',
    archetypeTitle: 'Dove (Steady · S)',
    tagline: 'Calm, empathetic, loyal team-builder who creates trust, stability, and consistent harmony.',
    typicalBehaviour: [
      'Patient, attentive listener who prioritizes genuine relationships and fairness.',
      'Steady, reliable performer who absorbs well through observation and guided practice.',
      'Avoids needless conflict and excels at uniting diverse personalities.',
    ],
    extremeBehaviour: [
      'May hesitate to say "no", internalize stress, or delay major changes until sure of safety.',
      'Can withdraw silently when rushed aggressively or exposed to constant hostility.',
    ],
    whatDesires: ['Psychological safety & harmony', 'Sincere appreciation', 'Clear step-by-step expectations', 'Stable routines'],
    whatTurnsOff: ['Sudden chaotic upheavals', 'Aggressive confrontation', 'Selfishness & broken trust', 'Rushed pressure without context'],
    loves: ['Helping peers succeed', 'Peaceful, respectful environments', 'Deep long-term loyalty'],
    hates: ['Hostile arguments', 'Abrupt unannounced changes', 'Being pushed to cut corners'],
    motivatedBy: ['Making a genuine difference for people', 'Team harmony', 'Steady encouragement', 'Predictable clarity'],
    prefersTo: ['Observe and prepare thoughtfully', 'Collaborate rather than compete harshly', 'Build mastery step by step'],
    watchOutFor: ['Over-accommodating at personal expense', 'Hesitating to voice rightful boundaries'],
    successTips: [
      'Practice expressing your perspective early—your calm insight anchors every team.',
      'Break big transitions into small, predictable milestones to stay confident.',
      'Protect daily recharge rituals so absorbing others’ emotions never drains you.',
    ],
    swot: {
      strengths: ['Deep empathy & patience', 'Unshakeable dependability & follow-through', 'Diplomatic peacemaking'],
      weaknesses: ['Reluctance toward abrupt conflict or rapid change', 'Self-doubt when pressed aggressively'],
      opportunities: ['Counselling, education, healthcare, HR, people leadership, trusted operations'],
      threats: ['Burnout from saying yes to everyone', 'Missed opportunities through excessive caution'],
    },
    compatibility: {
      Eagle: {
        dynamic: 'Protective leadership meets steady execution—thrives when Eagle explains the "why" respectfully.',
        tips: ['Share honest progress updates confidently', 'Ask for clarity on priorities early'],
      },
      Peacock: {
        dynamic: 'Supportive, friendly partnership where Dove grounds Peacock’s bursts of inspiration.',
        tips: ['Join enthusiastic brainstorming gently', 'Help anchor timelines tactfully'],
      },
      Dove: {
        dynamic: 'Deeply peaceful, loyal, and cooperative bond; nudge each other gently toward bold deadlines.',
        tips: ['Set mutually agreed stretch goals', 'Practice direct constructive feedback'],
      },
      Owl: {
        dynamic: 'Thoughtful, methodical, low-drama collaboration built on mutual respect and quiet quality.',
        tips: ['Combine Owl’s structure with Dove’s human warmth', 'Avoid getting stuck in over-caution'],
      },
    },
    workplaceTips: [
      'Give advance context and rationale before introducing workflow changes.',
      'Provide calm, specific, private appreciation for steady behind-the-scenes contributions.',
    ],
  },
  Owl: {
    bird: 'Owl',
    trait: 'Compliant',
    archetypeTitle: 'Owl (Compliant · C)',
    tagline: 'Analytical, perceptive, multi-angled thinker committed to quality, truth, and depth.',
    typicalBehaviour: [
      'Thorough, observant, systematic thinker who weighs multiple perspectives carefully.',
      'Values accuracy, logic, clear evidence, and thoughtful craftsmanship.',
      'Noticeable adaptability paired with calm, diplomatic evaluation.',
    ],
    extremeBehaviour: [
      'May over-analyze decisions ("analysis paralysis") when stakes feel ambiguous.',
      'Can become skeptical or reserved if forced into rushed, superficial commitments.',
    ],
    whatDesires: ['Clear logic, data & standards', 'Time to evaluate multiple angles', 'Autonomy for high-quality work', 'Fairness & integrity'],
    whatTurnsOff: ['Sloppy shortcuts', 'Emotional manipulation', 'Vague hand-waving', 'Forced snap judgments without facts'],
    loves: ['Solving complex puzzles', 'Well-structured systems', 'Balanced pros-and-cons analysis', 'Subject mastery'],
    hates: ['Careless errors', 'Unnecessary chaos', 'Being rushed into poorly vetted choices'],
    motivatedBy: ['Intellectual clarity', 'Excellence & precision', 'Constructive strategic autonomy'],
    prefersTo: ['Compare alternatives thoroughly', 'Work with written frameworks & evidence', 'Think independently before speaking'],
    watchOutFor: ['Over-thinking low-stakes choices', 'Striving for unattainable 100% perfection before starting'],
    successTips: [
      'Adopt "80% clarity + action iteration" so perfectionism never stalls real momentum.',
      'Share your thought process out loud so others appreciate your balanced wisdom.',
      'Balance deep mental analysis with daily physical movement and tactile breaks.',
    ],
    swot: {
      strengths: ['Multi-perspective critical thinking', 'High accuracy & risk foresight', 'Diplomatic versatility'],
      weaknesses: ['Slowness under ambiguous pressure', 'Self-criticism & over-caution'],
      opportunities: ['Analytics, engineering, law, medicine, strategy, architecture, research, finance'],
      threats: ['Missing time-sensitive windows due to prolonged deliberation'],
    },
    compatibility: {
      Eagle: {
        dynamic: 'Vision + precision—Owl prevents costly blind spots while Eagle accelerates decisive action.',
        tips: ['Present concise bottom-line recommendations first, details second'],
      },
      Peacock: {
        dynamic: 'Creative spark + logical grounding—works wonderfully when curiosity replaces critique.',
        tips: ['Acknowledge creative energy before raising practical risks'],
      },
      Dove: {
        dynamic: 'Calm, respectful, high-trust alliance prioritizing thoroughness and care.',
        tips: ['Translate analytical notes into warm, encouraging language'],
      },
      Owl: {
        dynamic: 'Deep intellectual alignment and mutual standards; guard against endless mutual deliberation.',
        tips: ['Assign clear decision deadlines to avoid over-engineering'],
      },
    },
    workplaceTips: [
      'Provide written specs, rationale, and realistic review windows in advance.',
      'Respect need for quiet focus time and objective accuracy benchmarks.',
    ],
  },
};

export interface RiasecProfile {
  code: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
  name: string;
  nickname: string;
  traits: string;
  personality: string;
  workEnvironment: string;
}

export const RIASEC_PROFILES: RiasecProfile[] = [
  {
    code: 'R',
    name: 'Realistic',
    nickname: 'Doers',
    traits: 'Practical, hands-on, athletic, mechanically inclined, prefers tangible tools and real-world action.',
    personality: 'Frank, persistent, grounded, action-first learner who learns fastest by building or moving.',
    workEnvironment: 'Engineering labs, outdoor fieldwork, architecture, surgery, sports, culinary & hardware studios.',
  },
  {
    code: 'I',
    name: 'Investigative',
    nickname: 'Thinkers',
    traits: 'Analytical, inquisitive, scientific, observant, enjoys solving abstract puzzles and testing hypotheses.',
    personality: 'Independent, precise, curious scholar drawn to root-cause understanding over surface chatter.',
    workEnvironment: 'Research, medicine, data science, biotechnology, economics, forensics, software architecture.',
  },
  {
    code: 'A',
    name: 'Artistic',
    nickname: 'Creators',
    traits: 'Imaginative, expressive, intuitive, original, drawn to aesthetics, sound, story, and visual design.',
    personality: 'Sensitive, unconventional, visionary communicator who thrives without rigid creative boxes.',
    workEnvironment: 'Design studios, film, music, architecture, advertising, literature, UX & fine arts.',
  },
  {
    code: 'S',
    name: 'Social',
    nickname: 'Helpers',
    traits: 'Empathetic, cooperative, insightful, communicative, energized by mentoring and human growth.',
    personality: 'Warm, persuasive, people-centered collaborator skilled in listening and resolving tension.',
    workEnvironment: 'Counselling, teaching, psychology, healthcare, HR, diplomacy, community & social impact.',
  },
  {
    code: 'E',
    name: 'Enterprising',
    nickname: 'Decision Makers',
    traits: 'Ambitious, persuasive, energetic, risk-ready, skilled at rallying teams toward strategic goals.',
    personality: 'Confident, decisive initiator motivated by influence, entrepreneurship, and visible impact.',
    workEnvironment: 'Business leadership, venture building, marketing, public policy, law, hospitality, sales.',
  },
  {
    code: 'C',
    name: 'Conventional',
    nickname: 'Organizers',
    traits: 'Structured, detail-conscious, reliable, methodical, enjoys organizing data, systems, and schedules.',
    personality: 'Conscientious, systematic planner who brings order, accuracy, and financial stewardship.',
    workEnvironment: 'Chartered accountancy, banking, operations, compliance, project planning, data systems.',
  },
];

export const SPLIT_BRAIN_CONTENT = {
  theoryNote:
    'Building on Roger Sperry’s Nobel-recognized split-brain research, the human brain operates as two specialized yet interconnected hemispheres. Contralaterally, Right Hand fingers map to Left Brain functions, while Left Hand fingers map to Right Brain functions.',
  leftBrainTraits: [
    'Logical, linear & sequential analysis',
    'Language fluency, vocabulary & grammar',
    'Numerical & mathematical reasoning',
    'Fact-based, structured planning',
    'Detail precision & fine motor control',
    'Rule-oriented & objective evaluation',
  ],
  rightBrainTraits: [
    'Creative imagination & holistic synthesis',
    'Visual-spatial geometry & aesthetics',
    'Rhythm, melody & tonal sensitivity',
    'Intuition, empathy & emotional reading',
    'Big-picture conceptualization & storytelling',
    'Gross-motor rhythm & expressive movement',
  ],
  wholeBrainStrategies: [
    'Pair analytical study (notes & numbers) with visual mind-maps or colour-coded sketches.',
    'Take 5-minute physical movement or deep-breathing resets every 40 minutes to engage both hemispheres.',
    'Engage in bilateral activities: playing an instrument, sketching concepts, journaling reflections, and rhythm-based BrainTap sessions.',
    'Discuss what you read aloud to bridge Left-Brain linguistic logic with Right-Brain relational resonance.',
  ],
};

export interface LobeDetail {
  key: 'prefrontal' | 'frontal' | 'parietal' | 'temporal' | 'occipital';
  name: string;
  rightHandFinger: FingerCode;
  leftHandFinger: FingerCode;
  rightHandRole: string;
  leftHandRole: string;
  thoughtAxis: 'Action' | 'Thinking' | 'Tactile' | 'Auditory' | 'Visual';
  description: string;
  developmentTip: string;
}

export const BRAIN_LOBES_CONTENT: LobeDetail[] = [
  {
    key: 'prefrontal',
    name: 'Prefrontal Lobe (Executive & Personality)',
    rightHandFinger: 'R1',
    leftHandFinger: 'L1',
    rightHandRole: 'Intrapersonal · Self-leadership, decision making, goal execution',
    leftHandRole: 'Interpersonal · Social leadership, vision, empathy & persuasion',
    thoughtAxis: 'Action',
    description:
      'Governs executive direction, self-awareness, interpersonal communication, planning, impulse control, and leadership orientation.',
    developmentTip: 'Practice goal journaling, structured prioritization, and calm team communication.',
  },
  {
    key: 'frontal',
    name: 'Frontal Lobe (Thinking & Concept)',
    rightHandFinger: 'R2',
    leftHandFinger: 'L2',
    rightHandRole: 'Logical-Mathematical · Reasoning, calculation & analytical structure',
    leftHandRole: 'Spatial Imagination · Conceptualization, 3D ideation & creativity',
    thoughtAxis: 'Thinking',
    description:
      'Drives analytical problem-solving, cause-and-effect reasoning, abstract ideation, and creative mental simulation.',
    developmentTip: 'Combine strategy puzzles or math reasoning with open-ended design sketching.',
  },
  {
    key: 'parietal',
    name: 'Parietal Lobe (Kinesthetic & Tactile)',
    rightHandFinger: 'R3',
    leftHandFinger: 'L3',
    rightHandRole: 'Fine Motor · Dexterity, precision craft, writing & tool control',
    leftHandRole: 'Gross Motor · Physical agility, balance, athletics & stamina',
    thoughtAxis: 'Tactile',
    description:
      'Integrates sensory touch perception, spatial body coordination, physical execution, and hands-on learning.',
    developmentTip: 'Incorporate hands-on experiments, sports, craftsmanship, or typing/instrument practice.',
  },
  {
    key: 'temporal',
    name: 'Temporal Lobe (Auditory & Language)',
    rightHandFinger: 'R4',
    leftHandFinger: 'L4',
    rightHandRole: 'Linguistic · Verbal expression, vocabulary & memory recall',
    leftHandRole: 'Musical · Pitch, rhythm, emotional tone & auditory appreciation',
    thoughtAxis: 'Auditory',
    description:
      'Processes spoken language, auditory memory, emotional inflection, tonal nuance, and rhythmic comprehension.',
    developmentTip: 'Read aloud, practice active listening, learn languages, or train musical rhythm.',
  },
  {
    key: 'occipital',
    name: 'Occipital Lobe (Visual & Observation)',
    rightHandFinger: 'R5',
    leftHandFinger: 'L5',
    rightHandRole: 'Naturalist · Environmental observation, pattern recognition & senses',
    leftHandRole: 'Visual-Spatial · Visual memory, colour/shape appreciation & reading cues',
    thoughtAxis: 'Visual',
    description:
      'Handles visual perception, pattern scanning, graphic aesthetics, natural observation, and photographic recall.',
    developmentTip: 'Study via diagrams, visual flashcards, nature observation, and photography.',
  },
];

export const TFRC_BRACKETS = [
  {
    band: 'Adequate (60–100)',
    range: '60 – 100',
    meaning: 'Focused, practical neural capacity that excels through step-by-step mastery and calm repetition.',
    guidance: 'Avoid cognitive overload; emphasize clear fundamentals, visual anchors, and confidence-building milestones.',
  },
  {
    band: 'Normal (101–140)',
    range: '101 – 140',
    meaning: 'Balanced, sustainable processing capacity suited for steady academic and professional growth.',
    guidance: 'Blend structured routine with periodic creative or kinesthetic projects for peak retention.',
  },
  {
    band: 'High (141–180)',
    range: '141 – 180',
    meaning: 'High neural receptivity capable of handling multi-faceted concepts and brisk learning curves.',
    guidance: 'Offer stimulating variety and challenge projects while guarding against over-scheduling.',
  },
  {
    band: 'Excellent (181–220)',
    range: '181 – 220+',
    meaning: 'Hyper-active neural bandwidth with rapid absorption and high sensitivity to environmental stimuli.',
    guidance: 'Channel high mental speed into structured deep work paired with BrainTap / mindfulness decompression.',
  },
] as const;

export const ATD_BRACKETS = [
  {
    band: 'Very High Perception',
    range: '< 35°',
    characteristics: 'Ultra-fast mind-to-muscle sensory coordination, sharp reflexes, and rapid intuitive grasp.',
    recommendations: 'Excels in rapid-response sports, surgery, live performance, or fast analytical environments; balance speed with patience.',
  },
  {
    band: 'High Perception',
    range: '35° – 40°',
    characteristics: 'Quick learner with strong mind-body agility, attentive concentration, and adaptable response.',
    recommendations: 'Ideal pace for interactive discussions, skill-based crafts, and brisk conceptual uptake.',
  },
  {
    band: 'Quick Perception',
    range: '40.1° – 45°',
    characteristics: 'Steady, reflective perception—takes balanced time to absorb concepts cleanly and build lasting accuracy.',
    recommendations: 'Provide clear examples and warm encouragement rather than abrupt speed pressure.',
  },
  {
    band: 'Slow Perception',
    range: '> 45°',
    characteristics: 'Deep, methodical tactile/kinesthetic processor who prefers unhurried, hands-on practice to master skills.',
    recommendations: 'Use step-by-step demonstrations, calm repetition, and patient feedback; once learned, retention is rock-solid.',
  },
] as const;

export const ACQUIRING_METHOD_PROFILES = [
  {
    key: 'cognitive',
    title: 'Cognitive Learner (Whorl Type)',
    subtitle: 'Independent, goal-anchored, self-driven assimilation',
    characteristics: [
      'Needs to understand the clear "Why" and end goal before committing full effort.',
      'Learns effectively via self-study, competitive milestones, and logical frameworks.',
      'Strong willpower once personally convinced of a task’s value.',
    ],
    guidingMethod: 'Set clear objectives and measurable targets; invite self-directed ownership rather than authoritarian nagging.',
  },
  {
    key: 'affective',
    title: 'Affective Learner (Ulnar Loop Type)',
    subtitle: 'Observational, relational, example-led assimilation',
    characteristics: [
      'Absorbs brilliantly through real-life examples, stories, and supportive mentorship.',
      'Sensitive to emotional tone—thrives in encouraging, harmonious settings.',
      'Learns rapidly alongside peers and relatable role models.',
    ],
    guidingMethod: 'Demonstrate with stories and encouraging warmth; pair study with study buddies or caring mentors.',
  },
  {
    key: 'reverse',
    title: 'Critical / Reverse Learner (Radial Loop Type)',
    subtitle: 'Inquisitive, contrarian, first-principles assimilation',
    characteristics: [
      'Naturally questions assumptions and asks "Why not the opposite way?"',
      'Spotlights hidden flaws and invents clever alternative shortcuts.',
      'Resists blind rules lacking transparent reasoning.',
    ],
    guidingMethod: 'Encourage healthy debate, case studies, and root-cause exploration; honor curiosity with honest answers.',
  },
  {
    key: 'reflective',
    title: 'Reflective Learner (Arch Type)',
    subtitle: 'Sponge-like, experiential, unlimited-plasticity assimilation',
    characteristics: [
      'High neural plasticity—learns directly from surroundings, hands-on experience, and honest step-by-step drills.',
      'Prefers clear, jargon-free foundations and real-world demonstration over abstract theory.',
      'Builds remarkably solid long-term mastery once foundations click.',
    ],
    guidingMethod: 'Teach step by step from concrete basics; minimize distractions and use hands-on demonstration.',
  },
  {
    key: 'integrated',
    title: 'Integrated Learner (Composite / Double Loop Type)',
    subtitle: 'Multi-angle, diplomatic, context-switching assimilation',
    characteristics: [
      'Weighs multiple perspectives smoothly and adapts strategy to changing situations.',
      'Good at synthesizing diverse subjects and mediating team viewpoints.',
      'Needs focused priority limits so versatility never turns into scattered focus.',
    ],
    guidingMethod: 'Offer comparative frameworks (pros vs. cons) and help narrow down the top 2 action priorities.',
  },
] as const;

export const VAK_CONTENT: Record<
  'Visual' | 'Auditory' | 'Kinesthetic',
  {
    title: string;
    description: string;
    bestTestType: string;
    worstTestType: string;
    studyTips: string[];
  }
> = {
  Visual: {
    title: 'Visual Learner (Occipital Dominant)',
    description:
      'Processes and retains information fastest when seeing spatial layouts, charts, colour-coded diagrams, demonstrations, and written patterns.',
    bestTestType: 'Diagram labeling, map reading, visual essays, structured outlines, and graphic problem-solving.',
    worstTestType: 'Fast-paced listen-and-write lectures without visual slides or handouts.',
    studyTips: [
      'Use colour-coded highlighters, mind maps, and flowcharts for every chapter.',
      'Sit near the front where boards, expressions, and visual cues stay unobstructed.',
      'Sketch miniature icons or timelines in margins next to dense paragraphs.',
      'Preview chapter headings, charts, and bold summaries before deep reading.',
      'Convert verbal notes into neat one-page visual cheat sheets before revision.',
    ],
  },
  Auditory: {
    title: 'Auditory Learner (Temporal Dominant)',
    description:
      'Learns powerfully through spoken dialogue, tonal nuance, listening, verbal rehearsal, discussion groups, and rhythmic memory cues.',
    bestTestType: 'Oral examinations, viva-voce, structured essays formed after spoken brainstorming, and listening comprehension.',
    worstTestType: 'Dense silent reading passages under strict time pressure without verbal framing.',
    studyTips: [
      'Read challenging sections aloud and record short voice-note summaries.',
      'Teach concepts aloud to a study partner or family member ("Feynman method").',
      'Use rhymes, acronyms, and rhythmic cadence to lock formulas and sequences.',
      'Participate actively in seminars, Q&A discussions, and study circles.',
      'Study in a calm room free of distracting background chatter.',
    ],
  },
  Kinesthetic: {
    title: 'Kinesthetic Learner (Parietal Dominant)',
    description:
      'Understands deeply through physical touch, hands-on experimentation, role-play, movement, and real-world doing.',
    bestTestType: 'Practical lab assessments, fill-in-the-blanks, multiple choice, and project builds.',
    worstTestType: 'Long, motionless theoretical lectures or marathon rote essay exams.',
    studyTips: [
      'Study in focused 25–35 minute bursts followed by a 5-minute stretch or walk.',
      'Use physical models, flashcards you can sort by hand, and real lab practice.',
      'Write or trace key formulas physically rather than only staring at the page.',
      'Act out historical events, processes, or presentations while rehearsing.',
      'Keep a quiet tactile anchor (stress ball / doodle pad) during listening sessions.',
    ],
  },
};

export const QUOTIENT_CONTENT = [
  {
    code: 'IQ',
    name: 'Intelligence Quotient',
    mappedTo: 'Logical-Mathematical + Linguistic (R2, R4)',
    description: 'Measures analytical logic, verbal reasoning, structured comprehension, and academic problem-solving speed.',
    nurtureTip: 'Sharpen through puzzles, structured reading, mental math, and analytical writing.',
  },
  {
    code: 'EQ',
    name: 'Emotional Quotient',
    mappedTo: 'Interpersonal + Intrapersonal (L1, R1)',
    description: 'Reflects emotional self-regulation, empathy, relationship navigation, and composure under interpersonal stress.',
    nurtureTip: 'Build through reflective journaling, active listening, and constructive conflict dialogue.',
  },
  {
    code: 'CQ',
    name: 'Creativity Quotient',
    mappedTo: 'Spatial Imagination + Musical + Visual (L2, L4, L5)',
    description: 'Captures original ideation, aesthetic sensitivity, lateral thinking, and innovative synthesis.',
    nurtureTip: 'Cultivate via open-ended art/design briefs, music exploration, and cross-disciplinary projects.',
  },
  {
    code: 'AQ',
    name: 'Adversity / Action Quotient',
    mappedTo: 'Kinesthetic + Naturalistic Resilience (L3, R3, R5)',
    description: 'Indicates grit, practical adaptability, physical stamina, and calm endurance through setbacks.',
    nurtureTip: 'Strengthen via outdoor challenges, sports discipline, hands-on building, and incremental goal stretches.',
  },
] as const;

export interface MiDeepDiveContent {
  key: string;
  title: string;
  brainLocation: string;
  definition: string;
  characteristics: string[];
  careerInterests: string[];
  successfulPersonalities: string[];
  remedies: string[];
}

export const MULTIPLE_INTELLIGENCE_CONTENT: Record<string, MiDeepDiveContent> = {
  linguistic: {
    key: 'linguistic',
    title: 'Linguistic Intelligence',
    brainLocation: 'Left Temporal Lobe (R4)',
    definition:
      'Sensitivity to spoken and written language, nuance of meaning, memory for words, storytelling rhythm, and persuasive articulation.',
    characteristics: [
      'Reads widely, builds vocabulary effortlessly, and notices subtle word choices.',
      'Explains complex ideas clearly through speech, debate, or expressive writing.',
      'Recalls verbal stories, quotes, names, and spoken instructions accurately.',
    ],
    careerInterests: ['Author / Editor', 'Journalist / Anchor', 'Lawyer / Diplomat', 'Content Strategist', 'Teacher / Linguist'],
    successfulPersonalities: ['Rabindranath Tagore', 'J.K. Rowling', 'Arundhati Roy', 'William Shakespeare'],
    remedies: [
      'Maintain a 10-minute daily journal and summarize articles in your own words.',
      'Practice speaking for 2 minutes on random topics to strengthen spontaneous fluency.',
      'Play word-association, debate, and bilingual vocabulary games.',
    ],
  },
  logical: {
    key: 'logical',
    title: 'Logical-Mathematical Intelligence',
    brainLocation: 'Left Frontal Lobe (R2)',
    definition:
      'Capacity to detect quantitative patterns, analyze cause and effect, test hypotheses systematically, and structure abstract reasoning.',
    characteristics: [
      'Asks how systems work and prefers evidence-backed explanations over vague claims.',
      'Enjoys strategy games, coding logic, numerical estimation, and structured organization.',
      'Detects inconsistencies quickly and plans steps sequentially.',
    ],
    careerInterests: ['Engineer / Architect', 'Data Scientist', 'Chartered Accountant', 'Economist', 'Research Scientist'],
    successfulPersonalities: ['Albert Einstein', 'Srinivasa Ramanujan', 'A.P.J. Abdul Kalam', 'Marie Curie'],
    remedies: [
      'Solve daily logic puzzles, Sudoku, chess tactics, or real-world estimation challenges.',
      'Break complex projects into numbered checklists and flowcharts before starting.',
      'Ask "What is the pattern or root rule here?" across everyday subjects.',
    ],
  },
  visual: {
    key: 'visual',
    title: 'Visual / Spatial Intelligence',
    brainLocation: 'Right Frontal & Occipital Lobes (L2 + L5)',
    definition:
      'Ability to visualize 3D space accurately, judge proportions, harmonize colour and aesthetics, and navigate mental imagery creatively.',
    characteristics: [
      'Thinks in pictures, mental blueprints, and colour-coded spatial relationships.',
      'Remembers faces, places, layouts, and visual scenes far better than raw lists.',
      'Enjoys sketching, architecture, design symmetry, photography, or visual puzzles.',
    ],
    careerInterests: ['Architect', 'UI/UX & Graphic Designer', 'Fashion / Interior Designer', 'Surgeon / Pilot', 'Cinematographer'],
    successfulPersonalities: ['Leonardo da Vinci', 'B.V. Doshi', 'Walt Disney', 'Satyajit Ray'],
    remedies: [
      'Convert study topics into mind-maps, sketchbooks, or 3D block models.',
      'Practice perspective drawing, Rubik’s cube, origami, or photographic framing.',
      'Use spatial memory palaces to link abstract facts to familiar rooms.',
    ],
  },
  musical: {
    key: 'musical',
    title: 'Musical & Auditory Intelligence',
    brainLocation: 'Right Temporal Lobe (L4)',
    definition:
      'Acute awareness of pitch, rhythm, timbre, emotional cadence in voice, and harmonic patterns in sound.',
    characteristics: [
      'Remembers melodies, tones, and vocal emotions effortlessly.',
      'Often taps rhythms while thinking or uses background tone to anchor mood.',
      'Sensitive to acoustic harmony, pronunciation accents, and sound environments.',
    ],
    careerInterests: ['Musician / Composer', 'Sound Engineer', 'Speech & Music Therapist', 'Broadcast Anchor', 'Performing Artist'],
    successfulPersonalities: ['A.R. Rahman', 'Lata Mangeshkar', 'Zakir Hussain', 'Wolfgang Mozart'],
    remedies: [
      'Learn an instrument or vocal rhythm practice for 15 minutes daily.',
      'Turn dry memorization into jingles, spoken rhythm, or audio recitations.',
      'Use BrainTap acoustic frequencies and mindful sound awareness to calm stress.',
    ],
  },
  intra: {
    key: 'intra',
    title: 'Intrapersonal Intelligence',
    brainLocation: 'Left Prefrontal Lobe (R1)',
    definition:
      'Deep self-awareness of internal emotions, personal values, motivation triggers, willpower, and reflective independent judgement.',
    characteristics: [
      'Understands personal strengths, boundaries, and long-term ambitions clearly.',
      'Requires quiet reflection time to recharge and integrate experiences meaningfully.',
      'Self-disciplined and guided by inner conviction rather than peer pressure.',
    ],
    careerInterests: ['Entrepreneur', 'Psychologist / Coach', 'Philosopher / Writer', 'Strategic Researcher', 'Policy Leader'],
    successfulPersonalities: ['Swami Vivekananda', 'Vikram Sarabhai', 'Mahatma Gandhi', 'Vikram Seth'],
    remedies: [
      'Practice 10 minutes of evening gratitude and self-reflection journaling.',
      'Set weekly personal goals aligned with intrinsic values, not external comparison.',
      'Balance deep introspection with regular warm sharing among trusted peers.',
    ],
  },
  inter: {
    key: 'inter',
    title: 'Interpersonal Intelligence',
    brainLocation: 'Right Prefrontal Lobe (L1)',
    definition:
      'Natural fluency in reading people’s moods, motivations, body language, and social dynamics while motivating and connecting groups.',
    characteristics: [
      'Builds rapport rapidly, mediates misunderstandings, and reads unspoken social cues.',
      'Energized by teamwork, leadership, teaching, and collaborative storytelling.',
      'Inspires trust across diverse personalities.',
    ],
    careerInterests: ['Management & HR Leader', 'Counsellor / Educator', 'Marketing & PR', 'Hospitality', 'Public Affairs'],
    successfulPersonalities: ['Ratan Tata', 'Mother Teresa', 'Oprah Winfrey', 'Indra Nooyi'],
    remedies: [
      'Lead group study sessions, community volunteering, or mentorship circles.',
      'Practice healthy emotional boundaries so empathy never leads to fatigue.',
      'Combine people warmth with written goal tracking for decisive follow-through.',
    ],
  },
  kinesthetic: {
    key: 'kinesthetic',
    title: 'Bodily-Kinesthetic Intelligence',
    brainLocation: 'Bilateral Parietal Lobes (L3 + R3)',
    definition:
      'Mastery over physical balance, agility, stamina, and fine hand-eye craftsmanship to express ideas and build real-world artifacts.',
    characteristics: [
      'Learns fastest by physically touching, building, moving, and demonstrating.',
      'Displays crisp reflex timing, athletic coordination, or delicate hand precision.',
      'Feels restless during prolonged passive sitting without movement outlets.',
    ],
    careerInterests: ['Athlete / Coach', 'Surgeon / Dentist', 'Choreographer / Actor', 'Mechanical Engineer', 'Executive Chef'],
    successfulPersonalities: ['Sachin Tendulkar', 'Neeraj Chopra', 'Prabhu Deva', 'Vikas Khanna'],
    remedies: [
      'Anchor every day with structured sports, yoga, martial arts, or craft workshops.',
      'Pair study blocks with tactile flashcards, lab builds, and movement breaks.',
      'Develop fine-motor hobbies such as sketching, clay modeling, or instrumentation.',
    ],
  },
  naturalist: {
    key: 'naturalist',
    title: 'Naturalistic Intelligence',
    brainLocation: 'Left Occipital Lobe (R5)',
    definition:
      'Keen observational sensitivity to living systems, sensory details, ecological cycles, classification patterns, and subtle visual distinctions.',
    characteristics: [
      'Notices tiny sensory details in environments, plants, animals, or raw materials.',
      'Draws restorative energy from nature, outdoor exploration, and living ecosystems.',
      'Excels at categorizing patterns, diagnosing differences, and noticing anomalies.',
    ],
    careerInterests: ['Doctor / Biologist', 'Environmental Scientist', 'Agriculturist', 'Chef / Nutritionist', 'Geologist'],
    successfulPersonalities: ['Salim Ali', 'Charles Darwin', 'Jane Goodall', 'M.S. Swaminathan'],
    remedies: [
      'Spend weekly unplugged time outdoors observing flora, weather, or photography.',
      'Engage in gardening, botanical classification, wildlife field notes, or culinary craft.',
      'Use real-world specimens and pattern-sorting exercises to sharpen observation.',
    ],
  },
};

export const MCKENZIE_CONTENT = {
  analytic: {
    title: 'Analytical Domain',
    focus: 'Logical, Musical & Naturalistic integration (R2, L4, R5)',
    description: 'Learns through structured inquiry, pattern recognition, evidence analysis, and systematic frameworks.',
  },
  interactive: {
    title: 'Interactive Domain',
    focus: 'Interpersonal, Linguistic & Kinesthetic action (L1, R4, L3, R3)',
    description: 'Learns through active communication, group collaboration, role-play, and hands-on physical engagement.',
  },
  introspective: {
    title: 'Introspective Domain',
    focus: 'Intrapersonal, Imagination & Visual synthesis (R1, L2, L5)',
    description: 'Learns through quiet inner reflection, emotional resonance, visual visualization, and personal meaning.',
  },
};

export const LEADERSHIP_CONTENT = {
  axes: [
    {
      pair: 'Object Driven (Motive Leading) vs. Concept Driven (Thought Leading)',
      leftDesc: 'Object / Motive Driven focuses on concrete targets, execution metrics, personal accountability, and tangible results.',
      rightDesc: 'Concept / Thought Driven leads with big-picture vision, inspiring possibilities, creative framing, and consensus.',
    },
    {
      pair: 'Task Oriented vs. Relationship Oriented',
      leftDesc: 'Task Oriented prioritizes timelines, checklists, structure, and operational efficiency.',
      rightDesc: 'Relationship Oriented prioritizes team morale, empathy, trust-building, and harmonious alignment.',
    },
  ],
};

export const SENSES_CONTENT: Record<'taste' | 'smell' | 'touch' | 'listen' | 'see', string> = {
  taste: 'Gustatory & experiential discernment — links physical comfort, culinary curiosity, and kinesthetic-sensory awareness.',
  smell: 'Olfactory & naturalistic intuition — heightens environmental sensitivity, atmospheric recall, and subtle pattern spotting.',
  touch: 'Tactile & fine-motor sensitivity — strengthens hands-on precision, texture awareness, and grounded kinesthetic recall.',
  listen: 'Auditory & tonal sensitivity — tunes attention to spoken nuance, emotional voice inflections, and rhythmic recall.',
  see: 'Visual & spatial sensitivity — anchors photographic memory, aesthetic balance, observation speed, and graphic clarity.',
};
