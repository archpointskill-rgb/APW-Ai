import React, { useMemo, useState } from 'react';
import type { Member, SettingsConfig } from '../types/ekasa.ts';
import { calculateAgeYears, mobileDigits10 } from '../lib/formatters.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { PlaceOfBirthInput } from './PlaceOfBirthInput.tsx';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface IntakeModalProps {
  open: boolean;
  onClose: () => void;
  existingMembers: Member[];
  nextAutoId: string;
  settings: SettingsConfig;
  mapsApiKey?: string;
  actorName: string;
  actorRole: string;
  onCreated: (member: Member) => void;
}

export const IntakeModal: React.FC<IntakeModalProps> = ({
  open,
  onClose,
  existingMembers,
  nextAutoId,
  settings,
  mapsApiKey,
  actorName,
  actorRole,
  onCreated,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male' | 'Other'>('Male');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  const [dob, setDob] = useState('');
  const [tob, setTob] = useState('');
  const [pob, setPob] = useState('Jaipur, Rajasthan, India');
  const [city, setCity] = useState('Jaipur');
  const [pobLat, setPobLat] = useState<number>(26.9124);
  const [pobLng, setPobLng] = useState<number>(75.7873);
  const [pobTz, setPobTz] = useState<string>('Asia/Kolkata');

  const [role, setRole] = useState('Student');
  const [vertical, setVertical] = useState<'APW' | 'APCL' | 'APG'>('APW');
  const [modeOfInquiry, setModeOfInquiry] = useState('Office');
  const [referredBy, setReferredBy] = useState('Amit Sir');
  const [modeOfCounselling, setModeOfCounselling] = useState<'Online' | 'Offline'>('Offline');

  const [serviceTaken, setServiceTaken] = useState('EKASA Flower');
  const [paymentAmount, setPaymentAmount] = useState<number>(15000);
  const [paymentDue, setPaymentDue] = useState<number>(0);
  const [modeOfPayment, setModeOfPayment] = useState<'Cash' | 'UPI' | 'Cheque' | 'Card' | 'Office'>('Cash');
  const [consentSigned, setConsentSigned] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [notes, setNotes] = useState('');
  const [forceDuplicate, setForceDuplicate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFranchisee = actorRole === 'Franchisee';
  const ageYears = useMemo(() => calculateAgeYears(dob), [dob]);
  const isMinor = ageYears !== null && ageYears < 18;

  const potentialDuplicate = useMemo(() => {
    const digits = mobileDigits10(mobile);
    if (!digits || !dob) return null;
    return (
      existingMembers.find(
        (m) => !m.dpdpDeleted && mobileDigits10(m.mobile) === digits && m.dob === dob
      ) || null
    );
  }, [existingMembers, mobile, dob]);

  if (!open) return null;

  const handleServiceChange = (srv: string) => {
    setServiceTaken(srv);
    const stdPrice = settings.pricing[srv];
    if (typeof stdPrice === 'number') {
      setPaymentAmount(stdPrice);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Member full name is required.');
      setStep(1);
      return;
    }
    if (!consentSigned) {
      setError('Explicit DPDP informed consent is required before saving.');
      return;
    }
    if (isMinor && !guardianName.trim()) {
      setError('Member is under 18. Parent or legal guardian name is required for consent.');
      return;
    }
    if (potentialDuplicate && !forceDuplicate) {
      setError(
        `Duplicate detected: ${potentialDuplicate.name} (${potentialDuplicate.memberNo}) already exists. Confirm override below if this is intentional.`
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiFetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          gender,
          mobile,
          email,
          dob,
          tob,
          pob,
          pobLat,
          pobLng,
          pobTz,
          city,
          role,
          vertical,
          modeOfInquiry,
          referredBy,
          modeOfCounselling,
          serviceTaken,
          paymentAmount,
          paymentDue,
          modeOfPayment,
          consentSigned,
          guardianName,
          notes,
          forceDuplicate,
          actor: actorName,
          actorRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not create member');
        return;
      }
      onCreated(json.member);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error creating member');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = ['About you', 'Birth details', 'Work & referral', 'Service & consent'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-xl border border-[#E7DFCF] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7DFCF] px-6 py-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B1E24]">
              {isFranchisee
                ? `Franchise Client Registration · Auto ID ${nextAutoId}`
                : `New Member Intake · Auto ID ${nextAutoId}`}
            </p>
            <h2 className="font-display text-[20px] font-semibold text-[#1A1A1A]">
              Step {step} of 4 — {stepLabels[step - 1]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#F3ECDD]"
            aria-label="Close intake modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="grid grid-cols-4 border-b border-[#E7DFCF] bg-[#FAF6EF]">
          {stepLabels.map((lbl, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => setStep(num)}
                className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-left text-[12.5px] font-medium transition ${
                  active
                    ? 'border-[#6B1E24] text-[#6B1E24]'
                    : done
                    ? 'border-[#2E7D4F] text-[#2E7D4F]'
                    : 'border-transparent text-[#6E655C]'
                }`}
              >
                <span className="font-mono-num">{num}.</span>
                <span className="truncate">{lbl}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Female' | 'Male' | 'Other')}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98290 XXXXX"
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
                {ageYears !== null && (
                  <p className="mt-1 text-[12px] text-[#6E655C]">
                    Age: {ageYears} years {isMinor ? '· Guardian consent required (<18)' : ''}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Time of Birth (for Kundli / Lagna)
                </label>
                <input
                  type="time"
                  value={tob}
                  onChange={(e) => setTob(e.target.value)}
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Place of Birth (Google Places Autocomplete)
                </label>
                <PlaceOfBirthInput
                  value={pob}
                  mapsApiKey={mapsApiKey}
                  onChangeText={(txt) => setPob(txt)}
                  onSelectPlace={(sel) => {
                    setPob(sel.pob);
                    setCity(sel.city);
                    setPobLat(sel.lat);
                    setPobLng(sel.lng);
                    setPobTz(sel.tz);
                  }}
                />
                <p className="mt-1 text-[12px] text-[#6E655C]">
                  Coordinates: {pobLat.toFixed(4)}°N, {pobLng.toFixed(4)}°E · Time Zone: {pobTz}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Current City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px] outline-none focus:border-[#6B1E24]"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Role / Class / Profession
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                >
                  <option value="Student">Student</option>
                  <option value="Professional">Professional</option>
                  <option value="Entrepreneur">Entrepreneur</option>
                  <option value="Business">Business</option>
                  <option value="Homemaker">Homemaker</option>
                  <option value="Retired">Retired</option>
                  <option value="Team">Team</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Vertical
                </label>
                <select
                  value={vertical}
                  onChange={(e) => setVertical(e.target.value as 'APW' | 'APCL' | 'APG')}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                >
                  <option value="APW">APW (Arch Point Wellness)</option>
                  <option value="APCL">APCL</option>
                  <option value="APG">APG</option>
                </select>
              </div>

              {!isFranchisee && (
                <>
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                      Mode of Inquiry
                    </label>
                    <select
                      value={modeOfInquiry}
                      onChange={(e) => setModeOfInquiry(e.target.value)}
                      className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                    >
                      <option value="Office">Office Walk-in</option>
                      <option value="Referral">Referral</option>
                      <option value="Social Media">Social Media / Meta Ad</option>
                      <option value="School Visit">School Visit</option>
                      <option value="Workshop">Workshop</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                      Referred By
                    </label>
                    <input
                      type="text"
                      value={referredBy}
                      onChange={(e) => setReferredBy(e.target.value)}
                      placeholder="Amit Sir, Poonam Ma'am, Team..."
                      className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Preferred Counselling Mode
                </label>
                <select
                  value={modeOfCounselling}
                  onChange={(e) => setModeOfCounselling(e.target.value as 'Online' | 'Offline')}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                >
                  <option value="Online">Online (Google Meet Session)</option>
                  <option value="Offline">Offline (Centre Visit)</option>
                </select>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                    Service Taken *
                  </label>
                  <select
                    value={serviceTaken}
                    onChange={(e) => handleServiceChange(e.target.value)}
                    className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                  >
                    {Object.keys(settings.pricing).map((s) => (
                      <option key={s} value={s}>
                        {isFranchisee ? s : `${s} (₹${settings.pricing[s].toLocaleString('en-IN')})`}
                      </option>
                    ))}
                  </select>
                </div>

                {!isFranchisee ? (
                  <>
                    <div>
                      <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                        Mode of Payment
                      </label>
                      <select
                        value={modeOfPayment}
                        onChange={(e) =>
                          setModeOfPayment(
                            e.target.value as 'Cash' | 'UPI' | 'Cheque' | 'Card' | 'Office'
                          )
                        }
                        className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[14px]"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Office">Office</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                        Amount Received (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(Number(e.target.value) || 0)}
                        className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px]"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                        Balance Due (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={paymentDue}
                        onChange={(e) => setPaymentDue(Number(e.target.value) || 0)}
                        className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[14px]"
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[12.5px] text-[#6E655C]">
                    After registering your client here, submit their 10-finger &amp; palm scans in Upload Scans. HQ will process DMIT &amp; EKASA reports and share them back.
                  </div>
                )}
              </div>

              {isMinor && (
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-[#6B1E24]">
                    Parent / Legal Guardian Name (Required for Age &lt; 18) *
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Full name of parent or legal guardian"
                    className="w-full rounded-lg border border-[#6B1E24]/50 bg-[#FAF6EF] px-3 py-2 text-[14px]"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[13px] font-medium text-[#1A1A1A]">
                  Intake Remarks
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional goals, parent questions, or session notes"
                  className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3 text-[13px]">
                <input
                  type="checkbox"
                  checked={consentSigned}
                  onChange={(e) => setConsentSigned(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#6B1E24]"
                />
                <span>
                  I confirm explicit informed consent under India DPDP Act 2023 to capture biometric dermatoglyphic patterns, birth coordinates, and handwriting for EKASA holistic guidance. Raw biometric prints are never shared externally.
                </span>
              </label>
            </div>
          )}

          {potentialDuplicate && (
            <div className="rounded-lg border border-[#B7791F]/40 bg-[#F6ECC9]/50 p-3 text-[13px] text-[#4F1519]">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-[#B7791F]" />
                <span>
                  Possible Duplicate: {potentialDuplicate.name} ({potentialDuplicate.memberNo}) matches mobile &amp; DOB.
                </span>
              </div>
              <label className="mt-2 flex items-center gap-2 text-[12.5px]">
                <input
                  type="checkbox"
                  checked={forceDuplicate}
                  onChange={(e) => setForceDuplicate(e.target.checked)}
                  className="accent-[#6B1E24]"
                />
                <span>Proceed anyway and issue a new Member ID ({nextAutoId})</span>
              </label>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B42318]">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E7DFCF] px-6 py-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] px-3.5 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
            >
              Continue
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? 'Creating Member…'
                : isFranchisee
                ? `Register Client (${nextAutoId})`
                : `Create Member (${nextAutoId})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
