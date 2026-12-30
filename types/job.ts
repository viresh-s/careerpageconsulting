export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type JobType = 'Full-time' | 'Contract' | 'Internship';

export type ExperienceLevel = '0-2 yrs' | '3-5 yrs' | '6-10 yrs' | '10+ yrs';

export type DepartmentVertical =
  | 'BFSI & Fintech'
  | 'Engineering & Manufacturing'
  | 'KPO & Data Analytics'
  | 'Technology & Consulting'
  | 'Hospitality'
  | 'Retail & FMCG';

export interface ApiJob {
  id: number;
  title: string;
  location?: string | null;
  job_type?: string | null;
  work_location_type?: string | null;
  experience_min?: number | null;
  experience_max?: number | null;
  skills?: string[] | null;
  description?: string | null;
  client?: string | null;
  posted_on?: string | null;
  openings?: number | null;
}

export interface ApiJobsResponse {
  jobs: ApiJob[];
  page?: number;
  page_size?: number;
  total?: number;
  total_pages?: number;
  has_more?: boolean;
  error?: string;
}

export interface ApiJobResponse {
  job?: ApiJob;
  detail?: string;
}

export type ApiFieldErrors = Record<string, string>;

export interface JobListing {
  id: string;
  slug: string;
  title: string;
  client?: string;
  department?: DepartmentVertical | (string & {});
  location: string;
  workMode: WorkMode | '';
  jobType: JobType | '' | (string & {});
  experienceLevel: ExperienceLevel | '';
  experienceYears: string;
  experienceMin?: number | null;
  experienceMax?: number | null;
  salaryMinLpa?: number;
  salaryMaxLpa?: number;
  salaryLabel?: string;
  skills: string[];
  postedAgo: string;
  postedOn?: string | null;
  postedDateIso?: string;
  validThroughIso?: string;
  openings?: number | null;
  description?: string;
  summary?: string;
  responsibilities?: string[];
  requirements?: string[];
  benefits?: string[];
}

export interface JobFilters {
  query: string;
  location: string;
  department: DepartmentVertical | '';
  workMode: WorkMode | '';
  jobType: JobType | '';
  experienceLevel: ExperienceLevel | '';
  minSalaryLpa: number | null;
  postedWithinDays: number | null;
  skills: string[];
}

export interface JobsPageQuery {
  page?: number;
  pageSize?: number;
  q?: string;
  location?: string;
  signal?: AbortSignal;
}

export interface JobsPageResult {
  jobs: JobListing[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  error: string | null;
}

export interface JobDetailResult {
  job: JobListing | null;
  closed: boolean;
  error: string | null;
}

export interface SimilarJobMatch {
  job: JobListing;
  sharedSkills: string[];
  score: number;
}

export interface JobApplicationInput {
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  currentLocation: string;
  highestQualification: string;
  totalExperience: string;
  keySkills: string;
  currentCompany: string;
  currentCtcAnnual: string;
  resumeFile: File | null;
  communicationConsent: boolean;
}

export interface JobApplicationResult {
  referenceId: string;
  submittedAtIso: string;
  applicantName: string;
  jobTitle: string;
  resumeFileName: string;
}

export type SubmitApplicationResult =
  | {
      status: 'success';
      applicationId: number | null;
      message: string;
      applicantName: string;
      jobTitle: string;
      resumeFileName: string;
    }
  | {
      status: 'duplicate';
      message: string;
      applicantName: string;
      jobTitle: string;
      resumeFileName: string;
    }
  | {
      status: 'validation_error';
      message: string;
      fieldErrors: ApiFieldErrors;
    }
  | {
      status: 'role_closed';
      message: string;
    }
  | {
      status: 'file_too_large';
      message: string;
    }
  | {
      status: 'unsupported_type';
      message: string;
    }
  | {
      status: 'rate_limited';
      message: string;
      retryAfterSeconds: number | null;
    }
  | {
      status: 'unavailable';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };
