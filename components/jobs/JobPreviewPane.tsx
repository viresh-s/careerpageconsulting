import { type CSSProperties, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkSimple,
  Briefcase,
  Clock,
  MapPin,
  Scales,
  Users,
} from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import JobDescriptionView, {
  JobDescriptionDotList,
} from '@/components/jobs/JobDescriptionView';
import ShareMenu from '@/components/jobs/ShareMenu';
import { getDisplayClientLabel, getSimilarJobs } from '@/services/jobsApi';
import type { JobListing } from '@/types/job';

interface JobPreviewPaneProps {
  job: JobListing;
  allJobs: readonly JobListing[];
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  compared?: boolean;
  onToggleCompare?: (id: string) => void;
  onSelectSimilar?: (job: JobListing) => void;
  applied?: boolean;
  appliedDateLabel?: string | null;
}

export default function JobPreviewPane({
  job,
  allJobs,
  saved = false,
  onToggleSave,
  compared = false,
  onToggleCompare,
  onSelectSimilar,
  applied = false,
  appliedDateLabel = null,
}: JobPreviewPaneProps) {
  const similarJobs = useMemo(
    () => getSimilarJobs(job, allJobs, 3),
    [job, allJobs]
  );

  const labelText = getDisplayClientLabel(job.client, job.department);
  const hasLocationChip = Boolean(job.location || job.workMode);
  const locationChipText =
    job.location && job.workMode
      ? `${job.location} (${job.workMode})`
      : job.location || job.workMode;
  const hasOpenings = typeof job.openings === 'number' && job.openings > 0;
  const responsibilities = job.responsibilities ?? [];
  const requirements = job.requirements ?? [];
  const benefits = job.benefits ?? [];

  return (
    <article className="min-w-0 rounded-3xl border border-slate-200 bg-white text-left shadow-sm">
      <div className="job-hero-wash rounded-t-3xl border-b p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3.5">
          <IndustryArtwork
            department={job.department}
            title={job.title}
            size="lg"
            className="shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-xl sm:text-2xl lg:text-[26px] font-medium leading-[1.15] tracking-[-0.03em] text-slate-900">
              {job.title}
            </h2>
            {labelText && (
              <p className="mt-1 truncate text-xs sm:text-sm font-medium text-blue-700">
                {labelText}
              </p>
            )}
          </div>
        </div>

        {(hasLocationChip ||
          job.jobType ||
          job.experienceYears ||
          hasOpenings ||
          job.salaryLabel) && (
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-700">
            {hasLocationChip && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
                <MapPin size={14} className="shrink-0 text-blue-700" aria-hidden="true" />
                <span>{locationChipText}</span>
              </span>
            )}
            {job.jobType && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
                <Briefcase size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                <span>{job.jobType}</span>
              </span>
            )}
            {job.experienceYears && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
                <Clock size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                <span>{job.experienceYears}</span>
              </span>
            )}
            {hasOpenings && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
                <Users size={14} className="shrink-0 text-slate-500" aria-hidden="true" />
                <span>
                  {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
                </span>
              </span>
            )}
            {job.salaryLabel && (
              <span className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white tabular-nums">
                {job.salaryLabel}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {applied ? (
            <button
              type="button"
              disabled
              aria-disabled="true"
              title={appliedDateLabel ? `Applied on ${appliedDateLabel}` : 'Already applied'}
              className="inline-flex h-10 min-h-[42px] sm:min-h-0 items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-7 text-sm font-medium text-slate-500 cursor-not-allowed"
            >
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue-700" />
              Applied
            </button>
          ) : (
            <Link
              to={`/jobs/${encodeURIComponent(job.slug)}/apply`}
              className="fdc-button fdc-submit min-h-[42px] sm:min-h-0"
            >
              <span className="fdc-points" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <i
                    key={i}
                    style={{ '--i': i, left: `${4 + 10 * i}%` } as CSSProperties}
                  />
                ))}
              </span>
              <span className="fdc-inner">Apply</span>
            </Link>
          )}

          <ShareMenu
            title={job.title}
            slug={job.slug}
            department={labelText}
            location={job.location}
            label="Share"
            buttonClassName="inline-flex min-h-[42px] sm:min-h-0 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900"
          />

          {onToggleSave && (
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => onToggleSave(job.slug)}
              className={`inline-flex min-h-[42px] sm:min-h-0 items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                saved
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200/90 bg-white/90 text-slate-700 hover:border-slate-400 hover:text-slate-900'
              }`}
            >
              <BookmarkSimple
                size={14}
                weight={saved ? 'fill' : 'regular'}
                aria-hidden="true"
              />
              {saved ? 'Saved' : 'Save'}
            </button>
          )}

          {onToggleCompare && (
            <button
              type="button"
              aria-pressed={compared}
              onClick={() => onToggleCompare(job.slug)}
              className={`inline-flex min-h-[42px] sm:min-h-0 items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors ${
                compared
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-200/90 bg-white/90 text-slate-700 hover:border-slate-400 hover:text-slate-900'
              }`}
            >
              <Scales
                size={14}
                weight={compared ? 'fill' : 'regular'}
                aria-hidden="true"
              />
              {compared ? 'Added' : 'Compare'}
            </button>
          )}

          {job.postedAgo && (
            <span className="ml-auto shrink-0 rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 backdrop-blur-sm">
              Posted {job.postedAgo}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-6 p-4 sm:p-6">
        <JobDescriptionView
          description={job.description}
          summary={job.summary}
          jobTitle={job.title}
        />

        {responsibilities.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Key Responsibilities
            </h3>
            <div className="mt-3">
              <JobDescriptionDotList items={responsibilities} />
            </div>
          </section>
        )}

        {requirements.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Requirements &amp; Qualifications
            </h3>
            <div className="mt-3">
              <JobDescriptionDotList items={requirements} />
            </div>
          </section>
        )}

        {job.skills.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Core Skills
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {benefits.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Benefits &amp; Highlights
            </h3>
            <div className="mt-3">
              <JobDescriptionDotList items={benefits} smallText />
            </div>
          </section>
        )}

        {similarJobs.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Similar Roles
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {similarJobs.map(({ job: simJob, sharedSkills }) => {
                const simMeta = [simJob.location, simJob.salaryLabel]
                  .filter(Boolean)
                  .join(' · ');
                const inner = (
                  <>
                    <div className="flex items-center gap-2">
                      <IndustryArtwork
                        department={simJob.department}
                        title={simJob.title}
                        size="xs"
                      />
                      {(simJob.workMode || simJob.jobType) && (
                        <span className="truncate text-[10px] font-medium uppercase tracking-wide text-blue-700">
                          {simJob.workMode || simJob.jobType}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 break-words text-xs font-semibold leading-snug text-slate-900">
                      {simJob.title}
                    </p>
                    {simMeta && (
                      <p className="mt-1 truncate text-[11px] text-slate-500">{simMeta}</p>
                    )}
                    {sharedSkills.length > 0 && (
                      <p className="mt-1.5 text-[10px] font-medium text-blue-700">
                        {sharedSkills.length} shared{' '}
                        {sharedSkills.length === 1 ? 'skill' : 'skills'}
                      </p>
                    )}
                  </>
                );

                return onSelectSimilar ? (
                  <button
                    key={simJob.slug}
                    type="button"
                    onClick={() => onSelectSimilar(simJob)}
                    className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-slate-300 hover:bg-blue-50/40"
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    key={simJob.slug}
                    to={`/jobs?job=${encodeURIComponent(simJob.slug)}`}
                    className="block min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-slate-300 hover:bg-blue-50/40"
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
