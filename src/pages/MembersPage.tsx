import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Columns3,
  Download,
  LayoutGrid,
  Plus,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { ExceptionsReport, Member, SettingsConfig, UserRole } from '../types/ekasa.ts';
import { computeTatMetrics, formatDateIN, toIsoDate } from '../lib/formatters.ts';
import { hasCapability } from '../lib/permissions.ts';

interface MembersPageProps {
  members: Member[];
  exceptions: ExceptionsReport;
  settings: SettingsConfig;
  role: UserRole;
  initialSearch?: string;
  onSelectMember: (member: Member) => void;
  onOpenNewMember: () => void;
}

type ColumnKey =
  | 'memberNo'
  | 'name'
  | 'mobile'
  | 'city'
  | 'service'
  | 'firstSession'
  | 'reportGiven'
  | 'tat'
  | 'personality'
  | 'counselling'
  | 'payment';

const ALL_COLUMNS: Array<{ key: ColumnKey; label: string }> = [
  { key: 'memberNo', label: 'Member ID' },
  { key: 'name', label: 'Name' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'city', label: 'City' },
  { key: 'service', label: 'Service' },
  { key: 'firstSession', label: 'Session Date' },
  { key: 'reportGiven', label: 'Report Given' },
  { key: 'tat', label: 'TAT Status' },
  { key: 'personality', label: 'DISC' },
  { key: 'counselling', label: 'C / BT' },
  { key: 'payment', label: 'Payment' },
];

export const MembersPage: React.FC<MembersPageProps> = ({
  members,
  exceptions,
  settings,
  role,
  initialSearch = '',
  onSelectMember,
  onOpenNewMember,
}) => {
  const storageKey = `ekasa_members_view_${role}`;
  const [viewMode, setViewMode] = useState<'table' | 'dashboard'>(() => {
    const saved = localStorage.getItem(storageKey);
    return saved === 'dashboard' ? 'dashboard' : 'table';
  });

  useEffect(() => {
    const saved = localStorage.getItem(`ekasa_members_view_${role}`);
    setViewMode(saved === 'dashboard' ? 'dashboard' : 'table');
  }, [role]);

  const toggleViewMode = (mode: 'table' | 'dashboard') => {
    setViewMode(mode);
    localStorage.setItem(`ekasa_members_view_${role}`, mode);
  };

  const [query, setQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [tatFilter, setTatFilter] = useState('ALL');
  const [pageSize, setPageSize] = useState<10 | 20 | 50>(20);
  const [page, setPage] = useState(1);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [showExceptions, setShowExceptions] = useState(false);
  const isFranchisee = role === 'Franchisee';
  const [visibleCols, setVisibleCols] = useState<Record<ColumnKey, boolean>>({
    memberNo: true,
    name: true,
    mobile: true,
    city: true,
    service: true,
    firstSession: true,
    reportGiven: true,
    tat: true,
    personality: !isFranchisee,
    counselling: true,
    payment: hasCapability(role, 'payment.read'),
  });

  const todayIso = toIsoDate(new Date());

  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);

  const serviceOptions = useMemo(() => {
    const set = new Set<string>();
    activeMembers.forEach((m) => {
      if (m.serviceTaken) set.add(m.serviceTaken);
    });
    return Array.from(set).sort();
  }, [activeMembers]);

  const openCount = useMemo(
    () => activeMembers.filter((m) => !m.isClosed).length,
    [activeMembers]
  );
  const closedCount = useMemo(
    () => activeMembers.filter((m) => Boolean(m.isClosed)).length,
    [activeMembers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeMembers
      .filter((m) => {
        if (statusFilter === 'OPEN' && m.isClosed) return false;
        if (statusFilter === 'CLOSED' && !m.isClosed) return false;
        if (serviceFilter !== 'ALL' && (m.serviceTaken || '') !== serviceFilter) return false;
        const tat = computeTatMetrics(m, settings.tatTargetDays, settings.tatPromiseDays, todayIso);
        if (tatFilter !== 'ALL' && tat.bucket !== tatFilter) return false;
        if (q) {
          const hay = [
            m.memberNo,
            m.name,
            m.mobile,
            m.mobileNormalized,
            m.email,
            m.city,
            m.personalityType,
            m.serviceTaken,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const da = a.firstSessionDate || a.inquiryDate || '';
        const db = b.firstSessionDate || b.inquiryDate || '';
        if (da !== db) return db.localeCompare(da);
        return b.sno - a.sno;
      });
  }, [activeMembers, statusFilter, query, serviceFilter, tatFilter, settings, todayIso]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExportCsv = () => {
    const canExportPayment = hasCapability(role, 'payment.read');
    const headers = [
      'S.No',
      'Member ID',
      'Name',
      'Gender',
      'Mobile',
      'Email',
      'City',
      'Service',
      'First Session',
      'Report Given',
      'DISC',
      ...(canExportPayment ? ['Payment'] : []),
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((m) => [
      m.sno,
      m.memberNo,
      m.name,
      m.gender,
      m.mobileNormalized || m.mobile || '',
      m.email || '',
      m.city || '',
      m.serviceTaken || '',
      formatDateIN(m.firstSessionDate),
      formatDateIN(m.reportGivenDate),
      isFranchisee && !m.sharedWithFranchiseAt ? 'Pending HQ' : m.personalityType || '',
      ...(canExportPayment ? [m.paymentRaw || m.paymentAmount || ''] : []),
    ]);
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ekasa-members-export-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Member Registry · {filtered.length} matching records
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            All EKASA Members
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasCapability(role, 'audit.read') && (
            <button
              type="button"
              onClick={() => setShowExceptions(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B7791F]/50 bg-[#F6ECC9]/60 px-3 py-2 text-[12.5px] font-medium text-[#4F1519] hover:bg-[#F6ECC9]"
            >
              <AlertTriangle className="h-4 w-4 text-[#B7791F]" />
              Exceptions ({exceptions.duplicateIds.length + exceptions.missingMemberIdCount})
            </button>
          )}

          <div className="flex rounded-lg border border-[#E7DFCF] bg-white p-0.5">
            <button
              type="button"
              onClick={() => toggleViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium ${
                viewMode === 'table' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => toggleViewMode('dashboard')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium ${
                viewMode === 'dashboard' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Cards
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8A7F72] bg-white px-3 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>

          {hasCapability(role, 'member.create') && (
            <button
              type="button"
              onClick={onOpenNewMember}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519]"
            >
              <Plus className="h-4 w-4" />
              New Member
            </button>
          )}
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6E655C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search Name, APG/####, Mobile, City, DISC…"
              className="w-full rounded-lg border border-[#E7DFCF] bg-white py-2 pl-9 pr-3 text-[13.5px] outline-none focus:border-[#6B1E24]"
            />
          </div>

          <div className="flex rounded-lg border border-[#E7DFCF] bg-white p-1 text-[12.5px]">
            {(
              [
                ['ALL', `All (${activeMembers.length})`],
                ['OPEN', `Active (${openCount})`],
                ['CLOSED', `Closed (${closedCount})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setStatusFilter(k);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 font-medium whitespace-nowrap tabular-nums transition ${
                  statusFilter === k
                    ? 'bg-[#6B1E24] text-white'
                    : 'text-[#6E655C] hover:text-[#1A1A1A]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px] outline-none"
          >
            <option value="ALL">All Services</option>
            {serviceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={tatFilter}
            onChange={(e) => {
              setTatFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px] outline-none"
          >
            <option value="ALL">All TAT States</option>
            <option value="CLOSED">Closed · No Action</option>
            <option value="BEFORE">Before Time (≤{settings.tatTargetDays}d)</option>
            <option value="ON_TIME">On Time (≤{settings.tatPromiseDays}d)</option>
            <option value="DELAYED">Delayed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="OVERDUE">Overdue</option>
            <option value="PENDING">Legacy / Session Service</option>
          </select>
        </div>

        <div className="relative flex items-center gap-2">
          {viewMode === 'table' && (
            <button
              type="button"
              onClick={() => setShowColumnMenu((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#FAF6EF]"
            >
              <Columns3 className="h-4 w-4" />
              Columns
            </button>
          )}
          {showColumnMenu && (
            <div className="absolute right-0 top-11 z-20 w-52 rounded-xl border border-[#E7DFCF] bg-white p-3 shadow-xl">
              <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-[#6E655C]">
                Visible Columns
              </p>
              <div className="space-y-1.5">
                {ALL_COLUMNS.map((col) => (
                  <label key={col.key} className="flex items-center gap-2 text-[13px]">
                    <input
                      type="checkbox"
                      checked={visibleCols[col.key]}
                      onChange={(e) =>
                        setVisibleCols((prev) => ({ ...prev, [col.key]: e.target.checked }))
                      }
                      className="accent-[#6B1E24]"
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 text-[12.5px]">
            {([10, 20, 50] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`rounded px-2.5 py-1.5 font-mono-num ${
                  pageSize === sz ? 'bg-[#6B1E24] text-white' : 'border border-[#E7DFCF] bg-white'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content View: Table or Dashboard Cards */}
      {viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-[#E7DFCF] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
                <tr>
                  {visibleCols.memberNo && <th className="px-3.5 py-2.5">Member ID</th>}
                  {visibleCols.name && <th className="px-3.5 py-2.5">Name</th>}
                  {visibleCols.mobile && <th className="px-3.5 py-2.5">Mobile</th>}
                  {visibleCols.city && <th className="px-3.5 py-2.5">City</th>}
                  {visibleCols.service && <th className="px-3.5 py-2.5">Service</th>}
                  {visibleCols.firstSession && <th className="px-3.5 py-2.5">Session Date</th>}
                  {visibleCols.reportGiven && <th className="px-3.5 py-2.5">Report Given</th>}
                  {visibleCols.tat && <th className="px-3.5 py-2.5">TAT</th>}
                  {visibleCols.personality && <th className="px-3.5 py-2.5">DISC</th>}
                  {visibleCols.counselling && <th className="px-3.5 py-2.5">C / BT</th>}
                  {visibleCols.payment && <th className="px-3.5 py-2.5">Payment</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7DFCF]">
                {pageRows.map((m) => {
                  const tat = computeTatMetrics(m, settings.tatTargetDays, settings.tatPromiseDays, todayIso);
                  return (
                    <tr
                      key={m.id}
                      onClick={() => onSelectMember(m)}
                      className="cursor-pointer transition hover:bg-[#FAF6EF]"
                    >
                      {visibleCols.memberNo && (
                        <td className="px-3.5 py-2.5 font-mono-num font-semibold text-[#6B1E24]">
                          {m.memberNo || <span className="text-[#B7791F]">Missing ID</span>}
                        </td>
                      )}
                      {visibleCols.name && (
                        <td className="px-3.5 py-2.5">
                          <p className="font-medium text-[#1A1A1A]">{m.name}</p>
                          {m.franchiseCentre && (
                            <p className="text-[11px] font-medium text-[#6B1E24]">
                              Franchise: {m.franchiseCentre}
                              {m.sharedWithFranchiseAt ? ' · Shared' : ''}
                            </p>
                          )}
                        </td>
                      )}
                      {visibleCols.mobile && (
                        <td className="px-3.5 py-2.5 font-mono-num text-[#6E655C]">
                          {m.mobileNormalized || '—'}
                        </td>
                      )}
                      {visibleCols.city && <td className="px-3.5 py-2.5 text-[#6E655C]">{m.city || '—'}</td>}
                      {visibleCols.service && (
                        <td className="px-3.5 py-2.5 text-[#1A1A1A]">{m.serviceTaken || '—'}</td>
                      )}
                      {visibleCols.firstSession && (
                        <td className="px-3.5 py-2.5 font-mono-num text-[#6E655C]">
                          {formatDateIN(m.firstSessionDate)}
                        </td>
                      )}
                      {visibleCols.reportGiven && (
                        <td className="px-3.5 py-2.5 font-mono-num text-[#6E655C]">
                          {formatDateIN(m.reportGivenDate)}
                        </td>
                      )}
                      {visibleCols.tat && (
                        <td className="px-3.5 py-2.5 font-medium">
                          <span
                            className={
                              tat.bucket === 'CLOSED'
                                ? 'text-[#6E655C]'
                                : tat.bucket === 'OVERDUE' || tat.bucket === 'DELAYED'
                                ? 'text-[#B42318]'
                                : tat.bucket === 'BEFORE' || tat.bucket === 'ON_TIME'
                                ? 'text-[#2E7D4F]'
                                : 'text-[#6B1E24]'
                            }
                          >
                            {tat.label}
                          </span>
                        </td>
                      )}
                      {visibleCols.personality && (
                        <td className="px-3.5 py-2.5 text-[#1A1A1A]">
                          {isFranchisee && !m.sharedWithFranchiseAt ? 'Pending HQ' : m.personalityType || '—'}
                        </td>
                      )}
                      {visibleCols.counselling && (
                        <td className="px-3.5 py-2.5 font-mono-num text-[#6E655C]">
                          {m.counsellingCount} / {m.brainTapCount}
                        </td>
                      )}
                      {visibleCols.payment && (
                        <td className="px-3.5 py-2.5 text-[#6E655C]">
                          {m.paymentRaw || (m.paymentAmount ? `₹${m.paymentAmount}` : '—')}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pageRows.map((m) => {
            const tat = computeTatMetrics(m, settings.tatTargetDays, settings.tatPromiseDays, todayIso);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMember(m)}
                className="rounded-xl border border-[#E7DFCF] bg-white p-4 text-left transition hover:border-[#6B1E24]"
              >
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-mono-num font-semibold text-[#6B1E24]">
                    {m.memberNo || 'Missing ID'}
                  </span>
                  <span
                    className={
                      tat.bucket === 'CLOSED'
                        ? 'font-medium text-[#6E655C]'
                        : tat.bucket === 'OVERDUE' || tat.bucket === 'DELAYED'
                        ? 'font-medium text-[#B42318]'
                        : tat.bucket === 'BEFORE' || tat.bucket === 'ON_TIME'
                        ? 'font-medium text-[#2E7D4F]'
                        : 'font-medium text-[#6B1E24]'
                    }
                  >
                    {tat.label}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-[17px] font-semibold text-[#1A1A1A]">
                  {m.name}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#6E655C]">
                  {m.serviceTaken || 'EKASA Assessment'} · {m.personalityType || 'DISC pending'}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#E7DFCF] pt-2.5 text-[12px] text-[#6E655C]">
                  <span>{m.mobileNormalized || m.city || '—'}</span>
                  <span className="font-mono-num">
                    C:{m.counsellingCount} · BT:{m.brainTapCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7DFCF] bg-white px-4 py-3 text-[13px] text-[#6E655C]">
        <span>
          Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
          {filtered.length} members
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-[#E7DFCF] px-3 py-1 text-[#1A1A1A] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-mono-num">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded border border-[#E7DFCF] px-3 py-1 text-[#1A1A1A] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* Data Quality Exceptions Drawer */}
      {showExceptions && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[#E7DFCF] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E7DFCF] px-5 py-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#B7791F]">
                  Sheet Hygiene &amp; Audit
                </p>
                <h3 className="font-display text-[19px] font-semibold text-[#1A1A1A]">
                  Seed Tracker Exceptions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowExceptions(false)}
                className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#F3ECDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-[13.5px]">
              <div className="rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5">
                <p className="font-semibold text-[#1A1A1A]">
                  Highest Sequence: APG/{String(exceptions.highestSequenceNum).padStart(4, '0')} → Next Auto ID:{' '}
                  <span className="font-mono-num text-[#6B1E24]">{exceptions.nextAutoId}</span>
                </p>
                <p className="mt-1 text-[12.5px] text-[#6E655C]">
                  Undated legacy members: {exceptions.undatedMembersCount} · Missing IDs:{' '}
                  {exceptions.missingMemberIdCount} · #REF! rows cleaned: {exceptions.refErrorCount}
                </p>
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-[#6B1E24]">
                  Duplicate Member IDs ({exceptions.duplicateIds.length})
                </h4>
                {exceptions.duplicateIds.map((dup) => (
                  <div key={dup.memberNo} className="mb-2 rounded-lg border border-[#E7DFCF] p-3">
                    <p className="font-mono-num font-semibold text-[#6B1E24]">{dup.memberNo}</p>
                    <ul className="mt-1 space-y-1 text-[12.5px] text-[#6E655C]">
                      {dup.rows.map((r) => (
                        <li key={r.sno}>
                          Row #{r.sno}: {r.name} ({r.mobile || 'no mobile'})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="mb-2 font-semibold text-[#1A1A1A]">
                  Name-only / Sparse Rows ({exceptions.nameOnlyRows.length})
                </h4>
                <div className="max-h-60 divide-y divide-[#E7DFCF] overflow-y-auto rounded-lg border border-[#E7DFCF]">
                  {exceptions.nameOnlyRows.map((r) => (
                    <div key={`${r.sno}-${r.name}`} className="flex justify-between px-3 py-2 text-[12.5px]">
                      <span>
                        #{r.sno} · {r.name}
                      </span>
                      <span className="font-mono-num text-[#6E655C]">{r.memberNo || 'Pending'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
