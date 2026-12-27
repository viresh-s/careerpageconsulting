import { Scales, X } from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import { MAX_COMPARE_JOBS } from '@/hooks/useJobLists';
import type { JobListing } from '@/types/job';

interface CompareBarProps {
  jobs: JobListing[];
  notice: string;
  onRemove: (slug: string) => void;
  onClear: () => void;
  onOpen: () => void;
}

export default function CompareBar({
  jobs,
  notice,
  onRemove,
  onClear,
  onOpen,
}: CompareBarProps) {
  if (jobs.length === 0 && !notice) return null;

  const canCompare = jobs.length >= 2;
  const emptySlotCount = Math.max(0, MAX_COMPARE_JOBS - jobs.length);

  return (
    <div
      role="region"
      aria-label="Job comparison dock"
      className="pointer-events-none fixed inset-x-3 bottom-5 z-30 flex flex-col items-center sm:inset-x-6"
    >
      {notice && (
        <p
          role="status"
          className="pointer-events-auto mb-2.5 rounded-full border border-white/15 bg-slate-900/95 px-4 py-1.5 text-xs font-medium text-sky-200 shadow-lg backdrop-blur-md"
        >
          {notice}
        </p>
      )}

      {jobs.length > 0 && (
        <div className="pointer-events-auto animate-slide-up-sheet motion-reduce:animate-none flex w-full max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/95 p-2.5 text-white shadow-[0_24px_60px_-14px_rgba(7,66,201,0.5)] backdrop-blur-xl sm:w-auto sm:flex-row sm:items-center sm:gap-3.5 sm:rounded-[20px] sm:p-2 sm:pl-3">
          {/* Header badge + counter */}
          <div className="flex items-center justify-between gap-2 sm:justify-start sm:border-r sm:border-white/10 sm:pr-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sky-300">
                <Scales size={16} weight="duotone" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-[11px] font-semibold tracking-wide text-white">
                  Compare
                </p>
                <p className="text-[10px] font-medium text-white/55 tabular-nums">
                  {jobs.length} of {MAX_COMPARE_JOBS} selected
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClear}
              className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer sm:hidden"
            >
              Clear
            </button>
          </div>

          {/* 3-slot visual tray */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:overflow-visible sm:pb-0">
            {jobs.map((job) => (
              <div
                key={job.slug}
                className="group flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/10 py-1.5 pl-1.5 pr-2 transition-colors hover:bg-white/[0.14]"
              >
                <IndustryArtwork
                  department={job.department}
                  title={job.title}
                  size="xs"
                />
                <div className="w-[116px] sm:w-[126px] leading-tight">
                  <p className="truncate text-[11px] font-semibold text-white">
                    {job.title}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-sky-200/90 tabular-nums">
                    {job.salaryLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(job.slug)}
                  aria-label={`Remove ${job.title} from comparison`}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/20 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  <X size={11} weight="bold" />
                </button>
              </div>
            ))}

            {Array.from({ length: emptySlotCount }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                aria-hidden="true"
                className="hidden h-[44px] w-[112px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 text-[11px] font-medium text-white/40 md:flex"
              >
                + Add role
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:border-l sm:border-white/10 sm:pl-3">
            <button
              type="button"
              onClick={onClear}
              className="hidden rounded-xl px-2.5 py-2 text-xs font-medium text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer sm:inline-flex"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!canCompare}
              onClick={onOpen}
              className={`inline-flex h-9 w-full items-center justify-center rounded-xl px-4 text-xs font-semibold transition-all sm:w-auto sm:min-w-[116px] ${
                canCompare
                  ? 'recruit-gradient text-white shadow-[0_6px_18px_-4px_rgba(0,113,196,0.75)] hover:brightness-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300'
                  : 'bg-white/10 text-white/45 cursor-not-allowed'
              }`}
            >
              {canCompare ? `Compare (${jobs.length})` : 'Pick 1 more'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
