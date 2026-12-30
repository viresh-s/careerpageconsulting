import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X } from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import { getCleanPlainSummary } from '@/services/descriptionParser';
import { getDisplayClientLabel } from '@/services/jobsApi';
import type { JobListing } from '@/types/job';

interface CompareModalProps {
  open: boolean;
  jobs: JobListing[];
  onClose: () => void;
  onRemove: (id: string) => void;
}

interface RowDef {
  label: string;
  align?: 'top' | 'middle';
  isVisible: (jobs: JobListing[]) => boolean;
  render: (job: JobListing) => ReactNode;
}

const ROWS: readonly RowDef[] = [
  {
    label: 'Client',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(getDisplayClientLabel(job.client))),
    render: (job) => getDisplayClientLabel(job.client) || '—',
  },
  {
    label: 'Salary',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.salaryLabel)),
    render: (job) =>
      job.salaryLabel ? (
        <span className="font-semibold text-slate-900 tabular-nums">
          {job.salaryLabel}
        </span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    label: 'Location',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.location || job.workMode)),
    render: (job) => [job.location, job.workMode].filter(Boolean).join(' · ') || '—',
  },
  {
    label: 'Job type',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.jobType)),
    render: (job) => job.jobType || '—',
  },
  {
    label: 'Experience',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.experienceYears)),
    render: (job) =>
      job.experienceYears ? (
        <span className="tabular-nums">{job.experienceYears}</span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    label: 'Openings',
    align: 'middle',
    isVisible: (jobs) =>
      jobs.some((job) => typeof job.openings === 'number' && job.openings > 0),
    render: (job) =>
      typeof job.openings === 'number' && job.openings > 0 ? (
        <span className="tabular-nums">{job.openings}</span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    label: 'Posted',
    align: 'middle',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.postedAgo)),
    render: (job) =>
      job.postedAgo ? (
        <span className="text-slate-600">{job.postedAgo}</span>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    label: 'Skills',
    isVisible: (jobs) => jobs.some((job) => job.skills.length > 0),
    render: (job) =>
      job.skills.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {job.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
  {
    label: 'Overview',
    isVisible: (jobs) => jobs.some((job) => Boolean(job.summary || job.description)),
    render: (job) => {
      const text = job.summary || getCleanPlainSummary(job.description, 260);
      return text ? (
        <p className="line-clamp-5 break-words text-[13px] leading-relaxed text-slate-600">
          {text}
        </p>
      ) : (
        <span className="text-slate-400">—</span>
      );
    },
  },
  {
    label: 'Benefits',
    isVisible: (jobs) => jobs.some((job) => (job.benefits?.length ?? 0) > 0),
    render: (job) =>
      job.benefits && job.benefits.length > 0 ? (
        <ul className="list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-slate-600 marker:text-slate-400">
          {job.benefits.map((benefit) => (
            <li key={benefit}>{benefit}</li>
          ))}
        </ul>
      ) : (
        <span className="text-slate-400">—</span>
      ),
  },
];

export default function CompareModal({
  open,
  jobs,
  onClose,
  onRemove,
}: CompareModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const visibleRows = useMemo(
    () => ROWS.filter((row) => row.isVisible(jobs)),
    [jobs]
  );

  useEffect(() => {
    if (!open) return;

    const previousFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previousFocused?.focus();
    };
  }, [open, onClose]);

  if (!open || jobs.length === 0) return null;

  const isOneRole = jobs.length === 1;
  const isTwoRoles = jobs.length === 2;
  const modalWidthClass = isOneRole
    ? 'max-w-xl'
    : isTwoRoles
      ? 'max-w-4xl'
      : 'max-w-5xl';

  const colWidth = `calc((100% - 8.5rem) / ${jobs.length})`;

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
    >
      <div
        className={`animate-slide-up-sheet motion-reduce:animate-none flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ${modalWidthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 sm:px-6">
          <h2
            id="compare-modal-title"
            className="text-base font-semibold tracking-tight text-slate-900"
          >
            Compare roles
          </h2>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors cursor-pointer hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="jobs-scroll overscroll-contain flex-1 overflow-y-auto">
          <table className="hidden w-full table-fixed border-collapse text-left md:table">
            <colgroup>
              <col className="w-[8.5rem]" />
              {jobs.map((job) => (
                <col key={job.slug} style={{ width: colWidth }} />
              ))}
            </colgroup>

            <thead className="sticky top-0 z-10 bg-white">
              <tr className="border-b border-slate-200">
                <th
                  scope="col"
                  className="bg-slate-50/70 px-5 py-4 text-left align-middle text-xs font-medium text-slate-500"
                >
                  Details
                </th>
                {jobs.map((job) => (
                  <th
                    key={job.slug}
                    scope="col"
                    className="border-l border-slate-200/80 px-5 py-4 align-top font-normal"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-3">
                        <IndustryArtwork
                          department={job.department}
                          title={job.title}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900">
                            <Link
                              to={`/jobs?job=${encodeURIComponent(job.slug)}`}
                              onClick={onClose}
                              className="transition-colors hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
                            >
                              {job.title}
                            </Link>
                          </h3>
                          {getDisplayClientLabel(job.client, job.department) && (
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {getDisplayClientLabel(job.client, job.department)}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(job.slug)}
                        aria-label={`Remove ${job.title}`}
                        className="-mr-1 -mt-0.5 rounded-md p-1 text-slate-400 transition-colors cursor-pointer hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200/80">
              {visibleRows.map((row) => {
                const vAlign = row.align === 'middle' ? 'align-middle' : 'align-top';
                return (
                  <tr key={row.label} className="transition-colors hover:bg-slate-50/50">
                    <th
                      scope="row"
                      className={`bg-slate-50/70 px-5 py-3.5 text-left ${vAlign} text-xs font-medium text-slate-500`}
                    >
                      {row.label}
                    </th>
                    {jobs.map((job) => (
                      <td
                        key={job.slug}
                        className={`border-l border-slate-200/80 px-5 py-3.5 text-left ${vAlign} text-[13px] text-slate-800`}
                      >
                        {row.render(job)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="md:hidden px-4 py-4">
            <div className={`grid gap-3 pb-4 ${isTwoRoles ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {jobs.map((job) => (
                <div key={job.slug} className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <IndustryArtwork
                      department={job.department}
                      title={job.title}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-slate-900">
                        <Link
                          to={`/jobs?job=${encodeURIComponent(job.slug)}`}
                          onClick={onClose}
                          className="hover:text-blue-700 hover:underline"
                        >
                          {job.title}
                        </Link>
                      </h3>
                      {getDisplayClientLabel(job.client, job.department) && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {getDisplayClientLabel(job.client, job.department)}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(job.slug)}
                    aria-label={`Remove ${job.title}`}
                    className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>

            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {visibleRows.map((row) => {
                const stacked =
                  !isTwoRoles ||
                  row.label === 'Overview' ||
                  row.label === 'Benefits' ||
                  row.label === 'Skills';
                return (
                  <div key={row.label} className="py-3.5 space-y-2">
                    <p className="text-xs font-medium text-slate-500">
                      {row.label}
                    </p>
                    <div className={`grid gap-3 ${stacked ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      {jobs.map((job) => (
                        <div key={job.slug} className="text-[13px] text-slate-800">
                          {stacked && (
                            <p className="mb-1 truncate text-[11px] font-medium text-slate-400">
                              {job.title}
                            </p>
                          )}
                          {row.render(job)}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modal, document.body)
    : modal;
}
