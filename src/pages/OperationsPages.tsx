import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  HardDrive,
  IndianRupee,
  Plus,
  Shield,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import type {
  ActivityItem,
  AuditLogEntry,
  AuthSessionUser,
  Member,
  PaymentRecord,
  ProspectRecord,
  SettingsConfig,
  UserRole,
  WeeklyOverviewRow,
} from '../types/ekasa.ts';
import { addDaysISO, formatCurrencyINR, formatDateIN, toIsoDate } from '../lib/formatters.ts';
import { apiFetch, downloadAuthenticatedBlob } from '../lib/apiClient.ts';
import { getRoleDisplayLabel, hasCapability } from '../lib/permissions.ts';
import { MapsLocationSection } from '../components/MapsLocationSection.tsx';
import { StaffAccessManager } from '../components/StaffAccessManager.tsx';

/* -------------------------------------------------------------------------- */
/* 1. TASKS & FOLLOW-UPS PAGE                                                 */
/* -------------------------------------------------------------------------- */
export const TasksPage: React.FC<{
  activities: ActivityItem[];
  members: Member[];
  onToggleDone: (activityId: string) => void;
  onScheduleCalendar: (member: Member, summary: string, dateIso: string) => void;
}> = ({ activities, members, onToggleDone, onScheduleCalendar }) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Overdue' | 'Pending' | 'Done'>('ALL');
  const todayIso = toIsoDate(new Date());

  const filtered = useMemo(() => {
    return activities
      .filter((a) => {
        const isOverdue = a.status !== 'Done' && a.dueDate && a.dueDate < todayIso;
        if (statusFilter === 'Overdue') return isOverdue;
        if (statusFilter === 'Pending') return a.status === 'Pending' && !isOverdue;
        if (statusFilter === 'Done') return a.status === 'Done';
        return true;
      })
      .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));
  }, [activities, statusFilter, todayIso]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Counselling 1–3 · BrainTap 1–3 · 7/15/21/30/60/90/120d Milestones
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Tasks &amp; Follow-up Queue
          </h1>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-[#E7DFCF] bg-white p-1">
          {(['ALL', 'Overdue', 'Pending', 'Done'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium ${
                statusFilter === s ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[#E7DFCF] rounded-xl border border-[#E7DFCF] bg-white">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-[13.5px] text-[#6E655C]">No tasks in this view.</p>
        ) : (
          filtered.map((act) => {
            const isOverdue = act.status !== 'Done' && Boolean(act.dueDate && act.dueDate < todayIso);
            const matchedMember = members.find(
              (m) => m.id === act.memberId || (act.memberNo && m.memberNo === act.memberNo)
            );
            return (
              <div key={act.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-[14px] font-medium text-[#1A1A1A]">
                    {act.memberName}{' '}
                    <span className="font-mono-num text-[12px] text-[#6B1E24]">
                      {act.memberNo || ''}
                    </span>
                  </p>
                  <p className="text-[12.5px] text-[#6E655C]">
                    <span className={isOverdue ? 'font-semibold text-[#B42318]' : 'text-[#6B1E24]'}>
                      {act.type}
                    </span>{' '}
                    · Due {formatDateIN(act.dueDate)}
                    {act.assignedTo ? ` · Owner: ${act.assignedTo}` : ''}
                    {act.remark ? ` · ${act.remark}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {matchedMember && act.status !== 'Done' && (
                    <button
                      type="button"
                      onClick={() =>
                        onScheduleCalendar(
                          matchedMember,
                          `${act.type} · ${matchedMember.name}`,
                          act.dueDate || addDaysISO(todayIso, 1)
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1.5 text-[12px] font-medium text-[#1A1A1A] hover:border-[#6B1E24]"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#6B1E24]" />
                      Calendar
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleDone(act.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-medium ${
                      act.status === 'Done'
                        ? 'bg-[#2E7D4F]/15 text-[#2E7D4F]'
                        : 'border border-[#8A7F72] bg-white text-[#1A1A1A] hover:bg-[#FAF6EF]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {act.status === 'Done' ? 'Completed' : 'Mark Done'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. PROSPECTS & SCHOOLS OUTREACH PAGE                                       */
/* -------------------------------------------------------------------------- */
export const ProspectsPage: React.FC<{
  prospects: ProspectRecord[];
  members: Member[];
  mapsApiKey?: string;
  role: UserRole;
  onProspectAdded: (p: ProspectRecord) => void;
  onProspectConverted: (member: Member, prospect: ProspectRecord) => void;
}> = ({ prospects, members, mapsApiKey, role, onProspectAdded, onProspectConverted }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [location, setLocation] = useState('Jaipur, Rajasthan');
  const [interestedIn, setInterestedIn] = useState('EKASA Flower');
  const [type, setType] = useState<ProspectRecord['type']>('Prospect');
  const [notes, setNotes] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await apiFetch('/api/prospects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mobile,
        location,
        interestedIn,
        type,
        notes,
        actor: role,
        actorRole: role,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      onProspectAdded(json.prospect);
      setShowAdd(false);
      setName('');
      setMobile('');
      setNotes('');
    }
  };

  const handleConvert = async (p: ProspectRecord) => {
    setBusyId(p.id);
    try {
      const res = await apiFetch(`/api/prospects/${p.id}/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceTaken: p.interestedIn || 'EKASA Seed',
          actor: role,
          actorRole: role,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        onProspectConverted(json.member, json.prospect);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Enquiries · Schools · Institutional Outreach
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            EKASA Prospects ({prospects.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          Add Prospect
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-3"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Prospect or School Name *"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <input
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="Mobile"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location / City"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as ProspectRecord['type'])}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px]"
          >
            <option value="Prospect">Individual Prospect</option>
            <option value="School">School Outreach</option>
            <option value="Corporate">Corporate</option>
            <option value="Referral">Referral</option>
          </select>
          <input
            value={interestedIn}
            onChange={(e) => setInterestedIn(e.target.value)}
            placeholder="Interested Service"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <div className="flex gap-2">
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes"
              className="flex-1 rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
            />
            <button type="submit" className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] text-white">
              Save
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              <tr>
                <th className="px-4 py-2.5">Sr</th>
                <th className="px-4 py-2.5">Name / School</th>
                <th className="px-4 py-2.5">Mobile</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Notes</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {prospects.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">{p.sr}</td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-[#1A1A1A]">{p.name}</p>
                    <p className="text-[12px] text-[#6E655C]">{p.location || 'Jaipur'}</p>
                  </td>
                  <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">
                    {p.mobileNormalized || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-[#1A1A1A]">{p.type || 'Prospect'}</td>
                  <td className="max-w-xs truncate px-4 py-2.5 text-[#6E655C]">{p.notes || '—'}</td>
                  <td className="px-4 py-2.5 font-medium">
                    <span className={p.status === 'Converted' ? 'text-[#2E7D4F]' : 'text-[#6B1E24]'}>
                      {p.status} {p.convertedMemberNo ? `(${p.convertedMemberNo})` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {p.status !== 'Converted' ? (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleConvert(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#6B1E24] px-2.5 py-1 text-[12px] font-medium text-[#6B1E24] hover:bg-[#F3E6E4]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Convert to Member
                      </button>
                    ) : (
                      <span className="text-[12px] text-[#6E655C]">In Registry</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <MapsLocationSection mapsApiKey={mapsApiKey} members={members} prospects={prospects} />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. PAYMENTS & APW ACCOUNT PAGE                                             */
/* -------------------------------------------------------------------------- */
export const PaymentsPage: React.FC<{
  payments: PaymentRecord[];
  role: UserRole;
  onPaymentUpdated: (payment: PaymentRecord) => void;
  onPaymentCreated: (payment: PaymentRecord) => void;
}> = ({ payments, role, onPaymentUpdated, onPaymentCreated }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [memberName, setMemberName] = useState('');
  const [memberNo, setMemberNo] = useState('');
  const [serviceTaken, setServiceTaken] = useState('EKASA Flower');
  const [amount, setAmount] = useState(15000);
  const [modeOfPayment, setModeOfPayment] = useState<PaymentRecord['modeOfPayment']>('UPI');
  const [remark, setRemark] = useState('');

  const summary = useMemo(() => {
    const total = payments.reduce((s, p) => s + p.amount, 0);
    const octTotal = payments
      .filter((p) => p.date.startsWith('2026-10'))
      .reduce((s, p) => s + p.amount, 0);
    const novTotal = payments
      .filter((p) => p.date.startsWith('2026-11'))
      .reduce((s, p) => s + p.amount, 0);
    const amitPending = payments
      .filter((p) => p.paymentStatus === 'Amit Sir to pay' && !p.amitSirPaid)
      .reduce((s, p) => s + p.amount, 0);
    const amitSettled = payments
      .filter((p) => p.amitSirPaid || p.paymentStatus === 'Received from Amit Sir')
      .reduce((s, p) => s + p.amount, 0);
    return { total, octTotal, novTotal, amitPending, amitSettled };
  }, [payments]);

  const toggleAmitSettled = async (p: PaymentRecord) => {
    const res = await apiFetch(`/api/payments/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amitSirPaid: !p.amitSirPaid,
        actor: role,
        actorRole: role,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      onPaymentUpdated(json.payment);
    }
  };

  const handleAddReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const res = await apiFetch('/api/payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberName,
        memberNo: memberNo || 'Pending ID',
        serviceTaken,
        amount,
        modeOfPayment,
        remark,
        paymentStatus: 'Paid',
        actor: role,
        actorRole: role,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      onPaymentCreated(json.payment);
      setShowAdd(false);
      setMemberName('');
      setMemberNo('');
      setRemark('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            APW Account Ledger · Settlement &amp; Collections
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Payments &amp; APW Account
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white"
        >
          <Plus className="h-4 w-4" />
          Record Receipt
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
          <p className="text-[12.5px] text-[#6E655C]">Total APW Ledger</p>
          <p className="mt-1 font-display text-[28px] font-semibold text-[#1A1A1A] tabular-nums">
            {formatCurrencyINR(summary.total)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
          <p className="text-[12.5px] text-[#6E655C]">October 2026</p>
          <p className="mt-1 font-display text-[28px] font-semibold text-[#1A1A1A] tabular-nums">
            {formatCurrencyINR(summary.octTotal)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
          <p className="text-[12.5px] text-[#6E655C]">November 2026</p>
          <p className="mt-1 font-display text-[28px] font-semibold text-[#1A1A1A] tabular-nums">
            {formatCurrencyINR(summary.novTotal)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
          <p className="text-[12.5px] text-[#6E655C]">Pending from Amit Sir</p>
          <p className="mt-1 font-display text-[28px] font-semibold text-[#6B1E24] tabular-nums">
            {formatCurrencyINR(summary.amitPending)}
          </p>
          <p className="mt-1 text-[12px] text-[#2E7D4F]">
            Settled: {formatCurrencyINR(summary.amitSettled)}
          </p>
        </div>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddReceipt}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-3"
        >
          <input
            required
            value={memberName}
            onChange={(e) => setMemberName(e.target.value)}
            placeholder="Member Name *"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <input
            value={memberNo}
            onChange={(e) => setMemberNo(e.target.value)}
            placeholder="Member ID (e.g. APG/0323)"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <input
            value={serviceTaken}
            onChange={(e) => setServiceTaken(e.target.value)}
            placeholder="Service"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            placeholder="Amount ₹"
            className="rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
          />
          <select
            value={modeOfPayment}
            onChange={(e) => setModeOfPayment(e.target.value as PaymentRecord['modeOfPayment'])}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px]"
          >
            <option value="UPI">UPI</option>
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="Cheque">Cheque</option>
            <option value="Office">Office</option>
          </select>
          <div className="flex gap-2">
            <input
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="Remark"
              className="flex-1 rounded-lg border border-[#E7DFCF] px-3 py-2 text-[13.5px]"
            />
            <button type="submit" className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] text-white">
              Add
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              <tr>
                <th className="px-4 py-2.5">Sr</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5">Mode</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Amit Sir Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">{p.sr}</td>
                  <td className="px-4 py-2.5 font-mono-num text-[#6E655C]">
                    {formatDateIN(p.date)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-medium text-[#1A1A1A]">{p.memberName}</span>{' '}
                    <span className="font-mono-num text-[12px] text-[#6B1E24]">{p.memberNo}</span>
                  </td>
                  <td className="px-4 py-2.5 text-[#1A1A1A]">{p.serviceTaken}</td>
                  <td className="px-4 py-2.5 text-[#6E655C]">{p.modeOfPayment}</td>
                  <td className="px-4 py-2.5 font-mono-num font-semibold text-[#1A1A1A]">
                    {formatCurrencyINR(p.amount)}
                  </td>
                  <td className="px-4 py-2.5 font-medium">
                    <span
                      className={
                        p.paymentStatus === 'Amit Sir to pay' && !p.amitSirPaid
                          ? 'text-[#B7791F]'
                          : 'text-[#2E7D4F]'
                      }
                    >
                      {p.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px]">
                      <input
                        type="checkbox"
                        checked={p.amitSirPaid}
                        onChange={() => toggleAmitSettled(p)}
                        className="h-4 w-4 accent-[#2E7D4F]"
                      />
                      <span>{p.amitSirPaid ? 'Received' : 'Mark settled'}</span>
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. THURSDAY WEEKLY OVERVIEW PAGE                                           */
/* -------------------------------------------------------------------------- */
export const WeeklyOverviewPage: React.FC<{
  rows: WeeklyOverviewRow[];
  role?: UserRole;
  onSaved: (rows: WeeklyOverviewRow[]) => void;
}> = ({ rows, role = 'Admin', onSaved }) => {
  const canEditWeekly = hasCapability(role, 'weekly.write');
  const [thursdayDate, setThursdayDate] = useState(toIsoDate(new Date()));
  const [clientVisits, setClientVisits] = useState('3');
  const [ekasaDone, setEkasaDone] = useState('2');
  const [amount, setAmount] = useState(30000);
  const [schoolVisits, setSchoolVisits] = useState('1');
  const [instaFollowers, setInstaFollowers] = useState('32');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/weekly-overview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: `wk-${thursdayDate}`,
        thursdayDate,
        clientVisits,
        ekasaDone,
        amount,
        dostDone: '0',
        schoolVisits,
        corporateVisits: '0',
        workshopIn: '0',
        workshopOut: '0',
        brainTechDemos: '2',
        indivEnquiries: '4',
        groupEnquiries: '1',
        brandingMeetings: '1',
        instaFollowers,
        instaGrowth10d: '+12',
        testimonials: 1,
        youtubeSubs10d: 0,
        networkingMtgs10d: '1',
        aiReportStatus: 'Active',
        addlExp: 0,
        otherExp: 0,
        fixedExp: 0,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      onSaved(json.weeklyOverview);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E7DFCF] pb-4">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
          Thursday Management Check-in
        </p>
        <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
          Weekly Thursday Overview
        </h1>
      </div>

      {canEditWeekly && (
      <form
        onSubmit={handleSave}
        className="grid grid-cols-2 gap-3 rounded-xl border border-[#E7DFCF] bg-white p-4 sm:grid-cols-6"
      >
        <div>
          <label className="mb-1 block text-[11.5px] text-[#6E655C]">Thursday Date</label>
          <input
            type="date"
            value={thursdayDate}
            onChange={(e) => setThursdayDate(e.target.value)}
            className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] text-[#6E655C]">Client Visits</label>
          <input
            value={clientVisits}
            onChange={(e) => setClientVisits(e.target.value)}
            className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] text-[#6E655C]">EKASA Done</label>
          <input
            value={ekasaDone}
            onChange={(e) => setEkasaDone(e.target.value)}
            className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] text-[#6E655C]">Revenue (₹)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11.5px] text-[#6E655C]">School Visits</label>
          <input
            value={schoolVisits}
            onChange={(e) => setSchoolVisits(e.target.value)}
            className="w-full rounded-lg border border-[#E7DFCF] px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full rounded-lg bg-[#6B1E24] py-2 text-[13px] font-medium text-white"
          >
            Log Thursday
          </button>
        </div>
      </form>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              <tr>
                <th className="px-4 py-2.5">Thursday</th>
                <th className="px-4 py-2.5">Client Visits</th>
                <th className="px-4 py-2.5">EKASA Done</th>
                <th className="px-4 py-2.5">Revenue</th>
                <th className="px-4 py-2.5">Schools</th>
                <th className="px-4 py-2.5">Insta Followers</th>
                <th className="px-4 py-2.5">AI Reports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono-num font-semibold text-[#6B1E24]">
                    {formatDateIN(r.thursdayDate)}
                  </td>
                  <td className="px-4 py-2.5">{r.clientVisits}</td>
                  <td className="px-4 py-2.5">{r.ekasaDone}</td>
                  <td className="px-4 py-2.5 font-mono-num font-semibold">
                    {formatCurrencyINR(r.amount)}
                  </td>
                  <td className="px-4 py-2.5">{r.schoolVisits}</td>
                  <td className="px-4 py-2.5">{r.instaFollowers}</td>
                  <td className="px-4 py-2.5 text-[#6E655C]">{r.aiReportStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. SETTINGS, RBAC MATRIX, DRIVE BACKUP & AUDIT LOG PAGE                    */
/* -------------------------------------------------------------------------- */
export const SettingsPage: React.FC<{
  settings: SettingsConfig;
  auditLog: AuditLogEntry[];
  currentUser: AuthSessionUser;
  onSettingsUpdated: (s: SettingsConfig) => void;
  onTriggerDriveBackup: () => void;
}> = ({ settings, auditLog, currentUser, onSettingsUpdated, onTriggerDriveBackup }) => {
  const [tatTarget, setTatTarget] = useState(settings.tatTargetDays);
  const [tatPromise, setTatPromise] = useState(settings.tatPromiseDays);
  const [cqAqMode, setCqAqMode] = useState(settings.cqAqMode);
  const [savedMsg, setSavedMsg] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [pdfUploading, setPdfUploading] = useState(false);

  const handleSave = async () => {
    const res = await apiFetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tatTargetDays: tatTarget,
        tatPromiseDays: tatPromise,
        cqAqMode,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      onSettingsUpdated(json.settings);
      setSavedMsg('Platform settings saved.');
    }
  };

  const handleSamplePdfUpload = async (file: File) => {
    setPdfError('');
    setSavedMsg('');
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setPdfError('Please select a valid PDF file (.pdf).');
      return;
    }
    setPdfUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read PDF file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiFetch('/api/settings/sample-ekasa-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          dataBase64: dataUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPdfError(json.error || 'Could not store Sample EKASA report PDF.');
        return;
      }
      onSettingsUpdated(json.settings);
      setSavedMsg(`Stored Sample EKASA report "${json.settings.sampleEkasaReportName}".`);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Network error uploading PDF.');
    } finally {
      setPdfUploading(false);
    }
  };

  const handleClearSamplePdf = async () => {
    setPdfError('');
    setSavedMsg('');
    const res = await apiFetch('/api/settings/sample-ekasa-report', { method: 'DELETE' });
    if (res.ok) {
      const json = await res.json();
      onSettingsUpdated(json.settings);
      setSavedMsg('Cleared uploaded custom Sample EKASA report PDF.');
    }
  };

  const roleMatrix: Array<{ role: UserRole; intake: string; dmit: string; reports: string; finance: string }> = [
    { role: 'Super Admin', intake: 'Full + Staff + Erase', dmit: 'Full + Lock', reports: 'Approve + Send + Settings', finance: 'Full + Audit' },
    { role: 'Admin', intake: 'Full + Staff', dmit: 'Full + Lock', reports: 'Approve + Send', finance: 'Full + Audit' },
    { role: 'Accounts', intake: 'Billing Read', dmit: 'None', reports: 'None', finance: 'Full Settlement' },
    { role: 'Counsellor', intake: 'Full + Notes', dmit: 'Review + Assist', reports: 'EKASA + Approve + Send', finance: 'None' },
    { role: 'Operator', intake: 'Create + Profile', dmit: 'Capture + RC + Lock', reports: 'Draft Blocked', finance: 'None' },
    { role: 'Franchisee', intake: 'Own Clients Only', dmit: 'Capture + Submit', reports: 'HQ-Shared Reports', finance: 'Own Centre View' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Governance · Formula Modes · Google Drive Backup
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            Settings &amp; Audit Log
          </h1>
        </div>

        <button
          type="button"
          onClick={onTriggerDriveBackup}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
        >
          <HardDrive className="h-4 w-4" />
          Back Up Snapshot to Google Drive (&ldquo;Claude Files&rdquo;)
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-4 py-2 text-[13px] text-[#2E7D4F]">
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-[#E7DFCF] bg-white p-5">
          <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
            TAT &amp; SoftInput Formula Configuration
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium">Internal TAT Target (days)</label>
              <input
                type="number"
                value={tatTarget}
                onChange={(e) => setTatTarget(Number(e.target.value) || 3)}
                className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 font-mono-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium">Client Promise SLA (days)</label>
              <input
                type="number"
                value={tatPromise}
                onChange={(e) => setTatPromise(Number(e.target.value) || 5)}
                className="w-full rounded-lg border border-[#E7DFCF] px-3 py-2 font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12.5px] font-medium">
              CQ / AQ Quotient Formula Mode (SoftInput.xlsx parity)
            </label>
            <select
              value={cqAqMode}
              onChange={(e) => setCqAqMode(e.target.value as SettingsConfig['cqAqMode'])}
              className="w-full rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13.5px]"
            >
              <option value="calculation">Calculation Tab (CQ = L2+L5, AQ = L3+R3)</option>
              <option value="values_tab">Values Tab (CQ = L2+L5, AQ = L3+R5)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white"
          >
            Save Settings
          </button>

          {settings.lastDriveBackupAt && (
            <p className="text-[12px] text-[#6E655C]">
              Last Drive backup: {formatDateIN(settings.lastDriveBackupAt.slice(0, 10))}
            </p>
          )}
        </div>

        {/* Role Permissions Matrix */}
        <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <Shield className="h-4.5 w-4.5 text-[#6B1E24]" />
            <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
              Role Permissions Matrix (6 Roles)
            </h3>
          </div>
          <table className="w-full text-left text-[12.5px]">
            <thead className="border-b border-[#E7DFCF] text-[#6E655C]">
              <tr>
                <th className="py-2">Role</th>
                <th className="py-2">Intake</th>
                <th className="py-2">DMIT</th>
                <th className="py-2">Reports</th>
                <th className="py-2">Finance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {roleMatrix.map((rm) => (
                <tr key={rm.role}>
                  <td className="py-2 font-semibold text-[#6B1E24]">{getRoleDisplayLabel(rm.role)}</td>
                  <td className="py-2">{rm.intake}</td>
                  <td className="py-2">{rm.dmit}</td>
                  <td className="py-2">{rm.reports}</td>
                  <td className="py-2">{rm.finance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Accounts & Multi-Portal Credentials Manager */}
      <StaffAccessManager currentUser={currentUser} />

      {/* Sample EKASA Report (PDF) Template Upload */}
      <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
              EKASA AI Report Reference Template
            </p>
            <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
              Sample EKASA report (PDF)
            </h3>
            <p className="mt-0.5 text-[13px] text-[#6E655C]">
              Upload the reference Sample EKASA report PDF. When generating a client&apos;s EKASA report from finished DMIT results, Gemini follows this PDF&apos;s structure, section headings, tone, and visual style.
            </p>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]">
            <Upload className="h-4 w-4" />
            <span>{pdfUploading ? 'Uploading PDF…' : settings.sampleEkasaReportName ? 'Replace Sample PDF' : 'Upload Sample EKASA Report (PDF)'}</span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              disabled={pdfUploading}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleSamplePdfUpload(file);
                  e.target.value = '';
                }
              }}
            />
          </label>
        </div>

        {pdfError && (
          <div className="rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2 text-[13px] text-[#B42318]">
            {pdfError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E7DFCF] bg-white text-[#6B1E24]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              {settings.sampleEkasaReportName ? (
                <>
                  <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
                    {settings.sampleEkasaReportName}
                  </p>
                  <p className="font-mono-num text-[12px] text-[#6E655C]">
                    Stored custom template ·{' '}
                    {settings.sampleEkasaReportSize
                      ? `${Math.round(settings.sampleEkasaReportSize / 1024).toLocaleString('en-IN')} KB`
                      : 'PDF'}{' '}
                    {settings.sampleEkasaReportUploadedAt
                      ? `· Uploaded ${formatDateIN(settings.sampleEkasaReportUploadedAt.slice(0, 10))}`
                      : ''}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
                    Default Workspace Sample EKASA Report Ready
                  </p>
                  <p className="text-[12px] text-[#6E655C]">
                    No custom PDF uploaded yet — currently referencing the bundled EKASA sample report PDF. Upload a PDF above anytime to store your own copy.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                setPdfError('');
                try {
                  await downloadAuthenticatedBlob(
                    '/api/settings/sample-ekasa-report',
                    settings.sampleEkasaReportName || 'ekasa_sample_report.pdf'
                  );
                } catch (err) {
                  setPdfError(err instanceof Error ? err.message : 'Could not download sample PDF.');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F6F0E4]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#6B1E24]" />
              Download Stored PDF
            </button>
            {settings.sampleEkasaReportName && (
              <button
                type="button"
                onClick={handleClearSamplePdf}
                className="inline-flex items-center gap-1 rounded-lg border border-[#B42318]/40 bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#B42318] hover:bg-[#FEF2F2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Custom PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Audit Log */}
      <div className="rounded-xl border border-[#E7DFCF] bg-white p-5">
        <h3 className="mb-3 font-display text-[17px] font-semibold text-[#1A1A1A]">
          Immutable Audit Log ({auditLog.length})
        </h3>
        <div className="max-h-72 divide-y divide-[#E7DFCF] overflow-y-auto text-[12.5px]">
          {auditLog.slice(0, 50).map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <span className="font-semibold text-[#6B1E24]">{entry.action}</span> ·{' '}
                <span>{entry.summary}</span>
              </div>
              <span className="font-mono-num text-[#6E655C]">
                {entry.actor} ({entry.role}) · {formatDateIN(entry.timestamp.slice(0, 10))}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
