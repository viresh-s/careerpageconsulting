import { type CSSProperties, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkSimple,
  Briefcase,
  CheckCircle,
  Clock,
  MapPin,
  Scales,
  Users,
} from '@phosphor-icons/react';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import ShareMenu from '@/components/jobs/ShareMenu';
import { MOCK_JOBS } from '@/data/mockJobs';
import { getSimilarJobs } from '@/services/jobsApi';
import type { JobListing } from '@/types/job';

interface JobPreviewPaneProps {
  job: JobListing;
  saved?: boolean;
  onToggleSave?: (slug: string) => void;
  compared?: boolean;
  onToggleCompare?: (slug: string) => void;
  onSelectSimilar?: (job: JobListing) => void;
}

export default function JobPreviewPane({
  job,
  saved = false,
  onToggleSave,
  compared = false,
  onToggleCompare,
  onSelectSimilar,
}: JobPreviewPaneProps) {
  const similarJobs = useMemo(
    () => getSimilarJobs(job, MOCK_JOBS, 3),
    [job]
  );

  return (
    <article className="rounded-3xl border border-slate-200 bg-white text-left shadow-sm">
      <div className="job-hero-wash rounded-t-3xl border-b p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IndustryArtwork
              department={job.department}
              title={job.title}
              size="lg"
              className="shadow-sm"
            />
            <span className="text-xs sm:text-sm font-medium text-blue-700">
              {job.department}
            </span>
          </div>

          <span className="rounded-full border border-slate-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 backdrop-blur-sm">
            Posted {job.postedAgo}
          </span>
        </div>

        <h2 className="mt-4 text-2xl sm:text-[26px] font-medium leading-[1.15] tracking-[-0.03em] text-slate-900">
          {job.title}
        </h2>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-700">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
            <MapPin size={14} className="text-blue-700" aria-hidden="true" />
            {job.location} ({job.workMode})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
            <Briefcase size={14} className="text-slate-500" aria-hidden="true" />
            {job.jobType}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
            <Clock size={14} className="text-slate-500" aria-hidden="true" />
            {job.experienceYears}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-2.5 py-1.5">
            <Users size={14} className="text-slate-500" aria-hidden="true" />
            {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
          </span>
          <span className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white tabular-nums">
            {job.salaryLabel}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            to={`/jobs/${job.slug}/apply`}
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

          <ShareMenu
            title={job.title}
            slug={job.slug}
            department={job.department}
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
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            Role Overview
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {job.summary}
          </p>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            Key Responsibilities
          </h3>
          <ul className="mt-3 space-y-2.5">
            {job.responsibilities.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
              >
                <CheckCircle
                  size={17}
                  weight="duotone"
                  className="mt-0.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-slate-100 pt-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            Requirements &amp; Qualifications
          </h3>
          <ul className="mt-3 space-y-2.5">
            {job.requirements.map((req) => (
              <li
                key={req}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700"
                />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </section>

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

        <section className="border-t border-slate-100 pt-5">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            Benefits &amp; Highlights
          </h3>
          <ul className="mt-3 space-y-2">
            {job.benefits.map((b) => (
              <li
                key={b}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-700"
              >
                <CheckCircle
                  size={15}
                  weight="duotone"
                  className="mt-0.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </section>

        {similarJobs.length > 0 && (
          <section className="border-t border-slate-100 pt-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
              Similar Roles
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {similarJobs.map(({ job: simJob, sharedSkills }) => {
                const inner = (
                  <>
                    <div className="flex items-center gap-2">
                      <IndustryArtwork
                        department={simJob.department}
                        title={simJob.title}
                        size="xs"
                      />
                      <span className="truncate text-[10px] font-medium uppercase tracking-wide text-blue-700">
                        {simJob.workMode}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-slate-900">
                      {simJob.title}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {simJob.location} · {simJob.salaryLabel}
                    </p>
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
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-slate-300 hover:bg-blue-50/40"
                  >
                    {inner}
                  </button>
                ) : (
                  <Link
                    key={simJob.slug}
                    to={`/jobs?job=${encodeURIComponent(simJob.slug)}`}
                    className="block rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-slate-300 hover:bg-blue-50/40"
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

