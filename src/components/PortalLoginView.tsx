import React, { useEffect, useState } from 'react';
import { AlertTriangle, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import type { AuthSessionUser } from '../types/ekasa.ts';
import { apiFetch } from '../lib/apiClient.ts';
import { ApwLogo } from './ApwLogo.tsx';

interface PortalLoginViewProps {
  onAuthenticated: (result: {
    token: string;
    user: AuthSessionUser;
  }) => void;
}

interface AuthStatusResponse {
  superAdminClaimed: boolean;
  envPasscodeConfigured: boolean;
  bootstrapEmail: string;
}

export const PortalLoginView: React.FC<PortalLoginViewProps> = ({ onAuthenticated }) => {
  const [statusLoading, setStatusLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    superAdminClaimed: true,
    envPasscodeConfigured: false,
    bootstrapEmail: 'archpointskill@gmail.com',
  });

  // Team & Franchise Sign-In form
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPw, setShowStaffPw] = useState(false);

  // First-run Super Admin setup
  const [claimName, setClaimName] = useState('Arch Point Super Admin');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const checkStatus = async () => {
      try {
        const res = await apiFetch('/api/auth/status');
        if (res.ok && mounted) {
          const json = (await res.json()) as AuthStatusResponse;
          setAuthStatus(json);
          if (!json.superAdminClaimed && !json.envPasscodeConfigured) {
            setStaffEmail(json.bootstrapEmail || 'archpointskill@gmail.com');
          }
        }
      } catch {
        // Keep defaults on transient load failure
      } finally {
        if (mounted) setStatusLoading(false);
      }
    };
    void checkStatus();
    return () => {
      mounted = false;
    };
  }, []);

  const needsInitialClaim =
    !statusLoading && !authStatus.superAdminClaimed && !authStatus.envPasscodeConfigured;

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: staffEmail.trim(),
          password: staffPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Invalid email or password.');
        return;
      }
      onAuthenticated({
        token: json.token,
        user: json.user,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error signing in.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (claimPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (claimPassword !== claimConfirm) {
      setError('Password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch('/api/auth/claim-super-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authStatus.bootstrapEmail,
          name: claimName.trim() || 'Arch Point Super Admin',
          password: claimPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not complete setup.');
        return;
      }
      onAuthenticated({
        token: json.token,
        user: json.user,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error during setup.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF6EF] px-4 py-10 text-[#1A1A1A]">
      <div className="w-full max-w-[420px] rounded-2xl border border-[#E7DFCF] bg-white p-7 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 rounded-xl bg-[#4F1519] px-5 py-3">
            <ApwLogo variant="dark" className="h-10 w-auto" />
          </div>
          <h1 className="font-display text-[24px] font-semibold leading-tight text-[#1A1A1A]">
            {needsInitialClaim ? 'Super Admin Setup' : 'Sign In'}
          </h1>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B42318]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {needsInitialClaim ? (
          <form onSubmit={handleClaimSuperAdmin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Email
              </label>
              <input
                type="email"
                readOnly
                value={authStatus.bootstrapEmail}
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[14px] font-medium text-[#4F1519]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Name
              </label>
              <input
                type="text"
                required
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#6B1E24] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#6B1E24] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={claimConfirm}
                onChange={(e) => setClaimConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#6B1E24] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#4F1519] disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              {busy ? 'Activating…' : 'Activate Account'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Email
              </label>
              <input
                type="email"
                required
                autoFocus
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="Enter email"
                className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[14px] outline-none focus:border-[#6B1E24] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[#1A1A1A]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showStaffPw ? 'text' : 'password'}
                  required
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 pr-10 text-[14px] outline-none focus:border-[#6B1E24] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPw((v) => !v)}
                  className="absolute right-3 top-2.5 text-[#6E655C] hover:text-[#1A1A1A]"
                  aria-label={showStaffPw ? 'Hide password' : 'Show password'}
                >
                  {showStaffPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6B1E24] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#4F1519] disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {busy ? 'Signing In…' : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
