import React from 'react';
import { Calendar, Mail, HardDrive, ShieldAlert, Video, X } from 'lucide-react';

export interface WorkspaceConfirmAction {
  service: 'Gmail' | 'Calendar' | 'Drive' | 'Meet';
  title: string;
  description: string;
  details: Array<{ label: string; value: string }>;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

interface WorkspaceConfirmModalProps {
  action: WorkspaceConfirmAction | null;
  busy: boolean;
  error?: string | null;
  onCancel: () => void;
  onExecute: () => void;
}

export const WorkspaceConfirmModal: React.FC<WorkspaceConfirmModalProps> = ({
  action,
  busy,
  error,
  onCancel,
  onExecute,
}) => {
  if (!action) return null;

  const Icon =
    action.service === 'Gmail'
      ? Mail
      : action.service === 'Calendar'
      ? Calendar
      : action.service === 'Meet'
      ? Video
      : HardDrive;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#E7DFCF] bg-[#FFFFFF] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E7DFCF] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F3E6E4] text-[#6B1E24]">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#6E655C]">
                Google {action.service} Confirmation
              </p>
              <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
                {action.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg p-1.5 text-[#6E655C] hover:bg-[#F3ECDD] hover:text-[#1A1A1A]"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <p className="text-[13.5px] text-[#1A1A1A]">{action.description}</p>

          <div className="divide-y divide-[#E7DFCF] rounded-lg border border-[#E7DFCF] bg-[#FAF6EF]">
            {action.details.map((d) => (
              <div key={d.label} className="flex items-start justify-between gap-4 px-3.5 py-2.5 text-[13px]">
                <span className="shrink-0 font-medium text-[#6E655C]">{d.label}</span>
                <span className="text-right text-[#1A1A1A] break-all">{d.value}</span>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#E7DFCF] bg-[#F6ECC9]/45 px-3.5 py-2.5 text-[12.5px] text-[#4F1519]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#6B1E24]" />
            <span>
              Privacy check: Raw fingerprint scans and palm images are never sent to Gmail, Calendar, or external channels.
            </span>
          </div>

          {error && (
            <div className="rounded-lg border border-[#B42318]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#B42318]">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E7DFCF] px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-[#8A7F72] px-4 py-2 text-[13px] font-medium text-[#1A1A1A] hover:bg-[#F3ECDD]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onExecute}
            disabled={busy}
            className="rounded-lg bg-[#6B1E24] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50"
          >
            {busy ? 'Working…' : action.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
