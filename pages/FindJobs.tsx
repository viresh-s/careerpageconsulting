import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowCounterClockwise,
  Briefcase,
  CaretLeft,
  CaretRight,
  Scales,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import CompareModal from '@/components/jobs/CompareModal';
import JobCard from '@/components/jobs/JobCard';
import JobFiltersBar from '@/components/jobs/JobFiltersBar';
import JobPreviewPane from '@/components/jobs/JobPreviewPane';
import MobileJobDrawer from '@/components/jobs/MobileJobDrawer';
import { useJobLists } from '@/hooks/useJobLists';
import {
  clearClientCache,
  DEFAULT_JOBS_PAGE_SIZE,
  EMPTY_FILTERS,
  fetchJobById,
  fetchJobsPage,
  filterJobs,
  getAllAvailableSkills,
  getDepartmentCounts,
  peekCachedJobsPage,
  prefetchJobsPage,
} from '@/services/jobsApi';
import type {
  DepartmentVertical,
  ExperienceLevel,
  JobFilters,
  JobListing,
  JobType,
  WorkMode,
} from '@/types/job';

type ListView = 'all' | 'saved' | 'recent' | 'applied';

function formatShortAppliedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const SEARCH_DEBOUNCE_MS = 220;

function parsePositiveInt(value: string | null): number | null {
  if (!value) return null;
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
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

function toSearchParams(
  filters: JobFilters,
  page = 1,
  jobId?: string | null
): URLSearchParams {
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
  if (page > 1) params.set('page', String(page));
  if (jobId) params.set('job', jobId);
  return params;
}

function JobListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading openings" className="space-y-3">
      {Array.from({ length: 6 }, (_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="cpc-skeleton h-10 w-10 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2 pt-0.5">
              <div className="cpc-skeleton h-4 w-4/5 rounded-md" />
              <div className="cpc-skeleton-soft h-3 w-3/5 rounded-md" />
            </div>
            <div className="cpc-skeleton-soft h-7 w-7 shrink-0 rounded-full" />
          </div>
          <div className="mt-4 flex items-center justify-between sm:pl-[54px]">
            <div className="cpc-skeleton-soft h-3 w-28 rounded-md" />
            <div className="cpc-skeleton-soft h-6 w-16 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

function JobPreviewSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-3xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="job-hero-wash border-b p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="cpc-skeleton h-14 w-14 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="cpc-skeleton h-6 w-2/3 rounded-md" />
            <div className="cpc-skeleton-soft h-3.5 w-1/3 rounded-md" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="cpc-skeleton-soft h-7 w-32 rounded-lg" />
          <div className="cpc-skeleton-soft h-7 w-24 rounded-lg" />
          <div className="cpc-skeleton-soft h-7 w-20 rounded-lg" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="cpc-skeleton h-10 w-28 rounded-full" />
          <div className="cpc-skeleton-soft h-9 w-20 rounded-full" />
          <div className="cpc-skeleton-soft h-9 w-20 rounded-full" />
          <div className="cpc-skeleton-soft h-9 w-24 rounded-full" />
          <div className="cpc-skeleton-soft ml-auto h-6 w-28 rounded-full" />
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        <div className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="cpc-skeleton-soft h-2.5 w-16 rounded" />
              <div className="cpc-skeleton h-3.5 w-24 rounded" />
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="cpc-skeleton h-3 w-36 rounded" />
          <div className="space-y-2.5 pt-1">
            <div className="cpc-skeleton-soft h-3.5 w-full rounded" />
            <div className="cpc-skeleton-soft h-3.5 w-11/12 rounded" />
            <div className="cpc-skeleton-soft h-3.5 w-4/5 rounded" />
            <div className="cpc-skeleton-soft h-3.5 w-10/12 rounded" />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-3">
          <div className="cpc-skeleton h-3 w-28 rounded" />
          <div className="flex flex-wrap gap-2">
            <div className="cpc-skeleton-soft h-6 w-20 rounded-full" />
            <div className="cpc-skeleton-soft h-6 w-24 rounded-full" />
            <div className="cpc-skeleton-soft h-6 w-16 rounded-full" />
            <div className="cpc-skeleton-soft h-6 w-28 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FindJobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(
    () => filtersFromSearchParams(searchParams),
    [searchParams]
  );
  const currentPage = parsePositiveInt(searchParams.get('page')) ?? 1;
  const requestedJobId = searchParams.get('job');

  const [debouncedServerQuery, setDebouncedServerQuery] = useState({
    q: filters.query.trim(),
    location: filters.location.trim(),
  });
  const initialCached = useMemo(
    () =>
      peekCachedJobsPage({
        page: currentPage,
        pageSize: DEFAULT_JOBS_PAGE_SIZE,
        q: filters.query.trim(),
        location: filters.location.trim(),
      }),
    // Only hydrate synchronously on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const requestedView = searchParams.get('view');
  const [view, setView] = useState<ListView>(() =>
    requestedView === 'applied' ? 'applied' : 'all'
  );
  const [jobs, setJobs] = useState<JobListing[]>(() => initialCached?.result.jobs ?? []);
  const [jobCache, setJobCache] = useState<Record<string, JobListing>>(() => {
    const map: Record<string, JobListing> = {};
    for (const item of initialCached?.result.jobs ?? []) map[item.id] = item;
    return map;
  });
  const [totalJobs, setTotalJobs] = useState(() => initialCached?.result.total ?? 0);
  const [totalPages, setTotalPages] = useState(() => initialCached?.result.totalPages ?? 0);
  const [hasMore, setHasMore] = useState(() => initialCached?.result.hasMore ?? false);
  const [isLoading, setIsLoading] = useState(() => !initialCached?.isFresh);
  const [isSwitchingPage, setIsSwitchingPage] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [closedJobNotice, setClosedJobNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => initialCached?.result.jobs[0]?.id ?? null
  );
  const [mobileJob, setMobileJob] = useState<JobListing | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const listTopRef = useRef<HTMLDivElement>(null);
  const fetchedDetailIdsRef = useRef<Set<string>>(new Set());

  const {
    savedSlugs,
    recentSlugs,
    compareSlugs,
    appliedRecords,
    compareNotice,
    isSaved,
    isCompared,
    isApplied,
    getAppliedRecord,
    toggleSave,
    recordView,
    toggleCompare,
    removeCompare,
    clearCompare,
  } = useJobLists();

  const mergeIntoCache = useCallback((items: JobListing[]) => {
    if (items.length === 0) return;
    setJobCache((prev) => {
      const next = { ...prev };
      for (const item of items) {
        next[item.id] = item;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    document.title = 'Find Jobs | Careerpage Consulting';
  }, []);

  useEffect(() => {
    if (requestedView === 'applied') setView('applied');
  }, [requestedView]);

  useEffect(() => {
    const nextQ = filters.query.trim();
    const nextLocation = filters.location.trim();
    const timer = window.setTimeout(() => {
      setDebouncedServerQuery((prev) =>
        prev.q === nextQ && prev.location === nextLocation
          ? prev
          : { q: nextQ, location: nextLocation }
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [filters.query, filters.location]);

  useEffect(() => {
    let active = true;
    const targetCache = peekCachedJobsPage({
      page: currentPage,
      pageSize: DEFAULT_JOBS_PAGE_SIZE,
      q: debouncedServerQuery.q,
      location: debouncedServerQuery.location,
    });

    if (targetCache) {
      setJobs(targetCache.result.jobs);
      setTotalJobs(targetCache.result.total);
      setTotalPages(targetCache.result.totalPages);
      setHasMore(targetCache.result.hasMore);
      mergeIntoCache(targetCache.result.jobs);
      setLoadError(null);
      setIsSwitchingPage(false);

      if (targetCache.isFresh) {
        setIsLoading(false);
        if (targetCache.result.hasMore) {
          prefetchJobsPage({
            page: currentPage + 1,
            pageSize: DEFAULT_JOBS_PAGE_SIZE,
            q: debouncedServerQuery.q,
            location: debouncedServerQuery.location,
          });
        }
        return () => {
          active = false;
        };
      }
    } else {
      setIsSwitchingPage(true);
    }

    setIsLoading(true);
    setLoadError(null);

    fetchJobsPage({
      page: currentPage,
      pageSize: DEFAULT_JOBS_PAGE_SIZE,
      q: debouncedServerQuery.q,
      location: debouncedServerQuery.location,
    })
      .then((result) => {
        if (!active) return;
        if (result.error) {
          setLoadError(result.error);
          if (result.jobs.length === 0 && !targetCache) {
            setJobs([]);
            setTotalJobs(0);
            setTotalPages(0);
            setHasMore(false);
          }
          return;
        }
        setJobs(result.jobs);
        setTotalJobs(result.total);
        setTotalPages(result.totalPages);
        setHasMore(result.hasMore);
        mergeIntoCache(result.jobs);

        if (result.hasMore) {
          prefetchJobsPage({
            page: currentPage + 1,
            pageSize: DEFAULT_JOBS_PAGE_SIZE,
            q: debouncedServerQuery.q,
            location: debouncedServerQuery.location,
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Could not load jobs right now. Please try again.');
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
          setIsSwitchingPage(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    currentPage,
    debouncedServerQuery.q,
    debouncedServerQuery.location,
    reloadToken,
    mergeIntoCache,
  ]);

  useEffect(() => {
    if (!requestedJobId) {
      setClosedJobNotice(null);
      return;
    }
    const existing =
      jobs.find((job) => job.id === requestedJobId) ?? jobCache[requestedJobId];
    if (existing) {
      setClosedJobNotice(null);
      setSelectedId(existing.id);
      recordView(existing.id);
      if (
        typeof window !== 'undefined' &&
        !window.matchMedia('(min-width: 1024px)').matches
      ) {
        setMobileJob(existing);
      }
      return;
    }
    if (isLoading || fetchedDetailIdsRef.current.has(requestedJobId)) return;

    fetchedDetailIdsRef.current.add(requestedJobId);
    const controller = new AbortController();

    fetchJobById(requestedJobId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result.closed) {
          setClosedJobNotice('This role has closed and is no longer accepting applications.');
          return;
        }
        if (result.job) {
          setClosedJobNotice(null);
          mergeIntoCache([result.job]);
          setSelectedId(result.job.id);
          recordView(result.job.id);
          if (
            typeof window !== 'undefined' &&
            !window.matchMedia('(min-width: 1024px)').matches
          ) {
            setMobileJob(result.job);
          }
        }
      })
      .catch(() => {
        // Ignore aborted detail lookup.
      });

    return () => controller.abort();
  }, [requestedJobId, jobs, jobCache, isLoading, recordView, mergeIntoCache]);

  const allKnownJobs = useMemo(() => {
    const map = new Map<string, JobListing>();
    for (const job of Object.values(jobCache)) map.set(job.id, job);
    for (const job of jobs) map.set(job.id, job);
    return Array.from(map.values());
  }, [jobCache, jobs]);

  const showVerticalFilter = useMemo(
    () => allKnownJobs.some((job) => Boolean(job.department)),
    [allKnownJobs]
  );
  const showSalaryFilter = useMemo(
    () => allKnownJobs.some((job) => Boolean(job.salaryLabel)),
    [allKnownJobs]
  );
  const showPostedFilter = useMemo(
    () => allKnownJobs.some((job) => Boolean(job.postedOn || job.postedDateIso)),
    [allKnownJobs]
  );

  const departmentCounts = useMemo(
    () => getDepartmentCounts(allKnownJobs),
    [allKnownJobs]
  );
  const availableSkills = useMemo(
    () => getAllAvailableSkills(allKnownJobs),
    [allKnownJobs]
  );
  const locationOptions = useMemo(() => {
    const cities = new Set<string>(['Remote']);
    for (const job of allKnownJobs) {
      if (job.location) cities.add(job.location);
    }
    return Array.from(cities).sort((a, b) => a.localeCompare(b));
  }, [allKnownJobs]);

  const savedJobs = useMemo(
    () =>
      savedSlugs
        .map((id) => jobCache[id])
        .filter((job): job is JobListing => Boolean(job)),
    [savedSlugs, jobCache]
  );

  const recentJobs = useMemo(
    () =>
      recentSlugs
        .map((id) => jobCache[id])
        .filter((job): job is JobListing => Boolean(job)),
    [recentSlugs, jobCache]
  );

  const compareJobs = useMemo(
    () =>
      compareSlugs
        .map((id) => jobCache[id])
        .filter((job): job is JobListing => Boolean(job)),
    [compareSlugs, jobCache]
  );

  const appliedJobs = useMemo<JobListing[]>(
    () =>
      appliedRecords.map((record) => {
        const cached = jobCache[record.id];
        if (cached) return cached;
        return {
          id: record.id,
          slug: record.id,
          title: record.title,
          client: record.client,
          location: record.location,
          workMode: record.workMode,
          jobType: record.jobType,
          experienceLevel: record.experienceLevel,
          experienceYears: record.experienceYears,
          skills: [],
          postedAgo: '',
          openings: null,
        };
      }),
    [appliedRecords, jobCache]
  );

  const baseJobs =
    view === 'saved'
      ? savedJobs
      : view === 'recent'
        ? recentJobs
        : view === 'applied'
          ? appliedJobs
          : jobs;

  const clientOnlyFilters = useMemo<JobFilters>(
    () =>
      view === 'all'
        ? { ...filters, query: '', location: '' }
        : filters,
    [filters, view]
  );

  const filteredJobs = useMemo(
    () => filterJobs(baseJobs, clientOnlyFilters),
    [baseJobs, clientOnlyFilters]
  );

  useEffect(() => {
    if (requestedJobId && jobCache[requestedJobId]) {
      const targetVisible = filteredJobs.some((job) => job.id === requestedJobId);
      if (targetVisible) return;
      if (view === 'all') {
        setSelectedId(requestedJobId);
        return;
      }
    }
    if (filteredJobs.length === 0) {
      setSelectedId(null);
      return;
    }
    const stillVisible = filteredJobs.some((job) => job.id === selectedId);
    if (!stillVisible) {
      setSelectedId(filteredJobs[0].id);
    }
  }, [filteredJobs, selectedId, requestedJobId, jobCache, view]);

  useEffect(() => {
    if (compareJobs.length < 2 && compareOpen) {
      setCompareOpen(false);
    }
  }, [compareJobs.length, compareOpen]);

  const selectedJob =
    filteredJobs.find((job) => job.id === selectedId) ??
    (selectedId ? jobCache[selectedId] : undefined) ??
    filteredJobs[0] ??
    null;

  function handleFiltersChange(next: JobFilters) {
    const serverChanged =
      next.query.trim() !== filters.query.trim() ||
      next.location.trim() !== filters.location.trim();
    const nextPage = serverChanged ? 1 : currentPage;
    setSearchParams(toSearchParams(next, nextPage), { replace: true });
  }

  function handleReset() {
    setSearchParams(new URLSearchParams(), { replace: true });
    setClosedJobNotice(null);
    if (view !== 'all') setView('all');
  }

  function handlePageChange(nextPage: number) {
    const bounded = Math.max(1, totalPages > 0 ? Math.min(totalPages, nextPage) : nextPage);
    if (bounded === currentPage) return;
    setSearchParams(toSearchParams(filters, bounded), { replace: false });
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectJob(job: JobListing) {
    setClosedJobNotice(null);
    setSelectedId(job.id);
    recordView(job.id);
    if (!job.description && !jobCache[job.id]) {
      void fetchJobById(job.id).then((res) => {
        if (res.job) mergeIntoCache([res.job]);
      });
    }
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileJob(job);
    }
  }

  function handleSelectSimilar(job: JobListing) {
    setClosedJobNotice(null);
    setView('all');
    setSelectedId(job.id);
    recordView(job.id);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      setMobileJob(job);
    }
  }

  function handleRetry() {
    clearClientCache();
    setReloadToken((prev) => prev + 1);
  }

  const hasClientFilters = Boolean(
    filters.department ||
      filters.workMode ||
      filters.jobType ||
      filters.experienceLevel ||
      filters.minSalaryLpa !== null ||
      filters.postedWithinDays !== null ||
      filters.skills.length > 0
  );

  const countLabel =
    view === 'all' && !hasClientFilters && totalJobs > 0
      ? totalJobs
      : filteredJobs.length;

  const emptyTitle =
    view === 'saved' && savedJobs.length === 0
      ? 'No saved roles yet'
      : view === 'recent' && recentJobs.length === 0
        ? 'No recently viewed roles'
        : view === 'applied' && appliedJobs.length === 0
          ? 'No applied roles yet'
          : totalJobs === 0 && !filters.query.trim() && !filters.location.trim() && !hasClientFilters
            ? 'No open positions right now'
            : 'No matching openings right now';

  const emptyText =
    view === 'saved' && savedJobs.length === 0
      ? 'Bookmark any role while browsing to keep it ready here.'
      : view === 'recent' && recentJobs.length === 0
        ? 'Select a role to view its details and it will appear here.'
        : view === 'applied' && appliedJobs.length === 0
          ? 'Roles you apply to from this browser will stay listed in your history here.'
          : totalJobs === 0 && !filters.query.trim() && !filters.location.trim() && !hasClientFilters
            ? 'New opportunities are posted regularly. Please check back shortly.'
            : 'Try clearing a filter or broadening your search or city.';

  const showInitialSkeleton =
    view === 'all' && ((isLoading && jobs.length === 0) || isSwitchingPage);
  const showOutageState =
    view === 'all' && !isLoading && Boolean(loadError) && jobs.length === 0;
  const showPagination = view === 'all' && totalPages > 1;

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
          locationOptions={locationOptions}
          totalCount={totalJobs || jobs.length}
          showVerticalFilter={showVerticalFilter}
          showSalaryFilter={showSalaryFilter}
          showPostedFilter={showPostedFilter}
          onChange={handleFiltersChange}
          onReset={handleReset}
        />
      </div>

      {closedJobNotice && (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-slate-800"
        >
          <span>{closedJobNotice}</span>
          <button
            type="button"
            onClick={() => {
              setClosedJobNotice(null);
              setSearchParams(toSearchParams(filters, currentPage), { replace: true });
            }}
            aria-label="Dismiss closed role notice"
            className="rounded-md p-1 text-slate-500 transition-colors hover:bg-blue-100 hover:text-slate-900"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {loadError && jobs.length > 0 && view === 'all' && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <span className="inline-flex items-center gap-2">
            <WarningCircle size={17} weight="duotone" aria-hidden="true" />
            {loadError}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
          >
            <ArrowCounterClockwise size={13} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      <div
        ref={listTopRef}
        className="mt-7 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 scroll-mt-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          {!showInitialSkeleton && !showOutageState && (
            <p>
              Showing{' '}
              <strong className="font-semibold text-slate-900 tabular-nums">
                {countLabel}
              </strong>{' '}
              {countLabel === 1 ? 'opening' : 'openings'}
              {isLoading && (
                <span className="ml-2 text-xs text-slate-400">Updating...</span>
              )}
            </p>
          )}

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
                ['all', 'All Roles', totalJobs || jobs.length],
                ['saved', 'Saved', savedJobs.length],
                ['recent', 'Recent', recentJobs.length],
                ['applied', 'Applied', appliedJobs.length],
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

      {showInitialSkeleton ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <JobListSkeleton />
          </div>
          <div className="hidden lg:col-span-8 lg:block">
            <JobPreviewSkeleton />
          </div>
        </div>
      ) : showOutageState ? (
        <div className="job-panel-wash mt-5 rounded-3xl border p-12 md:p-14 text-center space-y-4">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-blue-700 shadow-sm">
            <WarningCircle size={22} weight="duotone" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Could not load roles right now
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {loadError}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
          >
            <ArrowCounterClockwise size={15} aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="job-panel-wash mt-5 rounded-3xl border p-12 md:p-14 text-center space-y-4">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-blue-700 shadow-sm">
            <Briefcase size={22} weight="duotone" aria-hidden="true" />
          </span>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {emptyTitle}
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {emptyText}
          </p>
          {(view !== 'all' || filters.query || filters.location || hasClientFilters) && (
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
          )}
        </div>
      ) : (
        <div
          className={`mt-5 grid gap-5 lg:grid-cols-12 lg:items-start transition-opacity ${
            isLoading ? 'opacity-65' : 'opacity-100'
          }`}
        >
          <div
            aria-label="Job listings"
            className="jobs-scroll space-y-3 lg:col-span-4 lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto lg:pr-2"
          >
            {filteredJobs.map((job) => {
              const record = getAppliedRecord(job.id);
              const appliedLabel =
                view === 'applied' && record
                  ? [
                      formatShortAppliedDate(record.appliedAtIso)
                        ? `Applied ${formatShortAppliedDate(record.appliedAtIso)}`
                        : '',
                      record.applicationId ? `#${record.applicationId}` : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : undefined;

              return (
                <JobCard
                  key={job.id}
                  job={job}
                  selected={selectedJob?.id === job.id}
                  onSelect={handleSelectJob}
                  saved={isSaved(job.id)}
                  onToggleSave={toggleSave}
                  compared={isCompared(job.id)}
                  onToggleCompare={toggleCompare}
                  applied={Boolean(record)}
                  appliedLabel={appliedLabel}
                />
              );
            })}

            {showPagination && (
              <nav
                aria-label="Job list pagination"
                className="flex items-center justify-between gap-2 pt-2 pb-1"
              >
                <button
                  type="button"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <CaretLeft size={13} weight="bold" aria-hidden="true" />
                  Prev
                </button>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={(!hasMore && currentPage >= totalPages) || isLoading}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Next
                  <CaretRight size={13} weight="bold" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>

          {selectedJob && (
            <div className="jobs-scroll hidden lg:col-span-8 lg:sticky lg:top-6 lg:block lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto lg:pr-1">
              <JobPreviewPane
                job={selectedJob}
                allJobs={allKnownJobs}
                saved={isSaved(selectedJob.id)}
                onToggleSave={toggleSave}
                compared={isCompared(selectedJob.id)}
                onToggleCompare={toggleCompare}
                onSelectSimilar={handleSelectSimilar}
                applied={isApplied(selectedJob.id)}
                appliedDateLabel={
                  getAppliedRecord(selectedJob.id)
                    ? formatShortAppliedDate(getAppliedRecord(selectedJob.id)!.appliedAtIso)
                    : null
                }
              />
            </div>
          )}
        </div>
      )}

      <MobileJobDrawer
        job={mobileJob}
        onClose={() => setMobileJob(null)}
        saved={mobileJob ? isSaved(mobileJob.id) : false}
        onToggleSave={toggleSave}
        compared={mobileJob ? isCompared(mobileJob.id) : false}
        onToggleCompare={toggleCompare}
        onSelectSimilar={handleSelectSimilar}
        allJobs={allKnownJobs}
        applied={mobileJob ? isApplied(mobileJob.id) : false}
        appliedDateLabel={
          mobileJob && getAppliedRecord(mobileJob.id)
            ? formatShortAppliedDate(getAppliedRecord(mobileJob.id)!.appliedAtIso)
            : null
        }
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
