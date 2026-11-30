import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react';
import type {
  NotificationCategory,
  TrackingNotificationItem,
} from '../lib/trackingNotifications.ts';
import { formatDateIN, toIsoDate } from '../lib/formatters.ts';

interface NotificationCenterProps {
  notifications: TrackingNotificationItem[];
  dismissedMap: Record<string, string>;
  onMarkActivityDone: (activityId: string) => void;
  onSnoozeNotification: (item: TrackingNotificationItem, days: number) => void;
  onDismissForToday: (notifId: string) => void;
  onOpenTarget: (item: TrackingNotificationItem) => void;
  onOpenTrackingHub: () => void;
}

type BellFilter = 'ALL' | 'overdue' | 'today' | NotificationCategory;

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  dismissedMap,
  onMarkActivityDone,
  onSnoozeNotification,
  onDismissForToday,
  onOpenTarget,
  onOpenTrackingHub,
}) => {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<BellFilter>('ALL');
  const [desktopPerm, setDesktopPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const todayIso = toIsoDate(new Date());

  const activeNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        const until = dismissedMap[n.id];
        return !until || until <= todayIso;
      }),
    [notifications, dismissedMap, todayIso]
  );

  const counts = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let prospect = 0;
    let counselling = 0;
    activeNotifications.forEach((n) => {
      if (n.urgency === 'overdue') overdue += 1;
      if (n.urgency === 'today') today += 1;
      if (n.category === 'prospect') prospect += 1;
      if (n.category === 'counselling') counselling += 1;
    });
    return {
      total: activeNotifications.length,
      overdue,
      today,
      prospect,
      counselling,
    };
  }, [activeNotifications]);

  const visibleItems = useMemo(() => {
    return activeNotifications
      .filter((n) => {
        if (filter === 'ALL') return true;
        if (filter === 'overdue' || filter === 'today') return n.urgency === filter;
        return n.category === filter;
      })
      .slice(0, 25);
  }, [activeNotifications, filter]);

  const handleEnableDesktopAlerts = async () => {
    if (!('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setDesktopPerm(perm);
    if (perm === 'granted') {
      new Notification('EKASA Daily Client Briefing', {
        body: `${counts.overdue} overdue · ${counts.today} due today · ${counts.prospect} prospect follow-ups.`,
      });
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-white px-2.5 py-2 text-[#1A1A1A] transition hover:border-[#6B1E24] hover:bg-[#FAF6EF]"
        aria-label="Daily client & prospect notifications"
        aria-expanded={open}
      >
        <Bell className="h-4 w-4 text-[#6B1E24]" />
        <span className="hidden text-[12.5px] font-medium whitespace-nowrap sm:inline">Alerts</span>
        {counts.total > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#6B1E24] px-1.5 font-mono-num text-[11px] font-bold text-white">
            {counts.total}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 top-12 z-40 flex max-h-[82vh] w-[min(94vw,440px)] flex-col rounded-xl border border-[#E7DFCF] bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-2 border-b border-[#E7DFCF] px-4 py-3">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                  Daily Briefing &amp; Alerts
                </h3>
                <p className="mt-0.5 text-[12px] text-[#6E655C] tabular-nums">
                  <span className="font-semibold text-[#B42318]">{counts.overdue} overdue</span> ·{' '}
                  <span className="font-semibold text-[#6B1E24]">{counts.today} due today</span> ·{' '}
                  <span>{counts.prospect} prospects</span> ·{' '}
                  <span>{counts.counselling} counselling</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-[#6E655C] hover:bg-[#FAF6EF]"
                aria-label="Close notifications"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Filter Strip */}
            <div className="flex gap-1 overflow-x-auto border-b border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2">
              {(
                [
                  ['ALL', `All (${counts.total})`],
                  ['overdue', `Overdue (${counts.overdue})`],
                  ['today', `Today (${counts.today})`],
                  ['prospect', 'Prospects'],
                  ['counselling', 'Counselling'],
                  ['follow-up', '7–120d'],
                  ['report-sla', 'SLA'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[11.5px] font-medium transition ${
                    filter === key
                      ? 'bg-[#6B1E24] text-white'
                      : 'text-[#6E655C] hover:bg-white hover:text-[#1A1A1A]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="flex-1 divide-y divide-[#E7DFCF] overflow-y-auto">
              {visibleItems.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-[#6E655C]">
                  All caught up for this filter.
                </div>
              ) : (
                visibleItems.map((item) => {
                  const digits = (item.mobile || '').replace(/\D/g, '').slice(-10);
                  const waUrl =
                    digits && item.whatsappText
                      ? `https://wa.me/91${digits}?text=${encodeURIComponent(item.whatsappText)}`
                      : undefined;
                  return (
                    <div key={item.id} className="px-4 py-3 transition hover:bg-[#FAF6EF]/70">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onOpenTarget(item);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5 text-[11.5px] text-[#6E655C]">
                            <span
                              className={
                                item.urgency === 'overdue'
                                  ? 'font-semibold text-[#B42318]'
                                  : item.urgency === 'today'
                                  ? 'font-semibold text-[#B7791F]'
                                  : 'font-medium text-[#2E7D4F]'
                              }
                            >
                              {item.urgency === 'overdue'
                                ? 'Overdue'
                                : item.urgency === 'today'
                                ? 'Due Today'
                                : 'Upcoming'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">{formatDateIN(item.dueDate)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{item.category.replace('-', ' ')}</span>
                          </div>
                          <p className="mt-0.5 truncate text-[13.5px] font-semibold text-[#1A1A1A] hover:text-[#6B1E24]">
                            {item.title}
                          </p>
                          <p className="truncate text-[12px] text-[#6E655C]">{item.subtitle}</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDismissForToday(item.id)}
                          className="shrink-0 rounded p-1 text-[#6E655C] hover:bg-[#E7DFCF]/60"
                          title="Acknowledge for today"
                          aria-label="Acknowledge notification"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {item.canMarkDone && (
                          <button
                            type="button"
                            onClick={() => onMarkActivityDone(item.sourceId)}
                            className="inline-flex items-center gap-1 rounded border border-[#2E7D4F]/40 bg-[#2E7D4F]/10 px-2 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:bg-[#2E7D4F]/20 whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Done
                          </button>
                        )}
                        {item.canSnooze && (
                          <button
                            type="button"
                            onClick={() => onSnoozeNotification(item, 2)}
                            className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                          >
                            <Clock className="h-3 w-3 text-[#6E655C]" />
                            +2d
                          </button>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] font-medium text-[#2E7D4F] hover:border-[#2E7D4F] whitespace-nowrap"
                          >
                            <MessageCircle className="h-3 w-3" />
                            WhatsApp
                          </a>
                        )}
                        {digits && (
                          <a
                            href={`tel:+91${digits}`}
                            className="inline-flex items-center gap-1 rounded border border-[#E7DFCF] bg-white px-2 py-1 text-[11.5px] font-medium text-[#1A1A1A] hover:border-[#6B1E24] whitespace-nowrap"
                          >
                            <Phone className="h-3 w-3 text-[#6E655C]" />
                            Call
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onOpenTarget(item);
                          }}
                          className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-medium text-[#6B1E24] hover:underline whitespace-nowrap"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-[#E7DFCF] bg-[#FAF6EF] px-4 py-2.5">
              {desktopPerm === 'default' ? (
                <button
                  type="button"
                  onClick={handleEnableDesktopAlerts}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6E655C] hover:text-[#1A1A1A] whitespace-nowrap"
                >
                  <BellRing className="h-3.5 w-3.5 text-[#6B1E24]" />
                  Enable Desktop Briefing
                </button>
              ) : (
                <span className="text-[11.5px] text-[#6E655C]">
                  {desktopPerm === 'granted' ? 'Desktop briefings active' : 'Daily digest synced'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenTrackingHub();
                }}
                className="rounded-lg bg-[#6B1E24] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
              >
                Open Client Tracker
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
