import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import JobPreviewPane from '@/components/jobs/JobPreviewPane';
import type { JobListing } from '@/types/job';

interface MobileJobDrawerProps {
  job: JobListing | null;
  allJobs: readonly JobListing[];
  onClose: () => void;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  compared?: boolean;
  onToggleCompare?: (id: string) => void;
  onSelectSimilar?: (job: JobListing) => void;
  applied?: boolean;
  appliedDateLabel?: string | null;
}

export default function MobileJobDrawer({
  job,
  allJobs,
  onClose,
  saved,
  onToggleSave,
  compared,
  onToggleCompare,
  onSelectSimilar,
  applied,
  appliedDateLabel,
}: MobileJobDrawerProps) {
  useEffect(() => {
    if (!job) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [job, onClose]);

  if (!job) return null;

  const drawer = (
    <div
      className="fixed inset-0 z-[100] flex items-end bg-slate-900/45 backdrop-blur-[2px] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={job.title}
      onClick={onClose}
    >
      <div
        className="animate-slide-up-sheet motion-reduce:animate-none jobs-scroll overscroll-contain w-full max-h-[92vh] overflow-y-auto rounded-t-3xl bg-white p-3 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 mb-2 flex items-center justify-center bg-white/95 px-2 py-2.5 backdrop-blur-sm">
          <span aria-hidden="true" className="h-1.5 w-12 rounded-full bg-slate-300" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job preview"
            className="absolute right-1 grid h-10 w-10 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={20} />
          </button>
        </div>

        <JobPreviewPane
          job={job}
          allJobs={allJobs}
          saved={saved}
          onToggleSave={onToggleSave}
          compared={compared}
          onToggleCompare={onToggleCompare}
          onSelectSimilar={onSelectSimilar}
          applied={applied}
          appliedDateLabel={appliedDateLabel}
        />
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(drawer, document.body)
    : drawer;
}

