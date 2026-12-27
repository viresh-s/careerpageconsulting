import { useCallback, useEffect, useState } from 'react';

const SAVED_KEY = 'cpc_saved_jobs_v1';
const RECENT_KEY = 'cpc_recent_jobs_v1';
const COMPARE_KEY = 'cpc_compare_jobs_v1';

export const MAX_RECENT_JOBS = 6;
export const MAX_COMPARE_JOBS = 3;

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
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === SAVED_KEY) setSavedSlugs(readSlugList(SAVED_KEY));
      if (event.key === RECENT_KEY) setRecentSlugs(readSlugList(RECENT_KEY));
      if (event.key === COMPARE_KEY) {
        setCompareSlugs(readSlugList(COMPARE_KEY).slice(0, MAX_COMPARE_JOBS));
      }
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

  return {
    savedSlugs,
    recentSlugs,
    compareSlugs,
    compareNotice,
    isSaved,
    isCompared,
    toggleSave,
    recordView,
    toggleCompare,
    removeCompare,
    clearCompare,
  };
}
