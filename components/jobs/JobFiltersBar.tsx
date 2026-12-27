import { useState } from 'react';
import {
  ArrowCounterClockwise,
  CaretDown,
  MagnifyingGlass,
  MapPin,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react';
import {
  DEPARTMENTS,
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  POPULAR_LOCATIONS,
  WORK_MODES,
} from '@/data/mockJobs';
import type {
  DepartmentVertical,
  ExperienceLevel,
  JobFilters,
  JobType,
  WorkMode,
} from '@/types/job';

interface JobFiltersBarProps {
  filters: JobFilters;
  departmentCounts: Record<DepartmentVertical, number>;
  availableSkills: string[];
  totalCount: number;
  onChange: (next: JobFilters) => void;
  onReset: () => void;
}

const SALARY_OPTIONS = [
  { label: 'Any Salary', value: '' },
  { label: '₹10L+ PA', value: '10' },
  { label: '₹20L+ PA', value: '20' },
  { label: '₹30L+ PA', value: '30' },
  { label: '₹40L+ PA', value: '40' },
  { label: '₹50L+ PA', value: '50' },
] as const;

const POSTED_OPTIONS = [
  { label: 'Any Time', value: '' },
  { label: 'Last 24 hours', value: '1' },
  { label: 'Last 3 days', value: '3' },
  { label: 'Last 7 days', value: '7' },
  { label: 'Last 14 days', value: '14' },
  { label: 'Last 30 days', value: '30' },
] as const;

function countActiveAdvancedFilters(filters: JobFilters): number {
  let count = 0;
  if (filters.jobType) count += 1;
  if (filters.experienceLevel) count += 1;
  if (filters.minSalaryLpa !== null) count += 1;
  if (filters.postedWithinDays !== null) count += 1;
  count += filters.skills.length;
  return count;
}

export default function JobFiltersBar({
  filters,
  departmentCounts,
  availableSkills,
  totalCount,
  onChange,
  onReset,
}: JobFiltersBarProps) {
  const [expanded, setExpanded] = useState(false);

  const advancedCount = countActiveAdvancedFilters(filters);
  const hasAnyFilter =
    Boolean(
      filters.query ||
        filters.location ||
        filters.workMode ||
        filters.department
    ) || advancedCount > 0;

  function updateField<K extends keyof JobFilters>(
    key: K,
    value: JobFilters[K]
  ) {
    onChange({ ...filters, [key]: value });
  }

  function toggleSkill(skill: string) {
    const exists = filters.skills.includes(skill);
    const nextSkills = exists
      ? filters.skills.filter((s) => s !== skill)
      : [...filters.skills, skill];
    updateField('skills', nextSkills);
  }

  return (
    <section
      aria-label="Search and filter jobs"
      className="job-filter-wash rounded-3xl border p-4 sm:p-6 space-y-5"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
        <div className="grid gap-1.5 md:grid-cols-[1fr_240px_auto] md:items-center">
          <label className="flex items-center gap-3 px-3.5 py-2.5">
            <MagnifyingGlass size={18} className="text-slate-500 shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => updateField('query', e.target.value)}
              placeholder="Role title, skill, or keyword..."
              aria-label="Search job title or skill"
              className="w-full bg-transparent text-base md:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-3 border-t border-slate-100 px-3.5 py-2.5 md:border-l md:border-t-0">
            <MapPin size={18} className="text-blue-700 shrink-0" aria-hidden="true" />
            <input
              type="text"
              list="job-locations-list"
              value={filters.location}
              onChange={(e) => updateField('location', e.target.value)}
              placeholder="City or Remote"
              aria-label="Filter by location"
              className="w-full bg-transparent text-base md:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <datalist id="job-locations-list">
              {POPULAR_LOCATIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </label>

          <div className="flex items-center gap-2 px-1 pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className={`inline-flex w-full md:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                expanded || advancedCount > 0
                  ? 'bg-slate-900 text-white hover:bg-blue-700'
                  : 'border border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 hover:text-blue-700'
              }`}
            >
              <SlidersHorizontal size={15} />
              Filters
              {advancedCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-semibold text-white">
                  {advancedCount}
                </span>
              )}
              <CaretDown
                size={15}
                className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter by industry vertical"
        className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
      >
        <button
          type="button"
          aria-pressed={filters.department === ''}
          onClick={() => updateField('department', '')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 sm:py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            filters.department === ''
              ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'
          }`}
        >
          All Verticals
          <span
            className={`tabular-nums ${
              filters.department === '' ? 'text-blue-100' : 'text-slate-400'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {DEPARTMENTS.map((dept) => {
          const active = filters.department === dept;
          return (
            <button
              key={dept}
              type="button"
              aria-pressed={active}
              onClick={() =>
                updateField('department', active ? '' : dept)
              }
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 sm:py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700'
              }`}
            >
              {dept}
              <span
                className={`tabular-nums ${
                  active ? 'text-blue-100' : 'text-slate-400'
                }`}
              >
                {departmentCounts[dept]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div
          role="group"
          aria-label="Work mode"
          className="no-scrollbar inline-flex max-w-full flex-nowrap items-center overflow-x-auto rounded-lg bg-slate-200/60 p-1"
        >
          {(['', ...WORK_MODES] as const).map((mode, idx) => {
            const active = filters.workMode === mode;
            const label = mode === '' ? 'All Modes' : mode;
            return (
              <div key={label} className="inline-flex shrink-0 items-center">
                {idx > 0 && (
                  <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-slate-300" />
                )}
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateField('workMode', mode as WorkMode | '')}
                  className={`whitespace-nowrap rounded-md px-3 sm:px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm transition-colors ${
                    active
                      ? 'bg-white font-medium text-black shadow-sm'
                      : 'text-slate-600 hover:text-black'
                  }`}
                >
                  {label}
                </button>
              </div>
            );
          })}
        </div>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-black transition-colors"
          >
            <ArrowCounterClockwise size={14} />
            Clear all filters
          </button>
        )}
      </div>

      {expanded && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="filter-job-type"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700"
              >
                Job Type
              </label>
              <div className="relative">
                <select
                  id="filter-job-type"
                  value={filters.jobType}
                  onChange={(e) =>
                    updateField('jobType', e.target.value as JobType | '')
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-10 text-base md:text-sm text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/10"
                >
                  <option value="">All Types</option>
                  {JOB_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-experience"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700"
              >
                Experience Level
              </label>
              <div className="relative">
                <select
                  id="filter-experience"
                  value={filters.experienceLevel}
                  onChange={(e) =>
                    updateField(
                      'experienceLevel',
                      e.target.value as ExperienceLevel | ''
                    )
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-10 text-base md:text-sm text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/10"
                >
                  <option value="">Any Experience</option>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-salary"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700"
              >
                Minimum Salary
              </label>
              <div className="relative">
                <select
                  id="filter-salary"
                  value={filters.minSalaryLpa === null ? '' : String(filters.minSalaryLpa)}
                  onChange={(e) =>
                    updateField(
                      'minSalaryLpa',
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-10 text-base md:text-sm text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/10"
                >
                  {SALARY_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-posted"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700"
              >
                Date Posted
              </label>
              <div className="relative">
                <select
                  id="filter-posted"
                  value={
                    filters.postedWithinDays === null
                      ? ''
                      : String(filters.postedWithinDays)
                  }
                  onChange={(e) =>
                    updateField(
                      'postedWithinDays',
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 pr-10 text-base md:text-sm text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700/10"
                >
                  {POSTED_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-blue-700"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Core Skills
            </p>
            <div className="flex flex-wrap gap-2">
              {availableSkills.slice(0, 14).map((skill) => {
                const selected = filters.skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkill(skill)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {skill}
                    {selected && <X size={12} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
