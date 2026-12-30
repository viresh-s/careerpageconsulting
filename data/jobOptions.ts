import type { ExperienceLevel, JobType, WorkMode } from '@/types/job';

export const WORK_MODES: readonly WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

export const JOB_TYPES: readonly JobType[] = ['Full-time', 'Contract', 'Internship'];

export const EXPERIENCE_LEVELS: readonly ExperienceLevel[] = [
  '0-2 yrs',
  '3-5 yrs',
  '6-10 yrs',
  '10+ yrs',
];

export const POPULAR_LOCATIONS: readonly string[] = [
  'Bengaluru',
  'Mumbai',
  'Pune',
  'Delhi NCR',
  'Hyderabad',
  'Chennai',
  'Remote',
];
