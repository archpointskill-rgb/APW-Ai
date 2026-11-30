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

export type UserRole = 'Admin' | 'Counsellor' | 'Operator' | 'Front desk' | 'Accounts' | 'Viewer';

export type TatBucket = 'BEFORE' | 'ON_TIME' | 'DELAYED' | 'IN_PROGRESS' | 'OVERDUE' | 'PENDING';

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
  assessmentId?: string;
  reportId?: string;
  isUndatedLegacy?: boolean;
  dpdpDeleted?: boolean;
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
}

export interface EkasaDatabase {
  members: Member[];
  assessments: Assessment[];
  reports: ReportRecord[];
  activities: ActivityItem[];
  payments: PaymentRecord[];
  prospects: ProspectRecord[];
  weeklyOverview: WeeklyOverviewRow[];
  auditLog: AuditLogEntry[];
  exceptions: ExceptionsReport;
  settings: SettingsConfig;
}
