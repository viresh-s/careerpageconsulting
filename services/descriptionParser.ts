export interface MetaItem {
  label: string;
  value: string;
}

export type DescriptionBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'bullets'; items: string[] }
  | { type: 'table'; items: MetaItem[] };

export type SectionStyle = 'overview' | 'checklist' | 'dots' | 'benefits';

export interface DescriptionSection {
  title: string;
  style: SectionStyle;
  blocks: DescriptionBlock[];
}

export type CanonicalSectionKey =
  | 'overview'
  | 'responsibilities'
  | 'requirements'
  | 'benefits';

const CANONICAL_TITLES: Record<CanonicalSectionKey, string> = {
  overview: 'Role Overview',
  responsibilities: 'Key Responsibilities',
  requirements: 'Requirements & Qualifications',
  benefits: 'Benefits & Highlights',
};

const CANONICAL_ORDER: readonly CanonicalSectionKey[] = [
  'overview',
  'responsibilities',
  'requirements',
  'benefits',
];

export interface ParsedJobDescription {
  meta: MetaItem[];
  sections: DescriptionSection[];
  isTruncated: boolean;
}

const KNOWN_META_LABELS = [
  'Job Description',
  'Job Title',
  'Job Role',
  'Position Title',
  'Current Incumbent',
  'Base Location',
  'Job Location',
  'Job Grade',
  'Effective Date',
  'Business Scope',
  'Geographic Scope',
  'Key Internal Interfaces',
  'Internal Interfaces',
  'External Ecosystem',
  'External Interfaces',
  'Reporting Line',
  'Age Group',
  'Reporting To',
  'Reports To',
  'Team Size',
  'Business',
  'Designation',
  'Department',
  'Division',
  'Function',
  'Location',
  'Experience',
  'Grade',
  'Level',
  'Team',
  'Company',
  'CTC',
  'Compensation',
  'Salary',
  'Position',
  'Role',
] as const;

// Fields that either duplicate the header chips (Location, Experience, Title)
// or are internal HR template artifacts (Age Group, Current Incumbent, Effective Date).
const HIDDEN_META_LABELS = new Set([
  'job description',
  'job title',
  'job role',
  'position title',
  'designation',
  'position',
  'role',
  'location',
  'base location',
  'job location',
  'experience',
  'age group',
  'age',
  'ctc',
  'compensation',
  'salary',
  'current incumbent',
  'effective date',
  'company',
]);

const META_LABEL_SYNONYMS: Record<string, string> = {
  'reporting line': 'Reporting To',
  'reports to': 'Reporting To',
  'reporting to': 'Reporting To',
  'business scope': 'Business',
  business: 'Business',
  'job grade': 'Grade',
  grade: 'Grade',
  level: 'Level',
  'team size': 'Team Size',
  team: 'Team',
  function: 'Function',
  department: 'Department',
  division: 'Division',
  'geographic scope': 'Scope',
  'key internal interfaces': 'Internal Teams',
  'internal interfaces': 'Internal Teams',
  'external ecosystem': 'External Partners',
  'external interfaces': 'External Partners',
};

const SECTION_HEADINGS = [
  'Position Overview & Organizational Structure',
  'Key Accountabilities & Support Actions',
  'Key Responsibilities & Deliverables',
  'General Job Responsibilities',
  'General Job Responsibility',
  'Roles & Responsibilities',
  'Roles and Responsibilities',
  'Principal Accountabilities',
  'Primary Responsibilities',
  'Requirements & Qualifications',
  'Qualification & Experience',
  'Qualifications & Experience',
  'Preferred Qualifications',
  'Minimum Qualifications',
  'Basic Qualifications',
  'Educational Qualification',
  'Education & Experience',
  'Compensation & Benefits',
  'Skills & Competencies',
  'Why is this role exciting',
  'In this role, you will',
  'In this role you get to',
  'What success looks like in your first 6 months',
  'What success looks like in your first 90 days',
  'What success looks like',
  'Tools & Technologies',
  'Position Overview',
  'Key Responsibilities',
  'Key Accountabilities',
  'Key Performance Indicators',
  'Job Responsibilities',
  'Job Responsibility',
  'Job Specifications',
  'Job Specification',
  'Technical Competencies',
  'Behavioral Competencies',
  'Experience Required',
  'Preferred Experience',
  'Reporting Structure',
  'What will you do',
  'What you will do',
  "What you'll do",
  'What you bring',
  'What We Offer',
  'What We Look For',
  'What we need',
  'What we expect',
  'Why Join Us',
  'Why this role',
  'Success Metrics',
  'About the Company',
  'About the Role',
  'About Us',
  'Who We Are',
  'Who You Are',
  'Position Summary',
  'Role Overview',
  'Job Purpose',
  'Role Purpose',
  'Job Summary',
  'Required Skills',
  'Specific Skills',
  'Technical Skills',
  'Soft Skills',
  'Tech Stack',
  'Skills Required',
  'Desired Skills',
  'Preferred Skills',
  'Core Competencies',
  'Candidate Profile',
  'Person Profile',
  'Key Skills',
  'Benefits & Perks',
  'Responsibilities',
  'Requirements',
  'Qualifications',
  'Qualification',
  'Competencies',
  'Eligibility',
  'Nice to Haves',
  'Nice to Have',
  'Bonus Points',
  'Must Have',
  'Good to Have',
  'Education',
  'Experience',
  'Benefits',
  'Perks',
  'Summary',
] as const;

const TABLE_ATTRIBUTE_LABELS = [
  'Key internal interfaces',
  'External ecosystem',
  'External interfaces',
  'Geographic scope',
  'Business scope',
  'Reporting line',
  'Position title',
  'Job location',
  'Current incumbent',
  'Effective date',
  'Job grade',
  'Reports to',
  'Reporting to',
  'Team size',
  'Function',
  'Division',
  'Department',
  'Grade',
  'Level',
] as const;

const ABBREVIATIONS = new Set([
  'e.g.',
  'i.e.',
  'etc.',
  'vs.',
  'mr.',
  'ms.',
  'mrs.',
  'dr.',
  'sr.',
  'jr.',
  'no.',
  'inc.',
  'ltd.',
  'pvt.',
  'avg.',
  'min.',
  'max.',
  'rs.',
  'yrs.',
  'yr.',
  'approx.',
]);

const UNIVERSAL_BULLET_CHARS =
  /[\uF000-\uF0FF\u2219\u25AA\u25AB\u25B6\u25B8\u25BA\u25C6\u25C7\u25CB\u25CE\u25CF\u25E6\u2023\u2043\u2713\u2714\u2726\u2727\u2756\u2794\u279C\u27A2\u27A4\u2605\u2606\u203B\u2192\u21D2\u25A0\u25A1\u25B7\u25B9\u2666\u2611]/g;

const SUBHEADING_WORDS =
  /^(Strategic|Tactical|Supervisory|Operational|Recruitment|Onboarding)$/;

const LEADING_SUBHEADING_WORD =
  /^(Strategic|Tactical|Supervisory|Operational|Recruitment|Onboarding)\s+([A-Z][a-z])/;

const TRAILING_TITLE_HEADING_RE =
  /^(.*[.!?])\s+((?:\d+\.\s+)?[A-Z][A-Za-z0-9,&/()\-–']+(?:\s+[A-Za-z0-9,&/()\-–']+){0,6})$/;

const CHECKLIST_HEADINGS =
  /responsibilit|accountabilit|duties|deliverables|performance indicator|success|what (?:will )?you(?:'ll| will)? do|in this role/i;
const BENEFITS_HEADINGS = /benefit|perk|what we offer|why join|compensation/i;
const DOTS_HEADINGS =
  /require|qualif|skill|eligib|education|experience|profile|competenc|must have|good to have|nice to have|specification|what you bring|bonus|tech stack|tools/i;

const GENERIC_SUBHEADINGS =
  /^(role overview|job description|job description note|job purpose|role purpose|about the role|summary|position overview|key responsibilities|key responsibilities & deliverables|key accountabilities|key accountabilities & support actions|general job responsibility|general job responsibilities|what will you do|what you will do|why is this role exciting|requirements|qualifications|required skills|educational qualification|qualification & experience|candidate profile|person profile|benefits|benefits & highlights|overview)$/i;

const REDUNDANT_TITLE_PREFIX_RE =
  /^(?:job\s+description\s+note|job\s+description|job\s+role|role\s+playbook|position\s+description|role\s+brief|jd\s+note)\b/i;

const NOISY_PREAMBLE_PATTERNS: readonly RegExp[] = [
  /^(?:here(?:'s| is)\s+(?:the\s+)?(?:complete|full|cleaned|updated|revised)\s+(?:jd|job\s+description)[^.]*\.\s*)/i,
  /^(?:i\s+only\s+removed[^.]*\.\s*)/i,
  /^(?:hi[,\s]+greetings[^.!?:]*[.!?:]+\s*)/i,
  /^(?:as\s+discussed,?\s+we\s+have\s+[^.:]*[.:]\s*)/i,
  /^(?:please\s+find\s+(?:the\s+)?(?:attached|below|key\s+details)[^.:]*[.:]\s*)/i,
  /^(?:job\s+description\s+note\s+)/i,
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const META_LABEL_PATTERN = new RegExp(
  `(?:^|\\s)(${KNOWN_META_LABELS.map(escapeRegExp).join('|')})\\s*:`,
  'gi'
);

const TABLE_LABEL_PATTERN = new RegExp(
  `(?:^|\\s)(${TABLE_ATTRIBUTE_LABELS.map(escapeRegExp).join('|')})(?=\\s+(?:[A-Z]|\\d))`,
  'gi'
);

const SECTION_HEADING_PATTERN = new RegExp(
  `(^|[\\n\\r]|[.;:!?]\\s+|\\s{2,}|\\s)(?:(\\d+\\.\\s+))?(${SECTION_HEADINGS.map(escapeRegExp).join('|')})\\s*[:?]?(?=\\s|$)`,
  'gi'
);

const DEAD_LINK_LABELS_RE =
  /\|?\s*(?:Our\s+Website|Our\s+LinkedIn(?:\s+Page)?|Our\s+Instagram(?:\s+Wall)?|Instagram(?:\s+Wall)?|LinkedIn(?:\s+Page)?|In\s+the\s+news|Follow\s+us|Visit\s+us|Click\s+here)(?:\s*\|\s*(?:Our\s+Website|Our\s+LinkedIn(?:\s+Page)?|Our\s+Instagram(?:\s+Wall)?|Instagram(?:\s+Wall)?|LinkedIn(?:\s+Page)?|In\s+the\s+news|Follow\s+us|Visit\s+us|Click\s+here))*\s*\|?/gi;

const API_TRUNCATION_THRESHOLD = 3985;

function detectApiTruncation(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < API_TRUNCATION_THRESHOLD) return false;
  return !/[.!?)]$/.test(trimmed);
}

function trimTruncatedTail(text: string): string {
  const trimmed = text.trim();
  if (!trimmed || /[.!?)]$/.test(trimmed)) return trimmed;

  // Prefer trimming back to the last full sentence boundary if reasonably close.
  const lastPeriod = Math.max(
    trimmed.lastIndexOf('. '),
    trimmed.lastIndexOf('! '),
    trimmed.lastIndexOf('? ')
  );
  if (lastPeriod > trimmed.length * 0.45) {
    return trimmed.slice(0, lastPeriod + 1).trim();
  }

  // Fallback for semicolon-delimited metric lists or short fragments:
  // drop the dangling incomplete word/token and close with a clean ellipsis.
  const lastSpace = trimmed.lastIndexOf(' ');
  const lastSemi = trimmed.lastIndexOf(';');
  if (lastSemi > trimmed.length * 0.55) {
    return `${trimmed.slice(0, lastSemi).trim()}…`;
  }
  const cleanHead = lastSpace > 16 ? trimmed.slice(0, lastSpace) : trimmed;
  return `${cleanHead.replace(/[\s,;:\-–—]+$/, '').trim()}…`;
}

function normalizeText(raw: string): string {
  let text = raw
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(UNIVERSAL_BULLET_CHARS, '•')
    .replace(/(?:^|\s)#{1,4}\s+(?=[A-Z])/g, '\n')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s\*\s+(?=[A-Z])/g, ' • ')
    .replace(/_{3,}|={3,}|-{4,}/g, '\n')
    .replace(DEAD_LINK_LABELS_RE, '\n')
    // Fix "Position:Business" missing space after colon (never breaks URLs like https://)
    .replace(/([A-Za-z]):([A-Z][a-z])/g, '$1: $2');

  const midDotMatches = text.match(/(?:^|\s)\u00B7\s+(?=[A-Z])/g);
  if (midDotMatches && midDotMatches.length >= 3) {
    text = text.replace(/(?:^|\s)\u00B7\s+(?=[A-Z])/g, ' • ');
  }

  const dashBulletMatches = text.match(/(?:^|[.:;?!]|\s)-\s+(?=[A-Z][a-z])/g);
  if (dashBulletMatches && dashBulletMatches.length >= 3) {
    text = text.replace(/\s+-\s+(?=[A-Z][a-z])/g, ' • ');
  }

  text = text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/(?:\s*•\s*){2,}/g, ' • ')
    .trim();

  // Strip AI-chat / email-forward / internal preamble lines (runs iteratively).
  for (let pass = 0; pass < 3; pass++) {
    const prev = text;
    for (const pattern of NOISY_PREAMBLE_PATTERNS) {
      text = text.replace(pattern, '').trim();
    }
    if (text === prev) break;
  }

  return text;
}

function stripRepeatedPdfHeader(raw: string, jobTitle?: string): string {
  if (!jobTitle) return raw;
  const escapedTitle = escapeRegExp(jobTitle.trim());
  if (escapedTitle.length < 4) return raw;

  const repeatedHeaderRe = new RegExp(
    `(?:^|\\s)(?:role\\s+playbook|job\\s+description|job\\s+role|jd)\\s*[:–—-]?\\s*${escapedTitle}\\s*(?=[A-Z]|$)`,
    'gi'
  );
  return raw.replace(repeatedHeaderRe, ' ').replace(/[ \t]{2,}/g, ' ').trim();
}

function cleanValue(text: string): string {
  return text.replace(/^[\s:–—-]+|[\s,;–—-]+$/g, '').replace(/\s+/g, ' ').trim();
}

function normalizeMetaLabel(rawLabel: string): string | null {
  const key = rawLabel.trim().toLowerCase();
  if (HIDDEN_META_LABELS.has(key)) return null;
  return META_LABEL_SYNONYMS[key] ?? toTitleCaseHeading(rawLabel);
}

function toTitleCaseHeading(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  if (clean === clean.toUpperCase() && /[A-Z]{3,}/.test(clean)) {
    return clean
      .toLowerCase()
      .replace(/\b([a-z])/g, (ch) => ch.toUpperCase())
      .replace(/\b(And|Or|Of|In|On|At|To|For|With|The|A|An)\b/g, (w) => w.toLowerCase())
      .replace(/^([a-z])/, (ch) => ch.toUpperCase());
  }
  return clean;
}

function isHeadingCasing(rawMatch: string, hasNumberPrefix: boolean): boolean {
  if (hasNumberPrefix) return true;
  if (rawMatch === rawMatch.toUpperCase() && /[A-Z]{3,}/.test(rawMatch)) return true;
  return /^[A-Z]/.test(rawMatch);
}

function isLikelyHeadingBoundary(
  fullText: string,
  indexAfter: number,
  prefix: string,
  rawHeading: string,
  hasNumberPrefix: boolean
): boolean {
  if (!isHeadingCasing(rawHeading, hasNumberPrefix)) return false;

  const before = prefix.trimEnd();
  if (before.length > 0 && !hasNumberPrefix) {
    const prevChar = before[before.length - 1];
    if (
      /[a-z,]/.test(prevChar) &&
      !/\b(?:and|or|to|of|in|for|with|the|a|an|our|their|your)$/i.test(before)
    ) {
      const nextWordMatch = /^\s*([a-z])/.exec(fullText.slice(indexAfter));
      if (nextWordMatch) return false;
    }
  }
  const rest = fullText.slice(indexAfter).trimStart();
  if (!rest) return false;
  return /^(?:•|\d+\.|[A-Z])/.test(rest);
}

function findFirstSectionBoundary(text: string): number {
  SECTION_HEADING_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = SECTION_HEADING_PATTERN.exec(text)) !== null) {
    const prefixLen = match[1].length;
    const hasNumberPrefix = Boolean(match[2]);
    const headingStart = match.index + prefixLen;
    const afterEnd = match.index + match[0].length;
    const before = text.slice(0, headingStart);
    if (isLikelyHeadingBoundary(text, afterEnd, before, match[3], hasNumberPrefix)) {
      return headingStart;
    }
  }
  return -1;
}

function splitLeadingMeta(text: string): { meta: MetaItem[]; body: string } {
  const firstHeadingMatch = findFirstSectionBoundary(text);
  const searchSlice = firstHeadingMatch > 0 ? text.slice(0, firstHeadingMatch) : text;
  const leadingBullet = searchSlice.indexOf('•');
  const headerSlice =
    leadingBullet >= 0 ? searchSlice.slice(0, leadingBullet) : searchSlice;

  if (headerSlice.length > 900) {
    return { meta: [], body: text };
  }

  META_LABEL_PATTERN.lastIndex = 0;
  const matches: Array<{ label: string; start: number; valueStart: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = META_LABEL_PATTERN.exec(headerSlice)) !== null) {
    const labelOffset = match[0].toLowerCase().indexOf(match[1].toLowerCase());
    matches.push({
      label: match[1],
      start: match.index + Math.max(0, labelOffset),
      valueStart: match.index + match[0].length,
    });
  }

  if (matches.length < 2 || matches[0].start > 100) {
    return { meta: [], body: text };
  }

  const meta: MetaItem[] = [];
  const seenLabels = new Set<string>();
  const lastEnd = firstHeadingMatch > 0 ? firstHeadingMatch : headerSlice.length;

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : lastEnd;
    let rawValue = text.slice(current.valueStart, nextStart).trim();
    rawValue = rawValue.replace(/\n.*$/s, '').trim();
    const value = cleanValue(rawValue);
    const normalizedLabel = normalizeMetaLabel(current.label);

    if (!normalizedLabel || !value) continue;
    const dedupeKey = normalizedLabel.toLowerCase();
    if (seenLabels.has(dedupeKey)) continue;
    if (value.length > 140) {
      return { meta: [], body: text };
    }
    seenLabels.add(dedupeKey);
    meta.push({ label: normalizedLabel, value });
  }

  const body = text.slice(lastEnd).trim();
  return meta.length >= 1 ? { meta, body } : { meta: [], body: text };
}

function tryExtractInlineAttributeTable(body: string): MetaItem[] | null {
  const cleaned = body
    .replace(/^Attribute\s+Proposed\s+role\s+definition\s+/i, '')
    .trim();

  TABLE_LABEL_PATTERN.lastIndex = 0;
  const matches: Array<{ label: string; start: number; valueStart: number }> = [];
  const seenRaw = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = TABLE_LABEL_PATTERN.exec(cleaned)) !== null) {
    const key = match[1].toLowerCase();
    if (seenRaw.has(key)) continue;
    seenRaw.add(key);
    const labelOffset = match[0].toLowerCase().indexOf(key);
    matches.push({
      label: match[1],
      start: match.index + Math.max(0, labelOffset),
      valueStart: match.index + match[0].length,
    });
  }

  if (matches.length < 3) return null;

  const items: MetaItem[] = [];
  const seenNormalized = new Set<string>();
  for (let i = 0; i < matches.length; i++) {
    const current = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].start : cleaned.length;
    const value = cleanValue(cleaned.slice(current.valueStart, nextStart));
    const normalizedLabel = normalizeMetaLabel(current.label);
    if (!normalizedLabel || !value) continue;
    const dedupeKey = normalizedLabel.toLowerCase();
    if (seenNormalized.has(dedupeKey)) continue;
    seenNormalized.add(dedupeKey);
    items.push({ label: normalizedLabel, value });
  }

  return items.length >= 2 ? items : null;
}

function splitSentences(text: string): string[] {
  const tokens = text.split(/\s+/);
  const sentences: string[] = [];
  let buffer: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;
    buffer.push(token);

    const endsSentence = /[.!?]$/.test(token);
    const isAbbrev = ABBREVIATIONS.has(token.toLowerCase());
    const nextToken = tokens[i + 1];
    const nextStartsUpper = Boolean(nextToken && /^[A-Z]/.test(nextToken));

    if (endsSentence && !isAbbrev && (!nextToken || nextStartsUpper)) {
      sentences.push(buffer.join(' '));
      buffer = [];
    }
  }

  if (buffer.length > 0) {
    sentences.push(buffer.join(' '));
  }
  return sentences;
}

function groupIntoParagraphs(text: string): DescriptionBlock[] {
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: DescriptionBlock[] = [];
  for (const line of lines) {
    if (line.length < 300) {
      blocks.push({ type: 'paragraph', text: line });
      continue;
    }
    const sentences = splitSentences(line);
    if (sentences.length <= 2) {
      blocks.push({ type: 'paragraph', text: line });
      continue;
    }
    for (let i = 0; i < sentences.length; i += 2) {
      blocks.push({
        type: 'paragraph',
        text: sentences.slice(i, i + 2).join(' '),
      });
    }
  }
  return blocks;
}

function isPlausibleSubheading(phrase: string): boolean {
  const clean = phrase.trim();
  if (clean.length < 3 || clean.length > 68) return false;
  if (/[.!?;:]/.test(clean.replace(/^\d+\.\s+/, ''))) return false;
  const words = clean.replace(/^\d+\.\s+/, '').split(/\s+/);
  if (words.length === 0 || words.length > 8) return false;

  const lastWord = words[words.length - 1].toLowerCase();
  if (/^(to|with|for|and|or|of|in|on|at|by|from|a|an|the|as|into|via)$/.test(lastWord)) {
    return false;
  }

  let capitalized = 0;
  for (const word of words) {
    if (/^(?:&|and|or|of|in|on|at|to|for|with|the|a|an|-|–)$/i.test(word)) {
      capitalized += 1;
      continue;
    }
    if (/^[A-Z0-9(]/.test(word)) capitalized += 1;
  }
  return capitalized / words.length >= 0.75;
}

function pushBulletsWithSubheadings(blocks: DescriptionBlock[], rawItems: string[]) {
  let pending: string[] = [];
  const flush = () => {
    if (pending.length > 0) {
      blocks.push({ type: 'bullets', items: pending });
      pending = [];
    }
  };

  for (const rawItem of rawItems) {
    const cleaned = rawItem
      .replace(/\s+o\s+(?=[A-Z])/g, '; ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleaned.length <= 1 || /^[-–—:;,.]+$/.test(cleaned)) continue;

    if (SUBHEADING_WORDS.test(cleaned)) {
      flush();
      blocks.push({ type: 'subheading', text: cleaned });
      continue;
    }

    const trailingSub = /^(.*?[.a-zA-Z0-9)])\s+(Strategic|Tactical|Supervisory|Operational)$/.exec(
      cleaned
    );
    if (trailingSub && trailingSub[1].length > 15) {
      pending.push(trailingSub[1].trim());
      flush();
      blocks.push({ type: 'subheading', text: trailingSub[2] });
      continue;
    }

    const trailingHeading = TRAILING_TITLE_HEADING_RE.exec(cleaned);
    if (
      trailingHeading &&
      trailingHeading[1].length > 12 &&
      isPlausibleSubheading(trailingHeading[2])
    ) {
      pending.push(trailingHeading[1].trim());
      flush();
      blocks.push({ type: 'subheading', text: trailingHeading[2].trim() });
      continue;
    }

    pending.push(cleaned);
  }
  flush();
}

function classifySectionStyle(title: string): SectionStyle {
  if (!title) return 'overview';
  if (BENEFITS_HEADINGS.test(title)) return 'benefits';
  if (DOTS_HEADINGS.test(title)) return 'dots';
  if (CHECKLIST_HEADINGS.test(title)) return 'checklist';
  return 'overview';
}

function classifyCanonicalSection(title: string): CanonicalSectionKey {
  if (!title) return 'overview';
  if (BENEFITS_HEADINGS.test(title)) return 'benefits';
  if (DOTS_HEADINGS.test(title)) return 'requirements';
  if (CHECKLIST_HEADINGS.test(title)) return 'responsibilities';
  return 'overview';
}

function splitInlineNumberedSubsections(
  text: string
): Array<{ heading: string | null; content: string }> {
  const inlineNumberedRe =
    /(?:^|\s)(\d+\.\s+(?:[A-Z][A-Za-z0-9,&/()\-–']*|[&\-–/])(?:\s+(?:[A-Z][A-Za-z0-9,&/()\-–']*|&|and|of|for|in|to|-|–)){0,6})(?=\s+(?:•|[A-Z][a-z]|Own\b|Map\b|Build\b|Drive\b|Lead\b|Run\b|Manage\b|Partner\b|Define\b|Design\b|Monitor\b|Assess\b|Ensure\b|Create\b|Deliver\b|Translate\b|Evaluate\b|Demonstrate\b|Understand\b|Maintain\b|Support\b|Track\b|Develop\b|Collaborate\b|Coordinate\b|Identify\b|Implement\b|Execute\b|Optimize\b|Conduct\b|Prepare\b))/g;

  const hits: Array<{ heading: string; start: number; contentStart: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = inlineNumberedRe.exec(text)) !== null) {
    const start = match.index + (match[0].startsWith(' ') ? 1 : 0);
    const before = text.slice(0, start).trimEnd();
    if (before.length > 0 && !/[.!?:;•\n]$/.test(before)) continue;
    const rawHeading = match[1].trim();
    if (!isPlausibleSubheading(rawHeading)) continue;
    hits.push({
      heading: rawHeading,
      start,
      contentStart: match.index + match[0].length,
    });
  }

  if (hits.length === 0) {
    return [{ heading: null, content: text }];
  }

  const slices: Array<{ heading: string | null; content: string }> = [];
  const intro = text.slice(0, hits[0].start).trim();
  if (intro) slices.push({ heading: null, content: intro });

  for (let i = 0; i < hits.length; i++) {
    const cur = hits[i];
    const nextStart = i + 1 < hits.length ? hits[i + 1].start : text.length;
    slices.push({
      heading: cur.heading,
      content: text.slice(cur.contentStart, nextStart).trim(),
    });
  }
  return slices;
}

function toListBlocksFromProse(text: string): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  let pendingItems: string[] = [];
  const flush = () => {
    if (pendingItems.length > 0) {
      blocks.push({ type: 'bullets', items: pendingItems });
      pendingItems = [];
    }
  };

  for (const line of lines) {
    const splitMetrics = line.split(
      /\s+(?=(?:Success measures|KPIs|Key Metrics|Deliverables|Outcome)\s*:)/i
    );

    for (const part of splitMetrics) {
      const sentences = splitSentences(part)
        .map((s) => s.trim())
        .filter((s) => s.length > 1 && !/^[-–—:;,.]+$/.test(s));

      for (const sentence of sentences) {
        if (SUBHEADING_WORDS.test(sentence)) {
          flush();
          blocks.push({ type: 'subheading', text: sentence });
          continue;
        }
        const leadMatch = LEADING_SUBHEADING_WORD.exec(sentence);
        if (leadMatch) {
          flush();
          blocks.push({ type: 'subheading', text: leadMatch[1] });
          pendingItems.push(sentence.slice(leadMatch[1].length).trim());
          continue;
        }
        pendingItems.push(sentence);
      }
    }
  }
  flush();
  return blocks;
}

function parseSectionBody(body: string, style: SectionStyle, title = ''): DescriptionBlock[] {
  const trimmed = body.trim();
  if (!trimmed) return [];

  if (/overview|structure|details/i.test(title)) {
    const tableItems = tryExtractInlineAttributeTable(trimmed);
    if (tableItems) {
      return [{ type: 'table', items: tableItems }];
    }
  }

  const blocks: DescriptionBlock[] = [];
  const shouldListify = style !== 'overview';
  const lineChunks = trimmed.includes('\n')
    ? trimmed
        .split(/\n+/)
        .map((c) => c.trim())
        .filter(Boolean)
    : [trimmed];

  for (const lineChunk of lineChunks) {
    const slices = splitInlineNumberedSubsections(lineChunk);
    for (const slice of slices) {
      if (slice.heading) {
        blocks.push({ type: 'subheading', text: slice.heading });
      }
      const working = slice.content.trim();
      if (!working) continue;

      if (working.includes('•')) {
        const parts = working.split(/\s*•\s*/);
        if (working.trimStart().startsWith('•')) {
          pushBulletsWithSubheadings(blocks, parts);
        } else if (parts.length > 1) {
          const [intro, ...bullets] = parts;
          const introClean = intro.trim();
          if (SUBHEADING_WORDS.test(introClean) || isPlausibleSubheading(introClean)) {
            blocks.push({ type: 'subheading', text: introClean });
          } else if (introClean) {
            const introHeading = TRAILING_TITLE_HEADING_RE.exec(introClean);
            if (
              introHeading &&
              introHeading[1].length > 12 &&
              isPlausibleSubheading(introHeading[2])
            ) {
              blocks.push(...groupIntoParagraphs(introHeading[1].trim()));
              blocks.push({ type: 'subheading', text: introHeading[2].trim() });
            } else {
              blocks.push(...groupIntoParagraphs(introClean));
            }
          }
          pushBulletsWithSubheadings(blocks, bullets);
        } else if (parts[0]?.trim()) {
          blocks.push(
            ...(shouldListify
              ? toListBlocksFromProse(parts[0].trim())
              : groupIntoParagraphs(parts[0].trim()))
          );
        }
        continue;
      }

      if (SUBHEADING_WORDS.test(working)) {
        blocks.push({ type: 'subheading', text: working });
        continue;
      }

      blocks.push(
        ...(shouldListify ? toListBlocksFromProse(working) : groupIntoParagraphs(working))
      );
    }
  }

  return blocks;
}

function isRedundantTitleParagraph(text: string, jobTitle?: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  if (cleaned.length < 130 && REDUNDANT_TITLE_PREFIX_RE.test(cleaned)) {
    const remainder = cleaned.replace(REDUNDANT_TITLE_PREFIX_RE, '').trim();
    if (
      !jobTitle ||
      remainder.toLowerCase().includes(jobTitle.trim().toLowerCase()) ||
      /\|/.test(remainder)
    ) {
      return true;
    }
  }
  if (jobTitle && cleaned.toLowerCase() === jobTitle.trim().toLowerCase()) {
    return true;
  }
  return false;
}

function mergeAdjacentBullets(blocks: DescriptionBlock[]): DescriptionBlock[] {
  const out: DescriptionBlock[] = [];
  for (const block of blocks) {
    if (block.type === 'bullets' && out.length > 0 && out[out.length - 1].type === 'bullets') {
      (out[out.length - 1] as { type: 'bullets'; items: string[] }).items.push(...block.items);
      continue;
    }
    out.push(
      block.type === 'bullets' ? { type: 'bullets', items: [...block.items] } : block
    );
  }
  return out;
}

function canonicalizeDescription(
  meta: MetaItem[],
  rawSections: DescriptionSection[],
  jobTitle: string | undefined,
  isTruncated: boolean
): ParsedJobDescription {
  const collectedMeta: MetaItem[] = [...meta];
  const seenMeta = new Set(meta.map((m) => m.label.toLowerCase()));
  const buckets: Record<CanonicalSectionKey, DescriptionBlock[]> = {
    overview: [],
    responsibilities: [],
    requirements: [],
    benefits: [],
  };

  const addMetaItems = (items: MetaItem[]) => {
    for (const item of items) {
      const normalizedLabel = normalizeMetaLabel(item.label);
      if (!normalizedLabel) continue;
      const key = normalizedLabel.toLowerCase();
      if (seenMeta.has(key)) continue;
      seenMeta.add(key);
      collectedMeta.push({ label: normalizedLabel, value: item.value });
    }
  };

  for (const section of rawSections) {
    const nonTableBlocks: DescriptionBlock[] = [];
    for (const block of section.blocks) {
      if (block.type === 'table') {
        addMetaItems(block.items);
        continue;
      }
      if (block.type === 'paragraph' && isRedundantTitleParagraph(block.text, jobTitle)) {
        continue;
      }
      nonTableBlocks.push(block);
    }
    if (nonTableBlocks.length === 0) continue;

    const key = classifyCanonicalSection(section.title);
    const trimmedTitle = section.title.trim();
    const isGeneric = !trimmedTitle || GENERIC_SUBHEADINGS.test(trimmedTitle);

    if (key === 'overview') {
      // Strictly uniform rule: Role Overview holds prose paragraphs ONLY.
      // Any bullet list found under overview moves cleanly into Key Responsibilities.
      const proseOnly: DescriptionBlock[] = [];
      const promotedToResp: DescriptionBlock[] = [];
      let pendingHeading: DescriptionBlock | null = null;

      for (const block of nonTableBlocks) {
        if (block.type === 'subheading') {
          pendingHeading = block;
          continue;
        }
        if (block.type === 'bullets') {
          if (pendingHeading) {
            promotedToResp.push(pendingHeading);
            pendingHeading = null;
          }
          promotedToResp.push(block);
          continue;
        }
        if (pendingHeading) {
          proseOnly.push(pendingHeading);
          pendingHeading = null;
        }
        proseOnly.push(block);
      }

      if (proseOnly.length > 0) {
        buckets.overview.push(...proseOnly);
      }
      if (promotedToResp.length > 0) {
        if (!isGeneric && /in this role|get to|highlights|key/i.test(trimmedTitle)) {
          buckets.responsibilities.unshift(...promotedToResp);
        } else {
          buckets.responsibilities.push(...promotedToResp);
        }
      }
      continue;
    }

    // Strictly uniform rule: Key Responsibilities, Requirements & Qualifications,
    // and Benefits & Highlights render as solid blue-dot bullet lists (never raw prose).
    const normalizedBlocks: DescriptionBlock[] = [];
    for (const block of nonTableBlocks) {
      if (block.type === 'paragraph') {
        normalizedBlocks.push(...toListBlocksFromProse(block.text));
      } else {
        normalizedBlocks.push(block);
      }
    }

    if (normalizedBlocks.length === 0) continue;
    const target = buckets[key];
    if (!isGeneric && target.length > 0) {
      target.push({ type: 'subheading', text: trimmedTitle });
    }
    target.push(...normalizedBlocks);
  }

  const sections: DescriptionSection[] = [];
  for (const key of CANONICAL_ORDER) {
    let blocks = mergeAdjacentBullets(buckets[key]);
    while (blocks.length > 0 && blocks[blocks.length - 1].type === 'subheading') {
      blocks.pop();
    }
    // Also strip leading standalone subheadings in Role Overview when no prose needs them.
    if (key === 'overview') {
      blocks = blocks.filter((b, i) => !(b.type === 'subheading' && i === 0 && GENERIC_SUBHEADINGS.test(b.text)));
    }
    if (blocks.length === 0) continue;
    sections.push({
      title: CANONICAL_TITLES[key],
      style:
        key === 'responsibilities'
          ? 'checklist'
          : key === 'requirements'
            ? 'dots'
            : key === 'benefits'
              ? 'benefits'
              : 'overview',
      blocks,
    });
  }

  // Trim an ugly mid-word cutoff on the very last block when the API truncated at 4,000 chars.
  if (isTruncated && sections.length > 0) {
    const lastSection = sections[sections.length - 1];
    const lastBlock = lastSection.blocks[lastSection.blocks.length - 1];
    if (lastBlock?.type === 'paragraph') {
      const cleaned = trimTruncatedTail(lastBlock.text);
      if (cleaned) {
        lastBlock.text = cleaned;
      } else {
        lastSection.blocks.pop();
      }
    } else if (lastBlock?.type === 'bullets' && lastBlock.items.length > 0) {
      const lastIdx = lastBlock.items.length - 1;
      const cleaned = trimTruncatedTail(lastBlock.items[lastIdx]);
      if (cleaned) {
        lastBlock.items[lastIdx] = cleaned;
      } else {
        lastBlock.items.pop();
      }
      if (lastBlock.items.length === 0) lastSection.blocks.pop();
    }
    if (lastSection.blocks.length === 0) sections.pop();
  }

  return { meta: collectedMeta, sections, isTruncated };
}

export function parseJobDescription(
  raw?: string | null,
  jobTitle?: string
): ParsedJobDescription {
  if (!raw || !raw.trim()) {
    return { meta: [], sections: [], isTruncated: false };
  }

  const isTruncated = detectApiTruncation(raw);
  const normalized = stripRepeatedPdfHeader(normalizeText(raw), jobTitle);
  const { meta, body } = splitLeadingMeta(normalized);
  if (!body) {
    return { meta, sections: [], isTruncated };
  }

  SECTION_HEADING_PATTERN.lastIndex = 0;
  const headings: Array<{ title: string; start: number; contentStart: number }> = [];
  let match: RegExpExecArray | null;

  while ((match = SECTION_HEADING_PATTERN.exec(body)) !== null) {
    const start = match.index + match[1].length;
    const contentStart = match.index + match[0].length;
    const hasNumberPrefix = Boolean(match[2]);
    const before = body.slice(0, start);
    if (!isLikelyHeadingBoundary(body, contentStart, before, match[3], hasNumberPrefix)) {
      continue;
    }

    if (headings.length > 0 && start < headings[headings.length - 1].contentStart) {
      continue;
    }
    headings.push({
      title: toTitleCaseHeading(match[3]),
      start,
      contentStart,
    });
  }

  if (headings.length === 0) {
    const blocks = parseSectionBody(body, 'overview');
    return canonicalizeDescription(
      meta,
      blocks.length > 0 ? [{ title: 'Role Overview', style: 'overview', blocks }] : [],
      jobTitle,
      isTruncated
    );
  }

  const sections: DescriptionSection[] = [];
  const leading = body.slice(0, headings[0].start).trim();
  if (leading) {
    const introBlocks = parseSectionBody(leading, 'overview');
    if (introBlocks.length > 0) {
      sections.push({ title: 'Role Overview', style: 'overview', blocks: introBlocks });
    }
  }

  for (let i = 0; i < headings.length; i++) {
    const current = headings[i];
    const nextStart = i + 1 < headings.length ? headings[i + 1].start : body.length;
    const sectionBody = body.slice(current.contentStart, nextStart).trim();
    const title = current.title;
    const style = classifySectionStyle(title);
    const blocks = parseSectionBody(sectionBody, style, title);
    if (blocks.length > 0) {
      sections.push({ title, style, blocks });
    }
  }

  return canonicalizeDescription(meta, sections, jobTitle, isTruncated);
}

export function getCleanPlainSummary(raw?: string | null, maxLength = 320): string {
  if (!raw || !raw.trim()) return '';
  const parsed = parseJobDescription(raw);

  const chunks: string[] = [];
  const overview = parsed.sections.find(
    (s) => s.style === 'overview' && s.blocks.some((b) => b.type === 'paragraph')
  );
  const purposeSection = parsed.sections.find((s) => /overview/i.test(s.title));
  const orderedSections = [
    ...(overview ? [overview] : []),
    ...(purposeSection && purposeSection !== overview ? [purposeSection] : []),
    ...parsed.sections.filter((s) => s !== overview && s !== purposeSection),
  ];

  for (const section of orderedSections) {
    for (const block of section.blocks) {
      if (block.type === 'paragraph') {
        chunks.push(block.text);
      } else if (block.type === 'bullets') {
        chunks.push(block.items.join(' · '));
      }
      if (chunks.join(' ').length >= maxLength) break;
    }
    if (chunks.join(' ').length >= maxLength) break;
  }

  const combined = chunks.join(' ').replace(/\s+/g, ' ').trim();
  if (!combined) return normalizeText(raw).replace(/•/g, ' · ').slice(0, maxLength).trim();
  if (combined.length <= maxLength) return combined;
  const sliced = combined.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}
