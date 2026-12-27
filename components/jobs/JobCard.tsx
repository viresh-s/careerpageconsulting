import { Link } from 'react-router-dom';
import {
  BookmarkSimple,
  MapPin,
  Scales,
} from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import {
  DEPARTMENT_ARTWORK,
  INDUSTRY_ASSETS_BASE,
} from '@/components/jobs/industryVisuals';
import type { JobListing } from '@/types/job';

export { DEPARTMENT_ARTWORK, INDUSTRY_ASSETS_BASE };

interface JobCardProps {
  job: JobListing;
  selected?: boolean;
  onSelect?: (job: JobListing) => void;
  saved?: boolean;
  onToggleSave?: (slug: string) => void;
  compared?: boolean;
  onToggleCompare?: (slug: string) => void;
}

function formatCompactSalary(job: JobListing): string {
  if (job.jobType === 'Internship') {
    return '₹35k–45k/mo';
  }
  return `₹${job.salaryMinLpa}L–${job.salaryMaxLpa}L PA`;
}

function formatPostedDate(isoDate: string, fallback: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function JobCard({
  job,
  selected = false,
  onSelect,
  saved = false,
  onToggleSave,
  compared = false,
  onToggleCompare,
}: JobCardProps) {
  const visibleSkills = job.skills.slice(0, 3);
  const compact = Boolean(onSelect);
  const hasActions = Boolean(onToggleSave || onToggleCompare);

  const outerClasses = compact
    ? `group flex w-full flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-slate-300 border-l-4 border-l-blue-700 bg-blue-50/45 shadow-sm'
          : 'job-card-surface hover:translate-y-0'
      }`
    : 'job-card-surface group flex h-full flex-col justify-between rounded-2xl border p-5 text-left';

  const content = (
    <div>
      <div className="flex items-start gap-3">
        <IndustryArtwork
          department={job.department}
          title={job.title}
          size="lg"
          lazy
          imgClassName="transition-transform duration-300 group-hover:scale-105"
        />

        <div className="min-w-0 flex-1 pt-0.5">
          <h3
            className={`line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.015em] transition-colors ${
              selected ? 'text-blue-800' : 'text-slate-900 group-hover:text-blue-700'
            }`}
          >
            {job.title}
          </h3>
          <p className="mt-1 truncate text-[11px] font-medium uppercase tracking-[0.06em] text-blue-700/80">
            {job.department}
          </p>
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <MapPin size={13} className="shrink-0 text-blue-600" aria-hidden="true" />
        <span className="truncate uppercase tracking-wide">
          {job.location}, India
        </span>
      </p>

      <div className="mt-2.5 grid grid-cols-3 items-center gap-1.5 border-y border-slate-100 py-2 text-[11px] font-semibold text-slate-900 tabular-nums">
        <span className="truncate">{job.experienceLevel}</span>
        <span className="truncate text-center font-medium text-slate-600">
          {job.workMode}
        </span>
        <span className="truncate text-right">{formatCompactSalary(job)}</span>
      </div>

      <p
        className={`mt-2.5 text-[13px] leading-relaxed text-slate-600 ${
          compact ? 'line-clamp-2' : 'line-clamp-3'
        }`}
      >
        {job.summary}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {visibleSkills.map((skill) => (
          <span
            key={skill}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
              selected
                ? 'border border-slate-200/80 bg-white text-slate-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {skill}
          </span>
        ))}
      </div>
    </div>
  );

  if (onSelect) {
    return (
      <article className={outerClasses}>
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSelect(job)}
          className="w-full text-left focus-visible:outline-offset-4"
        >
          {content}
        </button>

        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
          <span className="text-slate-500">
            {formatPostedDate(job.postedDateIso, job.postedAgo)}
          </span>

          {hasActions ? (
            <div className="flex items-center gap-2">
              {onToggleCompare && (
                <button
                  type="button"
                  aria-pressed={compared}
                  onClick={() => onToggleCompare(job.slug)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 sm:px-2.5 sm:py-1 text-[11px] font-medium transition-colors ${
                    compared
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Scales size={12} weight={compared ? 'fill' : 'regular'} aria-hidden="true" />
                  {compared ? 'Added' : 'Compare'}
                </button>
              )}
              {onToggleSave && (
                <button
                  type="button"
                  aria-pressed={saved}
                  aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`}
                  title={saved ? 'Saved' : 'Save role'}
                  onClick={() => onToggleSave(job.slug)}
                  className={`grid h-9 w-9 sm:h-7 sm:w-7 place-items-center rounded-full transition-colors ${
                    saved
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <BookmarkSimple
                    size={15}
                    weight={saved ? 'fill' : 'regular'}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          ) : (
            <span
              className={`font-semibold transition-colors ${
                selected ? 'text-blue-800' : 'text-blue-700 group-hover:text-black'
              }`}
            >
              {selected ? 'Viewing' : 'View Details'}
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <Link to={`/jobs?job=${encodeURIComponent(job.slug)}`} className={outerClasses}>
      {content}
      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
        <span className="text-slate-500">
          {formatPostedDate(job.postedDateIso, job.postedAgo)}
        </span>
        <span className="font-semibold text-blue-700 transition-colors group-hover:text-black">
          View Role
        </span>
      </div>
    </Link>
  );
}
