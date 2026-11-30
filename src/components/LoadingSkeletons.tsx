import React from 'react';
import { ApwLogo } from './ApwLogo.tsx';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`ekasa-skeleton rounded-md ${className}`} aria-hidden="true" />
);

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
    {/* Header skeleton */}
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7DFCF] pb-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-3.5 w-44" />
        <SkeletonBlock className="h-8 w-72" />
        <SkeletonBlock className="h-3.5 w-80" />
      </div>
      <div className="flex gap-2">
        <SkeletonBlock className="h-9 w-32 rounded-lg" />
        <SkeletonBlock className="h-9 w-32 rounded-lg" />
        <SkeletonBlock className="h-9 w-36 rounded-lg" />
      </div>
    </div>

    {/* 5 KPI cards skeleton */}
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-3.5 w-24" />
            <SkeletonBlock className="h-4 w-4 rounded" />
          </div>
          <SkeletonBlock className="h-8 w-20" />
          <SkeletonBlock className="h-0.5 w-10" />
          <SkeletonBlock className="h-3 w-36" />
        </div>
      ))}
    </div>

    {/* Follow-up panel + 2 charts skeleton */}
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 lg:col-span-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <SkeletonBlock className="h-5 w-44" />
            <SkeletonBlock className="h-3.5 w-56" />
          </div>
          <SkeletonBlock className="h-4 w-16" />
        </div>
        <div className="divide-y divide-[#E7DFCF]">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between py-2.5">
              <div className="space-y-1.5">
                <SkeletonBlock className="h-4 w-44" />
                <SkeletonBlock className="h-3 w-52" />
              </div>
              <SkeletonBlock className="h-7 w-16 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div key={idx} className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
            <SkeletonBlock className="h-5 w-36" />
            <SkeletonBlock className="h-3.5 w-48" />
            <SkeletonBlock className="h-[220px] w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>

    {/* Table skeleton */}
    <TableSkeleton rows={6} cols={7} />
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 8,
  cols = 6,
}) => (
  <div className="rounded-xl border border-[#E7DFCF] bg-white" aria-busy="true">
    <div className="flex items-center justify-between border-b border-[#E7DFCF] px-4 py-3">
      <div className="space-y-1.5">
        <SkeletonBlock className="h-5 w-48" />
        <SkeletonBlock className="h-3 w-64" />
      </div>
      <div className="flex gap-1.5">
        <SkeletonBlock className="h-7 w-8" />
        <SkeletonBlock className="h-7 w-8" />
        <SkeletonBlock className="h-7 w-8" />
      </div>
    </div>
    <div className="divide-y divide-[#E7DFCF]">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-4 px-4 py-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <SkeletonBlock key={c} className={c === 1 ? 'h-4 w-4/5' : 'h-4 w-2/3'} />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const TrackingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-busy="true">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-3.5 w-52" />
        <SkeletonBlock className="h-7 w-64" />
      </div>
      <div className="flex gap-2">
        <SkeletonBlock className="h-9 w-36 rounded-lg" />
        <SkeletonBlock className="h-9 w-36 rounded-lg" />
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-[#E7DFCF] bg-white p-3.5 space-y-2">
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-7 w-12" />
        </div>
      ))}
    </div>
    <TableSkeleton rows={7} cols={5} />
  </div>
);

export const WorkbenchAnalysisSkeleton: React.FC<{ fingerLabel?: string }> = ({ fingerLabel }) => (
  <div className="space-y-3 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-3.5" aria-busy="true">
    <div className="flex items-center justify-between">
      <span className="text-[12px] font-medium text-[#6B1E24]">
        Analyzing {fingerLabel || 'fingerprint ridges'}…
      </span>
      <SkeletonBlock className="h-4 w-16" />
    </div>
    <div className="grid grid-cols-3 gap-2">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div key={idx} className="rounded-lg border border-[#E7DFCF] bg-white p-2 space-y-2">
          <SkeletonBlock className="mx-auto h-12 w-12 rounded" />
          <SkeletonBlock className="mx-auto h-3.5 w-10" />
          <SkeletonBlock className="mx-auto h-2.5 w-14" />
        </div>
      ))}
    </div>
    <SkeletonBlock className="h-10 w-full rounded-lg" />
  </div>
);

export const AppBootSkeleton: React.FC = () => (
  <div className="flex min-h-screen bg-[#FAF6EF]" aria-busy="true" aria-label="Loading EKASA Platform">
    {/* Sidebar skeleton */}
    <aside className="hidden w-[248px] shrink-0 flex-col bg-[#4F1519] p-4 md:flex">
      <div className="border-b border-white/10 pb-4">
        <ApwLogo variant="dark" className="h-11 w-auto" />
        <p className="mt-2 text-[11px] font-medium tracking-wide text-[#C9A227]">
          EKASA Holistic Platform
        </p>
      </div>
      <div className="mt-4 flex-1 space-y-2">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div
            key={idx}
            className="h-9 w-full rounded-lg bg-white/10"
            style={{ opacity: 0.7 - idx * 0.04 }}
          />
        ))}
      </div>
      <div className="border-t border-white/10 pt-3">
        <div className="h-3 w-40 rounded bg-white/15" />
        <div className="mt-2 h-2.5 w-32 rounded bg-white/10" />
      </div>
    </aside>

    {/* Main column skeleton */}
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-[#E7DFCF] bg-white px-6 py-3">
        <SkeletonBlock className="h-9 w-80 rounded-lg" />
        <div className="flex items-center gap-2.5">
          <SkeletonBlock className="h-9 w-28 rounded-lg" />
          <SkeletonBlock className="h-9 w-9 rounded-lg" />
          <SkeletonBlock className="h-9 w-32 rounded-lg" />
          <SkeletonBlock className="h-9 w-40 rounded-lg" />
        </div>
      </header>
      <main className="flex-1 p-6">
        <DashboardSkeleton />
      </main>
    </div>
  </div>
);
