import { useMemo } from 'react';
import {
  parseJobDescription,
  type SectionStyle,
} from '@/services/descriptionParser';

interface JobDescriptionViewProps {
  description?: string | null;
  summary?: string | null;
  jobTitle?: string;
  compact?: boolean;
  showMeta?: boolean;
}

export function JobDescriptionDotList({
  items,
  compact = false,
  smallText = false,
}: {
  items: string[];
  compact?: boolean;
  smallText?: boolean;
}) {
  const isSmall = compact || smallText;
  return (
    <ul className={isSmall ? 'space-y-2' : 'space-y-2.5'}>
      {items.map((item, idx) => (
        <li
          key={idx}
          className={`flex items-start gap-2.5 leading-relaxed text-slate-700 ${
            isSmall ? 'text-xs' : 'text-sm'
          }`}
        >
          <span
            aria-hidden="true"
            className={`${isSmall ? 'mt-[7px]' : 'mt-2'} h-1.5 w-1.5 shrink-0 rounded-full bg-blue-700`}
          />
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function getListSizeProps(style: SectionStyle, compact: boolean) {
  return { compact, smallText: style === 'benefits' };
}

export default function JobDescriptionView({
  description,
  summary,
  jobTitle,
  compact = false,
  showMeta = true,
}: JobDescriptionViewProps) {
  const parsed = useMemo(
    () => (description ? parseJobDescription(description, jobTitle) : null),
    [description, jobTitle]
  );

  const hasStructured = Boolean(
    parsed &&
      ((showMeta && parsed.meta.length > 0) || parsed.sections.length > 0)
  );

  if (!hasStructured || !parsed) {
    if (!summary) return null;
    return (
      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
          Role Overview
        </h3>
        <p
          className={`mt-2 break-words whitespace-pre-line leading-relaxed text-slate-600 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          {summary}
        </p>
      </section>
    );
  }

  return (
    <>
      {showMeta && parsed.meta.length > 0 && (
        <section>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            Role Details
          </h3>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {parsed.meta.map((item) => (
              <div key={`${item.label}-${item.value}`} className="min-w-0">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  {item.label}
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium leading-snug text-slate-900">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {parsed.sections.map((section, idx) => (
        <section
          key={`${section.title || 'intro'}-${idx}`}
          className={
            idx > 0 || (showMeta && parsed.meta.length > 0)
              ? compact
                ? 'border-t border-slate-200/60 pt-4'
                : 'border-t border-slate-100 pt-5'
              : ''
          }
        >
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
            {section.title || 'Role Overview'}
          </h3>

          <div className={compact ? 'mt-2 space-y-2.5' : 'mt-3 space-y-3'}>
            {section.blocks.map((block, bIdx) => {
              if (block.type === 'table') {
                return (
                  <dl
                    key={bIdx}
                    className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/60 divide-y divide-slate-200/70 ${
                      compact ? 'text-xs' : 'text-sm'
                    }`}
                  >
                    {block.items.map((item) => (
                      <div
                        key={`${item.label}-${item.value}`}
                        className="grid gap-1 px-3.5 py-2.5 sm:grid-cols-[165px_1fr] sm:gap-4"
                      >
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                          {item.label}
                        </dt>
                        <dd className="min-w-0 break-words leading-snug text-slate-800">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                );
              }
              if (block.type === 'subheading') {
                return (
                  <h4
                    key={bIdx}
                    className={`font-semibold leading-snug text-slate-900 ${
                      compact ? 'pt-0.5 text-xs' : 'pt-1 text-sm'
                    }`}
                  >
                    {block.text}
                  </h4>
                );
              }
              if (block.type === 'bullets') {
                return (
                  <JobDescriptionDotList
                    key={bIdx}
                    items={block.items}
                    {...getListSizeProps(section.style, compact)}
                  />
                );
              }
              return (
                <p
                  key={bIdx}
                  className={`break-words leading-relaxed text-slate-600 ${
                    compact ? 'text-xs' : 'text-sm'
                  }`}
                >
                  {block.text}
                </p>
              );
            })}
          </div>
        </section>
      ))}

      {parsed.isTruncated && (
        <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
          Additional role details are shared by our recruitment team during screening.
        </p>
      )}
    </>
  );
}
