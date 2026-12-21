export type FingerCode = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5';

export type PatternCode =
  | 'W1'
  | 'W2'
  | 'W3'
  | 'W4'
  | 'W5'
  | 'W6'
  | 'W7'
  | 'W8'
  | 'W9'
  | 'W10'
  | 'W11'
  | 'L'
  | 'R'
  | 'L1'
  | 'R1'
  | 'X1'
  | 'X2'
  | 'X3'
  | 'X4'
  | 'W';

export type DiscGroup = 'Eagle' | 'Peacock' | 'Dove' | 'Owl';

export type ServiceType =
  | 'EKASA Seed'
  | 'EKASA Flower'
  | 'EKASA Dost'
  | 'EKASA Blossom'
  | 'EKASA Elite'
  | 'BrainTap'
  | 'EKASA Seed + BrainTap'
  | 'EKASA Flower + BrainTap'
  | 'EKASA Flower + EKASA DOST'
  | 'Holistic Wellness'
  | 'Workshops / Other';

export type UserRole =
  | 'Super Admin'
  | 'Admin'
  | 'Accounts'
  | 'Counsellor'
  | 'Operator'
  | 'Franchisee'
  | 'Client'
  | 'Front desk'
  | 'Viewer';

export type TatBucket = 'BEFORE' | 'ON_TIME' | 'DELAYED' | 'IN_PROGRESS' | 'OVERDUE' | 'PENDING' | 'CLOSED';

export type ReportTemplateType = 'EKASA Seed' | 'EKASA Flower' | 'DMIT Report';

export type FingerAngle = 'C' | 'L' | 'R';

export interface FingerAngleScan {
  angle: FingerAngle;
  filename?: string;
  imageDataUrl: string;
  enhancedImageDataUrl?: string;
  quality?: {
    resolutionOk: boolean;
    contrastOk: boolean;
    sharpnessOk: boolean;
    score: number;
    note: string;
  };
}

export interface FingerInput {
  finger: FingerCode;
  pattern: PatternCode;
  rc: number;
  imageDataUrl?: string;
  enhancedImageDataUrl?: string;
  angles?: Partial<Record<FingerAngle, FingerAngleScan>>;
  activeAngle?: FingerAngle;
  bestAngle?: FingerAngle;
  coreXY?: { x: number; y: number } | null;
  deltaXY?: { x: number; y: number } | null;
  delta2XY?: { x: number; y: number } | null;
  aiTop3?: Array<{ code: PatternCode; confidence: number; reason: string }>;
  aiConfidence?: number;
  aiRuleHint?: string;
  aiSuggestedRc?: number;
  operatorConfirmed?: boolean;
  quality?: {
    resolutionOk: boolean;
    contrastOk: boolean;
    sharpnessOk: boolean;
    score: number;
    note: string;
  };
}

export interface AtdInput {
  leftDeg: number;
  rightDeg: number;
  leftImageDataUrl?: string;
  rightImageDataUrl?: string;
  leftPoints?: { a: { x: number; y: number }; t: { x: number; y: number }; d: { x: number; y: number } } | null;
  rightPoints?: { a: { x: number; y: number }; t: { x: number; y: number }; d: { x: number; y: number } } | null;
}

export interface DmitOptions {
  cqAqMode: 'calculation' | 'values_tab';
}

export interface StarScoreItem {
  name: string;
  score: number; // decimal 0..1
  percent: number;
  stars: 1 | 2 | 3 | 4 | 5;
}

export interface CareerGuideDomain {
  domain: string;
  items: StarScoreItem[];
}

export interface HollandSubFactor {
  dimension: 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
  label: string;
  pct: number;
}

export interface ThoughtProcessLobes {
  action: number;
  thinking: number;
  tactile: number;
  auditory: number;
  visual: number;
}

export interface DmitResults {
  genderUsed: 'FEMALE' | 'MALE';
  cqAqModeUsed: 'calculation' | 'values_tab';
  tfrc: number;
  avgRc: number;
  nonArchCount: number;
  leftManifestedRc: number;
  rightManifestedRc: number;
  totalManifestedRc: number;
  leftBrainPct: number;
  rightBrainPct: number;
  fingerPercentages: Record<FingerCode, number>;
  lobes: {
    prefrontal: number;
    frontal: number;
    parietal: number;
    temporal: number;
    occipital: number;
  };
  multipleIntelligences: Array<{ key: string; label: string; pct: number; rank: number }>;
  subIntelligences: Array<{ group: string; label: string; pct: number }>;
  quotients: {
    iq: number;
    eq: number;
    cq: number;
    aq: number;
    iqRaw: number;
    eqRaw: number;
    cqRaw: number;
    aqRaw: number;
  };
  vak: {
    visual: number;
    auditory: number;
    kinesthetic: number;
    primary: 'Visual' | 'Auditory' | 'Kinesthetic';
  };
  thinkingProcess: {
    cognitive: number;
    affective: number;
    reverse: number;
    reflective: number;
    integrated: number;
    leftArches: number;
    rightArches: number;
  };
  thoughtProcessLobes?: ThoughtProcessLobes;
  senses: {
    taste: number;
    smell: number;
    touch: number;
    listen: number;
    see: number;
  };
  disc: {
    primary: DiscGroup;
    primaryTrait: string;
    primaryPattern: PatternCode;
    secondary: DiscGroup;
    secondaryTrait: string;
    secondaryPattern: PatternCode;
    label: string;
    distribution: Record<DiscGroup, number>;
  };
  acquiringMethod: {
    motive: number;
    conceptual: number;
    visual: number;
    auditory: number;
    kinesthetic: number;
    dominant: string;
  };
  mckenzie: {
    analytic: number;
    introspective: number;
    interactive: number;
  };
  holland: {
    R: number;
    I: number;
    A: number;
    S: number;
    E: number;
    C: number;
    top3Code: string;
  };
  hollandSubFactors?: HollandSubFactor[];
  streams: {
    science: number;
    commerce: number;
    arts: number;
    recommended: 'Science' | 'Commerce' | 'Arts';
  };
  leadership: {
    object: number;
    concept: number;
    executor: number;
    thinker: number;
    task: number;
    relationship: number;
  };
  atd: {
    leftDeg: number;
    rightDeg: number;
    finalDeg: number;
    band: 'Very High Perception' | 'High Perception' | 'Quick Perception' | 'Slow Perception';
  };
  tfrcBand: 'Adequate (60–100)' | 'Normal (101–140)' | 'High (141–180)' | 'Excellent (181–220)';
  extraCurriculars: StarScoreItem[];
  careerDomains: StarScoreItem[];
  careerSpecialties: StarScoreItem[];
  careerGuideSections?: CareerGuideDomain[];
  subjects: StarScoreItem[];
}

export interface AstroResults {
  rashi: string;
  nakshatra: string;
  pada: number;
  nakshatraLord: string;
  currentMahadasha: string;
  dashaEndYear: number;
  sadeSatiStatus: string;
  luckyColour: string;
  luckyNumbers: number[];
  luckyGemGuidance: string;
  element: string;
  lagnaHint: string;
  summary: string;
}

export interface NumerologyResults {
  moolank: number;
  bhagyank: number;
  naamankPythagorean: number;
  naamankChaldean: number;
  chaldeanCompound: number;
  personalYear: number;
  loshuCounts: Record<number, number>;
  missingNumbers: number[];
  arrowsOfStrength: string[];
  summary: string;
}

export interface HandwritingResult {
  imageDataUrl?: string;
  pressure: 'Light' | 'Medium' | 'Heavy';
  slant: 'Leftward' | 'Vertical' | 'Rightward' | 'Variable';
  baseline: 'Ascending' | 'Level' | 'Descending' | 'Wavy';
  zoneBalance: string;
  spacing: string;
  counsellorDraft: string;
  confirmed: boolean;
  analyzedAt?: string;
}

export interface DmitEngineInputPayload {
  name: string;
  gender: 'Male' | 'Female';
  dob?: string;
  reportDate?: string;
  analysisNo?: string;
  clientCode?: string;
  fatherName?: string;
  motherName?: string;
  mobile?: string;
  email?: string;
  address?: string;
  counsellor?: string;
  centre?: string;
  centreAddress1?: string;
  centreAddress2?: string;
  atdLeft: number;
  atdRight: number;
  fingers: Record<FingerCode, { pattern: PatternCode; rc: number }>;
}

export interface DmitEngineOutputPayload {
  values: Array<{ row: number; label: string; value: string | number }>;
  byRow: Record<number, string | number>;
}

export interface Assessment {
  id: string;
  memberId: string;
  createdAt: string;
  updatedAt: string;
  locked: boolean;
  lockedAt?: string;
  lockedBy?: string;
  fingers: Record<FingerCode, FingerInput>;
  atd: AtdInput;
  dmitOptions: DmitOptions;
  dmitInput?: DmitEngineInputPayload;
  dmitReport?: DmitEngineOutputPayload;
  dmitResults?: DmitResults;
  astroResults?: AstroResults;
  numerologyResults?: NumerologyResults;
  handwriting?: HandwritingResult;
}

export type ReportWorkflowStatus = 'Draft' | 'In review' | 'Approved' | 'Sent';

export interface ReportVersion {
  version: number;
  createdAt: string;
  author: string;
  status: ReportWorkflowStatus;
  counsellorNotes: string;
  approvedBy?: string;
}

export interface ReportRecord {
  id: string;
  reportNo: string; // e.g. EK-2026-0322
  memberId: string;
  memberNo: string;
  memberName: string;
  templateType: ReportTemplateType;
  status: ReportWorkflowStatus;
  counsellorNotes: string;
  parentNote: string;
  remedialPlan: string[];
  coverPhotoUrl?: string;
  bannedTermWarnings: string[];
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  approvedBy?: string;
  sentAt?: string;
  sentVia?: 'Email' | 'WhatsApp' | 'Both' | 'In Person';
  versions: ReportVersion[];
}

export interface EkasaPersonalityCharacteristicRow {
  characteristic: string;
  description: string;
}

export interface EkasaSubjectiveSkillRow {
  skillArea: string;
  rating: string;
  description: string;
}

export interface EkasaLearningBlock {
  title: string;
  description: string;
}

export interface EkasaMetricItem {
  label: string;
  pct: string;
  description?: string;
}

export interface EkasaMindMapBranch {
  title: string;
  items: string[];
}

export interface EkasaLearningFingerprint {
  ulnarPct: string;
  archPct: string;
  whorlPct: string;
  criticalPct?: string;
  integratedPct?: string;
}

export interface EkasaHobbyTop5Item {
  label: string;
  rawPct: string;
  sharePct: number;
}

export interface EkasaHandwritingTraits {
  personalityTraits: string;
  emotionalStability: string;
  sampleImageDataUrl?: string;
  sampleQuote?: string;
}

export interface EkasaChakraItem {
  key: string;
  name: string;
  subtitle: string;
  beej: string;
  balancePct: number;
  insight: string;
}

export interface EkasaChakrasSection {
  totalEnergyPct: number;
  items: EkasaChakraItem[];
}

export interface EkasaAstrologyAwareness {
  rashi: string;
  nakshatra: string;
  element: string;
  lagnaHint: string;
  currentMahadasha: string;
  dashaEndYear: number;
  sadeSatiStatus: string;
  characteristics: string[];
  dashaAwareness: string[];
}

export interface EkasaNumerologyProfile {
  moolank: number;
  bhagyank: number;
  naamankChaldean: number;
  personalYear: number;
  archetypeTitle: string;
  traits: string;
  keyStrengths: string;
  challenges: string;
  luckyNumbers: string;
  luckyAlphabets: string;
  luckyColor: string;
  luckyDays: string;
  quote: string;
}

export interface EkasaGrowthMessage {
  introLine: string;
  imperatives: string[];
  affirmation: string;
  coreLifeTheme: string;
}

export interface GeneratedEkasaReport {
  id: string;
  memberId: string;
  reportNo: string;
  generatedAt: string;
  updatedAt: string;
  modelUsed?: string;
  sampleReportName?: string;
  fullName: string;
  firstName: string;
  gender?: string;
  dob: string;
  birthPlace: string;
  assessmentDate: string;
  assessmentPlace: string;
  counsellorName?: string;
  centreName?: string;
  coverPhotoUrl?: string;
  welcomeIntro: string;
  congratulationsHeadline: string;
  congratulationsBody: string;
  founderMessage1Title: string;
  founderMessage1Body: string;
  founderMessage2Title: string;
  founderMessage2Body: string;
  visionText: string;
  disclaimerText: string;
  primaryPersonalityBird: string;
  secondaryPersonalityBird: string;
  primaryTraitWord?: string;
  secondaryTraitWord?: string;
  personalityComboTitle: string;
  personalitySummary: string;
  personalityCharacteristics: EkasaPersonalityCharacteristicRow[];
  personalityMindMap?: EkasaMindMapBranch[];
  personalityTraits: string[];
  leftBrainPct: string;
  rightBrainPct: string;
  dominantBrainSide: string;
  brainYouHaveTitle: string;
  brainYouHaveBody: string;
  brainYouAlsoHaveTitle: string;
  brainYouAlsoHaveBody: string;
  learningAcquiringMetrics: EkasaMetricItem[];
  learningTypeFingerprint?: EkasaLearningFingerprint;
  learningTypeBlocks: EkasaLearningBlock[];
  vakPrimaryStyle: string;
  vakPrimaryPct: string;
  vakPrimaryDescription: string;
  vakBreakdown: EkasaMetricItem[];
  vakSecondarySummary: string;
  leadershipMetrics: EkasaMetricItem[];
  leadershipQuadrantNotes: EkasaLearningBlock[];
  hobbySkillsIntro: string;
  hobbySkills: EkasaMetricItem[];
  hobbySkillsTop5?: EkasaHobbyTop5Item[];
  subjectiveSkills: EkasaSubjectiveSkillRow[];
  ieacqOrder: string;
  eqPct: string;
  iqPct: string;
  aqPct: string;
  cqPct: string;
  eqDescription: string;
  iqDescription: string;
  aqDescription: string;
  cqDescription: string;
  handwritingAwarenessTitle: string;
  handwritingAwarenessBody: string;
  handwritingTraits?: EkasaHandwritingTraits;
  chakras7?: EkasaChakrasSection;
  astrologyAwareness?: EkasaAstrologyAwareness;
  numerologyProfile?: EkasaNumerologyProfile;
  growthMessage?: EkasaGrowthMessage;
  careerWorkDirection?: string[];
  relationshipsLifeSkills?: string[];
  wordPictureTitle: string;
  wordPictureBody: string;
  wordPictureEssenceLine?: string;
  affirmationText: string;
  gratitudeWish: string;
}

export type ActivityType =
  | 'Counselling 1'
  | 'Counselling 2'
  | 'Counselling 3'
  | 'BrainTap 1'
  | 'BrainTap 2'
  | 'BrainTap 3'
  | 'Follow-up 7d'
  | 'Follow-up 15d'
  | 'Follow-up 21d'
  | 'Follow-up 30d'
  | 'Follow-up 60d'
  | 'Follow-up 90d'
  | 'Follow-up 120d'
  | 'Testimonial'
  | 'Prospect Follow-up';

export interface CounsellingSession {
  id: string;
  memberId: string;
  memberNo: string;
  memberName: string;
  clientEmail?: string;
  clientMobile?: string;
  franchiseCentre?: string;
  franchiseEmail?: string;
  counsellorName: string;
  counsellorEmail?: string;
  scheduledDate: string; // ISO YYYY-MM-DD
  scheduledTime: string; // HH:MM
  durationMinutes: number;
  status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
  sessionNumber?: 1 | 2 | 3;
  meetUrl: string;
  meetingCode?: string;
  meetSpaceName?: string;
  calendarEventId?: string;
  calendarHtmlLink?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  completedAt?: string;
}

export interface SlotBookingRequest {
  id: string;
  memberId: string;
  memberNo: string;
  memberName: string;
  clientEmail?: string;
  clientMobile?: string;
  serviceType: 'Counselling' | 'BrainTap';
  mode: 'Online (Google Meet)' | 'Offline (Jaipur Centre)';
  preferredDate: string; // ISO YYYY-MM-DD
  preferredTime: string; // HH:MM or slot label
  notes?: string;
  status: 'Pending' | 'Confirmed' | 'Declined';
  staffNote?: string;
  linkedSessionId?: string;
  linkedMeetUrl?: string;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ActivityItem {
  id: string;
  memberId?: string;
  memberNo?: string;
  memberName: string;
  mobile?: string;
  type: ActivityType;
  status: 'Pending' | 'Done' | 'Overdue' | 'Skipped';
  dueDate?: string; // ISO YYYY-MM-DD
  completedDate?: string;
  mode?: 'Online' | 'Offline' | 'Call' | 'WhatsApp';
  assignedTo?: string;
  remark?: string;
  calendarEventId?: string;
}

export interface Member {
  id: string;
  sno: number;
  memberNo: string; // APG/#### or blank for undated/legacy
  hasMissingId?: boolean;
  inquiryDate?: string; // ISO YYYY-MM-DD
  name: string;
  gender: 'Female' | 'Male' | 'Other';
  modeOfInquiry?: string;
  referredBy?: string;
  role?: string; // Student, Professional, Entrepreneur, Team, etc.
  vertical?: 'APW' | 'APCL' | 'APG';
  personalityType?: string; // Eagle, Dove, Peacock, Owl, Eagle/Dove
  serviceTaken?: string;
  paymentRaw?: string;
  paymentAmount?: number;
  paymentDue?: number;
  mobile?: string; // raw
  mobileNormalized?: string; // +91 XXXXX XXXXX
  email?: string;
  dob?: string; // ISO YYYY-MM-DD
  tob?: string; // HH:MM
  pob?: string;
  pobLat?: number;
  pobLng?: number;
  pobTz?: string;
  city?: string;
  firstSessionDate?: string; // ISO YYYY-MM-DD
  modeOfCounselling?: 'Online' | 'Offline' | '';
  reportGivenDate?: string; // ISO YYYY-MM-DD
  tatDays?: number | null;
  tatRemark?: string;
  counselling1Status?: string;
  counselling1Date?: string;
  counselling1Remark?: string;
  counselling1Responsible?: string;
  testimonial?: string;
  counselling2Status?: string;
  counselling2Date?: string;
  counselling3Status?: string;
  counselling3Date?: string;
  brainTap1?: string;
  brainTap2?: string;
  brainTap3?: string;
  followUp7d?: string;
  followUp15d?: string;
  followUp21d?: string;
  followUp30d?: string;
  followUp60d?: string;
  followUp90d?: string;
  followUp120d?: string;
  followUpRemarks?: string;
  counsellingCount: number;
  brainTapCount: number;
  dostSessionsCount?: number;
  photoDataUrl?: string;
  consentSigned: boolean;
  guardianName?: string;
  consentSignedAt?: string;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  fatherName?: string;
  motherName?: string;
  address?: string;
  counsellor?: string;
  centre?: string;
  reportDate?: string;
  dmitInput?: DmitEngineInputPayload;
  dmitReport?: DmitEngineOutputPayload;
  ekasaReport?: GeneratedEkasaReport;
  assessmentId?: string;
  reportId?: string;
  isUndatedLegacy?: boolean;
  dpdpDeleted?: boolean;
  isClosed?: boolean;
  closedAt?: string;
  closedReason?: string;
  franchiseUserId?: string;
  franchiseEmail?: string;
  franchiseCentre?: string;
  createdByUserId?: string;
  createdByRole?: UserRole;
  sharedWithFranchiseAt?: string;
  sharedWithFranchiseBy?: string;
}

export interface PaymentRecord {
  id: string;
  sr: number;
  date: string; // ISO YYYY-MM-DD
  memberNo: string;
  memberName: string;
  serviceTaken: string;
  amount: number;
  modeOfPayment: 'Cash' | 'UPI' | 'Cheque' | 'Card' | 'Office' | 'Other';
  remark: string;
  paymentStatus: 'Amit Sir to pay' | 'Received from Amit Sir' | 'Paid' | 'Pending' | 'Partial';
  amitSirPaid: boolean;
}

export interface ProspectRecord {
  id: string;
  sr: number;
  name: string;
  mobile?: string;
  mobileNormalized?: string;
  organisation?: string;
  location?: string;
  lat?: number;
  lng?: number;
  interestedIn?: string;
  type?: 'Prospect' | 'School' | 'Corporate' | 'Referral';
  notes?: string;
  nextFollowUp?: string;
  convertedMemberNo?: string;
  status: 'Active' | 'Follow-up' | 'Converted' | 'Cold';
}

export interface WeeklyOverviewRow {
  id: string;
  thursdayDate: string; // ISO YYYY-MM-DD
  clientVisits: string;
  ekasaDone: string;
  amount: number;
  dostDone: string;
  schoolVisits: string;
  corporateVisits: string;
  workshopIn: string;
  workshopOut: string;
  brainTechDemos: string;
  indivEnquiries: string;
  groupEnquiries: string;
  brandingMeetings: string;
  instaFollowers: string;
  instaGrowth10d: string;
  testimonials: number;
  youtubeSubs10d: number;
  networkingMtgs10d: string;
  aiReportStatus: string;
  addlExp: number;
  otherExp: number;
  fixedExp: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  targetType: 'Member' | 'Assessment' | 'Report' | 'Payment' | 'Prospect' | 'Settings' | 'Workspace' | 'Privacy';
  targetId: string;
  summary: string;
}

export interface ExceptionsReport {
  duplicateIds: Array<{ memberNo: string; rows: Array<{ sno: number; name: string; mobile?: string }> }>;
  undatedMembersCount: number;
  missingMemberIdCount: number;
  refErrorCount: number;
  nameOnlyRows: Array<{ sno: number; name: string; memberNo: string }>;
  highestSequenceNum: number;
  nextAutoId: string;
}

export interface SettingsConfig {
  tatTargetDays: number;
  tatPromiseDays: number;
  cqAqMode: 'calculation' | 'values_tab';
  defaultRole: UserRole;
  pricing: Record<string, number>;
  bannedTerms: string[];
  disclaimerText: string;
  brandFooter: string;
  officeAddress: string;
  lastDriveBackupAt?: string;
  sampleEkasaReportName?: string;
  sampleEkasaReportSize?: number;
  sampleEkasaReportUploadedAt?: string;
}

export interface StaffUserAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  franchiseCentre?: string;
  active: boolean;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  lastLoginAt?: string;
}

export interface PublicStaffAccount {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  franchiseCentre?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  lastLoginAt?: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  franchiseCentre?: string;
  memberId?: string;
  memberNo?: string;
}

export interface ClientPortalPayload {
  ready: boolean;
  stage: {
    intakeDone: boolean;
    assessmentDone: boolean;
    reviewDone: boolean;
    reportReady: boolean;
    statusLabel: string;
  };
  member: {
    id: string;
    memberNo: string;
    name: string;
    gender: 'Female' | 'Male' | 'Other';
    dob?: string;
    city?: string;
    serviceTaken?: string;
    firstSessionDate?: string;
    reportGivenDate?: string;
    counsellor?: string;
    centre?: string;
    dmitInput?: DmitEngineInputPayload;
    dmitReport?: DmitEngineOutputPayload;
    ekasaReport?: GeneratedEkasaReport;
    photoDataUrl?: string;
  };
  report?: {
    id: string;
    reportNo: string;
    templateType: ReportTemplateType;
    status: ReportWorkflowStatus;
    approvedBy?: string;
    approvedAt?: string;
    updatedAt: string;
    counsellorNotes?: string;
    parentNote?: string;
    remedialPlan?: string[];
  };
  counsellingSessions?: Array<{
    id: string;
    scheduledDate: string;
    scheduledTime: string;
    durationMinutes: number;
    counsellorName: string;
    meetUrl: string;
    meetingCode?: string;
    status: 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';
    sessionNumber?: 1 | 2 | 3;
  }>;
  slotRequests?: SlotBookingRequest[];
  disclaimerText: string;
  officeAddress: string;
}

export interface EkasaDatabase {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  activities: ActivityItem[];
  counsellingSessions?: CounsellingSession[];
  slotRequests?: SlotBookingRequest[];
  payments: PaymentRecord[];
  prospects: ProspectRecord[];
  weeklyOverview: WeeklyOverviewRow[];
  auditLog: AuditLogEntry[];
  exceptions: ExceptionsReport;
  settings: SettingsConfig;
  staffUsers?: StaffUserAccount[];
}

