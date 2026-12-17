// Validation/normalization of AI summary responses.
//
// The model output is untrusted: required fields must have the right types
// or we throw a clear error instead of rendering/saving garbage. Optional
// metadata fields default to '' (unknown) rather than being invented, the
// videoId is always forced to the ID parsed from the user's URL, and only
// https: source URIs survive (they are rendered as hrefs).

import type { SummaryData } from '../types';

export interface ValidatedSummary {
  metadata: SummaryData['metadata'];
  summary: SummaryData['summary'];
  sources: Array<{ uri: string; title: string }>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const optionalString = (value: unknown, field: string): string => {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    throw new Error(`Invalid AI response: "${field}" must be a string.`);
  }
  return value;
};

const requiredString = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Invalid AI response: "${field}" must be a non-empty string.`);
  }
  return value;
};

const stringArray = (value: unknown, field: string): string[] => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(`Invalid AI response: "${field}" must be an array of strings.`);
  }
  return value as string[];
};

// Chapters are rendered as plain text; accept a string or an array of
// chapter lines and normalize to a single string.
const chaptersText = (value: unknown): string => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    return (value as string[]).join('\n');
  }
  throw new Error('Invalid AI response: "summary.chapters" must be a string or an array of strings.');
};

export const sanitizeSources = (value: unknown): Array<{ uri: string; title: string }> => {
  if (!Array.isArray(value)) return [];
  const sources: Array<{ uri: string; title: string }> = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.uri !== 'string') continue;
    let parsed: URL;
    try {
      parsed = new URL(item.uri);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'https:') continue;
    sources.push({
      uri: parsed.toString(),
      title: typeof item.title === 'string' ? item.title : parsed.hostname,
    });
  }
  return sources;
};

export const validateSummaryResponse = (raw: unknown, videoId: string): ValidatedSummary => {
  if (!isRecord(raw)) {
    throw new Error('Invalid AI response: expected a JSON object.');
  }
  if (!isRecord(raw.metadata)) {
    throw new Error('Invalid AI response: missing "metadata" object.');
  }
  if (!isRecord(raw.summary)) {
    throw new Error('Invalid AI response: missing "summary" object.');
  }

  const metadata: SummaryData['metadata'] = {
    title: optionalString(raw.metadata.title, 'metadata.title'),
    channel: optionalString(raw.metadata.channel, 'metadata.channel'),
    views: optionalString(raw.metadata.views, 'metadata.views'),
    publishDate: optionalString(raw.metadata.publishDate, 'metadata.publishDate'),
    length: optionalString(raw.metadata.length, 'metadata.length'),
    // Never trust the model's videoId: always use the ID from the user's URL.
    videoId,
  };

  const summary: SummaryData['summary'] = {
    short: requiredString(raw.summary.short, 'summary.short'),
    detailed: requiredString(raw.summary.detailed, 'summary.detailed'),
    explanation: optionalString(raw.summary.explanation, 'summary.explanation'),
    bullets: stringArray(raw.summary.bullets, 'summary.bullets'),
    chapters: chaptersText(raw.summary.chapters),
  };

  return { metadata, summary, sources: sanitizeSources(raw.sources) };
};
