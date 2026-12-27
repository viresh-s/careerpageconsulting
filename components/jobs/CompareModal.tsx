import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CalendarBlank,
  Check,
  CheckCircle,
  Clock,
  MapPin,
  Scales,
  TrendUp,
  Users,
  X,
} from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import type { JobListing } from '@/types/job';

interface CompareModalProps {
  open: boolean;
  jobs: JobListing[];
  onClose: () => void;
  onRemove: (slug: string) => void;
}

interface CompareRowDef {
  key: string;
  label: string;
  helper?: string;
  diffKey: (job: JobListing) => string;
  render: (job: JobListing) => ReactNode;
}

interface CompareSectionDef {
  num: string;
  title: string;
  rows: CompareRowDef[];
}

function formatLpa(value: number): string {
  return `₹${Number.isInteger(value) ? value : value.toFixed(1)}L`;
}

function RoleArtwork({
  job,
  size = 'md',
}: {
  job: JobListing;
  size?: 'sm' | 'md';
}) {
  return (
    <IndustryArtwork
      department={job.department}
      title={job.title}
      size={size}
      className="shadow-sm"
    />
  );
}

export default function CompareModal({
  open,
  jobs,
  onClose,
  onRemove,
}: CompareModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

  const salaryMetrics = useMemo(() => {
    const mins = jobs.map((job) => job.salaryMinLpa);
    const maxs = jobs.map((job) => job.salaryMaxLpa);
    const rawMin = mins.length > 0 ? Math.min(...mins) : 0;
    const rawMax = maxs.length > 0 ? Math.max(...maxs) : 0;
    const domainMin = Math.max(0, Math.floor(rawMin / 5) * 5);
    const domainMax = Math.ceil(rawMax / 5) * 5 || rawMax || 1;
    const span = Math.max(domainMax - domainMin, 1);
    const hasSalaryDiff = new Set(maxs).size > 1;
    return {
      domainMin,
      domainMax,
      span,
      highestMax: rawMax,
      hasSalaryDiff,
    };
  }, [jobs]);

  const sharedSkillSet = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      const seen = new Set(job.skills.map((s) => s.toLowerCase()));
      for (const skill of seen) {
        counts.set(skill, (counts.get(skill) ?? 0) + 1);
      }
    }
    const shared = new Set<string>();
    for (const [skill, count] of counts.entries()) {
      if (count >= 2) shared.add(skill);
    }
    return shared;
  }, [jobs]);

  const sections = useMemo<CompareSectionDef[]>(() => {
    const { domainMin, span, highestMax, hasSalaryDiff } = salaryMetrics;

    return [
      {
        num: '01',
        title: 'Compensation',
        rows: [
          {
            key: 'salary',
            label: 'Annual Package',
            helper: `Scale: ${formatLpa(domainMin)}–${formatLpa(salaryMetrics.domainMax)}`,
            diffKey: (job) => `${job.salaryMinLpa}-${job.salaryMaxLpa}`,
            render: (job) => {
              const isTop =
                jobs.length >= 2 &&
                hasSalaryDiff &&
                job.salaryMaxLpa === highestMax;
              const startPct = Math.max(
                0,
                Math.min(100, ((job.salaryMinLpa - domainMin) / span) * 100)
              );
              const rawWidthPct = ((job.salaryMaxLpa - job.salaryMinLpa) / span) * 100;
              const widthPct = Math.max(10, Math.min(100 - startPct, rawWidthPct));
              const midpoint = (job.salaryMinLpa + job.salaryMaxLpa) / 2;

              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs sm:text-[13px] font-semibold tabular-nums ${
                        isTop
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-900'
                      }`}
                    >
                      {job.salaryLabel}
                    </span>
                    {isTop && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                        <TrendUp size={12} weight="bold" aria-hidden="true" />
                        Highest ceiling
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div
                      aria-hidden="true"
                      className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100"
                    >
                      <span
                        className={`absolute top-0 h-full rounded-full ${
                          isTop ? 'recruit-gradient' : 'bg-blue-200'
                        }`}
                        style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Midpoint {formatLpa(midpoint)} / yr
                    </p>
                  </div>
                </div>
              );
            },
          },
        ],
      },
      {
        num: '02',
        title: 'Role Details',
        rows: [
          {
            key: 'department',
            label: 'Vertical',
            diffKey: (job) => job.department,
            render: (job) => (
              <span className="text-[13px] font-medium text-blue-700">
                {job.department}
              </span>
            ),
          },
          {
            key: 'location',
            label: 'Location',
            diffKey: (job) => job.location,
            render: (job) => (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-800">
                <MapPin size={14} className="shrink-0 text-blue-700" aria-hidden="true" />
                {job.location}
              </span>
            ),
          },
          {
            key: 'workMode',
            label: 'Work Mode',
            diffKey: (job) => job.workMode,
            render: (job) => (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-800">
                {job.workMode}
              </span>
            ),
          },
          {
            key: 'jobType',
            label: 'Employment',
            diffKey: (job) => job.jobType,
            render: (job) => (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-700">
                <Briefcase size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                {job.jobType}
              </span>
            ),
          },
          {
            key: 'experience',
            label: 'Experience',
            diffKey: (job) => `${job.experienceYears}-${job.experienceLevel}`,
            render: (job) => (
              <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-800">
                <Clock size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                <span className="font-medium tabular-nums">{job.experienceYears}</span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 tabular-nums">
                  {job.experienceLevel}
                </span>
              </div>
            ),
          },
          {
            key: 'openings',
            label: 'Openings',
            diffKey: (job) => String(job.openings),
            render: (job) => (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-800 tabular-nums">
                <Users size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
              </span>
            ),
          },
          {
            key: 'posted',
            label: 'Posted',
            diffKey: (job) => job.postedAgo,
            render: (job) => (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-700">
                <CalendarBlank size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                {job.postedAgo}
              </span>
            ),
          },
        ],
      },
      {
        num: '03',
        title: 'Focus & Skills',
        rows: [
          {
            key: 'summary',
            label: 'Role Focus',
            diffKey: (job) => job.summary,
            render: (job) => (
              <p className="line-clamp-3 text-[13px] leading-relaxed text-slate-600">
                {job.summary}
              </p>
            ),
          },
          {
            key: 'skills',
            label: 'Core Skills',
            helper:
              sharedSkillSet.size > 0
                ? `${sharedSkillSet.size} shared`
                : 'No overlap',
            diffKey: (job) =>
              [...job.skills]
                .map((s) => s.toLowerCase())
                .sort()
                .join('|'),
            render: (job) => (
              <div className="flex flex-wrap gap-1.5">
                {job.skills.map((skill) => {
                  const isShared = sharedSkillSet.has(skill.toLowerCase());
                  return (
                    <span
                      key={skill}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        isShared
                          ? 'bg-blue-50 text-blue-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isShared && (
                        <Check
                          size={11}
                          weight="bold"
                          className="shrink-0 text-blue-700"
                          aria-hidden="true"
                        />
                      )}
                      {skill}
                    </span>
                  );
                })}
              </div>
            ),
          },
        ],
      },
      {
        num: '04',
        title: 'Benefits',
        rows: [
          {
            key: 'benefits',
            label: 'Highlights',
            diffKey: (job) => [...job.benefits].sort().join('|'),
            render: (job) => (
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                {job.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-1.5">
                    <CheckCircle
                      size={14}
                      weight="duotone"
                      className="mt-0.5 shrink-0 text-blue-700"
                      aria-hidden="true"
                    />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ],
      },
    ];
  }, [jobs, salaryMetrics, sharedSkillSet]);

  const rowDiffMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const section of sections) {
      for (const row of section.rows) {
        const distinctValues = new Set(jobs.map((job) => row.diffKey(job)));
        map.set(row.key, distinctValues.size > 1);
      }
    }
    return map;
  }, [sections, jobs]);

  const diffCount = useMemo(
    () => Array.from(rowDiffMap.values()).filter(Boolean).length,
    [rowDiffMap]
  );

  if (!open || jobs.length === 0) return null;

  const isOneRole = jobs.length === 1;
  const isTwoRoles = jobs.length === 2;
  const modalWidthClass = isOneRole
    ? 'max-w-2xl'
    : isTwoRoles
      ? 'max-w-4xl'
      : 'max-w-6xl';

  const desktopGridStyle: CSSProperties = {
    gridTemplateColumns: `minmax(136px, 168px) repeat(${jobs.length}, minmax(0, 1fr))`,
  };

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-3 sm:p-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
    >
      <div
        className={`animate-slide-up-sheet motion-reduce:animate-none flex max-h-[92vh] w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_32px_80px_-24px_rgba(7,66,201,0.34)] ${modalWidthClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Unified skylight modal header */}
        <div className="job-hero-wash shrink-0 border-b px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white/95 text-blue-700 shadow-sm"
              >
                <Scales size={20} weight="duotone" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="compare-modal-title"
                    className="text-xl sm:text-2xl font-medium tracking-[-0.03em] text-slate-900"
                  >
                    Compare <span className="job-gradient">Roles</span>
                  </h2>
                  <span className="rounded-full border border-slate-200 bg-white/90 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                    {jobs.length} {jobs.length === 1 ? 'role' : 'roles'}
                  </span>
                </div>
                {jobs.length >= 2 && (
                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    {diffCount} {diffCount === 1 ? 'difference' : 'differences'}
                    {' · '}
                    {sharedSkillSet.size > 0
                      ? `${sharedSkillSet.size} shared ${sharedSkillSet.size === 1 ? 'skill' : 'skills'}`
                      : 'Distinct skill sets'}
                  </p>
                )}
              </div>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-600 transition-colors cursor-pointer hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable editorial comparison body */}
        <div className="jobs-scroll flex-1 overflow-y-auto">
          {/* Desktop side-by-side matrix (md+) */}
          <div className="hidden md:block">
            <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-md">
              <div
                className="grid divide-x divide-slate-200/90 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                style={desktopGridStyle}
              >
                <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-50/80 px-3 py-4 text-center">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-700 shadow-sm"
                  >
                    <Scales size={18} weight="duotone" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                    Selected Roles
                  </span>
                </div>

                {jobs.map((job) => (
                  <div
                    key={job.slug}
                    className="flex h-full flex-col justify-between bg-white p-4 transition-colors hover:bg-slate-50/60"
                  >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <RoleArtwork job={job} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-blue-700">
                          {job.department}
                        </p>
                        <h3 className="mt-0.5 line-clamp-2 text-[14px] font-semibold leading-snug tracking-[-0.015em] text-slate-900">
                          <Link
                            to={`/jobs?job=${encodeURIComponent(job.slug)}`}
                            onClick={onClose}
                            className="transition-colors hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
                          >
                            {job.title}
                          </Link>
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(job.slug)}
                      aria-label={`Remove ${job.title}`}
                      className="rounded-full p-1 text-slate-400 transition-colors cursor-pointer hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-xs text-slate-600">
                    <span className="truncate">{job.location}</span>
                    <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                      {job.salaryLabel}
                    </span>
                  </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-5 px-6 py-5">
              {sections.map((section) => (
                <section key={section.num} className="space-y-2.5">
                  <div className="flex items-center gap-2 px-0.5">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-blue-700 text-[10px] font-bold tabular-nums text-white">
                      {section.num}
                    </span>
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-800">
                      {section.title}
                    </h3>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200/80">
                    {section.rows.map((row) => {
                      const isDiff = Boolean(rowDiffMap.get(row.key));
                      return (
                        <div
                          key={row.key}
                          className="grid divide-x divide-slate-200/80 transition-colors duration-150 hover:bg-blue-50/25"
                          style={desktopGridStyle}
                        >
                          <div className="bg-slate-50/70 p-3.5 sm:px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold text-slate-800">
                                {row.label}
                              </span>
                              {jobs.length >= 2 && !isDiff && (
                                <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600">
                                  Same
                                </span>
                              )}
                            </div>
                            {row.helper && (
                              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                                {row.helper}
                              </p>
                            )}
                          </div>

                          {jobs.map((job) => (
                            <div key={job.slug} className="min-w-0 p-3.5 sm:px-4">
                              {row.render(job)}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>

          {/* Mobile stacked comparison (< md) — zero horizontal table clipping on 375px */}
          <div className="md:hidden px-4 pt-4 pb-6 space-y-5">
            <div
              className={`grid gap-2.5 ${
                isTwoRoles ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {jobs.map((job) => (
                <div
                  key={job.slug}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <RoleArtwork job={job} size="sm" />
                    <button
                      type="button"
                      onClick={() => onRemove(job.slug)}
                      aria-label={`Remove ${job.title}`}
                      className="rounded-full p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.06em] text-blue-700 truncate">
                    {job.department}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-slate-900">
                    <Link
                      to={`/jobs?job=${encodeURIComponent(job.slug)}`}
                      onClick={onClose}
                      className="transition-colors hover:text-blue-700 hover:underline"
                    >
                      {job.title}
                    </Link>
                  </h3>
                </div>
              ))}
            </div>

            {sections.map((section) => (
              <section key={section.num} className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold tabular-nums text-blue-700">
                    {section.num}
                  </span>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-600">
                    {section.title}
                  </h3>
                </div>

                <div className="space-y-4">
                  {section.rows.map((row) => (
                    <div key={row.key} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          {row.label}
                        </span>
                        {row.helper && (
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {row.helper}
                          </span>
                        )}
                      </div>

                      {(() => {
                        const stackOnMobile =
                          !isTwoRoles ||
                          row.key === 'salary' ||
                          row.key === 'skills' ||
                          row.key === 'summary' ||
                          row.key === 'benefits';
                        return (
                          <div
                            className={`grid gap-2.5 ${
                              stackOnMobile ? 'grid-cols-1' : 'grid-cols-2'
                            }`}
                          >
                            {jobs.map((job) => (
                              <div
                                key={job.slug}
                                className="rounded-xl border border-slate-200 bg-white p-3"
                              >
                                {stackOnMobile && (
                                  <p className="mb-1.5 truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                    {job.title}
                                  </p>
                                )}
                                {row.render(job)}
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modal, document.body)
    : modal;
}
