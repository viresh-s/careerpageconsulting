import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowCounterClockwise,
  Briefcase,
  CaretDown,
  CaretLeft,
  CaretRight,
  Clock,
  FileText,
  MapPin,
  Users,
  WarningCircle,
} from '@phosphor-icons/react';
import ApplyForm, { type SubmittedMeta } from '@/components/jobs/ApplyForm';
import IndustryArtwork from '@/components/jobs/IndustryArtwork';
import JobDescriptionView, {
  JobDescriptionDotList,
} from '@/components/jobs/JobDescriptionView';
import { useJobLists } from '@/hooks/useJobLists';
import {
  parseJobDescription,
  type DescriptionSection,
} from '@/services/descriptionParser';
import {
  fetchJobById,
  getDisplayClientLabel,
  peekCachedJobById,
} from '@/services/jobsApi';
import type { JobListing } from '@/types/job';

const REDUNDANT_SNAPSHOT_LABELS = new Set([
  'location',
  'base location',
  'experience',
  'ctc',
  'salary',
  'compensation',
  'age',
  'age group',
]);

const MAX_HIGHLIGHT_BULLETS = 4;
const MAX_EXTRA_META = 4;

function getOverviewParagraph(sections: DescriptionSection[]): string {
  const overview = sections.find((s) => s.style === 'overview');
  const source = overview ?? sections[0];
  if (!source) return '';
  const paragraph = source.blocks.find((b) => b.type === 'paragraph');
  return paragraph?.type === 'paragraph' ? paragraph.text : '';
}

function getHighlightBullets(sections: DescriptionSection[]): {
  title: string;
  items: string[];
} | null {
  const checklist = sections.find(
    (s) => s.style === 'checklist' && s.blocks.some((b) => b.type === 'bullets')
  );
  const fallback = sections.find((s) => s.blocks.some((b) => b.type === 'bullets'));
  const target = checklist ?? fallback;
  if (!target) return null;

  const items: string[] = [];
  for (const block of target.blocks) {
    if (block.type !== 'bullets') continue;
    for (const item of block.items) {
      items.push(item);
      if (items.length >= MAX_HIGHLIGHT_BULLETS) break;
    }
    if (items.length >= MAX_HIGHLIGHT_BULLETS) break;
  }

  return items.length > 0 ? { title: target.title || 'Key Highlights', items } : null;
}

export default function JobApply() {
  const { slug } = useParams<{ slug: string }>();
  const { getAppliedRecord, recordApplied } = useJobLists();
  const initialCached = slug ? peekCachedJobById(slug) : null;
  const [job, setJob] = useState<JobListing | null>(() => initialCached?.job ?? null);
  const [isLoading, setIsLoading] = useState(() => !initialCached);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const savedApplied = slug ? getAppliedRecord(slug) : null;
  const alreadyAppliedBefore = Boolean(savedApplied && !isSubmitted);

  useEffect(() => {
    setShowFullDetails(false);
    setIsSubmitted(false);
    if (!slug) {
      setJob(null);
      setClosed(true);
      setIsLoading(false);
      return;
    }

    const cached = peekCachedJobById(slug);
    if (cached) {
      setJob(cached.job);
      setClosed(false);
      setError(null);
      setIsLoading(false);
      if (cached.isFresh) return;
    } else {
      setJob(null);
      setIsLoading(true);
      setClosed(false);
      setError(null);
    }

    let active = true;

    fetchJobById(slug)
      .then((result) => {
        if (!active) return;
        if (result.closed) {
          setJob(null);
          setClosed(true);
          setError(null);
          return;
        }
        if (result.job) {
          setJob(result.job);
          setClosed(false);
          setError(null);
        } else if (!cached) {
          setError(result.error);
        }
      })
      .catch(() => {
        if (!active || cached) return;
        setError('Could not load this role right now. Please try again.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadToken]);

  useEffect(() => {
    document.title = isSubmitted || alreadyAppliedBefore
      ? 'Already Applied | Careerpage Consulting'
      : job
        ? `Apply: ${job.title} | Careerpage Consulting`
        : closed
          ? 'Role Closed | Careerpage Consulting'
          : 'Apply | Careerpage Consulting';
  }, [job, closed, isSubmitted, alreadyAppliedBefore]);

  const parsedDescription = useMemo(
    () => (job?.description ? parseJobDescription(job.description, job.title) : null),
    [job?.description, job?.title]
  );

  if (alreadyAppliedBefore && savedApplied) {
    const appliedDate = new Date(savedApplied.appliedAtIso);
    const formattedDate = Number.isNaN(appliedDate.getTime())
      ? ''
      : appliedDate.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
    const roleMeta = [savedApplied.location, savedApplied.workMode]
      .filter(Boolean)
      .join(' · ');

    return (
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:pt-8">
        <nav
          aria-label="Breadcrumb"
          className="mx-auto mb-4 flex max-w-2xl flex-wrap items-center gap-2 text-xs text-slate-500"
        >
          <Link to="/" className="hover:text-slate-900 transition-colors">
            Home
          </Link>
          <CaretRight size={13} aria-hidden="true" />
          <Link to="/jobs" className="hover:text-slate-900 transition-colors">
            Find Jobs
          </Link>
          <CaretRight size={13} aria-hidden="true" />
          <span className="font-medium text-slate-900">Applied</span>
        </nav>

        <section className="animate-fade-in-up motion-reduce:animate-none mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_64px_-28px_rgba(7,66,201,0.22)]">
          <div className="job-hero-wash border-b px-6 py-9 text-center sm:px-10 sm:py-11">
            <img
              src="/assets/careerpage.svg"
              alt="CareerPage Consulting"
              className="mx-auto h-9 w-auto sm:h-10"
            />
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
              Already Applied
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-slate-900">
              You have already applied for this role
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Your application is recorded in your history and cannot be submitted again here.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <dl className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 divide-y divide-slate-200/80 text-sm">
              {savedApplied.applicationId && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                  <dt className="text-slate-500">Application ID</dt>
                  <dd className="font-semibold text-slate-900 tabular-nums">
                    #{savedApplied.applicationId}
                  </dd>
                </div>
              )}
              <div className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-5">
                <dt className="shrink-0 text-slate-500">Role</dt>
                <dd className="min-w-0 text-right">
                  <span className="block font-medium text-slate-900 break-words">
                    {savedApplied.title}
                  </span>
                  {roleMeta && (
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {roleMeta}
                    </span>
                  )}
                </dd>
              </div>
              {formattedDate && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                  <dt className="shrink-0 text-slate-500">Applied On</dt>
                  <dd className="font-medium text-slate-800">{formattedDate}</dd>
                </div>
              )}
              {savedApplied.resumeFileName && (
                <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                  <dt className="shrink-0 text-slate-500">Attached Resume</dt>
                  <dd className="flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                    <FileText size={15} weight="duotone" className="shrink-0 text-blue-700" aria-hidden="true" />
                    <span className="truncate">{savedApplied.resumeFileName}</span>
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-col-reverse items-center justify-center gap-3 border-t border-slate-100 pt-6 sm:flex-row">
              <Link
                to="/jobs?view=applied"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center rounded-full border border-slate-200 bg-white px-6 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900"
              >
                View Applied History
              </Link>
              <Link
                to="/jobs"
                className="inline-flex h-10 w-full sm:w-auto items-center justify-center rounded-full bg-black px-7 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
              >
                Browse More Jobs
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        aria-label="Loading application"
        className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:pt-8"
      >
        <div className="cpc-skeleton-soft mb-4 h-4 w-44 rounded-md" />
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="order-2 lg:order-1 lg:col-span-4 overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="job-hero-wash border-b p-5 space-y-3.5">
              <div className="flex items-center gap-3.5">
                <div className="cpc-skeleton h-12 w-12 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="cpc-skeleton h-4 w-4/5 rounded-md" />
                  <div className="cpc-skeleton-soft h-3.5 w-1/2 rounded-md" />
                </div>
              </div>
              <div className="flex justify-end">
                <div className="cpc-skeleton-soft h-5 w-28 rounded-full" />
              </div>
            </div>
            <div className="p-5 space-y-5">
              <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200/80">
                {Array.from({ length: 3 }, (_, idx) => (
                  <div key={idx} className="bg-white px-3 py-3 space-y-1.5">
                    <div className="cpc-skeleton-soft h-2.5 w-12 rounded" />
                    <div className="cpc-skeleton h-3.5 w-14 rounded" />
                  </div>
                ))}
              </div>
              <div className="space-y-2.5">
                <div className="cpc-skeleton h-3 w-28 rounded" />
                <div className="cpc-skeleton-soft h-3 w-full rounded" />
                <div className="cpc-skeleton-soft h-3 w-11/12 rounded" />
                <div className="cpc-skeleton-soft h-3 w-4/5 rounded" />
              </div>
              <div className="border-t border-slate-100 pt-4 space-y-2.5">
                <div className="cpc-skeleton h-3 w-24 rounded" />
                <div className="flex flex-wrap gap-1.5">
                  <div className="cpc-skeleton-soft h-6 w-16 rounded-full" />
                  <div className="cpc-skeleton-soft h-6 w-20 rounded-full" />
                  <div className="cpc-skeleton-soft h-6 w-14 rounded-full" />
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-8 overflow-hidden rounded-3xl border border-slate-200 bg-white">
            <div className="job-hero-wash border-b px-5 py-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="cpc-skeleton h-7 w-56 rounded-md" />
                <div className="cpc-skeleton-soft h-6 w-24 rounded-full" />
              </div>
              <div className="cpc-skeleton-soft h-1.5 w-full rounded-full" />
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              {Array.from({ length: 2 }, (_, sectionIdx) => (
                <div
                  key={sectionIdx}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4"
                >
                  <div className="cpc-skeleton h-4 w-36 rounded-md" />
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="cpc-skeleton-soft h-10 rounded-xl" />
                    <div className="cpc-skeleton-soft h-10 rounded-xl" />
                    <div className="cpc-skeleton-soft h-10 rounded-xl" />
                    <div className="cpc-skeleton-soft h-10 rounded-xl" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (closed || (!job && !error)) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center space-y-5">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-blue-700">
          <Briefcase size={22} weight="duotone" aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-slate-900">
          This role has closed
        </h1>
        <p className="text-sm text-slate-600">
          This position is no longer accepting applications. Explore our currently open roles instead.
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

  if (error || !job) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center space-y-5">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-blue-700">
          <WarningCircle size={22} weight="duotone" aria-hidden="true" />
        </span>
        <h1 className="text-3xl font-medium tracking-[-0.03em] text-slate-900">
          Could not load this role
        </h1>
        <p className="text-sm text-slate-600">
          {error ?? 'Please try again in a moment.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setReloadToken((prev) => prev + 1)}
            className="inline-flex items-center gap-2 rounded-full bg-black px-7 py-2.5 text-sm font-medium text-white transition-all hover:shadow-md hover:brightness-110 recruit-gradient"
          >
            <ArrowCounterClockwise size={15} aria-hidden="true" />
            Try again
          </button>
          <Link
            to="/jobs"
            className="inline-flex items-center rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-500"
          >
            Back to Find Jobs
          </Link>
        </div>
      </main>
    );
  }

  const labelText = getDisplayClientLabel(job.client, job.department);
  const modeAndType = [job.workMode, job.jobType].filter(Boolean).join(' · ');
  const hasOpenings = typeof job.openings === 'number' && job.openings > 0;
  const benefits = job.benefits ?? [];

  const detailCards: Array<{
    key: string;
    label: string;
    value: string;
    icon: typeof MapPin;
    accent?: boolean;
    tabular?: boolean;
  }> = [];

  if (job.location) {
    detailCards.push({
      key: 'location',
      label: 'Location',
      value: job.location,
      icon: MapPin,
      accent: true,
    });
  }
  if (modeAndType) {
    detailCards.push({
      key: 'mode',
      label: 'Work Mode',
      value: modeAndType,
      icon: Briefcase,
    });
  }
  if (job.experienceYears) {
    detailCards.push({
      key: 'experience',
      label: 'Experience',
      value: job.experienceYears,
      icon: Clock,
      tabular: true,
    });
  }
  if (hasOpenings) {
    detailCards.push({
      key: 'openings',
      label: 'Openings',
      value: `${job.openings} ${job.openings === 1 ? 'opening' : 'openings'}`,
      icon: Users,
      tabular: true,
    });
  }

  const extraMeta = (parsedDescription?.meta ?? [])
    .filter((item) => !REDUNDANT_SNAPSHOT_LABELS.has(item.label.toLowerCase()))
    .slice(0, MAX_EXTRA_META);

  const sections = parsedDescription?.sections ?? [];
  const overviewParagraph = parsedDescription
    ? getOverviewParagraph(sections)
    : job.summary ?? '';
  const highlightBullets = parsedDescription
    ? getHighlightBullets(sections)
    : job.responsibilities && job.responsibilities.length > 0
      ? {
          title: 'Key Responsibilities',
          items: job.responsibilities.slice(0, MAX_HIGHLIGHT_BULLETS),
        }
      : null;
  const hasExpandableDetails =
    sections.length > 1 ||
    (highlightBullets !== null &&
      sections.reduce(
        (sum, s) =>
          sum + s.blocks.reduce((bSum, b) => bSum + (b.type === 'bullets' ? b.items.length : 1), 0),
        0
      ) > highlightBullets.items.length);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:pt-8">
      <nav
        aria-label="Breadcrumb"
        className={`mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 ${
          isSubmitted ? 'mx-auto max-w-2xl' : ''
        }`}
      >
        <Link to="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <CaretRight size={13} aria-hidden="true" />
        <Link to="/jobs" className="hover:text-slate-900 transition-colors">
          Find Jobs
        </Link>
        <CaretRight size={13} aria-hidden="true" />
        <span className="font-medium text-slate-900">
          {isSubmitted ? 'Submitted' : 'Apply'}
        </span>
      </nav>

      <div
        className={
          isSubmitted
            ? 'mx-auto max-w-2xl'
            : 'grid gap-6 lg:grid-cols-12 lg:items-start'
        }
      >
        {!isSubmitted && (
        <aside
          aria-label="Job highlights"
          style={{ opacity: 0, animationDelay: '0.08s' }}
          className="animate-fade-in-up motion-reduce:animate-none motion-reduce:opacity-100 order-2 lg:order-1 lg:col-span-4 lg:sticky lg:top-6"
        >
          <div className="job-panel-wash jobs-scroll overflow-hidden rounded-3xl border lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto">
            <div className="job-hero-wash border-b p-5 space-y-3.5">
              <div className="flex items-center gap-3.5">
                <IndustryArtwork
                  department={job.department}
                  title={job.title}
                  size="md"
                  className="shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-lg font-semibold leading-snug tracking-[-0.02em] text-slate-900">
                    {job.title}
                  </h2>
                  {labelText && (
                    <p className="mt-0.5 truncate text-xs font-medium text-blue-700">
                      {labelText}
                    </p>
                  )}
                </div>
              </div>

              {(job.salaryLabel || job.postedAgo) && (
                <div className="flex flex-wrap items-center gap-2">
                  {job.salaryLabel && (
                    <span className="inline-flex items-center rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white tabular-nums">
                      {job.salaryLabel}
                    </span>
                  )}
                  {job.postedAgo && (
                    <span className="ml-auto rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      Posted {job.postedAgo}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="p-5 space-y-5">
              {detailCards.length > 0 && (
                <dl
                  className={`grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200/80 text-xs ${
                    detailCards.length === 1
                      ? 'grid-cols-1'
                      : detailCards.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2'
                  }`}
                >
                  {detailCards.map(({ key, label, value, icon: Icon, accent, tabular }) => (
                    <div key={key} className="min-w-0 bg-white px-2.5 py-2.5 sm:px-3">
                      <dt className="flex items-center gap-1 text-[10px] text-slate-500">
                        <Icon
                          size={11}
                          className={accent ? 'shrink-0 text-blue-700' : 'shrink-0 text-slate-400'}
                          aria-hidden="true"
                        />
                        <span className="truncate">{label}</span>
                      </dt>
                      <dd
                        className={`mt-1 break-words text-[11px] sm:text-xs font-semibold leading-snug text-slate-900 ${
                          tabular ? 'tabular-nums' : ''
                        }`}
                      >
                        {key === 'mode' && job.workMode && job.jobType ? (
                          <>
                            <span className="block">{job.workMode}</span>
                            <span className="block text-[10px] font-normal text-slate-500">
                              {job.jobType}
                            </span>
                          </>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {extraMeta.length > 0 && (
                <dl className="divide-y divide-slate-200/70 rounded-2xl border border-slate-200/80 bg-white/85 px-3.5 text-xs">
                  {extraMeta.map((item) => (
                    <div
                      key={`${item.label}-${item.value}`}
                      className="flex items-baseline justify-between gap-3 py-2.5"
                    >
                      <dt className="shrink-0 text-[11px] text-slate-500">
                        {item.label}
                      </dt>
                      <dd className="min-w-0 break-words text-right font-medium text-slate-900">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {!showFullDetails && overviewParagraph && (
                <div
                  className={`${
                    detailCards.length > 0 || extraMeta.length > 0
                      ? 'border-t border-slate-200/80 pt-4'
                      : ''
                  } space-y-2`}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                    Role Summary
                  </p>
                  <p className="break-words text-[13px] leading-relaxed text-slate-600">
                    {overviewParagraph}
                  </p>
                </div>
              )}

              {!showFullDetails && highlightBullets && (
                <div className="border-t border-slate-200/80 pt-4 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                    {highlightBullets.title}
                  </p>
                  <JobDescriptionDotList items={highlightBullets.items} compact />
                </div>
              )}

              {showFullDetails && sections.length > 0 && (
                <div className="space-y-4 border-t border-slate-200/80 pt-4">
                  <JobDescriptionView
                    description={job.description}
                    summary={job.summary}
                    jobTitle={job.title}
                    compact
                    showMeta={false}
                  />
                </div>
              )}

              {hasExpandableDetails && (
                <button
                  type="button"
                  aria-expanded={showFullDetails}
                  onClick={() => setShowFullDetails((prev) => !prev)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-slate-400 hover:text-blue-700 cursor-pointer"
                >
                  <span>{showFullDetails ? 'Show compact summary' : 'Read full role details'}</span>
                  <CaretDown
                    size={13}
                    weight="bold"
                    aria-hidden="true"
                    className={`transition-transform duration-200 ${
                      showFullDetails ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}

              {job.skills.length > 0 && (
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
              )}

              {benefits.length > 0 && (
                <div className="border-t border-slate-200/80 pt-4 space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                    Benefits &amp; Highlights
                  </p>
                  <JobDescriptionDotList items={benefits} compact />
                </div>
              )}

              <div className="border-t border-slate-200/80 pt-3.5">
                <Link
                  to={`/jobs?job=${encodeURIComponent(job.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-blue-700"
                >
                  <CaretLeft size={13} weight="bold" aria-hidden="true" />
                  Back to job listing
                </Link>
              </div>
            </div>
          </div>
        </aside>
        )}

        <section
          style={{ opacity: 0, animationDelay: '0.04s' }}
          className={`animate-fade-in-up motion-reduce:animate-none motion-reduce:opacity-100 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_64px_-28px_rgba(7,66,201,0.22)] ${
            isSubmitted ? 'w-full' : 'order-1 lg:order-2 lg:col-span-8'
          }`}
        >
          <ApplyForm
            key={job.id}
            job={job}
            onSubmitted={(meta: SubmittedMeta) => {
              recordApplied({
                id: job.id,
                title: job.title,
                location: job.location,
                workMode: job.workMode,
                jobType: job.jobType,
                experienceYears: job.experienceYears,
                experienceLevel: job.experienceLevel,
                client: job.client,
                applicationId: meta.applicationId,
                resumeFileName: meta.resumeFileName,
                appliedAtIso: new Date().toISOString(),
                duplicate: meta.duplicate,
              });
              setIsSubmitted(true);
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        </section>
      </div>
    </main>
  );
}
