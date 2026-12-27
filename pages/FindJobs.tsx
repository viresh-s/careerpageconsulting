import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, Scales, X } from '@phosphor-icons/react';
import CompareModal from '@/components/jobs/CompareModal';
import JobCard from '@/components/jobs/JobCard';
import JobFiltersBar from '@/components/jobs/JobFiltersBar';
import JobPreviewPane from '@/components/jobs/JobPreviewPane';
import MobileJobDrawer from '@/components/jobs/MobileJobDrawer';
import { MOCK_JOBS } from '@/data/mockJobs';
import { useJobLists } from '@/hooks/useJobLists';
import {
  EMPTY_FILTERS,
  filterJobs,
  getAllAvailableSkills,
  getDepartmentCounts,
} from '@/services/jobsApi';
import type {
  DepartmentVertical,
  ExperienceLevel,
  JobFilters,
  JobListing,
  JobType,
  WorkMode,
} from '@/types/job';

type ListView = 'all' | 'saved' | 'recent';

const PAGE_BATCH_SIZE = 8;

function parsePositiveInt(value: string | null): number | null {
  if (!value) return null;
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function filtersFromSearchParams(params: URLSearchParams): JobFilters {
  const skillsRaw = params.get('skills');
  return {
    query: params.get('q') ?? '',
    location: params.get('location') ?? '',
    department: (params.get('department') as DepartmentVertical | null) ?? '',
    workMode: (params.get('mode') as WorkMode | null) ?? '',
    jobType: (params.get('type') as JobType | null) ?? '',
    experienceLevel: (params.get('exp') as ExperienceLevel | null) ?? '',
    minSalaryLpa: parsePositiveInt(params.get('salary')),
    postedWithinDays: parsePositiveInt(params.get('posted')),
    skills: skillsRaw ? skillsRaw.split(',').filter(Boolean) : [],
  };
}

function toSearchParams(filters: JobFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.location.trim()) params.set('location', filters.location.trim());
  if (filters.department) params.set('department', filters.department);
  if (filters.workMode) params.set('mode', filters.workMode);
  if (filters.jobType) params.set('type', filters.jobType);
  if (filters.experienceLevel) params.set('exp', filters.experienceLevel);
  if (filters.minSalaryLpa !== null) params.set('salary', String(filters.minSalaryLpa));
  if (filters.postedWithinDays !== null) params.set('posted', String(filters.postedWithinDays));
  if (filters.skills.length > 0) params.set('skills', filters.skills.join(','));
  return params;
}

export default function FindJobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(
    () => filtersFromSearchParams(searchParams),
    [searchParams]
  );

  const [view, setView] = useState<ListView>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    MOCK_JOBS[0]?.slug ?? null
  );
  const [mobileJob, setMobileJob] = useState<JobListing | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const {
    savedSlugs,
    recentSlugs,
    compareSlugs,
    compareNotice,
    isSaved,
    isCompared,
    toggleSave,
    recordView,
    toggleCompare,
    removeCompare,
    clearCompare,
  } = useJobLists();

  const departmentCounts = useMemo(() => getDepartmentCounts(MOCK_JOBS), []);
  const availableSkills = useMemo(() => getAllAvailableSkills(MOCK_JOBS), []);

  const savedJobs = useMemo(
    () =>
      savedSlugs
        .map((slug) => MOCK_JOBS.find((job) => job.slug === slug))
        .filter((job): job is JobListing => Boolean(job)),
    [savedSlugs]
  );

  const recentJobs = useMemo(
    () =>
      recentSlugs
        .map((slug) => MOCK_JOBS.find((job) => job.slug === slug))
        .filter((job): job is JobListing => Boolean(job)),
    [recentSlugs]
  );

  const compareJobs = useMemo(
    () =>
      compareSlugs
        .map((slug) => MOCK_JOBS.find((job) => job.slug === slug))
        .filter((job): job is JobListing => Boolean(job)),
    [compareSlugs]
  );

  const baseJobs = view === 'saved' ? savedJobs : view === 'recent' ? recentJobs : MOCK_JOBS;
  const filteredJobs = useMemo(
    () => filterJobs(baseJobs, filters),
    [baseJobs, filters]
  );

  const requestedJobSlug = searchParams.get('job');

  useEffect(() => {
    document.title = 'Find Jobs | Careerpage Consulting';
  }, []);

  useEffect(() => {
    if (!requestedJobSlug) return;
    const matched = MOCK_JOBS.find((job) => job.slug === requestedJobSlug);
    if (!matched) return;
    setSelectedSlug(matched.slug);
    recordView(matched.slug);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileJob(matched);
    }
  }, [requestedJobSlug, recordView]);

  useEffect(() => {
    setVisibleCount(PAGE_BATCH_SIZE);
  }, [filters, view]);

  useEffect(() => {
    if (filteredJobs.length === 0) {
      setSelectedSlug(null);
      return;
    }
    const stillVisible = filteredJobs.some((job) => job.slug === selectedSlug);
    if (!stillVisible) {
      setSelectedSlug(filteredJobs[0].slug);
    }
  }, [filteredJobs, selectedSlug]);

  useEffect(() => {
    if (compareJobs.length < 2 && compareOpen) {
      setCompareOpen(false);
    }
  }, [compareJobs.length, compareOpen]);

  const visibleJobs = filteredJobs.slice(0, visibleCount);
  const selectedJob =
    filteredJobs.find((job) => job.slug === selectedSlug) ??
    filteredJobs[0] ??
    null;

  function handleFiltersChange(next: JobFilters) {
    setSearchParams(toSearchParams(next), { replace: true });
  }

  function handleReset() {
    setSearchParams(new URLSearchParams(), { replace: true });
    if (view !== 'all') setView('all');
  }

  function handleSelectJob(job: JobListing) {
    setSelectedSlug(job.slug);
    recordView(job.slug);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileJob(job);
    }
  }

  function handleSelectSimilar(job: JobListing) {
    setView('all');
    setSearchParams(new URLSearchParams(), { replace: true });
    setSelectedSlug(job.slug);
    recordView(job.slug);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileJob(job);
    }
  }

  const emptyTitle =
    view === 'saved' && savedJobs.length === 0
      ? 'No saved roles yet'
      : view === 'recent' && recentJobs.length === 0
        ? 'No recently viewed roles'
        : 'No matching openings right now';

  const emptyText =
    view === 'saved' && savedJobs.length === 0
      ? 'Bookmark any role while browsing to keep it ready here.'
      : view === 'recent' && recentJobs.length === 0
        ? 'Select a role to view its details and it will appear here.'
        : 'Try clearing a filter or broadening your salary, date, or city selection.';

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 pb-16 pt-8 sm:pt-12 md:pt-16">
      <header
        style={{ opacity: 0, animationDelay: '0.08s' }}
        className="animate-fade-in-up mb-8 border-b border-slate-200 pb-8"
      >
        <h1 className="max-w-4xl text-[clamp(2.25rem,5vw,4rem)] font-medium leading-[1.06] tracking-[-0.045em] text-slate-900">
          Find your <span className="job-gradient">next career move.</span>
        </h1>
      </header>

      <div
        style={{ opacity: 0, animationDelay: '0.16s' }}
        className="animate-fade-in-up"
      >
        <JobFiltersBar
          filters={filters}
          departmentCounts={departmentCounts}
          availableSkills={availableSkills}
          totalCount={MOCK_JOBS.length}
          onChange={handleFiltersChange}
          onReset={handleReset}
        />
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <p>
            Showing{' '}
            <strong className="font-semibold text-slate-900 tabular-nums">
              {filteredJobs.length}
            </strong>{' '}
            {filteredJobs.length === 1 ? 'opening' : 'openings'}
          </p>

          {compareNotice && (
            <span
              role="status"
              className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800"
            >
              {compareNotice}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {compareJobs.length > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                disabled={compareJobs.length < 2}
                onClick={() => setCompareOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all tabular-nums ${
                  compareJobs.length >= 2
                    ? 'recruit-gradient text-white hover:brightness-110 cursor-pointer'
                    : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Scales size={13} weight="duotone" aria-hidden="true" />
                {compareJobs.length >= 2
                  ? `Compare (${compareJobs.length})`
                  : 'Compare (1/3)'}
              </button>
              <button
                type="button"
                onClick={clearCompare}
                aria-label="Clear selected comparison roles"
                title="Clear comparison selection"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X size={12} weight="bold" />
              </button>
            </div>
          )}

          <div
            role="group"
            aria-label="Job list view"
            className="no-scrollbar inline-flex max-w-full flex-nowrap items-center overflow-x-auto rounded-lg bg-slate-100 p-1 text-xs"
          >
            {(
              [
                ['all', 'All Roles', MOCK_JOBS.length],
                ['saved', 'Saved', savedJobs.length],
                ['recent', 'Recent', recentJobs.length],
              ] as const
            ).map(([id, label, count], idx) => {
              const active = view === id;
              return (
                <div key={id} className="inline-flex shrink-0 items-center">
                  {idx > 0 && (
                    <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-slate-300" />
                  )}
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setView(id)}
                    className={`whitespace-nowrap rounded-md px-2.5 sm:px-3 py-2 sm:py-1.5 transition-colors tabular-nums ${
                      active
                        ? 'bg-white font-semibold text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                    <span className={active ? 'ml-1 text-blue-700' : 'ml-1 text-slate-400'}>
                      ({count})
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="job-panel-wash mt-5 rounded-3xl border p-12 md:p-14 text-center space-y-4">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-blue-700 shadow-sm">
            <Briefcase size={22} weight="duotone" />
          </span>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {emptyTitle}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {emptyText}
          </p>
          <button
            type="button"
            onClick={() => {
              setView('all');
              handleFiltersChange(EMPTY_FILTERS);
            }}
            className="inline-flex items-center justify-center rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
          >
            {view === 'all' ? 'Reset all filters' : 'Browse all roles'}
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start">
          <div
            aria-label="Job listings"
            className="jobs-scroll space-y-3 lg:col-span-5 lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto lg:pr-2"
          >
            {visibleJobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                selected={selectedJob?.slug === job.slug}
                onSelect={handleSelectJob}
                saved={isSaved(job.slug)}
                onToggleSave={toggleSave}
                compared={isCompared(job.slug)}
                onToggleCompare={toggleCompare}
              />
            ))}

            {visibleCount < filteredJobs.length && (
              <div className="pt-2 pb-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_BATCH_SIZE)}
                  className="w-full rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:border-blue-700 hover:bg-blue-50/40 hover:text-blue-700"
                >
                  Show more roles ({filteredJobs.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>

          {selectedJob && (
            <div className="jobs-scroll hidden lg:col-span-7 lg:sticky lg:top-6 lg:block lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto lg:pr-1">
              <JobPreviewPane
                job={selectedJob}
                saved={isSaved(selectedJob.slug)}
                onToggleSave={toggleSave}
                compared={isCompared(selectedJob.slug)}
                onToggleCompare={toggleCompare}
                onSelectSimilar={handleSelectSimilar}
              />
            </div>
          )}
        </div>
      )}

      <MobileJobDrawer
        job={mobileJob}
        onClose={() => setMobileJob(null)}
        saved={mobileJob ? isSaved(mobileJob.slug) : false}
        onToggleSave={toggleSave}
        compared={mobileJob ? isCompared(mobileJob.slug) : false}
        onToggleCompare={toggleCompare}
        onSelectSimilar={handleSelectSimilar}
      />

      <CompareModal
        open={compareOpen}
        jobs={compareJobs}
        onClose={() => setCompareOpen(false)}
        onRemove={removeCompare}
      />
    </main>
  );
}
