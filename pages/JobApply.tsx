import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Briefcase,
  CaretRight,
  CheckCircle,
  Clock,
  MapPin,
  Users,
} from '@phosphor-icons/react';
import ApplyForm from '@/components/jobs/ApplyForm';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import { MOCK_JOBS } from '@/data/mockJobs';

export default function JobApply() {
  const { slug } = useParams<{ slug: string }>();

  const job = useMemo(
    () => MOCK_JOBS.find((item) => item.slug === slug) ?? null,
    [slug]
  );

  useEffect(() => {
    document.title = job
      ? `Apply: ${job.title} | Careerpage Consulting`
      : 'Apply | Careerpage Consulting';
  }, [job]);

  if (!job) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center space-y-5">
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-slate-900">
          Role not found
        </h1>
        <p className="text-sm text-slate-600">
          Select an active opening from Find Jobs to submit your application.
        </p>
        <Link
          to="/jobs"
          className="inline-flex items-center rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
        >
          Browse Open Jobs
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:pt-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-500"
      >
        <Link to="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <CaretRight size={13} aria-hidden="true" />
        <Link to="/jobs" className="hover:text-slate-900 transition-colors">
          Find Jobs
        </Link>
        <CaretRight size={13} aria-hidden="true" />
        <span className="font-medium text-slate-900">Apply</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left side: Compact Job Highlights for the role being applied to */}
        <aside
          aria-label="Job highlights"
          style={{ opacity: 0, animationDelay: '0.08s' }}
          className="animate-fade-in-up motion-reduce:animate-none motion-reduce:opacity-100 order-2 lg:order-1 lg:col-span-4 lg:sticky lg:top-6"
        >
          <div className="job-panel-wash overflow-hidden rounded-3xl border">
            <div className="job-hero-wash border-b p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IndustryArtwork
                    department={job.department}
                    title={job.title}
                    size="md"
                    className="shadow-sm"
                  />
                  <span className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-blue-700">
                    {job.department}
                  </span>
                </div>
                <span className="shrink-0 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {job.postedAgo}
                </span>
              </div>

              <h2 className="text-lg font-semibold leading-snug tracking-[-0.02em] text-slate-900">
                {job.title}
              </h2>

              <div className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white tabular-nums">
                {job.salaryLabel}
              </div>
            </div>

            <div className="p-5 space-y-5">
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <MapPin size={12} className="text-blue-700" aria-hidden="true" />
                    Location
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {job.location}
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Briefcase size={12} className="text-slate-400" aria-hidden="true" />
                    Work Mode
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {job.workMode} · {job.jobType}
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Clock size={12} className="text-slate-400" aria-hidden="true" />
                    Experience
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {job.experienceYears}
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Users size={12} className="text-slate-400" aria-hidden="true" />
                    Openings
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
                  </dd>
                </div>
              </dl>

              <div className="border-t border-slate-200/80 pt-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                  Overview
                </p>
                <p className="text-[13px] leading-relaxed text-slate-600">
                  {job.summary}
                </p>
              </div>

              <div className="border-t border-slate-200/80 pt-4 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                  Key Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200/80 pt-4 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                  Benefits &amp; Highlights
                </p>
                <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
                  {job.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2">
                      <CheckCircle
                        size={14}
                        weight="duotone"
                        className="mt-0.5 shrink-0 text-blue-700"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </aside>

        {/* Right side: Application Form */}
        <section
          style={{ opacity: 0, animationDelay: '0.04s' }}
          className="animate-fade-in-up motion-reduce:animate-none motion-reduce:opacity-100 order-1 lg:order-2 lg:col-span-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_64px_-28px_rgba(7,66,201,0.22)]"
        >
          <ApplyForm key={job.slug} job={job} />
        </section>
      </div>
    </main>
  );
}
