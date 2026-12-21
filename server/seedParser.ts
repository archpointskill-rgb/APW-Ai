import fs from 'fs';
import path from 'path';
import type {
  ActivityItem,
  Assessment,
  AuditLogEntry,
  EkasaDatabase,
  ExceptionsReport,
  FingerCode,
  FingerInput,
  Member,
  PatternCode,
  PaymentRecord,
  ProspectRecord,
  ReportRecord,
  SettingsConfig,
  WeeklyOverviewRow,
} from '../src/types/ekasa.ts';
import {
  addDaysISO,
  computeTatMetrics,
  normalizeMobileIN,
  parseCurrencyINR,
  parseFlexibleDate,
} from '../src/lib/formatters.ts';
import { runDmit } from '../src/lib/dmitEngine.ts';
import { computeAstrology, computeNumerology } from '../src/lib/astroNumeroEngine.ts';
import {
  DEFAULT_BANNED_TERMS,
  EKASA_DISCLAIMER_TEXT,
  EKASA_FOOTER_LINE,
  buildDefaultRemedialPlan,
} from '../src/lib/reportTemplates.ts';

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

function splitSheets(raw: string): Record<string, string[][]> {
  const lines = raw.split(/\r?\n/);
  const sections: Record<string, string[]> = {};
  let current = '';

  for (const line of lines) {
    const match = line.match(/^## Sheet name:\s*(.+)$/);
    if (match) {
      current = match[1].trim();
      sections[current] = [];
    } else if (current) {
      sections[current].push(line);
    }
  }

  const parsed: Record<string, string[][]> = {};
  for (const [name, sheetLines] of Object.entries(sections)) {
    parsed[name] = parseCsvRows(sheetLines.join('\n'));
  }
  return parsed;
}

function inferGender(name: string): 'Female' | 'Male' {
  const lower = name.toLowerCase();
  const femaleHints = [
    'poonam', 'neha', 'divya', 'ayushi', 'dolly', 'palak', 'shairal', 'shiti', 'trupti',
    'mamta', 'muskan', 'kanishka', 'yati', 'nandini', 'mandira', 'saloni', 'shivangi',
    'preeti', 'archana', 'rashmi', 'kirti', 'simran', 'madhu', 'ritu', 'jyoti', 'tanvi',
    'neelam', 'shreya', 'akshita', 'sakshi', 'rekha', 'vartika', 'gunjan', 'bhavya',
    'komal', 'mahima', 'esther', 'riddhi', 'kritika', 'chetna', 'manju', 'vijay laxmi',
    'meenakshi', 'priyanshi', 'pragya', 'anjali', 'lata', 'chaaru', 'alpana', 'meghanshi',
    'anchal', 'shilpa', 'lakshmi', 'kenisha', 'priya', 'arti', 'anjana', 'dimple', 'maam',
  ];
  for (const hint of femaleHints) {
    if (lower.includes(hint)) return 'Female';
  }
  return 'Male';
}

function inferCityCoords(location?: string): { lat: number; lng: number } {
  const l = (location || '').toLowerCase();
  if (l.includes('ajmer')) return { lat: 26.4499, lng: 74.6399 };
  if (l.includes('kota')) return { lat: 25.2138, lng: 75.8648 };
  if (l.includes('mumbai')) return { lat: 19.076, lng: 72.8777 };
  if (l.includes('nagpur')) return { lat: 21.1458, lng: 79.0882 };
  if (l.includes('dausa')) return { lat: 26.8932, lng: 76.3375 };
  if (l.includes('beawar')) return { lat: 26.1011, lng: 74.3189 };
  if (l.includes('agra')) return { lat: 27.1767, lng: 78.0081 };
  if (l.includes('prayagraj')) return { lat: 25.4358, lng: 81.8463 };
  return { lat: 26.9124, lng: 75.7873 }; // Jaipur default
}

const DEFAULT_SETTINGS: SettingsConfig = {
  tatTargetDays: 3,
  tatPromiseDays: 5,
  cqAqMode: 'calculation',
  defaultRole: 'Admin',
  pricing: {
    'EKASA Seed': 8000,
    'EKASA Flower': 15000,
    'EKASA Seed + BrainTap': 9000,
    'EKASA Flower + BrainTap': 16000,
    'EKASA Flower + EKASA DOST': 18000,
    BrainTap: 1000,
    'EKASA Dost': 3000,
  },
  bannedTerms: DEFAULT_BANNED_TERMS,
  disclaimerText: EKASA_DISCLAIMER_TEXT,
  brandFooter: EKASA_FOOTER_LINE,
  officeAddress: '92/64, Patel Marg, Ward 27, Sector 9, Mansarovar, Jaipur, Rajasthan 302020',
};

function makeShowcaseAssessment(
  member: Member,
  fingersSpec: Record<FingerCode, { pattern: PatternCode; rc: number }>,
  atdLeft: number,
  atdRight: number
): Assessment {
  const fingers = {} as Record<FingerCode, FingerInput>;
  (Object.keys(fingersSpec) as FingerCode[]).forEach((code) => {
    fingers[code] = {
      finger: code,
      pattern: fingersSpec[code].pattern,
      rc: fingersSpec[code].rc,
      operatorConfirmed: true,
      aiTop3: [
        {
          code: fingersSpec[code].pattern,
          confidence: 0.91,
          reason: 'Clear ridge flow verified by counsellor review',
        },
      ],
      aiConfidence: 0.91,
    };
  });

  const dmitResults = runDmit({
    gender: member.gender,
    fingers: fingersSpec,
    atdLeftDeg: atdLeft,
    atdRightDeg: atdRight,
    options: { cqAqMode: 'calculation' },
  });
  const coords = inferCityCoords(member.city);
  const astroResults = computeAstrology(member.dob, member.tob, member.pob || member.city, coords.lat, coords.lng);
  const numerologyResults = computeNumerology(member.name, member.dob);

  return {
    id: `asm-${member.id}`,
    memberId: member.id,
    createdAt: `${member.firstSessionDate || '2026-10-26'}T10:30:00.000Z`,
    updatedAt: `${member.reportGivenDate || member.firstSessionDate || '2026-11-02'}T15:00:00.000Z`,
    locked: true,
    lockedAt: `${member.reportGivenDate || member.firstSessionDate || '2026-11-02'}T15:00:00.000Z`,
    lockedBy: 'Amit Khandelwal',
    fingers,
    atd: { leftDeg: atdLeft, rightDeg: atdRight },
    dmitOptions: { cqAqMode: 'calculation' },
    dmitResults,
    astroResults,
    numerologyResults,
  };
}

export function buildSeedDatabase(): EkasaDatabase {
  const txtPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/All_EKASA_Members_Tracker_export_a8b257e9.txt'
  );
  const raw = fs.readFileSync(txtPath, 'utf8');
  const sheets = splitSheets(raw);

  // Build enrichment lookup from "All EKASA Member till oct'26"
  const octSheet = sheets["All EKASA Member till oct'26"] || [];
  const octLookup: Record<string, { vertical?: 'APW' | 'APCL' | 'APG'; dob?: string; city?: string }> = {};
  for (let i = 1; i < octSheet.length; i++) {
    const r = octSheet[i];
    const memberNo = (r[2] || r[1] || '').trim();
    if (!memberNo) continue;
    const vertical = (r[4] || '').trim() as 'APW' | 'APCL' | 'APG';
    const dob = parseFlexibleDate(r[7]);
    const city = (r[9] || '').trim();
    octLookup[memberNo] = {
      vertical: vertical === 'APW' || vertical === 'APCL' || vertical === 'APG' ? vertical : undefined,
      dob,
      city: city || undefined,
    };
  }

  // Parse Member Tracker
  const trackerRows = sheets['Member Tracker'] || [];
  const members: Member[] = [];
  const activities: ActivityItem[] = [];
  const idOccurrences: Record<string, Array<{ sno: number; name: string; mobile?: string }>> = {};
  const nameOnlyRows: Array<{ sno: number; name: string; memberNo: string }> = [];
  let undatedMembersCount = 0;
  let missingMemberIdCount = 0;
  let refErrorCount = 0;
  let highestSequenceNum = 0;

  // Row 0 = nav banner, Row 1 = group headers, Row 2 = column headers, Row 3+ = data
  const mohitRow = trackerRows
    .slice(3)
    .find((r) => (r[3] || '').trim().toLowerCase() === 'mohit singh');
  const mohitCutoffSno = mohitRow ? Number((mohitRow[0] || '').trim()) || 257 : 257;

  for (let i = 3; i < trackerRows.length; i++) {
    const r = trackerRows[i];
    const snoStr = (r[0] || '').trim();
    const sno = Number(snoStr);
    const name = (r[3] || '').trim();
    if (!snoStr || Number.isNaN(sno) || !name) continue;

    const memberNo = (r[1] || '').trim();
    if (memberNo) {
      if (!idOccurrences[memberNo]) idOccurrences[memberNo] = [];
      idOccurrences[memberNo].push({ sno, name, mobile: (r[10] || '').trim() || undefined });
      const seqMatch = memberNo.match(/APG\/(\d+)/i);
      if (seqMatch) {
        highestSequenceNum = Math.max(highestSequenceNum, Number(seqMatch[1]));
      }
    } else {
      missingMemberIdCount += 1;
    }

    const inquiryDate = parseFlexibleDate(r[2]);
    const firstSessionDate = parseFlexibleDate(r[14]);
    const reportGivenDate = parseFlexibleDate(r[19]);
    const rawDob = parseFlexibleDate(r[12]) || octLookup[memberNo]?.dob;
    const rawCity = (r[13] || '').trim() || octLookup[memberNo]?.city || '';
    const mobileRaw = (r[10] || '').trim();
    const mobileNormalized = normalizeMobileIN(mobileRaw);
    const email = (r[11] || '').trim();
    const serviceTaken = (r[8] || '').trim();
    const paymentRaw = (r[9] || '').trim();

    let paymentAmount = 0;
    let paymentDue = 0;
    if (paymentRaw.toLowerCase().includes('due')) {
      const nums = paymentRaw.replace(/,/g, '').match(/\d+/g);
      paymentAmount = nums?.[0] ? Number(nums[0]) : 0;
      paymentDue = nums?.[1] ? Number(nums[1]) : 0;
    } else {
      paymentAmount = parseCurrencyINR(paymentRaw);
    }

    if (!firstSessionDate) undatedMembersCount += 1;
    if (!mobileRaw && !email && !rawDob && !firstSessionDate) {
      nameOnlyRows.push({ sno, name, memberNo });
    }
    if ((r[20] || '').includes('#REF!') || (r[45] || '').includes('#REF!')) {
      refErrorCount += 1;
    }

    const isPreMohitClosed = sno < mohitCutoffSno;

    const tat = computeTatMetrics(
      { firstSessionDate, reportGivenDate, serviceTaken, isClosed: isPreMohitClosed },
      DEFAULT_SETTINGS.tatTargetDays,
      DEFAULT_SETTINGS.tatPromiseDays,
      '2026-11-30'
    );

    const counselling1Date = parseFlexibleDate(r[22]);
    const counselling2Date = parseFlexibleDate(r[26]);
    const counselling3Date = parseFlexibleDate(r[29]);
    const modeRaw = (r[18] || '').trim();
    const modeOfCounselling: 'Online' | 'Offline' | '' =
      modeRaw.toLowerCase() === 'online' ? 'Online' : modeRaw.toLowerCase() === 'offline' ? 'Offline' : '';

    const coords = inferCityCoords(rawCity || 'Jaipur');

    const memberId = `mem-${sno}`;
    const member: Member = {
      id: memberId,
      sno,
      memberNo: memberNo || `LEGACY/${String(sno).padStart(3, '0')}`,
      hasMissingId: !memberNo,
      inquiryDate,
      name,
      gender: inferGender(name),
      modeOfInquiry: (r[4] || '').trim(),
      referredBy: (r[5] || '').trim(),
      role: (r[6] || '').trim(),
      vertical: octLookup[memberNo]?.vertical || 'APW',
      personalityType: (r[7] || '').trim(),
      serviceTaken,
      paymentRaw,
      paymentAmount,
      paymentDue,
      mobile: mobileRaw,
      mobileNormalized,
      email: email && email !== '-' ? email : '',
      dob: rawDob,
      pob: rawCity ? `${rawCity}, India` : 'Jaipur, Rajasthan, India',
      pobLat: coords.lat,
      pobLng: coords.lng,
      pobTz: 'Asia/Kolkata',
      city: rawCity || 'Jaipur',
      firstSessionDate,
      modeOfCounselling,
      reportGivenDate,
      tatDays: tat.tatDays,
      tatRemark: (r[21] || '').trim(),
      counselling1Status: (r[23] || '').trim(),
      counselling1Date,
      counselling1Remark: (r[23] || '').trim(),
      counselling1Responsible: (r[24] || '').trim(),
      testimonial: (r[25] || '').trim(),
      counselling2Status: (r[26] || '').trim(),
      counselling2Date,
      counselling3Status: (r[29] || '').trim(),
      counselling3Date,
      brainTap1: (r[32] || '').trim(),
      brainTap2: (r[33] || '').trim(),
      brainTap3: (r[34] || '').trim(),
      followUp7d: (r[35] || '').trim(),
      followUp15d: (r[36] || '').trim(),
      followUp21d: (r[37] || '').trim(),
      followUp30d: (r[38] || '').trim(),
      followUp60d: (r[39] || '').trim(),
      followUp90d: (r[40] || '').trim(),
      followUp120d: (r[41] || '').trim(),
      followUpRemarks: (r[42] || '').trim(),
      counsellingCount: Number(r[43] || 0) || 0,
      brainTapCount: Number(r[44] || 0) || 0,
      dostSessionsCount: 0,
      consentSigned: true,
      consentSignedAt: firstSessionDate || inquiryDate || '2025-01-01',
      createdAt: `${firstSessionDate || inquiryDate || '2025-01-01'}T09:00:00.000Z`,
      updatedAt: `${reportGivenDate || firstSessionDate || inquiryDate || '2026-11-20'}T12:00:00.000Z`,
      isUndatedLegacy: !firstSessionDate,
      ...(isPreMohitClosed
        ? {
            isClosed: true,
            closedAt: '2026-11-30T00:00:00.000Z',
            closedReason: 'Closed prior to Mohit Singh (no enquiry, action, or update needed)',
          }
        : {}),
    };

    members.push(member);

    // Derive activities for recent & follow-up tracking (skip closed clients)
    if (!isPreMohitClosed && reportGivenDate && firstSessionDate && firstSessionDate >= '2026-07-01') {
      const milestones: Array<{ days: number; type: ActivityItem['type']; doneFlag?: string }> = [
        { days: 7, type: 'Follow-up 7d', doneFlag: member.followUp7d },
        { days: 15, type: 'Follow-up 15d', doneFlag: member.followUp15d },
        { days: 21, type: 'Follow-up 21d', doneFlag: member.followUp21d },
        { days: 30, type: 'Follow-up 30d', doneFlag: member.followUp30d },
        { days: 60, type: 'Follow-up 60d', doneFlag: member.followUp60d },
        { days: 90, type: 'Follow-up 90d', doneFlag: member.followUp90d },
        { days: 120, type: 'Follow-up 120d', doneFlag: member.followUp120d },
      ];

      for (const m of milestones) {
        const dueDate = addDaysISO(reportGivenDate, m.days);
        const isDone = Boolean(m.doneFlag && /done|yes/i.test(m.doneFlag));
        const isOverdue = !isDone && dueDate < '2026-11-30';
        activities.push({
          id: `act-${member.id}-${m.days}d`,
          memberId: member.id,
          memberNo: member.memberNo,
          memberName: member.name,
          mobile: member.mobileNormalized || member.mobile,
          type: m.type,
          status: isDone ? 'Done' : isOverdue ? 'Overdue' : 'Pending',
          dueDate,
          completedDate: isDone ? dueDate : undefined,
          assignedTo: member.counselling1Responsible || 'Himanshi',
          remark: member.followUpRemarks || undefined,
        });
      }
    }

    if (!isPreMohitClosed && firstSessionDate && firstSessionDate >= '2026-10-01' && member.counsellingCount === 0 && !serviceTaken.toLowerCase().includes('braintap')) {
      activities.push({
        id: `act-${member.id}-c1`,
        memberId: member.id,
        memberNo: member.memberNo,
        memberName: member.name,
        mobile: member.mobileNormalized || member.mobile,
        type: 'Counselling 1',
        status: 'Pending',
        dueDate: addDaysISO(firstSessionDate, 7),
        assignedTo: 'Amit Sir',
        remark: member.tatRemark || 'Schedule Counselling 1',
      });
    }
  }

  // Duplicate IDs check
  const duplicateIds = Object.entries(idOccurrences)
    .filter(([, arr]) => arr.length > 1)
    .map(([memberNo, rows]) => ({ memberNo, rows }));

  // Parse APW Account
  const apwRows = sheets['APW Account'] || [];
  const payments: PaymentRecord[] = [];
  for (let i = 1; i < apwRows.length; i++) {
    const r = apwRows[i];
    const sr = Number((r[0] || '').trim());
    const memberName = (r[3] || '').trim();
    if (!sr || Number.isNaN(sr) || !memberName) continue;

    const date = parseFlexibleDate(r[1]) || '2026-10-10';
    const amount = parseCurrencyINR(r[5]);
    const modeRaw = (r[6] || 'Cash').trim();
    const statusRaw = (r[8] || 'Amit Sir to pay').trim();
    const amitPaid = (r[9] || '').toUpperCase() === 'TRUE';

    payments.push({
      id: `pay-${sr}-${i}`,
      sr,
      date,
      memberNo: (r[2] || '').trim() || 'Pending ID',
      memberName,
      serviceTaken: (r[4] || '').trim(),
      amount,
      modeOfPayment: modeRaw === 'UPI' ? 'UPI' : modeRaw === 'Cash' ? 'Cash' : 'Other',
      remark: (r[7] || '').trim(),
      paymentStatus:
        statusRaw === 'Paid'
          ? 'Paid'
          : amitPaid
          ? 'Received from Amit Sir'
          : 'Amit Sir to pay',
      amitSirPaid: amitPaid,
    });
  }

  // Parse EKASA Prospects
  const prospectRows = sheets['EKASA Prospects'] || [];
  const prospects: ProspectRecord[] = [];
  for (let i = 1; i < prospectRows.length; i++) {
    const r = prospectRows[i];
    const sr = Number((r[0] || '').trim());
    const name = (r[1] || '').trim();
    if (!sr || Number.isNaN(sr) || !name) continue;
    const orgLoc = (r[3] || '').trim();
    const isSchool =
      orgLoc.toLowerCase().includes('school') ||
      name.toLowerCase().includes('school') ||
      name.toLowerCase().includes('academy') ||
      name.toLowerCase().includes('mayo');
    const coords = inferCityCoords(name + ' ' + orgLoc);
    const mobile = (r[2] || '').trim();

    prospects.push({
      id: `pros-${sr}`,
      sr,
      name,
      mobile,
      mobileNormalized: normalizeMobileIN(mobile),
      organisation: orgLoc || (isSchool ? 'Educational Institution' : undefined),
      location: name.toLowerCase().includes('ajmer') ? 'Ajmer, Rajasthan' : 'Jaipur, Rajasthan',
      lat: coords.lat,
      lng: coords.lng,
      interestedIn: (r[4] || '').trim() || 'EKASA',
      type: isSchool ? 'School' : ((r[5] || '').trim() as ProspectRecord['type']) || 'Prospect',
      notes: (r[6] || '').trim(),
      nextFollowUp: (r[7] || '').trim(),
      status: 'Active',
    });
  }

  // Parse Thursday Overview
  const thursdayRows = sheets['Thursday Overview'] || [];
  const weeklyOverview: WeeklyOverviewRow[] = [];
  for (let i = 3; i < thursdayRows.length; i++) {
    const r = thursdayRows[i];
    const thDate = parseFlexibleDate(r[0]);
    if (!thDate) continue;
    // Keep populated rows and next 8 upcoming Thursdays
    const hasValues = r.slice(1).some((c) => Boolean(c && c.trim()));
    if (!hasValues && thDate > '2027-01-31') continue;

    weeklyOverview.push({
      id: `wk-${thDate}`,
      thursdayDate: thDate,
      clientVisits: (r[1] || '').trim() || '',
      ekasaDone: (r[2] || '').trim() || '',
      amount: parseCurrencyINR(r[3]),
      dostDone: (r[4] || '').trim() || '',
      schoolVisits: (r[5] || '').trim() || '',
      corporateVisits: (r[6] || '').trim() || '',
      workshopIn: (r[7] || '').trim() || '',
      workshopOut: (r[8] || '').trim() || '',
      brainTechDemos: (r[9] || '').trim() || '',
      indivEnquiries: (r[10] || '').trim() || '',
      groupEnquiries: (r[11] || '').trim() || '',
      brandingMeetings: (r[12] || '').trim() || '',
      instaFollowers: (r[13] || '').trim() || '',
      instaGrowth10d: (r[14] || '').trim() || '',
      testimonials: Number(r[15] || 0) || 0,
      youtubeSubs10d: Number(r[16] || 0) || 0,
      networkingMtgs10d: (r[17] || '').trim() || '',
      aiReportStatus: (r[18] || '').trim() || '',
      addlExp: parseCurrencyINR(r[19]),
      otherExp: parseCurrencyINR(r[20]),
      fixedExp: parseCurrencyINR(r[21]),
    });
  }

  // Seed showcase assessments & reports for recent Nov/Oct 2026 members
  const assessments: Assessment[] = [];
  const reports: ReportRecord[] = [];
  const showcaseConfigs: Array<{
    memberNo: string;
    fingers: Record<FingerCode, { pattern: PatternCode; rc: number }>;
    atdL: number;
    atdR: number;
    template: ReportRecord['templateType'];
    status: ReportRecord['status'];
    notes: string;
  }> = [
    {
      memberNo: 'APG/0322',
      fingers: {
        L1: { pattern: 'L', rc: 16 },
        L2: { pattern: 'W2', rc: 18 },
        L3: { pattern: 'L', rc: 15 },
        L4: { pattern: 'L1', rc: 14 },
        L5: { pattern: 'W5', rc: 17 },
        R1: { pattern: 'W1', rc: 19 },
        R2: { pattern: 'W3', rc: 20 },
        R3: { pattern: 'L', rc: 14 },
        R4: { pattern: 'L', rc: 16 },
        R5: { pattern: 'W1', rc: 15 },
      },
      atdL: 38,
      atdR: 39,
      template: 'EKASA Flower',
      status: 'Sent',
      notes:
        'Strong executive clarity (Dove/Eagle blend) paired with reflective wisdom. Ideal cadence combines structured morning contemplation, collaborative mentorship roles, and calm BrainTap neural restoration.',
    },
    {
      memberNo: 'APG/0310',
      fingers: {
        L1: { pattern: 'W1', rc: 21 },
        L2: { pattern: 'W8', rc: 18 },
        L3: { pattern: 'W2', rc: 16 },
        L4: { pattern: 'L', rc: 15 },
        L5: { pattern: 'W3', rc: 19 },
        R1: { pattern: 'X3', rc: 14 },
        R2: { pattern: 'W1', rc: 22 },
        R3: { pattern: 'L', rc: 15 },
        R4: { pattern: 'W5', rc: 17 },
        R5: { pattern: 'L', rc: 16 },
      },
      atdL: 34,
      atdR: 36,
      template: 'EKASA Flower',
      status: 'Sent',
      notes:
        'Dynamic Eagle/Peacock leadership signature with rapid perceptual grasp (ATD 35°). Balances strategic entrepreneurship with expressive communication and creative synthesis.',
    },
    {
      memberNo: 'APG/0311',
      fingers: {
        L1: { pattern: 'W3', rc: 20 },
        L2: { pattern: 'L', rc: 17 },
        L3: { pattern: 'W1', rc: 16 },
        L4: { pattern: 'W2', rc: 15 },
        L5: { pattern: 'L', rc: 18 },
        R1: { pattern: 'W1', rc: 21 },
        R2: { pattern: 'W4', rc: 19 },
        R3: { pattern: 'L', rc: 14 },
        R4: { pattern: 'R', rc: 16 },
        R5: { pattern: 'W1', rc: 17 },
      },
      atdL: 37,
      atdR: 38,
      template: 'DMIT Report',
      status: 'Sent',
      notes:
        'Clear Eagle executive profile with balanced analytical and interpersonal intelligence. Continue EKASA Dost weekly reflection milestones.',
    },
    {
      memberNo: 'APG/0318',
      fingers: {
        L1: { pattern: 'W1', rc: 19 },
        L2: { pattern: 'W2', rc: 17 },
        L3: { pattern: 'L', rc: 15 },
        L4: { pattern: 'L', rc: 14 },
        L5: { pattern: 'W1', rc: 18 },
        R1: { pattern: 'W3', rc: 20 },
        R2: { pattern: 'W1', rc: 21 },
        R3: { pattern: 'L', rc: 15 },
        R4: { pattern: 'L', rc: 16 },
        R5: { pattern: 'L', rc: 14 },
      },
      atdL: 39,
      atdR: 40,
      template: 'EKASA Flower',
      status: 'Approved',
      notes:
        'High-focus academic and leadership temperament. Encouraged to explore broad quantitative, technology, and design pathways with spaced visual revision.',
    },
  ];

  for (const cfg of showcaseConfigs) {
    const m = members.find((x) => x.memberNo === cfg.memberNo);
    if (!m) continue;
    const asm = makeShowcaseAssessment(m, cfg.fingers, cfg.atdL, cfg.atdR);
    assessments.push(asm);
    m.assessmentId = asm.id;

    const seq = cfg.memberNo.replace('APG/', '');
    const repId = `rep-${m.id}`;
    const rep: ReportRecord = {
      id: repId,
      reportNo: `EK-2026-${seq}`,
      memberId: m.id,
      memberNo: m.memberNo,
      memberName: m.name,
      templateType: cfg.template,
      status: cfg.status,
      counsellorNotes: cfg.notes,
      parentNote: 'Celebrate natural learning rhythm and maintain consistent evening screen-free reflection.',
      remedialPlan: buildDefaultRemedialPlan(asm.dmitResults),
      bannedTermWarnings: [],
      createdAt: asm.createdAt,
      updatedAt: asm.updatedAt,
      approvedAt: asm.updatedAt,
      approvedBy: 'Amit Khandelwal',
      sentAt: cfg.status === 'Sent' ? `${m.reportGivenDate || '2026-11-20'}T16:00:00.000Z` : undefined,
      sentVia: cfg.status === 'Sent' ? 'WhatsApp' : undefined,
      versions: [
        {
          version: 1,
          createdAt: asm.updatedAt,
          author: 'Amit Khandelwal',
          status: cfg.status,
          counsellorNotes: cfg.notes,
          approvedBy: 'Amit Khandelwal',
        },
      ],
    };
    reports.push(rep);
    m.reportId = rep.id;
  }

  const exceptions: ExceptionsReport = {
    duplicateIds,
    undatedMembersCount,
    missingMemberIdCount,
    refErrorCount,
    nameOnlyRows,
    highestSequenceNum,
    nextAutoId: `APG/${String(highestSequenceNum + 1).padStart(4, '0')}`,
  };

  const auditLog: AuditLogEntry[] = [
    {
      id: 'aud-seed-1',
      timestamp: '2026-11-30T06:30:00.000Z',
      actor: 'System Importer',
      role: 'Admin',
      action: 'INITIAL_IMPORT',
      targetType: 'Settings',
      targetId: 'ekasa-seed',
      summary: `Imported ${members.length} members, ${payments.length} APW Account rows, ${prospects.length} prospects, and ${weeklyOverview.length} Thursday rows from tracker.`,
    },
  ];

  return {
    members,
    assessments,
    reports,
    activities,
    payments,
    prospects,
    weeklyOverview,
    auditLog,
    exceptions,
    settings: DEFAULT_SETTINGS,
  };
}
