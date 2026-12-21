import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FlaskConical,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { computeDMIT } from '../lib/dmitEngineBridge.ts';
import { apiFetch } from '../lib/apiClient.ts';
import type {
  Assessment,
  DmitEngineInputPayload,
  DmitEngineOutputPayload,
  FingerCode,
  FingerInput,
  Member,
  PatternCode,
  ReportRecord,
  UserRole,
} from '../types/ekasa.ts';

interface NewDmitAssessmentFormProps {
  members: Member[];
  assessments: Assessment[];
  selectedMemberId?: string;
  actorRole: UserRole;
  onSelectMemberId: (id: string) => void;
  onAssessmentSaved: (
    assessment: Assessment,
    updatedMember: Member,
    updatedReport?: ReportRecord
  ) => void;
  onOpenAnalysis?: () => void;
  onOpenReport?: (memberId: string) => void;
}

const FINGER_ROWS: Array<{ code: FingerCode; name: string; lobe: string }> = [
  { code: 'L1', name: 'L1 Thumb', lobe: 'Prefrontal · Interpersonal' },
  { code: 'L2', name: 'L2 Index', lobe: 'Frontal · Visual / Imagination' },
  { code: 'L3', name: 'L3 Middle', lobe: 'Parietal · Kinesthetic (Gross)' },
  { code: 'L4', name: 'L4 Ring', lobe: 'Temporal · Musical' },
  { code: 'L5', name: 'L5 Little', lobe: 'Occipital · Visual' },
  { code: 'R1', name: 'R1 Thumb', lobe: 'Prefrontal · Intrapersonal' },
  { code: 'R2', name: 'R2 Index', lobe: 'Frontal · Logical' },
  { code: 'R3', name: 'R3 Middle', lobe: 'Parietal · Kinesthetic (Fine)' },
  { code: 'R4', name: 'R4 Ring', lobe: 'Temporal · Linguistic' },
  { code: 'R5', name: 'R5 Little', lobe: 'Occipital · Naturalist' },
];

export const DMIT_PATTERN_OPTIONS: Array<{ code: PatternCode; label: string }> = [
  { code: 'W1', label: 'W1 Target Centric' },
  { code: 'W2', label: 'W2 Spiral' },
  { code: 'W3', label: 'W3 Elongated Target Centric' },
  { code: 'W4', label: 'W4 Elongated Spiral' },
  { code: 'W5', label: 'W5 Double Loop' },
  { code: 'W6', label: 'W6 Imploding' },
  { code: 'W7', label: 'W7 Composite' },
  { code: 'W8', label: "W8 Target Centric Ulnar Peacock's Eye" },
  { code: 'W9', label: "W9 Spiral Ulnar Peacock's Eye" },
  { code: 'W10', label: "W10 Target Centric Radial Peacock's Eye" },
  { code: 'W11', label: "W11 Spiral Radial Peacock's Eye" },
  { code: 'W', label: 'W Accidental Whorl' },
  { code: 'L', label: 'L Ulnar Loop' },
  { code: 'R', label: 'R Radial Loop' },
  { code: 'L1', label: 'L1 Ulnar Falling Loop' },
  { code: 'R1', label: 'R1 Radial Falling Loop' },
  { code: 'X1', label: 'X1 Plain Arch' },
  { code: 'X2', label: 'X2 Tented Arch' },
  { code: 'X3', label: 'X3 Tented Arch with Ulnar Loop' },
  { code: 'X4', label: 'X4 Tented Arch with Radial Loop' },
];

const ARCH_CODES = new Set<string>(['X1', 'X2', 'X3', 'X4']);

interface FingerFormRow {
  pattern: PatternCode | '';
  rc: string;
}

type FingerFormMap = Record<FingerCode, FingerFormRow>;

interface ProfileFormState {
  name: string;
  gender: 'Male' | 'Female' | '';
  dob: string;
  reportDate: string;
  fatherName: string;
  motherName: string;
  mobile: string;
  email: string;
  address: string;
  counsellor: string;
  centre: string;
  atdLeft: string;
  atdRight: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyFingers(): FingerFormMap {
  return {
    L1: { pattern: 'L', rc: '' },
    L2: { pattern: 'L', rc: '' },
    L3: { pattern: 'L', rc: '' },
    L4: { pattern: 'L', rc: '' },
    L5: { pattern: 'L', rc: '' },
    R1: { pattern: 'L', rc: '' },
    R2: { pattern: 'L', rc: '' },
    R3: { pattern: 'L', rc: '' },
    R4: { pattern: 'L', rc: '' },
    R5: { pattern: 'L', rc: '' },
  };
}

function emptyProfile(): ProfileFormState {
  return {
    name: '',
    gender: '',
    dob: '',
    reportDate: todayIso(),
    fatherName: '',
    motherName: '',
    mobile: '',
    email: '',
    address: '',
    counsellor: 'HIMANSHI',
    centre: 'Arch Point Wellness',
    atdLeft: '35',
    atdRight: '35',
  };
}

function fingersFromSaved(
  dmitInput?: DmitEngineInputPayload,
  assessmentFingers?: Record<FingerCode, FingerInput>
): FingerFormMap {
  const map = emptyFingers();
  FINGER_ROWS.forEach(({ code }) => {
    if (dmitInput?.fingers?.[code]) {
      map[code] = {
        pattern: dmitInput.fingers[code].pattern,
        rc: String(dmitInput.fingers[code].rc),
      };
    } else if (assessmentFingers?.[code]) {
      map[code] = {
        pattern: assessmentFingers[code].pattern,
        rc: String(assessmentFingers[code].rc ?? ''),
      };
    }
  });
  return map;
}

function fmtPct(val: string | number | undefined): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return '—';
  return `${(num * 100).toFixed(2)}%`;
}

function fmtNum(val: string | number | undefined, decimals = 0): string {
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val ?? '—');
  return decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
}

function fmtText(val: string | number | undefined): string {
  return String(val ?? '').trim() || '—';
}

export const NewDmitAssessmentForm: React.FC<NewDmitAssessmentFormProps> = ({
  members,
  assessments,
  selectedMemberId,
  actorRole,
  onSelectMemberId,
  onAssessmentSaved,
  onOpenAnalysis,
  onOpenReport,
}) => {
  const activeMembers = useMemo(
    () => members.filter((m) => !m.dpdpDeleted),
    [members]
  );

  const [pickedMemberId, setPickedMemberId] = useState<string>(selectedMemberId || '');
  const [profile, setProfile] = useState<ProfileFormState>(emptyProfile);
  const [fingers, setFingers] = useState<FingerFormMap>(emptyFingers);
  const [result, setResult] = useState<DmitEngineOutputPayload | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);
  const [rowSearch, setRowSearch] = useState('');

  const loadMemberIntoForm = (id: string, syncParent = true) => {
    setPickedMemberId(id);
    if (syncParent) {
      onSelectMemberId(id);
    }
    setShowErrors(false);
    setApiError(null);
    setSaveBanner(null);

    if (!id) {
      setProfile(emptyProfile());
      setFingers(emptyFingers());
      setResult(null);
      return;
    }

    const member = activeMembers.find((m) => m.id === id);
    if (!member) return;
    const assessment = assessments.find((a) => a.memberId === member.id);
    const savedInput = assessment?.dmitInput || member.dmitInput;
    const savedReport = assessment?.dmitReport || member.dmitReport || null;

    setProfile({
      name: savedInput?.name || member.name || '',
      gender:
        savedInput?.gender ||
        (member.gender === 'Male' || member.gender === 'Female' ? member.gender : ''),
      dob: savedInput?.dob || member.dob || '',
      reportDate: savedInput?.reportDate || member.reportDate || todayIso(),
      fatherName: savedInput?.fatherName || member.fatherName || '',
      motherName: savedInput?.motherName || member.motherName || '',
      mobile: savedInput?.mobile || member.mobile || '',
      email: savedInput?.email || member.email || '',
      address: savedInput?.address || member.address || member.pob || '',
      counsellor: savedInput?.counsellor || member.counsellor || 'HIMANSHI',
      centre: savedInput?.centre || member.centre || 'Arch Point Wellness',
      atdLeft:
        savedInput?.atdLeft !== undefined
          ? String(savedInput.atdLeft)
          : assessment?.atd?.leftDeg !== undefined
          ? String(assessment.atd.leftDeg)
          : '35',
      atdRight:
        savedInput?.atdRight !== undefined
          ? String(savedInput.atdRight)
          : assessment?.atd?.rightDeg !== undefined
          ? String(assessment.atd.rightDeg)
          : '35',
    });

    setFingers(fingersFromSaved(savedInput, assessment?.fingers));
    setResult(savedReport);
  };

  useEffect(() => {
    if (selectedMemberId && selectedMemberId !== pickedMemberId) {
      loadMemberIntoForm(selectedMemberId, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMemberId]);

  const handleLoadTestClient = () => {
    setPickedMemberId('');
    onSelectMemberId('');
    setShowErrors(false);
    setApiError(null);
    setSaveBanner('Loaded test client (Khushi). Click Calculate to verify report values.');
    setResult(null);
    setProfile({
      name: 'Khushi',
      gender: 'Male',
      dob: '',
      reportDate: todayIso(),
      fatherName: '',
      motherName: '',
      mobile: '',
      email: '',
      address: '',
      counsellor: 'HIMANSHI',
      centre: 'Arch Point Wellness',
      atdLeft: '35',
      atdRight: '35',
    });
    setFingers({
      L1: { pattern: 'L', rc: '15' },
      L2: { pattern: 'R', rc: '16' },
      L3: { pattern: 'L', rc: '15' },
      L4: { pattern: 'L', rc: '20' },
      L5: { pattern: 'L', rc: '13' },
      R1: { pattern: 'L', rc: '20' },
      R2: { pattern: 'L', rc: '18' },
      R3: { pattern: 'L', rc: '17' },
      R4: { pattern: 'W8', rc: '16' },
      R5: { pattern: 'L', rc: '12' },
    });
  };

  const handleReset = () => {
    setPickedMemberId('');
    onSelectMemberId('');
    setShowErrors(false);
    setApiError(null);
    setSaveBanner(null);
    setResult(null);
    setProfile(emptyProfile());
    setFingers(emptyFingers());
  };

  const validation = useMemo(() => {
    const blocking: string[] = [];
    const warnings: string[] = [];
    const fingerErrors: Partial<Record<FingerCode, string>> = {};
    const fingerWarnings: Partial<Record<FingerCode, string>> = {};

    if (!profile.name.trim()) {
      blocking.push('Client Name is required.');
    }
    if (profile.gender !== 'Male' && profile.gender !== 'Female') {
      blocking.push('Gender (Male or Female) is required.');
    }

    const atdL = Number(profile.atdLeft);
    const atdR = Number(profile.atdRight);
    if (profile.atdLeft.trim() === '' || !Number.isFinite(atdL) || atdL < 0 || atdL > 180) {
      blocking.push('ATD Left must be a valid angle (0–180).');
    }
    if (profile.atdRight.trim() === '' || !Number.isFinite(atdR) || atdR < 0 || atdR > 180) {
      blocking.push('ATD Right must be a valid angle (0–180).');
    }

    FINGER_ROWS.forEach(({ code, name }) => {
      const row = fingers[code];
      if (!row.pattern) {
        const msg = `${name}: pattern is required.`;
        fingerErrors[code] = 'Pattern required';
        blocking.push(msg);
        return;
      }

      const rawRc = row.rc.trim();
      if (rawRc === '') {
        const msg = `${name}: ridge count (0–40) is required.`;
        fingerErrors[code] = 'RC required';
        blocking.push(msg);
        return;
      }

      const rcNum = Number(rawRc);
      if (!Number.isFinite(rcNum) || !Number.isInteger(rcNum) || rcNum < 0 || rcNum > 40) {
        const msg = `${name}: ridge count must be an integer between 0 and 40.`;
        fingerErrors[code] = 'RC must be 0–40';
        blocking.push(msg);
        return;
      }

      const isArch = ARCH_CODES.has(row.pattern);
      if (isArch && rcNum > 0) {
        const w = `${name} (${row.pattern}) is an arch pattern with RC ${rcNum} (arches usually have RC 0).`;
        fingerWarnings[code] = 'Arch usually has RC 0';
        warnings.push(w);
      } else if (!isArch && rcNum === 0) {
        const w = `${name} (${row.pattern}) is a non-arch pattern with RC 0.`;
        fingerWarnings[code] = 'Non-arch usually has RC > 0';
        warnings.push(w);
      }
    });

    return { blocking, warnings, fingerErrors, fingerWarnings };
  }, [profile, fingers]);

  const liveTfrc = useMemo(() => {
    return FINGER_ROWS.reduce((sum, { code }) => {
      const val = Number(fingers[code].rc);
      return sum + (Number.isFinite(val) && fingers[code].rc.trim() !== '' ? val : 0);
    }, 0);
  }, [fingers]);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    setApiError(null);
    setSaveBanner(null);

    if (validation.blocking.length > 0) {
      return;
    }

    const pickedMember = activeMembers.find((m) => m.id === pickedMemberId);
    const engineFingers = {} as DmitEngineInputPayload['fingers'];
    FINGER_ROWS.forEach(({ code }) => {
      engineFingers[code] = {
        pattern: fingers[code].pattern as PatternCode,
        rc: Number(fingers[code].rc),
      };
    });

    const engineInput: DmitEngineInputPayload = {
      name: profile.name.trim(),
      gender: profile.gender as 'Male' | 'Female',
      dob: profile.dob || '',
      reportDate: profile.reportDate || todayIso(),
      clientCode: pickedMember?.memberNo || '',
      fatherName: profile.fatherName.trim(),
      motherName: profile.motherName.trim(),
      mobile: profile.mobile.trim(),
      email: profile.email.trim(),
      address: profile.address.trim(),
      counsellor: profile.counsellor.trim(),
      centre: profile.centre.trim(),
      atdLeft: Number(profile.atdLeft),
      atdRight: Number(profile.atdRight),
      fingers: engineFingers,
    };

    let computed: DmitEngineOutputPayload;
    try {
      computed = computeDMIT(engineInput);
      setResult(computed);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'DMIT calculation failed.');
      return;
    }

    // Build compatibility FingerInput record so existing views also stay populated
    const existingAssessment = pickedMember
      ? assessments.find((a) => a.memberId === pickedMember.id)
      : undefined;

    const fullFingers = {} as Record<FingerCode, FingerInput>;
    FINGER_ROWS.forEach(({ code }) => {
      const prevFinger = existingAssessment?.fingers?.[code];
      fullFingers[code] = {
        ...(prevFinger || {}),
        finger: code,
        pattern: engineFingers[code].pattern as PatternCode,
        rc: engineFingers[code].rc,
        operatorConfirmed: true,
      };
    });

    setSaving(true);
    try {
      const res = await apiFetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: pickedMember?.id || undefined,
          memberDetails: {
            name: engineInput.name,
            gender: engineInput.gender,
            dob: engineInput.dob || undefined,
            reportDate: engineInput.reportDate || undefined,
            fatherName: engineInput.fatherName || undefined,
            motherName: engineInput.motherName || undefined,
            mobile: engineInput.mobile || undefined,
            email: engineInput.email || undefined,
            address: engineInput.address || undefined,
            counsellor: engineInput.counsellor || undefined,
            centre: engineInput.centre || undefined,
          },
          fingers: fullFingers,
          atd: {
            ...(existingAssessment?.atd || {}),
            leftDeg: engineInput.atdLeft,
            rightDeg: engineInput.atdRight,
          },
          dmitInput: engineInput,
          dmitReport: computed,
          lock: true,
          actor: actorRole,
          actorRole,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setApiError(json.error || 'Calculated locally, but could not save to member record.');
        return;
      }

      onAssessmentSaved(json.assessment, json.member, json.report);
      setPickedMemberId(json.member.id);
      onSelectMemberId(json.member.id);
      setSaveBanner(
        json.createdNewMember
          ? `Calculated & created new member ${json.member.memberNo} (${json.member.name}) with 439-row DMIT Report.`
          : `Calculated & updated ${json.member.memberNo || json.member.name}'s details + 439-row DMIT Report.`
      );
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `Calculated locally, but network save failed: ${err.message}`
          : 'Calculated locally, but network save failed.'
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredEngineRows = useMemo(() => {
    if (!result) return [];
    const q = rowSearch.trim().toLowerCase();
    if (!q) return result.values;
    return result.values.filter(
      (r) =>
        String(r.row).includes(q) ||
        r.label.toLowerCase().includes(q) ||
        String(r.value).toLowerCase().includes(q)
    );
  }, [result, rowSearch]);

  const selectedTick = (rows: Array<[number, string]>, byRow: Record<number, string | number>) => {
    const hit = rows.find(([r]) => String(byRow[r] || '').includes('√'));
    return hit ? hit[1] : '—';
  };

  const starItemsFromRange = (
    values: DmitEngineOutputPayload['values'],
    startRow: number,
    endRow: number
  ) => {
    return values
      .filter((v) => v.row >= startRow && v.row <= endRow && v.label && v.label !== '0')
      .map((v) => ({
        row: v.row,
        label: v.label,
        stars: String(v.value || ''),
        count: String(v.value || '').length,
      }))
      .sort((a, b) => b.count - a.count);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCalculate} noValidate className="space-y-5">
        {/* Top Action & Member Picker Bar */}
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
            <div>
              <h2 className="font-display text-[20px] font-semibold text-[#1A1A1A]">
                New DMIT Assessment
              </h2>
              <p className="text-[12.5px] text-[#6E655C]">
                Pick an existing member or enter new client details, ATD angles, and 10 finger patterns &amp; ridge counts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleLoadTestClient}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9A227] bg-[#FAF6EF] px-3.5 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F3EBD8] whitespace-nowrap"
              >
                <FlaskConical className="h-4 w-4 text-[#8A6D12]" />
                Load test client
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3.5 py-2 text-[13px] font-medium text-[#6E655C] hover:border-[#8A7F72] hover:text-[#1A1A1A] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-6">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-[12px] font-medium text-[#6E655C]">
                  Pick Member (optional — leave on New Client to create)
                </label>
                {pickedMemberId ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[11.5px] font-semibold text-[#6B1E24] hover:underline"
                  >
                    Switch to New Client
                  </button>
                ) : (
                  <span className="text-[11.5px] font-semibold text-[#2E7D4F]">
                    Mode: New Client Record
                  </span>
                )}
              </div>
              <select
                value={pickedMemberId}
                onChange={(e) => loadMemberIntoForm(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              >
                <option value="">— New / Custom Client —</option>
                {activeMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberNo ? `${m.memberNo} — ` : ''}
                    {m.name}
                    {m.mobile ? ` (${m.mobile})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                ATD Left (deg) <span className="text-[#B42318]">*</span>
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={180}
                value={profile.atdLeft}
                onChange={(e) => setProfile((p) => ({ ...p, atdLeft: e.target.value }))}
                className="font-mono-num w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] tabular-nums text-[#1A1A1A]"
                placeholder="e.g. 35"
              />
            </div>

            <div className="md:col-span-3">
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                ATD Right (deg) <span className="text-[#B42318]">*</span>
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={180}
                value={profile.atdRight}
                onChange={(e) => setProfile((p) => ({ ...p, atdRight: e.target.value }))}
                className="font-mono-num w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] tabular-nums text-[#1A1A1A]"
                placeholder="e.g. 35"
              />
            </div>
          </div>
        </div>

        {/* Client & Counsellor Details */}
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
          <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
            Client &amp; Counsellor Details
          </h3>
          <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Client Name <span className="text-[#B42318]">*</span>
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                placeholder="Full name"
                className={`w-full rounded-lg border bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A] ${
                  showErrors && !profile.name.trim() ? 'border-[#B42318]' : 'border-[#E7DFCF]'
                }`}
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Gender <span className="text-[#B42318]">*</span>
              </label>
              <select
                value={profile.gender}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    gender: e.target.value as ProfileFormState['gender'],
                  }))
                }
                className={`w-full rounded-lg border bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A] ${
                  showErrors && profile.gender !== 'Male' && profile.gender !== 'Female'
                    ? 'border-[#B42318]'
                    : 'border-[#E7DFCF]'
                }`}
              >
                <option value="">Select Male / Female…</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Date of Birth
              </label>
              <input
                type="date"
                value={profile.dob}
                onChange={(e) => setProfile((p) => ({ ...p, dob: e.target.value }))}
                className="font-mono-num w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Report Date
              </label>
              <input
                type="date"
                value={profile.reportDate}
                onChange={(e) => setProfile((p) => ({ ...p, reportDate: e.target.value }))}
                className="font-mono-num w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Father&apos;s Name
              </label>
              <input
                type="text"
                value={profile.fatherName}
                onChange={(e) => setProfile((p) => ({ ...p, fatherName: e.target.value }))}
                placeholder="Father's name"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Mother&apos;s Name
              </label>
              <input
                type="text"
                value={profile.motherName}
                onChange={(e) => setProfile((p) => ({ ...p, motherName: e.target.value }))}
                placeholder="Mother's name"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Mobile
              </label>
              <input
                type="tel"
                value={profile.mobile}
                onChange={(e) => setProfile((p) => ({ ...p, mobile: e.target.value }))}
                placeholder="+91 98XXXXXXXX"
                className="font-mono-num w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Email
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                placeholder="client@example.com"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Address
              </label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                placeholder="Street, city"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Counsellor
              </label>
              <input
                type="text"
                value={profile.counsellor}
                onChange={(e) => setProfile((p) => ({ ...p, counsellor: e.target.value }))}
                placeholder="Counsellor name"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                Centre
              </label>
              <input
                type="text"
                value={profile.centre}
                onChange={(e) => setProfile((p) => ({ ...p, centre: e.target.value }))}
                placeholder="Centre name"
                className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
              />
            </div>
          </div>
        </div>

        {/* 10-Finger Pattern & Ridge Count Table */}
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFCF] pb-3.5">
            <div>
              <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                10-Finger Pattern &amp; Ridge Count Input
              </h3>
              <p className="text-[12.5px] text-[#6E655C]">
                All 10 fingers required · Ridge count 0–40 · Arches (X1–X4) normally have RC 0
              </p>
            </div>
            <div className="font-mono-num flex items-center gap-4 text-[13px] tabular-nums text-[#6E655C]">
              <span>
                Live TFRC: <strong className="text-[#1A1A1A]">{liveTfrc}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Avg ATD:{' '}
                <strong className="text-[#1A1A1A]">
                  {Number.isFinite(Number(profile.atdLeft)) && Number.isFinite(Number(profile.atdRight))
                    ? ((Number(profile.atdLeft) + Number(profile.atdRight)) / 2).toFixed(1)
                    : '—'}
                  °
                </strong>
              </span>
            </div>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#E7DFCF] text-[12px] font-medium uppercase tracking-wide text-[#6E655C]">
                  <th className="py-2.5 pr-4">Finger</th>
                  <th className="py-2.5 pr-4">Pattern Code &amp; Name</th>
                  <th className="w-36 py-2.5 pr-4">Ridge Count (0–40)</th>
                  <th className="py-2.5">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFCF]">
                {FINGER_ROWS.map(({ code, name, lobe }) => {
                  const row = fingers[code];
                  const rowErr = showErrors ? validation.fingerErrors[code] : undefined;
                  const rowWarn = validation.fingerWarnings[code];
                  return (
                    <tr key={code} className="hover:bg-[#FAF6EF]/60">
                      <td className="py-2.5 pr-4 align-middle">
                        <div className="font-medium text-[#1A1A1A]">{name}</div>
                        <div className="text-[11.5px] text-[#6E655C]">{lobe}</div>
                      </td>
                      <td className="py-2.5 pr-4 align-middle">
                        <select
                          aria-label={`${name} pattern`}
                          value={row.pattern}
                          onChange={(e) => {
                            const nextPat = e.target.value as PatternCode;
                            setFingers((prev) => ({
                              ...prev,
                              [code]: {
                                pattern: nextPat,
                                rc: ARCH_CODES.has(nextPat) && prev[code].rc === '' ? '0' : prev[code].rc,
                              },
                            }));
                          }}
                          className="w-full min-w-[260px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px] text-[#1A1A1A]"
                        >
                          {DMIT_PATTERN_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-4 align-middle">
                        <input
                          type="number"
                          min={0}
                          max={40}
                          step={1}
                          aria-label={`${name} ridge count`}
                          value={row.rc}
                          onChange={(e) =>
                            setFingers((prev) => ({
                              ...prev,
                              [code]: { ...prev[code], rc: e.target.value },
                            }))
                          }
                          placeholder="0–40"
                          className={`font-mono-num w-28 rounded-lg border bg-white px-3 py-2 text-[13.5px] tabular-nums text-[#1A1A1A] ${
                            rowErr ? 'border-[#B42318]' : 'border-[#E7DFCF]'
                          }`}
                        />
                      </td>
                      <td className="py-2.5 align-middle text-[12.5px]">
                        {rowErr ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#B42318]">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {rowErr}
                          </span>
                        ) : rowWarn ? (
                          <span className="inline-flex items-center gap-1.5 text-[#9A6700]">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            {rowWarn}
                          </span>
                        ) : row.rc.trim() !== '' ? (
                          <span className="inline-flex items-center gap-1.5 text-[#2E7D4F]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            Valid
                          </span>
                        ) : (
                          <span className="text-[#6E655C]">Required</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Non-blocking warnings */}
          {validation.warnings.length > 0 && (
            <div className="mt-4 rounded-lg border border-[#C9A227]/60 bg-[#FFF9E8] px-4 py-3 text-[12.5px] text-[#7A5908]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Advisory Ridge-Count Warning (does not block calculation)
              </div>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-6">
                {validation.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Blocking errors */}
          {showErrors && validation.blocking.length > 0 && (
            <div className="mt-4 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-3 text-[12.5px] text-[#B42318]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Please fix the following before calculating:
              </div>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-6">
                {validation.blocking.map((errMsg, idx) => (
                  <li key={idx}>{errMsg}</li>
                ))}
              </ul>
            </div>
          )}

          {apiError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#B42318]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{apiError}</span>
            </div>
          )}

          {saveBanner && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#2E7D4F]/35 bg-[#2E7D4F]/10 px-4 py-2.5 text-[13px] text-[#2E7D4F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{saveBanner}</span>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DFCF] pt-4">
            <span className="text-[12.5px] text-[#6E655C]">
              {pickedMemberId
                ? 'Updates this member’s details, calculates the 439-row DMIT engine, and saves the DMIT Report.'
                : 'Creates a new member record, calculates the 439-row DMIT engine, and saves the DMIT Report.'}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#4F1519] disabled:opacity-50"
            >
              <Calculator className="h-4 w-4" />
              {saving ? 'Calculating & Saving…' : 'Calculate & Save'}
            </button>
          </div>
        </div>
      </form>

      {/* Results Summary */}
      {result && (
        <div className="space-y-5 rounded-xl border border-[#E7DFCF] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7DFCF] pb-4">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-wide text-[#6E655C]">
                Computed DMIT Engine Summary (439 Report Values)
              </p>
              <h3 className="mt-0.5 font-display text-[22px] font-semibold text-[#1A1A1A]">
                {fmtText(result.byRow[4])} ·{' '}
                {`${fmtText(result.byRow[25])}/${fmtText(result.byRow[26])}`}
              </h3>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-[#6E655C]">
                <span>{profile.gender || '—'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Personality Tick:{' '}
                  <strong className="text-[#1A1A1A]">
                    {selectedTick(
                      [
                        [79, 'Eagle'],
                        [80, 'Peacock'],
                        [81, 'Dove'],
                        [82, 'Owl'],
                      ],
                      result.byRow
                    )}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num tabular-nums">
                  Counsellor: {fmtText(result.byRow[16])}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onOpenAnalysis && pickedMemberId && (
                <button
                  type="button"
                  onClick={onOpenAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                >
                  <Sparkles className="h-4 w-4 text-[#6B1E24]" />
                  Full Analysis
                </button>
              )}
              {onOpenReport && pickedMemberId && (
                <button
                  type="button"
                  onClick={() => onOpenReport(pickedMemberId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#F3E6E4] px-3.5 py-2 text-[13px] font-medium text-[#6B1E24] hover:bg-[#EBDBD8]"
                >
                  <FileText className="h-4 w-4" />
                  Open Reports Studio
                </button>
              )}
            </div>
          </div>

          {/* Key Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-4">
              <p className="text-[12px] font-medium text-[#6E655C]">Brain Dominance (L / R)</p>
              <p className="font-mono-num mt-1 text-[20px] font-semibold tabular-nums text-[#1A1A1A]">
                {fmtPct(result.byRow[22])} / {fmtPct(result.byRow[23])}
              </p>
              <div className="mt-2.5 flex h-2 overflow-hidden rounded-sm bg-[#E7DFCF]">
                <div
                  className="bg-[#6B1E24]"
                  style={{ width: `${Math.max(0, Math.min(100, Number(result.byRow[22]) * 100))}%` }}
                />
                <div
                  className="bg-[#C9A227]"
                  style={{ width: `${Math.max(0, Math.min(100, Number(result.byRow[23]) * 100))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11.5px] text-[#6E655C]">
                Left {fmtPct(result.byRow[22])} · Right {fmtPct(result.byRow[23])}
              </p>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-4">
              <p className="text-[12px] font-medium text-[#6E655C]">Personality (Primary / Sec)</p>
              <p className="font-display mt-1 text-[20px] font-semibold text-[#6B1E24]">
                {fmtText(result.byRow[25])}/{fmtText(result.byRow[26])}
              </p>
              <p className="mt-2 text-[12px] text-[#6E655C]">
                DISC Group:{' '}
                <strong className="text-[#1A1A1A]">
                  {selectedTick(
                    [
                      [79, 'Eagle'],
                      [80, 'Peacock'],
                      [81, 'Dove'],
                      [82, 'Owl'],
                    ],
                    result.byRow
                  )}
                </strong>
              </p>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-4">
              <p className="text-[12px] font-medium text-[#6E655C]">Learning Potential (TFRC)</p>
              <p className="font-mono-num mt-1 text-[22px] font-semibold tabular-nums text-[#1A1A1A]">
                {fmtNum(result.byRow[27])}
              </p>
              <p className="mt-2 text-[12px] text-[#6E655C]">
                Band:{' '}
                <strong className="text-[#1A1A1A]">
                  {selectedTick(
                    [
                      [138, 'Adequate'],
                      [139, 'Normal'],
                      [140, 'High'],
                      [141, 'Excellent'],
                    ],
                    result.byRow
                  )}
                </strong>
              </p>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-4">
              <p className="text-[12px] font-medium text-[#6E655C]">ATD Angle (L / R)</p>
              <p className="font-mono-num mt-1 text-[20px] font-semibold tabular-nums text-[#1A1A1A]">
                {fmtNum(result.byRow[29], 1)}° / {fmtNum(result.byRow[30], 1)}°
              </p>
              <p className="mt-2 text-[12px] text-[#6E655C]">
                {selectedTick(
                  [
                    [145, 'Very High Perception'],
                    [146, 'High Perception'],
                    [147, 'Quick Perception'],
                    [148, 'Slow Perception'],
                  ],
                  result.byRow
                )}{' '}
                (Avg {fmtNum(result.byRow[144], 1)}°)
              </p>
            </div>
          </div>

          {/* Quotients, VAK & Stream Selection */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Multiple Quotients
              </h4>
              <dl className="mt-3 divide-y divide-[#E7DFCF] text-[13.5px]">
                {[
                  ['Intelligence Quotient (IQ)', result.byRow[43]],
                  ['Emotional Quotient (EQ)', result.byRow[44]],
                  ['Creativity Quotient (CQ)', result.byRow[45]],
                  ['Adversity Quotient (AQ)', result.byRow[46]],
                ].map(([label, val]) => (
                  <div key={String(label)} className="flex items-center justify-between py-2">
                    <dt className="text-[#6E655C]">{label}</dt>
                    <dd className="font-mono-num font-semibold tabular-nums text-[#1A1A1A]">
                      {fmtPct(val)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Learning Style (VAK)
              </h4>
              <dl className="mt-3 divide-y divide-[#E7DFCF] text-[13.5px]">
                {[
                  ['Visual Learning', result.byRow[49]],
                  ['Auditory Learning', result.byRow[50]],
                  ['Kinesthetic Learning', result.byRow[51]],
                ].map(([label, val]) => (
                  <div key={String(label)} className="flex items-center justify-between py-2">
                    <dt className="text-[#6E655C]">{label}</dt>
                    <dd className="font-mono-num font-semibold tabular-nums text-[#6B1E24]">
                      {fmtPct(val)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Stream Selection &amp; Leadership
              </h4>
              <dl className="mt-3 divide-y divide-[#E7DFCF] text-[13.5px]">
                {[
                  ['Science Stream', result.byRow[74]],
                  ['Commerce Stream', result.byRow[76]],
                  ['Arts Stream', result.byRow[75]],
                  ['Task Oriented', result.byRow[56]],
                  ['Relationship Oriented', result.byRow[57]],
                ].map(([label, val]) => (
                  <div key={String(label)} className="flex items-center justify-between py-2">
                    <dt className="text-[#6E655C]">{label}</dt>
                    <dd className="font-mono-num font-semibold tabular-nums text-[#1A1A1A]">
                      {fmtPct(val)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* 8 Multiple Intelligences & 5 Brain Lobes */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Multiple Intelligence Profile
              </h4>
              <div className="mt-3 space-y-2.5">
                {[
                  ['Intrapersonal', result.byRow[33]],
                  ['Interpersonal', result.byRow[34]],
                  ['Logical', result.byRow[35]],
                  ['Linguistic', result.byRow[36]],
                  ['Naturalist', result.byRow[37]],
                  ['Visual', result.byRow[38]],
                  ['Kinesthetic', result.byRow[39]],
                  ['Musical', result.byRow[40]],
                ].map(([label, val]) => {
                  const pctNum = Number(val) * 100;
                  return (
                    <div key={String(label)} className="space-y-1">
                      <div className="flex justify-between text-[13px]">
                        <span className="font-medium text-[#1A1A1A]">{label}</span>
                        <span className="font-mono-num font-semibold tabular-nums text-[#6B1E24]">
                          {fmtPct(val)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-sm bg-[#FAF6EF]">
                        <div
                          className="h-full bg-[#6B1E24]"
                          style={{
                            width: `${Math.max(4, Math.min(100, (Number.isFinite(pctNum) ? pctNum : 0) * 4))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E7DFCF] p-4">
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Brain Lobes &amp; Split Finger Distribution
              </h4>
              <div className="mt-3 grid grid-cols-5 gap-2 text-center">
                {[
                  ['Prefrontal', result.byRow[109]],
                  ['Frontal', result.byRow[110]],
                  ['Parietal', result.byRow[111]],
                  ['Temporal', result.byRow[112]],
                  ['Occipital', result.byRow[113]],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-md border border-[#E7DFCF] bg-[#FAF6EF] p-2">
                    <p className="text-[11px] text-[#6E655C]">{label}</p>
                    <p className="font-mono-num mt-0.5 text-[13px] font-semibold tabular-nums text-[#1A1A1A]">
                      {fmtPct(val)}
                    </p>
                  </div>
                ))}
              </div>

              <h5 className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Split Lobes Reading (L1–R5)
              </h5>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] sm:grid-cols-5">
                {[
                  ['L1', result.byRow[116], result.byRow[117]],
                  ['L2', result.byRow[118], result.byRow[119]],
                  ['L3', result.byRow[120], result.byRow[121]],
                  ['L4', result.byRow[122], result.byRow[123]],
                  ['L5', result.byRow[124], result.byRow[125]],
                  ['R1', result.byRow[126], result.byRow[127]],
                  ['R2', result.byRow[128], result.byRow[129]],
                  ['R3', result.byRow[130], result.byRow[131]],
                  ['R4', result.byRow[132], result.byRow[133]],
                  ['R5', result.byRow[134], result.byRow[135]],
                ].map(([code, pat, pct]) => (
                  <div
                    key={String(code)}
                    className="flex items-center justify-between rounded border border-[#E7DFCF] px-2 py-1"
                  >
                    <span className="font-medium text-[#1A1A1A]">
                      {code} ({fmtText(pat)})
                    </span>
                    <span className="font-mono-num tabular-nums text-[#6B1E24]">
                      {fmtPct(pct)}
                    </span>
                  </div>
                ))}
              </div>

              <h5 className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                Top Career Domains
              </h5>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-[12.5px]">
                {starItemsFromRange(result.values, 232, 252)
                  .slice(0, 6)
                  .map((item) => (
                    <div
                      key={item.row}
                      className="flex items-center justify-between rounded border border-[#E7DFCF] px-2.5 py-1"
                    >
                      <span className="truncate text-[#1A1A1A]">{item.label}</span>
                      <span className="font-mono-num ml-2 shrink-0 text-[#8A6D12]">
                        {item.stars}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Collapsible Full 439 Engine Rows */}
          <div className="border-t border-[#E7DFCF] pt-4">
            <button
              type="button"
              onClick={() => setShowAllRows((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2 text-[13px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
            >
              {showAllRows ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              {showAllRows ? 'Hide' : 'Inspect'} All 439 Report Values
            </button>

            {showAllRows && (
              <div className="mt-4 space-y-3">
                <input
                  type="search"
                  value={rowSearch}
                  onChange={(e) => setRowSearch(e.target.value)}
                  placeholder="Filter 439 rows by row number, label, or value…"
                  className="w-full max-w-md rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px] text-[#1A1A1A]"
                />
                <div className="max-h-96 overflow-y-auto rounded-lg border border-[#E7DFCF]">
                  <table className="w-full border-collapse text-left text-[12.5px]">
                    <thead className="sticky top-0 border-b border-[#E7DFCF] bg-[#FAF6EF] text-[#6E655C]">
                      <tr>
                        <th className="w-16 px-3 py-2">Row</th>
                        <th className="px-3 py-2">Label</th>
                        <th className="px-3 py-2">Raw Value</th>
                        <th className="px-3 py-2">Formatted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7DFCF]">
                      {filteredEngineRows.map((r) => {
                        const isPct =
                          typeof r.value === 'number' &&
                          r.value > 0 &&
                          r.value <= 1 &&
                          r.row >= 22 &&
                          r.row !== 27;
                        return (
                          <tr key={r.row} className="hover:bg-[#FAF6EF]/50">
                            <td className="font-mono-num px-3 py-1.5 tabular-nums text-[#6E655C]">
                              {r.row}
                            </td>
                            <td className="px-3 py-1.5 text-[#1A1A1A]">{r.label || '—'}</td>
                            <td className="font-mono-num px-3 py-1.5 tabular-nums text-[#6E655C]">
                              {String(r.value)}
                            </td>
                            <td className="font-mono-num px-3 py-1.5 font-medium tabular-nums text-[#1A1A1A]">
                              {isPct ? fmtPct(r.value) : fmtText(r.value)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
