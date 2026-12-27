import { MOCK_JOBS } from '@/data/mockJobs';
import type {
  DepartmentVertical,
  JobApplicationInput,
  JobApplicationResult,
  JobFilters,
  JobListing,
  SimilarJobMatch,
} from '@/types/job';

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

export function getPostedAgeDays(job: JobListing): number {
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
  const parsed = Date.parse(`${job.postedDateIso}T00:00:00`);
  if (!Number.isNaN(parsed)) {
    return Math.max(0, Math.floor((Date.now() - parsed) / 86_400_000));
  }
  return Number.MAX_SAFE_INTEGER;
}

export function filterJobs(
  jobs: readonly JobListing[],
  filters: JobFilters
): JobListing[] {
  const queryNorm = filters.query.trim().toLowerCase();
  const locationNorm = filters.location.trim().toLowerCase();

  return jobs.filter((job) => {
    if (filters.department && job.department !== filters.department) {
      return false;
    }
    if (filters.workMode && job.workMode !== filters.workMode) {
      return false;
    }
    if (filters.jobType && job.jobType !== filters.jobType) {
      return false;
    }
    if (
      filters.experienceLevel &&
      job.experienceLevel !== filters.experienceLevel
    ) {
      return false;
    }
    if (
      filters.minSalaryLpa !== null &&
      job.salaryMaxLpa < filters.minSalaryLpa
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
        job.department,
        job.summary,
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
    if (Object.prototype.hasOwnProperty.call(counts, job.department)) {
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
    .filter((candidate) => candidate.slug !== target.slug)
    .map((candidate) => {
      const sharedSkills = candidate.skills.filter((skill) =>
        targetSkills.has(skill.toLowerCase())
      );
      let score = sharedSkills.length * 3;
      if (candidate.department === target.department) score += 4;
      if (candidate.workMode === target.workMode) score += 1;
      if (candidate.experienceLevel === target.experienceLevel) score += 1;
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

/**
 * UI-only service adapter matching RecruitIntell ATS contracts:
 * - GET /jobs
 * - GET /jobs/{id}
 * - POST /applications (multipart/form-data)
 */
export async function fetchJobs(filters: JobFilters): Promise<JobListing[]> {
  return filterJobs(MOCK_JOBS, filters);
}

export async function fetchJobBySlug(slug: string): Promise<JobListing | null> {
  return MOCK_JOBS.find((job) => job.slug === slug) ?? null;
}

export async function submitApplication(
  payload: JobApplicationInput
): Promise<JobApplicationResult> {
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
  return {
    referenceId: `CPC-APP-${suffix}`,
    submittedAtIso: new Date().toISOString(),
    applicantName: payload.fullName.trim(),
    jobTitle: payload.jobTitle,
    resumeFileName: payload.resumeFile?.name ?? 'resume.pdf',
  };
}
