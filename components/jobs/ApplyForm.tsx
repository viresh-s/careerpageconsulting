import {
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Buildings,
  Check,
  Copy,
  CurrencyInr,
  EnvelopeSimple,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Plus,
  Trash,
  UploadSimple,
  User,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import ThemedSelect from '@/components/jobs/ThemedSelect';
import { submitApplication } from '@/services/jobsApi';
import type {
  JobApplicationInput,
  JobListing,
} from '@/types/job';

export interface SubmittedMeta {
  applicationId: string | null;
  resumeFileName: string;
  duplicate: boolean;
}

interface ApplyFormProps {
  job: JobListing;
  onDone?: () => void;
  onSubmitted?: (meta: SubmittedMeta) => void;
}

interface SubmissionOutcome {
  kind: 'success' | 'duplicate';
  referenceId: string | null;
  message: string;
  applicantName: string;
  jobTitle: string;
  resumeFileName: string;
}

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

const QUALIFICATION_OPTIONS = [
  'High School / 12th',
  'Diploma',
  "Bachelor's Degree",
  "Master's Degree",
  'MBA / PGDM',
  'PhD / Doctorate',
  'Other',
] as const;

const EXPERIENCE_OPTIONS = [
  'Fresher (0 years)',
  '0–1 years',
  '1–2 years',
  '2–5 years',
  '5–8 years',
  '8–12 years',
  '12+ years',
] as const;

const FIELD_DOM_IDS: Record<string, string> = {
  fullName: 'apply-fullName',
  email: 'apply-email',
  phone: 'apply-phone',
  currentLocation: 'apply-location',
  highestQualification: 'apply-qualification',
  totalExperience: 'apply-experience',
  keySkills: 'apply-key-skills',
  currentCompany: 'apply-company',
  currentCtcAnnual: 'apply-current-ctc',
  resumeFile: 'apply-resume-dropzone',
  communicationConsent: 'apply-communication-consent',
};

const API_FIELD_TO_FORM_FIELD: Record<string, string> = {
  full_name: 'fullName',
  email: 'email',
  mobile: 'phone',
  location: 'currentLocation',
  qualification: 'highestQualification',
  experience: 'totalExperience',
  skills: 'keySkills',
  current_company: 'currentCompany',
  current_ctc: 'currentCtcAnnual',
  resume: 'resumeFile',
  consent: 'communicationConsent',
};

function isValidMobile(value: string): boolean {
  const cleaned = value.replace(/[\s+\-()]/g, '');
  return /^\d{7,15}$/.test(cleaned);
}

const REQUIRED_ORDER = [
  'fullName',
  'email',
  'phone',
  'currentLocation',
  'highestQualification',
  'totalExperience',
  'keySkills',
  'resumeFile',
] as const;

const BASE_FIELD_CLASS =
  'w-full rounded-xl border bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:ring-4';

function getInputClass(hasError: boolean, extra = ''): string {
  return `${BASE_FIELD_CLASS} h-10 ${extra} ${
    hasError
      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-red-500/10'
      : 'border-slate-200 hover:border-slate-300 focus:border-slate-900 focus:ring-blue-700/10'
  }`;
}

function getTextareaClass(hasError: boolean): string {
  return `${BASE_FIELD_CLASS} px-3.5 py-2 leading-snug resize-y ${
    hasError
      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-red-500/10'
      : 'border-slate-200 hover:border-slate-300 focus:border-slate-900 focus:ring-blue-700/10'
  }`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateResumeFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return 'Please upload a PDF or DOCX file.';
  }
  if (file.size > MAX_RESUME_BYTES) {
    return 'Resume file must be 5 MB or smaller.';
  }
  return null;
}

function parseSkillTokens(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function SectionHeading({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-slate-200/80 pb-2.5">
      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-700 text-[10px] font-bold tabular-nums text-white">
        {num}
      </span>
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-900">
        {title}
      </h2>
    </div>
  );
}

function FieldLabel({
  htmlFor,
  children,
  required = false,
}: {
  htmlFor?: string;
  children: string;
  required?: boolean;
}) {
  return (
    <div className="mb-1 flex items-baseline justify-between gap-2">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-900">
          {children}
          {required && <span className="ml-1 text-blue-700">*</span>}
        </label>
      ) : (
        <span className="text-[13px] font-medium text-slate-900">
          {children}
          {required && <span className="ml-1 text-blue-700">*</span>}
        </span>
      )}
    </div>
  );
}

export default function ApplyForm({ job, onDone, onSubmitted }: ApplyFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [roleClosed, setRoleClosed] = useState(false);
  const [result, setResult] = useState<SubmissionOutcome | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [otherQualification, setOtherQualification] = useState('');
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<JobApplicationInput>({
    jobId: job.id,
    jobTitle: job.title,
    fullName: '',
    email: '',
    phone: '',
    currentLocation: '',
    highestQualification: '',
    totalExperience: '',
    keySkills: '',
    currentCompany: '',
    currentCtcAnnual: '',
    resumeFile: null,
    communicationConsent: false,
  });

  const resolvedQualification =
    form.highestQualification === 'Other'
      ? otherQualification.trim()
      : form.highestQualification;

  const completedRequired = useMemo(() => {
    let count = 0;
    if (form.fullName.trim()) count += 1;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) count += 1;
    if (isValidMobile(form.phone)) count += 1;
    if (form.currentLocation.trim()) count += 1;
    if (resolvedQualification) count += 1;
    if (form.totalExperience) count += 1;
    if (form.keySkills.trim()) count += 1;
    if (form.resumeFile) count += 1;
    return count;
  }, [form, resolvedQualification]);

  const progressPct = Math.round((completedRequired / REQUIRED_ORDER.length) * 100);

  const selectedSkillSet = useMemo(
    () => new Set(parseSkillTokens(form.keySkills).map((s) => s.toLowerCase())),
    [form.keySkills]
  );

  function setField<K extends keyof JobApplicationInput>(
    key: K,
    value: JobApplicationInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function validateSingle(field: string): string | null {
    switch (field) {
      case 'fullName':
        return form.fullName.trim() ? null : 'Full name is required.';
      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
          ? null
          : 'Enter a valid email address.';
      case 'phone':
        return isValidMobile(form.phone)
          ? null
          : 'Enter a valid mobile number (7–15 digits).';
      case 'currentLocation':
        return form.currentLocation.trim() ? null : 'Current location is required.';
      case 'highestQualification':
        if (!form.highestQualification) {
          return 'Please select your highest qualification.';
        }
        if (form.highestQualification === 'Other' && !otherQualification.trim()) {
          return 'Please enter your highest qualification.';
        }
        return null;
      case 'totalExperience':
        return form.totalExperience
          ? null
          : 'Please select your total work experience.';
      case 'keySkills':
        return form.keySkills.trim() ? null : 'Please enter your key skills.';
      case 'resumeFile':
        return form.resumeFile
          ? null
          : 'Please upload your CV / Resume (PDF or DOCX).';
      default:
        return null;
    }
  }

  function handleBlur(field: string) {
    const err = validateSingle(field);
    setErrors((prev) => {
      if (!err) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      return { ...prev, [field]: err };
    });
  }

  function handleSkillsKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();

    const textarea = e.currentTarget;
    const start = textarea.selectionStart ?? form.keySkills.length;
    const end = textarea.selectionEnd ?? form.keySkills.length;
    const before = form.keySkills.slice(0, start).trimEnd();
    const after = form.keySkills.slice(end).trimStart();

    if (!before || before.endsWith(',')) {
      const normalizedBefore = before.endsWith(',') ? `${before} ` : before;
      const next = `${normalizedBefore}${after}`;
      setField('keySkills', next);
      window.requestAnimationFrame(() => {
        textarea.setSelectionRange(normalizedBefore.length, normalizedBefore.length);
      });
      return;
    }

    const nextBefore = `${before}, `;
    const next = after ? `${nextBefore}${after}` : nextBefore;
    setField('keySkills', next);
    window.requestAnimationFrame(() => {
      textarea.setSelectionRange(nextBefore.length, nextBefore.length);
    });
  }

  function toggleSuggestedSkill(skill: string) {
    const currentTokens = parseSkillTokens(form.keySkills);
    const exists = currentTokens.some(
      (token) => token.toLowerCase() === skill.toLowerCase()
    );
    const nextTokens = exists
      ? currentTokens.filter((token) => token.toLowerCase() !== skill.toLowerCase())
      : [...currentTokens, skill];
    setField('keySkills', nextTokens.join(', '));
  }

  function handleFileSelection(file: File | undefined) {
    if (!file) return;
    const error = validateResumeFile(file);
    if (error) {
      setErrors((prev) => ({ ...prev, resumeFile: error }));
      return;
    }
    setField('resumeFile', file);
  }

  function handleFileInput(e: ChangeEvent<HTMLInputElement>) {
    handleFileSelection(e.target.files?.[0]);
    e.target.value = '';
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    handleFileSelection(e.dataTransfer.files?.[0]);
  }

  function focusField(fieldKey: string) {
    const el = document.getElementById(FIELD_DOM_IDS[fieldKey]);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (
      el instanceof HTMLInputElement ||
      el instanceof HTMLSelectElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLButtonElement
    ) {
      window.setTimeout(() => el.focus({ preventScroll: true }), 180);
    }
  }

  function validateForm(): boolean {
    const nextErrors: Record<string, string> = {};
    for (const key of REQUIRED_ORDER) {
      const err = validateSingle(key);
      if (err) nextErrors[key] = err;
    }
    setErrors(nextErrors);

    const firstKey = REQUIRED_ORDER.find((key) => nextErrors[key]);
    if (firstKey) focusField(firstKey);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (roleClosed) return;
    setSubmitAttempted(true);
    setSubmitError(null);
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const cleanedSkills = parseSkillTokens(form.keySkills).join(', ');
      const payload: JobApplicationInput = {
        ...form,
        keySkills: cleanedSkills,
        highestQualification:
          form.highestQualification === 'Other'
            ? otherQualification.trim()
            : form.highestQualification,
      };
      const response = await submitApplication(payload);

      switch (response.status) {
        case 'success': {
          const refId = response.applicationId !== null ? String(response.applicationId) : null;
          setResult({
            kind: 'success',
            referenceId: refId,
            message: response.message,
            applicantName: response.applicantName,
            jobTitle: response.jobTitle,
            resumeFileName: response.resumeFileName,
          });
          onSubmitted?.({
            applicationId: refId,
            resumeFileName: response.resumeFileName,
            duplicate: false,
          });
          break;
        }
        case 'duplicate':
          setResult({
            kind: 'duplicate',
            referenceId: null,
            message: response.message,
            applicantName: response.applicantName,
            jobTitle: response.jobTitle,
            resumeFileName: response.resumeFileName,
          });
          onSubmitted?.({
            applicationId: null,
            resumeFileName: response.resumeFileName,
            duplicate: true,
          });
          break;
        case 'validation_error': {
          const mappedErrors: Record<string, string> = {};
          for (const [apiKey, message] of Object.entries(response.fieldErrors)) {
            const formKey = API_FIELD_TO_FORM_FIELD[apiKey];
            if (formKey) mappedErrors[formKey] = message;
          }
          if (Object.keys(mappedErrors).length > 0) {
            setErrors(mappedErrors);
            const firstKey = Object.keys(mappedErrors)[0];
            focusField(firstKey);
          }
          setSubmitError(response.message);
          break;
        }
        case 'role_closed':
          setRoleClosed(true);
          setSubmitError(response.message);
          break;
        case 'file_too_large':
        case 'unsupported_type':
          setErrors((prev) => ({ ...prev, resumeFile: response.message }));
          focusField('resumeFile');
          setSubmitError(response.message);
          break;
        case 'rate_limited':
        case 'unavailable':
        case 'error':
          setSubmitError(response.message);
          break;
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    const isDuplicate = result.kind === 'duplicate';
    const roleMeta = [job.location, job.workMode].filter(Boolean).join(' · ');
    const subtitleText = (() => {
      const raw = (result.message || '').trim();
      if (!isDuplicate) {
        const stripped = raw.replace(/^thank\s*you[\s,!.:;\u2013\u2014-]+/i, '').trim();
        if (!stripped) return 'Your application has been received.';
        return stripped.charAt(0).toUpperCase() + stripped.slice(1);
      }
      const deduped = raw.replace(/\s*we have your application\.?\s*$/i, '').trim();
      return deduped || 'You have already applied for this role.';
    })();

    async function handleCopyId() {
      if (!result?.referenceId) return;
      try {
        await navigator.clipboard.writeText(`#${result.referenceId}`);
        setCopiedId(true);
        window.setTimeout(() => setCopiedId(false), 2000);
      } catch {
        // Ignore clipboard errors in restricted contexts.
      }
    }

    return (
      <div className="bg-white">
        <div className="job-hero-wash border-b px-6 py-9 text-center sm:px-10 sm:py-11">
          <img
            src="/assets/careerpage.svg"
            alt="CareerPage Consulting"
            className="mx-auto h-9 w-auto sm:h-10"
          />
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            {isDuplicate ? 'Already Applied' : 'Application Submitted'}
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-slate-900">
            {isDuplicate ? 'We have your application' : `Thank you, ${result.applicantName}`}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {subtitleText}
          </p>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <dl className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/60 divide-y divide-slate-200/80 text-sm">
            {result.referenceId && (
              <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                <dt className="text-slate-500">Application ID</dt>
                <dd className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900 tabular-nums">
                    #{result.referenceId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    aria-label="Copy application ID"
                    title={copiedId ? 'Copied' : 'Copy ID'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 cursor-pointer"
                  >
                    {copiedId ? (
                      <Check size={13} weight="bold" className="text-blue-700" aria-hidden="true" />
                    ) : (
                      <Copy size={13} aria-hidden="true" />
                    )}
                  </button>
                </dd>
              </div>
            )}

            <div className="flex items-start justify-between gap-4 px-4 py-3.5 sm:px-5">
              <dt className="shrink-0 text-slate-500">Role</dt>
              <dd className="min-w-0 text-right">
                <span className="block font-medium text-slate-900 break-words">
                  {result.jobTitle}
                </span>
                {roleMeta && (
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {roleMeta}
                  </span>
                )}
              </dd>
            </div>

            {result.resumeFileName && (
              <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
                <dt className="shrink-0 text-slate-500">Attached Resume</dt>
                <dd className="flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                  <FileText size={15} weight="duotone" className="shrink-0 text-blue-700" aria-hidden="true" />
                  <span className="truncate">{result.resumeFileName}</span>
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
              <dt className="shrink-0 text-slate-500">Status</dt>
              <dd className="inline-flex items-center gap-2 font-medium text-blue-700 text-right">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700" />
                <span>Received by Careerpage Consulting</span>
              </dd>
            </div>
          </dl>

          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              What happens next
            </p>
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                ['01', 'Profile Review', 'Our recruiters review your experience and CV.'],
                ['02', 'Shortlisting', 'Shortlisted profiles are contacted directly.'],
                ['03', 'Next Steps', 'Interview rounds are coordinated with the team.'],
              ].map(([num, title, desc]) => (
                <li
                  key={num}
                  className="border-t-2 border-blue-100 pt-3 space-y-1"
                >
                  <span className="block text-[11px] font-semibold tabular-nums text-blue-700">
                    {num}
                  </span>
                  <p className="text-xs font-semibold text-slate-900">{title}</p>
                  <p className="text-xs leading-relaxed text-slate-500">{desc}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col-reverse items-center justify-center gap-3 border-t border-slate-100 pt-6 sm:flex-row">
            <Link
              to="/jobs?view=applied"
              className="inline-flex h-10 w-full sm:w-auto items-center justify-center rounded-full border border-slate-200 bg-white px-6 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900"
            >
              View Applied History
            </Link>
            {onDone ? (
              <button
                type="button"
                onClick={onDone}
                className="fdc-button fdc-submit w-full sm:w-auto"
              >
                <span className="fdc-points" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i
                      key={i}
                      style={{ '--i': i, left: `${4 + 10 * i}%` } as CSSProperties}
                    />
                  ))}
                </span>
                <span className="fdc-inner">Back to Jobs</span>
              </button>
            ) : (
              <Link
                to="/jobs"
                className="fdc-button fdc-submit w-full sm:w-auto"
              >
                <span className="fdc-points" aria-hidden="true">
                  {Array.from({ length: 10 }, (_, i) => (
                    <i
                      key={i}
                      style={{ '--i': i, left: `${4 + 10 * i}%` } as CSSProperties}
                    />
                  ))}
                </span>
                <span className="fdc-inner">Browse More Jobs</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Unified skylight header with live completion meter */}
      <div className="job-hero-wash relative border-b px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-[26px] font-medium leading-[1.15] tracking-[-0.03em] text-slate-900">
            Job Application <span className="job-gradient">Form</span>
          </h1>

          <div className="shrink-0 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-700 shadow-sm tabular-nums backdrop-blur-sm">
            <span className="font-semibold text-slate-900">{completedRequired}</span>
            <span className="text-slate-400"> / {REQUIRED_ORDER.length}</span>
            <span className="ml-1 text-slate-600">required</span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Required fields completed"
          className="mt-3.5 h-1 w-full overflow-hidden rounded-full bg-slate-200/75"
        >
          <div
            className="h-full rounded-full recruit-gradient transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Form body */}
      <div className="space-y-4 bg-white px-4 py-4 sm:px-6 sm:py-5">
        {/* 01 Personal Details */}
        <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <SectionHeading num="01" title="Personal Details" />

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="apply-fullName" required>
                1. Full Name
              </FieldLabel>
              <div className="group relative">
                <User
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-fullName"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={(e) => setField('fullName', e.target.value)}
                  onBlur={() => handleBlur('fullName')}
                  placeholder="Enter your full name"
                  className={getInputClass(Boolean(errors.fullName), 'pl-10 pr-4')}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1.5 text-xs text-red-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="apply-email" required>
                2. Email Address
              </FieldLabel>
              <div className="group relative">
                <EnvelopeSimple
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setField('email', e.target.value)}
                  onBlur={() => handleBlur('email')}
                  placeholder="Enter your email address"
                  className={getInputClass(Boolean(errors.email), 'pl-10 pr-4')}
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="apply-phone" required>
                3. Mobile Number
              </FieldLabel>
              <div className="group relative">
                <Phone
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  onBlur={() => handleBlur('phone')}
                  placeholder="Enter your mobile number"
                  className={getInputClass(Boolean(errors.phone), 'pl-10 pr-4')}
                />
              </div>
              {errors.phone && (
                <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="apply-location" required>
                4. Current Location
              </FieldLabel>
              <div className="group relative">
                <MapPin
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-location"
                  type="text"
                  autoComplete="address-level2"
                  value={form.currentLocation}
                  onChange={(e) => setField('currentLocation', e.target.value)}
                  onBlur={() => handleBlur('currentLocation')}
                  placeholder="City, State"
                  className={getInputClass(Boolean(errors.currentLocation), 'pl-10 pr-4')}
                />
              </div>
              {errors.currentLocation && (
                <p className="mt-1.5 text-xs text-red-600">{errors.currentLocation}</p>
              )}
            </div>
          </div>
        </section>

        {/* 02 Experience & Skills */}
        <section className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <SectionHeading num="02" title="Experience & Skills" />

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="apply-qualification" required>
                5. Highest Qualification
              </FieldLabel>
              {form.highestQualification === 'Other' ? (
                <div className="group relative">
                  <GraduationCap
                    size={16}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                  />
                  <input
                    id="apply-qualification"
                    type="text"
                    value={otherQualification}
                    autoFocus
                    onChange={(e) => {
                      setOtherQualification(e.target.value);
                      if (errors.highestQualification) {
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.highestQualification;
                          return next;
                        });
                      }
                    }}
                    onBlur={() => handleBlur('highestQualification')}
                    placeholder="Enter your highest qualification"
                    className={getInputClass(
                      Boolean(errors.highestQualification),
                      'pl-10 pr-10'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setOtherQualification('');
                      setField('highestQualification', '');
                    }}
                    aria-label="Back to qualification list"
                    title="Back to qualification list"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <ThemedSelect
                  id="apply-qualification"
                  value={form.highestQualification}
                  options={QUALIFICATION_OPTIONS}
                  placeholder="Select qualification"
                  icon={<GraduationCap size={16} />}
                  hasError={Boolean(errors.highestQualification)}
                  onChange={(val) => setField('highestQualification', val)}
                  onBlur={() => handleBlur('highestQualification')}
                />
              )}
              {errors.highestQualification && (
                <p className="mt-1.5 text-xs text-red-600">
                  {errors.highestQualification}
                </p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="apply-experience" required>
                6. Total Work Experience
              </FieldLabel>
              <ThemedSelect
                id="apply-experience"
                value={form.totalExperience}
                options={EXPERIENCE_OPTIONS}
                placeholder="Select experience"
                icon={<Briefcase size={16} />}
                hasError={Boolean(errors.totalExperience)}
                onChange={(val) => setField('totalExperience', val)}
                onBlur={() => handleBlur('totalExperience')}
              />
              {errors.totalExperience && (
                <p className="mt-1.5 text-xs text-red-600">
                  {errors.totalExperience}
                </p>
              )}
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="apply-key-skills" required>
              7. Key Skills
            </FieldLabel>
            <textarea
              id="apply-key-skills"
              rows={2}
              value={form.keySkills}
              onChange={(e) => setField('keySkills', e.target.value)}
              onKeyDown={handleSkillsKeyDown}
              onBlur={() => handleBlur('keySkills')}
              placeholder="Enter your key skills (e.g. Python, Java, Project Management)"
              className={getTextareaClass(Boolean(errors.keySkills))}
            />
            {job.skills.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 text-[11px] text-slate-500">
                  Suggested:
                </span>
                {job.skills.map((skill) => {
                  const active = selectedSkillSet.has(skill.toLowerCase());
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSuggestedSkill(skill)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-slate-300 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {active ? (
                        <Check size={11} weight="bold" aria-hidden="true" />
                      ) : (
                        <Plus size={11} weight="bold" aria-hidden="true" />
                      )}
                      {skill}
                    </button>
                  );
                })}
              </div>
            )}
            {errors.keySkills && (
              <p className="mt-1.5 text-xs text-red-600">{errors.keySkills}</p>
            )}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="apply-company">
                8. Current Company
              </FieldLabel>
              <div className="group relative">
                <Buildings
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-company"
                  type="text"
                  autoComplete="organization"
                  value={form.currentCompany}
                  onChange={(e) => setField('currentCompany', e.target.value)}
                  placeholder="Enter your current company name"
                  className={getInputClass(Boolean(errors.currentCompany), 'pl-10 pr-4')}
                />
              </div>
              {errors.currentCompany && (
                <p className="mt-1.5 text-xs text-red-600">{errors.currentCompany}</p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="apply-current-ctc">
                9. Current CTC (Annual)
              </FieldLabel>
              <div className="group relative">
                <CurrencyInr
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-700"
                />
                <input
                  id="apply-current-ctc"
                  type="text"
                  inputMode="numeric"
                  value={form.currentCtcAnnual}
                  onChange={(e) => setField('currentCtcAnnual', e.target.value)}
                  placeholder="e.g. 18,00,000"
                  className={getInputClass(Boolean(errors.currentCtcAnnual), 'pl-10 pr-4')}
                />
              </div>
              {errors.currentCtcAnnual && (
                <p className="mt-1.5 text-xs text-red-600">{errors.currentCtcAnnual}</p>
              )}
            </div>
          </div>
        </section>

        {/* 03 Resume */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <SectionHeading num="03" title="Resume" />

          <div>
            <FieldLabel required>10. Upload Resume</FieldLabel>

            {!form.resumeFile ? (
              <label
                id="apply-resume-dropzone"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`group flex cursor-pointer flex-col items-start justify-between gap-3 rounded-2xl border-2 border-dashed px-4 py-3.5 transition-all duration-150 sm:flex-row sm:items-center focus-within:ring-2 focus-within:ring-blue-700 focus-within:ring-offset-2 ${
                  dragging
                    ? 'border-slate-900 bg-blue-50/50'
                    : errors.resumeFile
                      ? 'border-red-400 bg-red-50/20'
                      : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-blue-50/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-blue-700 shadow-sm transition-colors group-hover:bg-slate-900 group-hover:text-white">
                    <UploadSimple size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <span className="block text-sm font-semibold text-slate-900">
                      Upload your CV / Resume
                    </span>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-medium text-slate-700">
                        PDF
                      </span>
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-medium text-slate-700">
                        DOCX
                      </span>
                      <span>format · Max 5 MB</span>
                    </div>
                  </div>
                </div>
                <span className="inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-900 shadow-sm transition-colors group-hover:border-slate-900 group-hover:bg-slate-900 group-hover:text-white">
                  Choose File
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleFileInput}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-blue-700 shadow-sm">
                    <FileText size={21} weight="duotone" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {form.resumeFile.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {formatFileSize(form.resumeFile.size)} · Ready to submit
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => replaceInputRef.current?.click()}
                    className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => setField('resumeFile', null)}
                    aria-label="Remove uploaded resume"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash size={16} />
                  </button>
                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileInput}
                    className="sr-only"
                  />
                </div>
              </div>
            )}

            {errors.resumeFile && (
              <p className="mt-1.5 text-xs text-red-600">{errors.resumeFile}</p>
            )}
          </div>
        </section>

        {/* 04 Communication Preferences */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <SectionHeading num="04" title="Consent & Updates" />

          <div>
            <FieldLabel>11. Communication Preferences</FieldLabel>
            <label
              htmlFor="apply-communication-consent"
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors duration-150 ${
                form.communicationConsent
                  ? 'border-slate-300 bg-blue-50/50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <input
                id="apply-communication-consent"
                type="checkbox"
                checked={form.communicationConsent}
                onChange={(e) => setField('communicationConsent', e.target.checked)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-slate-300 bg-white text-transparent transition-all peer-checked:border-transparent peer-checked:bg-blue-700 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-blue-700 peer-focus-visible:ring-offset-2"
              >
                <Check size={12} weight="bold" />
              </span>
              <span className="text-[13px] leading-snug text-slate-700">
                I agree to receive job alerts, recruitment updates and other relevant communication via email, SMS or WhatsApp.
              </span>
            </label>
            {errors.communicationConsent && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.communicationConsent}
              </p>
            )}
          </div>
        </section>

        {submitError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800"
          >
            <span className="inline-flex items-start gap-2">
              <WarningCircle
                size={18}
                weight="duotone"
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </span>
            {roleClosed && (
              <Link
                to="/jobs"
                className="inline-flex items-center rounded-full border border-red-300 bg-white px-3.5 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100"
              >
                Browse Open Jobs
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Footer action strip */}
      <div className="flex flex-col-reverse gap-3 border-t border-slate-200/80 bg-slate-50/60 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="text-xs text-slate-500">
          {submitting ? (
            <span role="status" aria-live="polite" className="text-slate-600">
              Uploading resume &amp; saving your application...
            </span>
          ) : submitAttempted && errorCount > 0 ? (
            <p role="alert" className="font-medium text-red-600 tabular-nums">
              Please check {errorCount}{' '}
              {errorCount === 1 ? 'highlighted field' : 'highlighted fields'} above.
            </p>
          ) : (
            <span>
              <span className="font-semibold text-blue-700">*</span> Mandatory fields
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={submitting || roleClosed}
          data-submitting={submitting ? 'true' : undefined}
          aria-busy={submitting || undefined}
          className="fdc-button fdc-submit w-full sm:w-auto"
        >
          <span className="fdc-points" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <i
                key={i}
                style={{ '--i': i, left: `${4 + 10 * i}%` } as CSSProperties}
              />
            ))}
          </span>
          <span className="fdc-inner">
            {submitting ? 'Submitting...' : 'Submit Application'}
          </span>
        </button>
      </div>
    </form>
  );
}
