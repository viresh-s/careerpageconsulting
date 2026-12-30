import { getCleanPlainSummary } from '@/services/descriptionParser';
import type {
  ApiFieldErrors,
  ApiJob,
  ApiJobResponse,
  ApiJobsResponse,
  DepartmentVertical,
  ExperienceLevel,
  JobApplicationInput,
  JobDetailResult,
  JobFilters,
  JobListing,
  JobsPageQuery,
  JobsPageResult,
  SimilarJobMatch,
  SubmitApplicationResult,
  WorkMode,
} from '@/types/job';

const CAREERS_API_BASE = '/api/careers';
export const DEFAULT_JOBS_PAGE_SIZE = 20;
export const MAX_JOBS_PAGE_SIZE = 50;
const APPLICATION_SOURCE = 'careerpage.in';
const MAX_RETRY_WAIT_MS = 5_000;
const SERVER_RETRY_DELAY_MS = 600;
const CLIENT_CACHE_FRESH_MS = 60_000;
const CLIENT_CACHE_STALE_MS = 300_000;
const MAX_CLIENT_PAGE_CACHE = 24;
const SESSION_PAGE1_KEY = 'cpc_jobs_page1_cache_v1';
const SESSION_CACHE_MAX_AGE_MS = 180_000;

interface CachedEntry<T> {
  value: T;
  cachedAt: number;
}

const pageCache = new Map<string, CachedEntry<JobsPageResult>>();
const detailCache = new Map<string, CachedEntry<JobListing>>();
const inFlightPages = new Map<string, Promise<JobsPageResult>>();
const inFlightDetails = new Map<string, Promise<JobDetailResult>>();

function buildPageCacheKey(page: number, pageSize: number, q: string, location: string): string {
  return `${page}|${pageSize}|${q.trim().toLowerCase()}|${location.trim().toLowerCase()}`;
}

function getFreshOrStale<T>(
  map: Map<string, CachedEntry<T>>,
  key: string
): { value: T; isFresh: boolean } | null {
  const entry = map.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.cachedAt;
  if (age > CLIENT_CACHE_STALE_MS) {
    map.delete(key);
    return null;
  }
  return { value: entry.value, isFresh: age <= CLIENT_CACHE_FRESH_MS };
}

function writePageCache(key: string, value: JobsPageResult) {
  if (pageCache.has(key)) pageCache.delete(key);
  pageCache.set(key, { value, cachedAt: Date.now() });
  while (pageCache.size > MAX_CLIENT_PAGE_CACHE) {
    const oldestKey = pageCache.keys().next().value;
    if (oldestKey === undefined) break;
    pageCache.delete(oldestKey);
  }
  const now = Date.now();
  for (const job of value.jobs) {
    detailCache.set(job.id, { value: job, cachedAt: now });
  }
  if (
    typeof window !== 'undefined' &&
    key === buildPageCacheKey(1, DEFAULT_JOBS_PAGE_SIZE, '', '')
  ) {
    try {
      window.sessionStorage.setItem(
        SESSION_PAGE1_KEY,
        JSON.stringify({ value, cachedAt: now })
      );
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }
  }
}

export function clearClientCache() {
  pageCache.clear();
  detailCache.clear();
  inFlightPages.clear();
  inFlightDetails.clear();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(SESSION_PAGE1_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}

export function peekCachedJobsPage(query: {
  page?: number;
  pageSize?: number;
  q?: string;
  location?: string;
}): { result: JobsPageResult; isFresh: boolean } | null {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(
    MAX_JOBS_PAGE_SIZE,
    Math.max(1, Math.floor(query.pageSize ?? DEFAULT_JOBS_PAGE_SIZE))
  );
  const key = buildPageCacheKey(page, pageSize, query.q ?? '', query.location ?? '');
  const mem = getFreshOrStale(pageCache, key);
  if (mem) return { result: mem.value, isFresh: mem.isFresh };

  if (
    typeof window !== 'undefined' &&
    key === buildPageCacheKey(1, DEFAULT_JOBS_PAGE_SIZE, '', '')
  ) {
    try {
      const raw = window.sessionStorage.getItem(SESSION_PAGE1_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedEntry<JobsPageResult>;
        if (parsed?.value && Array.isArray(parsed.value.jobs)) {
          const age = Date.now() - Number(parsed.cachedAt || 0);
          if (age >= 0 && age <= SESSION_CACHE_MAX_AGE_MS) {
            pageCache.set(key, { value: parsed.value, cachedAt: parsed.cachedAt });
            for (const job of parsed.value.jobs) {
              if (!detailCache.has(job.id)) {
                detailCache.set(job.id, { value: job, cachedAt: parsed.cachedAt });
              }
            }
            return { result: parsed.value, isFresh: age <= CLIENT_CACHE_FRESH_MS };
          }
        }
      }
    } catch {
      // Ignore corrupt sessionStorage entry.
    }
  }
  return null;
}

export function peekCachedJobById(
  id: string
): { job: JobListing; isFresh: boolean } | null {
  const trimmed = id.trim();
  if (!trimmed) return null;
  const mem = getFreshOrStale(detailCache, trimmed);
  if (mem) return { job: mem.value, isFresh: mem.isFresh };

  const page1 = peekCachedJobsPage({ page: 1, pageSize: DEFAULT_JOBS_PAGE_SIZE });
  const fromPage1 = page1?.result.jobs.find((job) => job.id === trimmed);
  if (fromPage1) {
    return { job: fromPage1, isFresh: page1!.isFresh };
  }
  return null;
}

export function prefetchJobsPage(query: Omit<JobsPageQuery, 'signal'>) {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(
    MAX_JOBS_PAGE_SIZE,
    Math.max(1, Math.floor(query.pageSize ?? DEFAULT_JOBS_PAGE_SIZE))
  );
  const existing = peekCachedJobsPage({
    page,
    pageSize,
    q: query.q,
    location: query.location,
  });
  if (existing?.isFresh) return;
  void fetchJobsPage({ page, pageSize, q: query.q, location: query.location }).catch(() => {});
}

export const EMPTY_FILTERS: JobFilters = {
  query: '',
  location: '',
  department: '',
  workMode: '',
  jobType: '',
  experienceLevel: '',
  minSalaryLpa: null,
  postedWithinDays: null,
  skills: [],
};

export function getDisplayClientLabel(
  client?: string | null,
  department?: string | null
): string {
  const cleanedClient = (client ?? '').trim();
  if (cleanedClient && cleanedClient.toLowerCase() !== 'confidential') {
    return cleanedClient;
  }
  return (department ?? '').trim();
}

function normalizeWorkMode(raw?: string | null): WorkMode | '' {
  const value = (raw ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (value === 'remote' || value === 'wfh' || value === 'workfromhome') return 'Remote';
  if (value === 'hybrid') return 'Hybrid';
  if (value === 'onsite' || value === 'office' || value === 'inoffice') return 'On-site';
  return '';
}

function normalizeJobType(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  const compact = trimmed.toLowerCase().replace(/[\s_-]+/g, '');
  if (compact === 'fulltime') return 'Full-time';
  if (compact === 'parttime') return 'Part-time';
  if (compact === 'contract' || compact === 'contractor') return 'Contract';
  if (compact === 'internship' || compact === 'intern') return 'Internship';
  return trimmed;
}

function formatExperienceYears(
  min?: number | null,
  max?: number | null
): string {
  const hasMin = typeof min === 'number' && Number.isFinite(min) && min >= 0;
  const hasMax = typeof max === 'number' && Number.isFinite(max) && max >= 0;
  if (hasMin && hasMax) {
    return min === max ? `${min} yrs` : `${min}–${max} yrs`;
  }
  if (hasMin) return `${min}+ yrs`;
  if (hasMax) return `Up to ${max} yrs`;
  return '';
}

function deriveExperienceLevel(
  min?: number | null,
  max?: number | null
): ExperienceLevel | '' {
  const anchor =
    typeof min === 'number' && Number.isFinite(min)
      ? min
      : typeof max === 'number' && Number.isFinite(max)
        ? max
        : null;
  if (anchor === null || anchor < 0) return '';
  if (anchor <= 2) return '0-2 yrs';
  if (anchor <= 5) return '3-5 yrs';
  if (anchor < 10) return '6-10 yrs';
  return '10+ yrs';
}

function parseIsoDayUtc(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month, day);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function formatPostedAgo(postedOn?: string | null): string {
  if (!postedOn) return '';
  const postedUtc = parseIsoDayUtc(postedOn);
  if (postedUtc === null) return '';

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.max(0, Math.floor((todayUtc - postedUtc) / 86_400_000));

  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (days < 30) return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}

export function mapApiJobToListing(apiJob: ApiJob): JobListing {
  const id = String(apiJob.id);
  const experienceMin =
    typeof apiJob.experience_min === 'number' && Number.isFinite(apiJob.experience_min)
      ? apiJob.experience_min
      : null;
  const experienceMax =
    typeof apiJob.experience_max === 'number' && Number.isFinite(apiJob.experience_max)
      ? apiJob.experience_max
      : null;
  const postedOn =
    typeof apiJob.posted_on === 'string' && apiJob.posted_on.trim()
      ? apiJob.posted_on.trim()
      : null;
  const description =
    typeof apiJob.description === 'string' ? apiJob.description.trim() : '';
  const client = typeof apiJob.client === 'string' ? apiJob.client.trim() : '';
  const openings =
    typeof apiJob.openings === 'number' && Number.isFinite(apiJob.openings)
      ? apiJob.openings
      : null;
  const skills = Array.isArray(apiJob.skills)
    ? apiJob.skills
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
    : [];

  return {
    id,
    slug: id,
    title: apiJob.title.trim(),
    client: client || undefined,
    location: typeof apiJob.location === 'string' ? apiJob.location.trim() : '',
    workMode: normalizeWorkMode(apiJob.work_location_type),
    jobType: normalizeJobType(apiJob.job_type),
    experienceLevel: deriveExperienceLevel(experienceMin, experienceMax),
    experienceYears: formatExperienceYears(experienceMin, experienceMax),
    experienceMin,
    experienceMax,
    skills,
    postedAgo: formatPostedAgo(postedOn),
    postedOn,
    postedDateIso: postedOn ?? undefined,
    openings,
    description: description || undefined,
    summary: description ? getCleanPlainSummary(description) : undefined,
  };
}

export function getPostedAgeDays(job: JobListing): number {
  if (job.postedOn) {
    const parsedUtc = parseIsoDayUtc(job.postedOn);
    if (parsedUtc !== null) {
      const now = new Date();
      const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
      return Math.max(0, Math.floor((todayUtc - parsedUtc) / 86_400_000));
    }
  }
  const label = job.postedAgo.trim().toLowerCase();
  if (label === 'today' || label === 'just now') return 0;
  const match = label.match(/(\d+)\s*(hour|day|week|month)/);
  if (match) {
    const amount = Number(match[1]);
    const unit = match[2];
    if (unit === 'hour') return 0;
    if (unit === 'day') return amount;
    if (unit === 'week') return amount * 7;
    if (unit === 'month') return amount * 30;
  }
  if (job.postedDateIso) {
    const parsed = Date.parse(`${job.postedDateIso}T00:00:00`);
    if (!Number.isNaN(parsed)) {
      return Math.max(0, Math.floor((Date.now() - parsed) / 86_400_000));
    }
  }
  return Number.MAX_SAFE_INTEGER;
}

export function filterJobs(
  jobs: readonly JobListing[],
  filters: JobFilters
): JobListing[] {
  const queryNorm = filters.query.trim().toLowerCase();
  const locationNorm = filters.location.trim().toLowerCase();
  const jobTypeNorm = filters.jobType.trim().toLowerCase();

  return jobs.filter((job) => {
    if (filters.department && job.department !== filters.department) {
      return false;
    }
    if (filters.workMode && job.workMode !== filters.workMode) {
      return false;
    }
    if (jobTypeNorm && job.jobType.trim().toLowerCase() !== jobTypeNorm) {
      return false;
    }
    if (filters.experienceLevel && job.experienceLevel !== filters.experienceLevel) {
      return false;
    }
    if (
      filters.minSalaryLpa !== null &&
      (typeof job.salaryMaxLpa !== 'number' || job.salaryMaxLpa < filters.minSalaryLpa)
    ) {
      return false;
    }
    if (
      filters.postedWithinDays !== null &&
      getPostedAgeDays(job) > filters.postedWithinDays
    ) {
      return false;
    }
    if (locationNorm) {
      const locMatch =
        job.location.toLowerCase().includes(locationNorm) ||
        (locationNorm === 'remote' && job.workMode === 'Remote');
      if (!locMatch) return false;
    }
    if (filters.skills.length > 0) {
      const jobSkillsLower = job.skills.map((skill) => skill.toLowerCase());
      const hasAllSkills = filters.skills.every((selectedSkill) =>
        jobSkillsLower.includes(selectedSkill.toLowerCase())
      );
      if (!hasAllSkills) return false;
    }
    if (queryNorm) {
      const haystack = [
        job.title,
        job.client ?? '',
        job.department ?? '',
        job.location,
        job.description ?? '',
        job.summary ?? '',
        ...job.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(queryNorm)) return false;
    }
    return true;
  });
}

export function getDepartmentCounts(
  jobs: readonly JobListing[]
): Record<DepartmentVertical, number> {
  const counts: Record<DepartmentVertical, number> = {
    'BFSI & Fintech': 0,
    'Engineering & Manufacturing': 0,
    'KPO & Data Analytics': 0,
    'Technology & Consulting': 0,
    Hospitality: 0,
    'Retail & FMCG': 0,
  };
  for (const job of jobs) {
    if (job.department && Object.prototype.hasOwnProperty.call(counts, job.department)) {
      counts[job.department as DepartmentVertical] += 1;
    }
  }
  return counts;
}

export function getSimilarJobs(
  target: JobListing,
  jobs: readonly JobListing[],
  limit = 3
): SimilarJobMatch[] {
  const targetSkills = new Map(
    target.skills.map((skill) => [skill.toLowerCase(), skill])
  );

  return jobs
    .filter((candidate) => candidate.id !== target.id)
    .map((candidate) => {
      const sharedSkills = candidate.skills.filter((skill) =>
        targetSkills.has(skill.toLowerCase())
      );
      let score = sharedSkills.length * 3;
      if (target.department && candidate.department === target.department) score += 4;
      if (target.workMode && candidate.workMode === target.workMode) score += 1;
      if (target.experienceLevel && candidate.experienceLevel === target.experienceLevel) {
        score += 1;
      }
      if (
        target.location &&
        candidate.location.toLowerCase() === target.location.toLowerCase()
      ) {
        score += 1;
      }
      return { job: candidate, sharedSkills, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.sharedSkills.length - a.sharedSkills.length)
    .slice(0, limit);
}

export function getAllAvailableSkills(jobs: readonly JobListing[]): string[] {
  const seen = new Set<string>();
  for (const job of jobs) {
    for (const skill of job.skills) {
      seen.add(skill);
    }
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchJobsPage(query: JobsPageQuery = {}): Promise<JobsPageResult> {
  const page = Math.max(1, Math.floor(query.page ?? 1));
  const pageSize = Math.min(
    MAX_JOBS_PAGE_SIZE,
    Math.max(1, Math.floor(query.pageSize ?? DEFAULT_JOBS_PAGE_SIZE))
  );
  const q = (query.q ?? '').trim();
  const location = (query.location ?? '').trim();
  const cacheKey = buildPageCacheKey(page, pageSize, q, location);

  const cached = peekCachedJobsPage({ page, pageSize, q, location });
  if (cached?.isFresh) {
    return cached.result;
  }

  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  if (q) params.set('q', q);
  if (location) params.set('location', location);

  let sharedPromise = inFlightPages.get(cacheKey);
  if (!sharedPromise) {
    sharedPromise = (async (): Promise<JobsPageResult> => {
      let response: Response;
      try {
        response = await fetch(`${CAREERS_API_BASE}/jobs?${params.toString()}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch {
        return {
          jobs: [],
          page,
          pageSize,
          total: 0,
          totalPages: 0,
          hasMore: false,
          error: 'Could not load jobs right now. Please check your connection and try again.',
        };
      }

      const data = await readJsonSafe<ApiJobsResponse>(response);

      if (!response.ok || !data || !Array.isArray(data.jobs)) {
        return {
          jobs: [],
          page,
          pageSize,
          total: 0,
          totalPages: 0,
          hasMore: false,
          error:
            data && typeof data.error === 'string' && data.error.trim()
              ? data.error.trim()
              : 'Could not load jobs right now. Please try again.',
        };
      }

      const hasOutageError = typeof data.error === 'string' && data.error.trim().length > 0;
      const jobs = data.jobs
        .filter((item): item is ApiJob => Boolean(item && item.id !== undefined && item.title))
        .map(mapApiJobToListing);

      const total = typeof data.total === 'number' && Number.isFinite(data.total)
        ? data.total
        : jobs.length;
      const resolvedPageSize =
        typeof data.page_size === 'number' && Number.isFinite(data.page_size)
          ? data.page_size
          : pageSize;
      const totalPages =
        typeof data.total_pages === 'number' && Number.isFinite(data.total_pages)
          ? data.total_pages
          : total > 0
            ? Math.ceil(total / resolvedPageSize)
            : 0;
      const resolvedPage =
        typeof data.page === 'number' && Number.isFinite(data.page) ? data.page : page;

      const result: JobsPageResult = {
        jobs,
        page: resolvedPage,
        pageSize: resolvedPageSize,
        total,
        totalPages,
        hasMore: Boolean(data.has_more ?? resolvedPage < totalPages),
        error: hasOutageError ? data.error!.trim() : null,
      };

      if (!hasOutageError) {
        writePageCache(cacheKey, result);
      }
      return result;
    })();

    inFlightPages.set(cacheKey, sharedPromise);
    sharedPromise.finally(() => {
      inFlightPages.delete(cacheKey);
    });
  }

  return sharedPromise;
}

export async function fetchJobs(filters: JobFilters): Promise<JobListing[]> {
  const result = await fetchJobsPage({
    page: 1,
    pageSize: DEFAULT_JOBS_PAGE_SIZE,
    q: filters.query,
    location: filters.location,
  });
  if (result.error) return [];
  return filterJobs(result.jobs, filters);
}

export async function fetchJobById(
  id: string,
  _signal?: AbortSignal
): Promise<JobDetailResult> {
  const trimmed = id.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { job: null, closed: true, error: null };
  }

  const cached = peekCachedJobById(trimmed);
  if (cached?.isFresh) {
    return { job: cached.job, closed: false, error: null };
  }

  let sharedPromise = inFlightDetails.get(trimmed);
  if (!sharedPromise) {
    sharedPromise = (async (): Promise<JobDetailResult> => {
      let response: Response;
      try {
        response = await fetch(`${CAREERS_API_BASE}/jobs/${encodeURIComponent(trimmed)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
      } catch {
        return {
          job: null,
          closed: false,
          error: 'Could not load this role right now. Please try again.',
        };
      }

      if (response.status === 404) {
        detailCache.delete(trimmed);
        return { job: null, closed: true, error: null };
      }

      const data = await readJsonSafe<ApiJobResponse>(response);
      if (!response.ok || !data?.job || typeof data.job.title !== 'string') {
        return {
          job: null,
          closed: false,
          error:
            data && typeof data.detail === 'string' && data.detail.trim()
              ? data.detail.trim()
              : 'Could not load this role right now. Please try again.',
        };
      }

      const mapped = mapApiJobToListing(data.job);
      detailCache.set(trimmed, { value: mapped, cachedAt: Date.now() });
      return {
        job: mapped,
        closed: false,
        error: null,
      };
    })();

    inFlightDetails.set(trimmed, sharedPromise);
    sharedPromise.finally(() => {
      inFlightDetails.delete(trimmed);
    });
  }

  return sharedPromise;
}

export async function fetchJobBySlug(slug: string): Promise<JobListing | null> {
  const result = await fetchJobById(slug);
  return result.job;
}

function buildApplicationFormData(payload: JobApplicationInput): FormData {
  const formData = new FormData();
  formData.append('job_id', payload.jobId.trim());
  formData.append('full_name', payload.fullName.trim());
  formData.append('email', payload.email.trim());
  formData.append('mobile', payload.phone.trim());
  formData.append('location', payload.currentLocation.trim());
  formData.append('qualification', payload.highestQualification.trim());
  formData.append('experience', payload.totalExperience.trim());
  formData.append('skills', payload.keySkills.trim());

  if (payload.currentCompany.trim()) {
    formData.append('current_company', payload.currentCompany.trim());
  }
  if (payload.currentCtcAnnual.trim()) {
    formData.append('current_ctc', payload.currentCtcAnnual.trim());
  }
  if (payload.resumeFile) {
    formData.append('resume', payload.resumeFile, payload.resumeFile.name);
  }
  if (payload.communicationConsent) {
    formData.append('consent', 'true');
  }
  formData.append('source', APPLICATION_SOURCE);

  return formData;
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Math.round(Number(trimmed) * 1000));
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return null;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractValidationError(data: unknown): {
  message: string;
  fieldErrors: ApiFieldErrors;
} {
  const fallback = {
    message: 'Please check the highlighted fields.',
    fieldErrors: {} as ApiFieldErrors,
  };
  if (!data || typeof data !== 'object') return fallback;

  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === 'string' && detail.trim()) {
    return { message: detail.trim(), fieldErrors: {} };
  }
  if (Array.isArray(detail)) {
    const fieldErrors: ApiFieldErrors = {};
    for (const item of detail) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as { loc?: unknown; msg?: unknown };
      const msg = typeof entry.msg === 'string' && entry.msg.trim() ? entry.msg.trim() : '';
      if (!msg || !Array.isArray(entry.loc)) continue;
      const fieldKey = [...entry.loc]
        .reverse()
        .find((part): part is string => typeof part === 'string' && part !== 'body');
      if (fieldKey) {
        fieldErrors[fieldKey] = msg;
      }
    }
    return { message: fallback.message, fieldErrors };
  }
  if (detail && typeof detail === 'object') {
    const obj = detail as { message?: unknown; errors?: unknown };
    const message =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message.trim()
        : fallback.message;
    const fieldErrors: ApiFieldErrors = {};
    if (obj.errors && typeof obj.errors === 'object' && !Array.isArray(obj.errors)) {
      for (const [key, val] of Object.entries(obj.errors)) {
        if (typeof val === 'string' && val.trim()) {
          fieldErrors[key] = val.trim();
        }
      }
    }
    return { message, fieldErrors };
  }
  return fallback;
}

async function postApplicationOnce(formData: FormData): Promise<Response> {
  return fetch(`${CAREERS_API_BASE}/apply`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
  });
}

export async function submitApplication(
  payload: JobApplicationInput
): Promise<SubmitApplicationResult> {
  const formData = buildApplicationFormData(payload);
  const applicantName = payload.fullName.trim();
  const resumeFileName = payload.resumeFile?.name ?? '';

  let response: Response;
  let retried = false;

  try {
    response = await postApplicationOnce(formData);

    if (response.status === 429 && !retried) {
      const waitMs = parseRetryAfterMs(response.headers.get('retry-after'));
      if (waitMs !== null && waitMs <= MAX_RETRY_WAIT_MS) {
        retried = true;
        await wait(waitMs);
        response = await postApplicationOnce(buildApplicationFormData(payload));
      }
    } else if (response.status === 500 && !retried) {
      retried = true;
      await wait(SERVER_RETRY_DELAY_MS);
      response = await postApplicationOnce(buildApplicationFormData(payload));
    }
  } catch {
    return {
      status: 'error',
      message: 'Could not reach the application server. Please check your connection and try again.',
    };
  }

  const data = await readJsonSafe<Record<string, unknown>>(response);

  if (response.ok) {
    if (data?.duplicate === true) {
      return {
        status: 'duplicate',
        message:
          typeof data.message === 'string' && data.message.trim()
            ? data.message.trim()
            : 'You have already applied for this role. We have your application.',
        applicantName,
        jobTitle: payload.jobTitle,
        resumeFileName,
      };
    }

    const applicationId =
      typeof data?.application_id === 'number' && Number.isFinite(data.application_id)
        ? data.application_id
        : null;

    return {
      status: 'success',
      applicationId,
      message:
        typeof data?.message === 'string' && data.message.trim()
          ? data.message.trim()
          : 'Thank you — your application has been received.',
      applicantName,
      jobTitle: payload.jobTitle,
      resumeFileName,
    };
  }

  switch (response.status) {
    case 404:
      return {
        status: 'role_closed',
        message: 'This role has closed and is no longer accepting applications.',
      };
    case 413:
      return {
        status: 'file_too_large',
        message: 'Resume file must be 5 MB or smaller.',
      };
    case 415:
      return {
        status: 'unsupported_type',
        message: 'Please upload a PDF or DOCX file.',
      };
    case 422: {
      const { message, fieldErrors } = extractValidationError(data);
      return {
        status: 'validation_error',
        message,
        fieldErrors,
      };
    }
    case 429: {
      const retryMs = parseRetryAfterMs(response.headers.get('retry-after'));
      const retryAfterSeconds = retryMs !== null ? Math.ceil(retryMs / 1000) : null;
      return {
        status: 'rate_limited',
        retryAfterSeconds,
        message: retryAfterSeconds
          ? `Too many attempts right now. Please wait about ${retryAfterSeconds} seconds and try again.`
          : 'Too many attempts right now. Please wait a moment and try again.',
      };
    }
    case 401:
    case 503:
      return {
        status: 'unavailable',
        message: 'Applications are temporarily unavailable. Please try again later.',
      };
    default:
      return {
        status: 'error',
        message: 'Could not submit your application right now. Please try again.',
      };
  }
}
