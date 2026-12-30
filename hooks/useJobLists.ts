import { useCallback, useEffect, useState } from 'react';
import type { JobListing } from '@/types/job';

const SAVED_KEY = 'cpc_saved_jobs_v1';
const RECENT_KEY = 'cpc_recent_jobs_v1';
const COMPARE_KEY = 'cpc_compare_jobs_v1';
const APPLIED_KEY = 'cpc_applied_jobs_v1';

export const MAX_RECENT_JOBS = 6;
export const MAX_COMPARE_JOBS = 3;

export interface AppliedJobRecord {
  id: string;
  title: string;
  location: string;
  workMode: JobListing['workMode'];
  jobType: JobListing['jobType'];
  experienceYears: string;
  experienceLevel: JobListing['experienceLevel'];
  client?: string;
  applicationId: string | null;
  resumeFileName: string;
  appliedAtIso: string;
  duplicate?: boolean;
}

function readSlugList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeSlugList(key: string, slugs: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(slugs));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

function readAppliedList(): AppliedJobRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(APPLIED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AppliedJobRecord =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.appliedAtIso === 'string'
        )
    );
  } catch {
    return [];
  }
}

function writeAppliedList(records: AppliedJobRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APPLIED_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function useJobLists() {
  const [savedSlugs, setSavedSlugs] = useState<string[]>(() =>
    readSlugList(SAVED_KEY)
  );
  const [recentSlugs, setRecentSlugs] = useState<string[]>(() =>
    readSlugList(RECENT_KEY)
  );
  const [compareSlugs, setCompareSlugs] = useState<string[]>(() =>
    readSlugList(COMPARE_KEY).slice(0, MAX_COMPARE_JOBS)
  );
  const [appliedRecords, setAppliedRecords] = useState<AppliedJobRecord[]>(() =>
    readAppliedList()
  );
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === SAVED_KEY) setSavedSlugs(readSlugList(SAVED_KEY));
      if (event.key === RECENT_KEY) setRecentSlugs(readSlugList(RECENT_KEY));
      if (event.key === COMPARE_KEY) {
        setCompareSlugs(readSlugList(COMPARE_KEY).slice(0, MAX_COMPARE_JOBS));
      }
      if (event.key === APPLIED_KEY) setAppliedRecords(readAppliedList());
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleSave = useCallback((slug: string) => {
    setSavedSlugs((prev) => {
      const next = prev.includes(slug)
        ? prev.filter((item) => item !== slug)
        : [slug, ...prev];
      writeSlugList(SAVED_KEY, next);
      return next;
    });
  }, []);

  const recordView = useCallback((slug: string) => {
    setRecentSlugs((prev) => {
      if (prev[0] === slug) return prev;
      const next = [slug, ...prev.filter((item) => item !== slug)].slice(
        0,
        MAX_RECENT_JOBS
      );
      writeSlugList(RECENT_KEY, next);
      return next;
    });
  }, []);

  const recordApplied = useCallback((record: AppliedJobRecord) => {
    setAppliedRecords((prev) => {
      const existing = prev.find((item) => item.id === record.id);
      if (existing) {
        const merged: AppliedJobRecord = {
          ...existing,
          applicationId: existing.applicationId ?? record.applicationId,
          resumeFileName: existing.resumeFileName || record.resumeFileName,
        };
        const next = [merged, ...prev.filter((item) => item.id !== record.id)];
        writeAppliedList(next);
        return next;
      }
      const next = [record, ...prev];
      writeAppliedList(next);
      return next;
    });
  }, []);

  const toggleCompare = useCallback((slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        const next = prev.filter((item) => item !== slug);
        writeSlugList(COMPARE_KEY, next);
        setCompareNotice('');
        return next;
      }
      if (prev.length >= MAX_COMPARE_JOBS) {
        setCompareNotice(`You can compare up to ${MAX_COMPARE_JOBS} roles at a time.`);
        window.setTimeout(() => setCompareNotice(''), 2400);
        return prev;
      }
      const next = [...prev, slug];
      writeSlugList(COMPARE_KEY, next);
      setCompareNotice('');
      return next;
    });
  }, []);

  const removeCompare = useCallback((slug: string) => {
    setCompareSlugs((prev) => {
      const next = prev.filter((item) => item !== slug);
      writeSlugList(COMPARE_KEY, next);
      return next;
    });
    setCompareNotice('');
  }, []);

  const clearCompare = useCallback(() => {
    setCompareSlugs([]);
    writeSlugList(COMPARE_KEY, []);
    setCompareNotice('');
  }, []);

  const isSaved = useCallback(
    (slug: string) => savedSlugs.includes(slug),
    [savedSlugs]
  );

  const isCompared = useCallback(
    (slug: string) => compareSlugs.includes(slug),
    [compareSlugs]
  );

  const isApplied = useCallback(
    (id: string) => appliedRecords.some((item) => item.id === id),
    [appliedRecords]
  );

  const getAppliedRecord = useCallback(
    (id: string) => appliedRecords.find((item) => item.id === id) ?? null,
    [appliedRecords]
  );

  return {
    savedSlugs,
    recentSlugs,
    compareSlugs,
    appliedRecords,
    compareNotice,
    isSaved,
    isCompared,
    isApplied,
    getAppliedRecord,
    toggleSave,
    recordView,
    recordApplied,
    toggleCompare,
    removeCompare,
    clearCompare,
  };
}
