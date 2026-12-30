import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookmarkSimple,
  Briefcase,
  CaretRight,
  CheckCircle,
  Clock,
  MapPin,
  Scales,
} from '@phosphor-icons/react';
import CompareBar from '@/components/jobs/CompareBar';
import CompareModal from '@/components/jobs/CompareModal';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import JobCard from '@/components/jobs/JobCard';
import JobDescriptionView from '@/components/jobs/JobDescriptionView';
import ShareMenu from '@/components/jobs/ShareMenu';
import { MOCK_JOBS } from '@/data/mockJobs';
import { useJobLists } from '@/hooks/useJobLists';
import { getDisplayClientLabel, getSimilarJobs } from '@/services/jobsApi';
import type { JobListing } from '@/types/job';

const HIRING_STEPS = [
  ['01', 'Source', 'Resume & vertical fit review'],
  ['02', 'Screen', 'Recruiter & skill calibration'],
  ['03', 'Interview', 'Technical & leadership rounds'],
  ['04', 'Hire', 'Offer rollout & onboarding'],
] as const;

function buildJobPostingSchema(job: JobListing) {
  return {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: `${job.summary ?? job.description ?? ''} Responsibilities: ${(job.responsibilities ?? []).join(' ')}`,
    datePosted: job.postedDateIso,
    validThrough: job.validThroughIso,
    employmentType: job.jobType.toUpperCase().replace('-', '_'),
    hiringOrganization: {
      '@type': 'Organization',
      name: 'Careerpage Consulting',
      sameAs: 'https://careerpageconsulting.com',
    },
    jobLocationType: job.workMode === 'Remote' ? 'TELECOMMUTE' : undefined,
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location,
        addressCountry: 'IN',
      },
    },
  };
}

export default function JobDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [compareOpen, setCompareOpen] = useState(false);

  const {
    compareSlugs,
    compareNotice,
    isSaved,
    isCompared,
    toggleSave,
    recordView,
    toggleCompare,
    removeCompare,
    clearCompare,
  } = useJobLists();

  const job = useMemo(
    () => MOCK_JOBS.find((item) => item.slug === slug) ?? null,
    [slug]
  );

  const similarJobs = useMemo(() => {
    if (!job) return [];
    return getSimilarJobs(job, MOCK_JOBS, 3);
  }, [job]);

  const compareJobs = useMemo(
    () =>
      compareSlugs
        .map((s) => MOCK_JOBS.find((item) => item.slug === s))
        .filter((item): item is JobListing => Boolean(item)),
    [compareSlugs]
  );

  useEffect(() => {
    if (!job) {
      document.title = 'Job Not Found | Careerpage Consulting';
      return;
    }
    recordView(job.slug);
    document.title = `${job.title} | Careerpage Consulting`;

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(buildJobPostingSchema(job));
    document.head.appendChild(script);
    return () => {
      document.head.removeChild(script);
    };
  }, [job, recordView]);

  useEffect(() => {
    if (compareJobs.length < 2 && compareOpen) {
      setCompareOpen(false);
    }
  }, [compareJobs.length, compareOpen]);

  if (!job) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center space-y-5">
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-slate-900">
          This job listing is no longer available
        </h1>
        <p className="text-sm text-slate-600">
          The mandate may have closed or moved. Explore all currently active positions.
        </p>
        <Link
          to="/jobs"
          className="inline-flex items-center rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
        >
          Back to Find Jobs
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-6 pb-24 pt-12 md:pt-16">
      <nav
        aria-label="Breadcrumb"
        className="mb-7 flex flex-wrap items-center gap-2 text-xs text-slate-500"
      >
        <Link to="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <CaretRight size={13} />
        <Link to="/jobs" className="hover:text-slate-900 transition-colors">
          Find Jobs
        </Link>
        <CaretRight size={13} />
        <span className="max-w-xs truncate font-medium text-slate-900 sm:max-w-md">
          {job.title}
        </span>
      </nav>

      <header
        style={{ opacity: 0, animationDelay: '0.08s' }}
        className="animate-fade-in-up job-hero-wash relative z-20 rounded-3xl border p-5 sm:p-7 md:p-8 shadow-[0_14px_40px_-24px_rgba(7,66,201,0.18)]"
      >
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

        <h1 className="mt-4 max-w-3xl text-[clamp(1.65rem,3.2vw,2.5rem)] font-medium leading-[1.12] tracking-[-0.035em] text-slate-900">
          {job.title}
        </h1>

        <div className="mt-4 flex flex-wrap gap-2 text-xs sm:text-sm text-slate-700">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5">
            <MapPin size={14} className="text-blue-700" aria-hidden="true" />
            {job.location} ({job.workMode})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5">
            <Briefcase size={14} className="text-slate-500" aria-hidden="true" />
            {job.jobType}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5">
            <Clock size={14} className="text-slate-500" aria-hidden="true" />
            {job.experienceYears}
          </span>
          <span className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white tabular-nums">
            {job.salaryLabel}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            to={`/jobs/${job.slug}/apply`}
            className="inline-flex items-center justify-center rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
          >
            Apply
          </Link>

          <ShareMenu
            title={job.title}
            slug={job.slug}
            department={getDisplayClientLabel(job.client, job.department)}
            location={job.location}
            label="Share Role"
          />

          <button
            type="button"
            aria-pressed={isSaved(job.slug)}
            onClick={() => toggleSave(job.slug)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
              isSaved(job.slug)
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-300 bg-white text-slate-800 hover:border-blue-700 hover:text-blue-700'
            }`}
          >
            <BookmarkSimple
              size={15}
              weight={isSaved(job.slug) ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            {isSaved(job.slug) ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            aria-pressed={isCompared(job.slug)}
            onClick={() => toggleCompare(job.slug)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
              isCompared(job.slug)
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:border-blue-700 hover:text-blue-700'
            }`}
          >
            <Scales
              size={15}
              weight={isCompared(job.slug) ? 'fill' : 'regular'}
              aria-hidden="true"
            />
            {isCompared(job.slug) ? 'Added to Compare' : 'Compare'}
          </button>
        </div>
      </header>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8 space-y-10">
          <JobDescriptionView
            description={job.description}
            summary={job.summary}
            jobTitle={job.title}
          />

          <section className="border-t border-slate-200 pt-9 space-y-5">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-slate-900">
              Key Responsibilities
            </h2>
            <ul className="space-y-3.5">
              {(job.responsibilities ?? []).map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[15px] leading-relaxed text-slate-700"
                >
                  <CheckCircle
                    size={19}
                    weight="duotone"
                    className="mt-0.5 shrink-0 text-blue-700"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-slate-200 pt-9 space-y-5">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-slate-900">
              Requirements &amp; Qualifications
            </h2>
            <ul className="space-y-3.5">
              {(job.requirements ?? []).map((req) => (
                <li
                  key={req}
                  className="flex items-start gap-3 text-[15px] leading-relaxed text-slate-700"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700"
                  />
                  <span>{req}</span>
                </li>
              ))}
            </ul>

            <div className="pt-4">
              <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                Core Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-800"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="border-t border-slate-200 pt-9 space-y-6">
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-slate-900">
              Hiring <span className="job-gradient">Process</span>
            </h2>
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HIRING_STEPS.map(([num, stage, desc]) => (
                <li
                  key={stage}
                  className="border-t-2 border-blue-100 pt-4 transition-colors hover:border-blue-600 space-y-1.5"
                >
                  <span className="block text-xs font-semibold tabular-nums text-blue-700">
                    {num}
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-slate-900">
                    {stage}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">{desc}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-8">
          <div className="job-panel-wash rounded-3xl border p-6 sm:p-7 space-y-6">
            <h2 className="text-xl font-medium tracking-[-0.02em] text-slate-900">
              Role Snapshot
            </h2>
            <dl className="text-sm">
              {[
                ['Vertical', job.department],
                ['Location', job.location],
                ['Work Mode', job.workMode],
                ['Employment', job.jobType],
                ['Experience', job.experienceYears],
                ['Compensation', job.salaryLabel],
                ['Openings', String(job.openings)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-t border-slate-200/80 py-3"
                >
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-right font-medium text-slate-900 tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="border-t border-slate-200/80 pt-5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                Benefits &amp; Highlights
              </p>
              <ul className="space-y-2.5 text-xs leading-relaxed text-slate-700">
                {(job.benefits ?? []).map((b) => (
                  <li key={b} className="flex items-start gap-2">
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
            </div>

            <Link
              to={`/jobs/${job.slug}/apply`}
              className="inline-flex w-full items-center justify-center rounded-full bg-black py-3 text-center text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
            >
              Apply
            </Link>
          </div>
        </aside>
      </div>

      {similarJobs.length > 0 && (
        <section className="mt-16 border-t border-slate-200 pt-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-3xl font-medium tracking-[-0.03em] text-slate-900">
              Similar <span className="job-gradient">roles</span>
            </h2>
            <Link
              to={`/jobs?department=${encodeURIComponent(job.department ?? '')}`}
              className="text-sm font-medium text-blue-700 hover:text-black transition-colors"
            >
              View all
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similarJobs.map(({ job: item, sharedSkills }) => (
              <div key={item.id} className="space-y-2">
                <JobCard job={item} />
                {sharedSkills.length > 0 && (
                  <p className="px-1 text-xs font-medium text-blue-700">
                    Matches: {sharedSkills.slice(0, 3).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <CompareBar
        jobs={compareJobs}
        notice={compareNotice}
        onRemove={removeCompare}
        onClear={clearCompare}
        onOpen={() => setCompareOpen(true)}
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
