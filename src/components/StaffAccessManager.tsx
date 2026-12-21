import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Plus,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import type { AuthSessionUser, PublicStaffAccount, UserRole } from '../types/ekasa.ts';
import { STAFF_ROLES, getRoleDisplayLabel } from '../lib/permissions.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { formatDateIN } from '../lib/formatters.ts';

interface StaffAccessManagerProps {
  currentUser: AuthSessionUser;
}

export const StaffAccessManager: React.FC<StaffAccessManagerProps> = ({ currentUser }) => {
  const [staff, setStaff] = useState<PublicStaffAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Counsellor');
  const [franchiseCentre, setFranchiseCentre] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password reset inline
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');

  const isSuperAdmin = currentUser.role === 'Super Admin';
  const assignableRoles = isSuperAdmin
    ? STAFF_ROLES
    : STAFF_ROLES.filter((r) => r !== 'Super Admin' && r !== 'Admin');

  const loadStaff = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/staff');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not load staff directory.');
        return;
      }
      setStaff(json.staff || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error loading staff accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStaff();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          role,
          franchiseCentre: role === 'Franchisee' ? franchiseCentre.trim() : undefined,
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to create staff login.');
        return;
      }
      setStaff((prev) => [json.staff, ...prev]);
      setName('');
      setEmail('');
      setFranchiseCentre('');
      setPassword('');
      setShowCreate(false);
      setStatusMsg(
        `Created ${getRoleDisplayLabel(json.staff.role)} portal account for ${json.staff.email}${
          json.staff.franchiseCentre ? ` (${json.staff.franchiseCentre})` : ''
        }.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error creating staff login.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (acc: PublicStaffAccount) => {
    setError(null);
    setStatusMsg(null);
    const res = await apiFetch(`/api/staff/${encodeURIComponent(acc.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !acc.active }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Failed to update staff status.');
      return;
    }
    setStaff((prev) => prev.map((s) => (s.id === acc.id ? json.staff : s)));
    setStatusMsg(
      json.staff.active ? `Activated ${acc.email}.` : `Suspended ${acc.email}.`
    );
  };

  const handleChangeRole = async (acc: PublicStaffAccount, nextRole: UserRole) => {
    setError(null);
    setStatusMsg(null);
    const res = await apiFetch(`/api/staff/${encodeURIComponent(acc.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: nextRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not change role.');
      return;
    }
    setStaff((prev) => prev.map((s) => (s.id === acc.id ? json.staff : s)));
    setStatusMsg(`Updated ${acc.email} role to ${getRoleDisplayLabel(nextRole)}.`);
  };

  const handleSaveResetPassword = async (id: string) => {
    if (resetPassword.trim().length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setError(null);
    const res = await apiFetch(`/api/staff/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: resetPassword.trim() }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not reset password.');
      return;
    }
    setResetTargetId(null);
    setResetPassword('');
    setStatusMsg(`Password updated for ${json.staff.email}.`);
  };

  const handleDelete = async (acc: PublicStaffAccount) => {
    setError(null);
    setStatusMsg(null);
    const res = await apiFetch(`/api/staff/${encodeURIComponent(acc.id)}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Could not remove staff account.');
      return;
    }
    setStaff((prev) => prev.filter((s) => s.id !== acc.id));
    setStatusMsg(`Removed portal account ${acc.email}.`);
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#E7DFCF] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
            Team &amp; Franchise Accounts ({staff.length})
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519]"
        >
          <Plus className="h-4 w-4" />
          Add Staff Login
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2 text-[13px] text-[#B42318]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-3.5 py-2 text-[13px] text-[#2E7D4F]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name *"
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email ID *"
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
          >
            {assignableRoles.map((r) => (
              <option key={r} value={r}>
                {getRoleDisplayLabel(r)}
              </option>
            ))}
          </select>
          {role === 'Franchisee' && (
            <input
              required
              value={franchiseCentre}
              onChange={(e) => setFranchiseCentre(e.target.value)}
              placeholder="Franchise Centre / City *"
              className="rounded-lg border border-[#6B1E24]/40 bg-white px-3 py-2 text-[13px]"
            />
          )}
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (8+ chars) *"
            className="rounded-lg border border-[#E7DFCF] bg-white px-3 py-2 text-[13px]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
          >
            {submitting ? 'Creating…' : 'Create Account'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="py-4 text-[13px] text-[#6E655C]">Loading accounts…</p>
      ) : staff.length === 0 ? (
        <p className="py-4 text-[13px] text-[#6E655C]">
          No additional team or franchise logins yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#E7DFCF] bg-[#FAF6EF] text-[12px] font-semibold uppercase tracking-wide text-[#6E655C]">
              <tr>
                <th className="px-3 py-2">Staff Member</th>
                <th className="px-3 py-2">Portal Role</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Last Sign-In</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7DFCF]">
              {staff.map((acc) => {
                const lockedForCaller =
                  !isSuperAdmin && (acc.role === 'Super Admin' || acc.role === 'Admin');
                const isSelf = acc.id === currentUser.id;
                return (
                  <tr key={acc.id}>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#1A1A1A]">{acc.name}</p>
                      <p className="text-[12px] text-[#6E655C]">{acc.email}</p>
                      {acc.franchiseCentre && (
                        <p className="text-[11.5px] font-medium text-[#6B1E24]">
                          Centre: {acc.franchiseCentre}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {lockedForCaller || isSelf ? (
                        <span className="font-medium text-[#6B1E24]">
                          {getRoleDisplayLabel(acc.role)}
                        </span>
                      ) : (
                        <select
                          value={acc.role}
                          onChange={(e) => handleChangeRole(acc, e.target.value as UserRole)}
                          className="rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[12.5px] font-medium text-[#6B1E24]"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {getRoleDisplayLabel(r)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`text-[12px] font-semibold ${
                          acc.active ? 'text-[#2E7D4F]' : 'text-[#B42318]'
                        }`}
                      >
                        {acc.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-[12px] text-[#6E655C]">
                      {acc.lastLoginAt ? formatDateIN(acc.lastLoginAt.slice(0, 10)) : 'Never'}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {lockedForCaller ? (
                        <span className="text-[12px] text-[#6E655C]">Super Admin Protected</span>
                      ) : (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {resetTargetId === acc.id ? (
                            <>
                              <input
                                type="password"
                                minLength={8}
                                value={resetPassword}
                                onChange={(e) => setResetPassword(e.target.value)}
                                placeholder="New 8+ char pw"
                                className="w-32 rounded border border-[#E7DFCF] px-2 py-1 text-[12px]"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveResetPassword(acc.id)}
                                className="rounded bg-[#6B1E24] px-2 py-1 text-[11.5px] font-medium text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTargetId(null);
                                  setResetPassword('');
                                }}
                                className="rounded border border-[#E7DFCF] px-2 py-1 text-[11.5px]"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(acc.id);
                                setResetPassword('');
                              }}
                              className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] px-2 py-1 text-[11.5px] font-medium hover:bg-[#FAF6EF]"
                            >
                              <KeyRound className="h-3 w-3" />
                              Reset Pw
                            </button>
                          )}

                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(acc)}
                                className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] px-2 py-1 text-[11.5px] font-medium hover:bg-[#FAF6EF]"
                              >
                                {acc.active ? (
                                  <>
                                    <UserX className="h-3 w-3 text-[#B7791F]" />
                                    Suspend
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3 w-3 text-[#2E7D4F]" />
                                    Activate
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(acc)}
                                className="inline-flex items-center gap-1 rounded border border-[#B42318]/30 px-2 py-1 text-[11.5px] font-medium text-[#B42318] hover:bg-[#FEF2F2]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
