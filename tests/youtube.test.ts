import { describe, expect, it } from 'vitest';
import { getYouTubeVideoId, isValidYouTubeVideoId } from '../utils/youtube';

const ID = 'dQw4w9WgXcQ';

describe('getYouTubeVideoId', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=share`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/v/${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc123`,
    `http://www.youtube.com/watch?v=${ID}`,
  ])('accepts %s', (url) => {
    expect(getYouTubeVideoId(url)).toBe(ID);
  });

  it.each([
    // Lookalike / non-YouTube hosts
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `https://evil.example/watch?v=${ID}`,
    `https://evil.example/youtu.be/${ID}`,
    // Bad IDs
    'https://www.youtube.com/watch?v=short',
    `https://www.youtube.com/watch?v=${ID}extra`,
    'https://www.youtube.com/watch?v=dQw4w9WgXc!',
    'https://youtu.be/',
    'https://www.youtube.com/watch',
    'https://www.youtube.com/feed/subscriptions',
    // Not URLs / wrong scheme
    ID,
    '',
    `javascript:alert("${ID}")`,
    `ftp://www.youtube.com/watch?v=${ID}`,
  ])('rejects %s', (url) => {
    expect(getYouTubeVideoId(url)).toBeNull();
  });

  it('validates raw IDs', () => {
    expect(isValidYouTubeVideoId(ID)).toBe(true);
    expect(isValidYouTubeVideoId('a_b-c123456')).toBe(true);
    expect(isValidYouTubeVideoId('too-short')).toBe(false);
    expect(isValidYouTubeVideoId(12345678901)).toBe(false);
    expect(isValidYouTubeVideoId(null)).toBe(false);
  });
});
