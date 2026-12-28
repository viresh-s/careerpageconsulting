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
  const hasActions = Boolean(onToggleSave || onToggleCompare);

  if (onSelect) {
    return (
      <article
        onClick={() => onSelect(job)}
        className={`group cursor-pointer rounded-2xl border p-4 job-card-flat ${selected ? 'job-card-flat-selected' : ''
          }`}
      >
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            aria-pressed={selected}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(job);
            }}
            className="flex min-w-0 flex-1 items-start gap-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 rounded-xl"
          >
            <IndustryArtwork
              department={job.department}
              title={job.title}
              size="sm"
              lazy
            />

            <div className="min-w-0 flex-1">
              <h3
                className={`line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.015em] ${selected
                  ? 'text-blue-700'
                  : 'text-slate-900'
                  }`}
              >
                {job.title}
              </h3>

              <p className="mt-1 truncate text-[13px] text-slate-500">
                {job.location} · {job.workMode} · {job.experienceLevel}
              </p>
            </div>
          </button>

          {onToggleSave && (
            <button
              type="button"
              aria-pressed={saved}
              aria-label={saved ? `Unsave ${job.title}` : `Save ${job.title}`}
              title={saved ? 'Saved' : 'Save role'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(job.slug);
              }}
              className={`-mr-1 -mt-0.5 grid h-9 w-9 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full transition-colors cursor-pointer ${saved
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <BookmarkSimple
                size={16}
                weight={saved ? 'fill' : 'regular'}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 pl-0 sm:pl-[54px] text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-semibold text-slate-900 tabular-nums">
              {formatCompactSalary(job)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="truncate text-slate-400">{job.postedAgo}</span>
          </div>

          {hasActions && onToggleCompare ? (
            <button
              type="button"
              aria-pressed={compared}
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare(job.slug);
              }}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 sm:px-2.5 sm:py-1 text-[11px] font-medium transition-colors cursor-pointer ${compared
                ? 'bg-slate-900 text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                }`}
            >
              <Scales
                size={12}
                weight={compared ? 'fill' : 'regular'}
                aria-hidden="true"
              />
              {compared ? 'Added' : 'Compare'}
            </button>
          ) : !hasActions ? (
            <span
              className={`font-medium ${selected ? 'text-blue-700' : 'text-slate-500'
                }`}
            >
              {selected ? 'Viewing' : 'Open'}
            </span>
          ) : null}
        </div>
      </article>
    );
  }

  const visibleSkills = job.skills.slice(0, 3);

  return (
    <Link
      to={`/jobs?job=${encodeURIComponent(job.slug)}`}
      className="job-card-surface group flex h-full flex-col justify-between rounded-2xl border p-5 text-left"
    >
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
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.015em] text-slate-900">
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

        <p className="mt-2.5 line-clamp-3 text-[13px] leading-relaxed text-slate-600">
          {job.summary}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {visibleSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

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
