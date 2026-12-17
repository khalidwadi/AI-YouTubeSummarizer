import { describe, expect, it } from 'vitest';
import { sanitizeSources, validateSummaryResponse } from '../utils/summary';

const ID = 'dQw4w9WgXcQ';

const validRaw = () => ({
  metadata: {
    title: 'A video',
    channel: 'A channel',
    views: '',
    publishDate: '',
    length: '',
    videoId: 'AAAAAAAAAAA',
  },
  summary: {
    short: 'Short summary.',
    detailed: 'Detailed summary.',
    explanation: 'Explanation.',
    bullets: ['One', 'Two'],
    chapters: '00:00 Intro',
  },
  sources: [{ uri: 'https://example.com/page', title: 'Example' }],
});

describe('validateSummaryResponse', () => {
  it('accepts a valid response and forces the parsed videoId', () => {
    const result = validateSummaryResponse(validRaw(), ID);
    expect(result.metadata.videoId).toBe(ID);
    expect(result.summary.bullets).toEqual(['One', 'Two']);
    expect(result.sources).toEqual([{ uri: 'https://example.com/page', title: 'Example' }]);
  });

  it('defaults missing optional fields instead of inventing them', () => {
    const raw = validRaw();
    delete (raw.metadata as any).views;
    delete (raw.summary as any).explanation;
    delete (raw.summary as any).bullets;
    const result = validateSummaryResponse(raw, ID);
    expect(result.metadata.views).toBe('');
    expect(result.summary.explanation).toBe('');
    expect(result.summary.bullets).toEqual([]);
  });

  it('normalizes chapter arrays to text', () => {
    const raw = validRaw();
    (raw.summary as any).chapters = ['00:00 Intro', '01:00 Main'];
    expect(validateSummaryResponse(raw, ID).summary.chapters).toBe('00:00 Intro\n01:00 Main');
  });

  it.each([
    ['non-object', 'not json'],
    ['missing metadata', { summary: validRaw().summary }],
    ['missing summary', { metadata: validRaw().metadata }],
    ['empty short summary', { ...validRaw(), summary: { ...validRaw().summary, short: '  ' } }],
    ['numeric detailed summary', { ...validRaw(), summary: { ...validRaw().summary, detailed: 42 } }],
    ['bullets with non-strings', { ...validRaw(), summary: { ...validRaw().summary, bullets: ['ok', 7] } }],
    ['numeric metadata title', { ...validRaw(), metadata: { ...validRaw().metadata, title: 123 } }],
  ])('rejects %s', (_label, raw) => {
    expect(() => validateSummaryResponse(raw, ID)).toThrow(/Invalid AI response/);
  });

  it('drops non-https and malformed sources', () => {
    const raw = {
      ...validRaw(),
      sources: [
        { uri: 'https://example.com/ok', title: 'OK' },
        { uri: 'http://example.com/insecure', title: 'HTTP' },
        { uri: 'javascript:alert(1)', title: 'XSS' },
        { uri: 'not a url', title: 'Broken' },
        { title: 'No URI' },
      ],
    };
    expect(validateSummaryResponse(raw, ID).sources).toEqual([
      { uri: 'https://example.com/ok', title: 'OK' },
    ]);
  });
});

describe('sanitizeSources', () => {
  it('returns [] for non-arrays', () => {
    expect(sanitizeSources(undefined)).toEqual([]);
    expect(sanitizeSources('https://example.com')).toEqual([]);
  });
});
