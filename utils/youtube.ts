// Strict YouTube video URL parsing.
//
// Only genuine YouTube hosts are accepted, and the video ID must match
// YouTube's 11-character ID charset. Anything else (lookalike hosts,
// arbitrary sites containing "watch?v=", malformed IDs) returns null so
// untrusted input is never interpolated into embeds or API calls.

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
]);

const SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be']);

// Path prefixes that carry the video ID as the next path segment.
const ID_PATH_PREFIXES = ['/shorts/', '/live/', '/embed/', '/v/'];

export const isValidYouTubeVideoId = (value: unknown): value is string =>
  typeof value === 'string' && VIDEO_ID_PATTERN.test(value);

export const getYouTubeVideoId = (input: string): string | null => {
  if (!input || typeof input !== 'string') return null;

  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const host = url.hostname.toLowerCase();

  if (SHORT_HOSTS.has(host)) {
    const id = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return isValidYouTubeVideoId(id) ? id : null;
  }

  if (!YOUTUBE_HOSTS.has(host)) return null;

  if (url.pathname === '/watch') {
    const id = url.searchParams.get('v') ?? '';
    return isValidYouTubeVideoId(id) ? id : null;
  }

  for (const prefix of ID_PATH_PREFIXES) {
    if (url.pathname.startsWith(prefix)) {
      const id = url.pathname.slice(prefix.length).split('/')[0] ?? '';
      return isValidYouTubeVideoId(id) ? id : null;
    }
  }

  return null;
};
