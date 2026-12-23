export interface ParsedYouTube {
  type: 'video' | 'playlist';
  id: string;
  embedUrl: string;
  watchUrl: string;
}

const VALID_ID = /^[A-Za-z0-9_-]{6,64}$/;

/**
 * Safely parses a YouTube watch URL, youtu.be link, playlist URL,
 * or raw video/playlist ID into a privacy-enhanced youtube-nocookie embed URL.
 */
export function parseYouTubeInput(raw: string): ParsedYouTube | null {
  const input = raw.trim();
  if (!input) return null;

  // Raw ID fallback
  if (!input.includes('/') && !input.includes('.') && !input.includes('?')) {
    if (!VALID_ID.test(input)) return null;
    if (input.length >= 16 && (input.startsWith('PL') || input.startsWith('OL') || input.startsWith('RD'))) {
      return {
        type: 'playlist',
        id: input,
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(input)}&autoplay=1&rel=0&modestbranding=1`,
        watchUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(input)}`,
      };
    }
    return {
      type: 'video',
      id: input,
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(input)}?autoplay=1&rel=0&modestbranding=1`,
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(input)}`,
    };
  }

  let url: URL;
  try {
    url = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');
  if (host !== 'youtube.com' && host !== 'youtu.be' && host !== 'music.youtube.com' && host !== 'youtube-nocookie.com') {
    return null;
  }

  const listParam = url.searchParams.get('list');
  const vParam = url.searchParams.get('v');

  // Direct playlist URL
  if ((url.pathname === '/playlist' || url.pathname === '/embed/videoseries') && listParam && VALID_ID.test(listParam)) {
    return {
      type: 'playlist',
      id: listParam,
      embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listParam)}&autoplay=1&rel=0&modestbranding=1`,
      watchUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(listParam)}`,
    };
  }

  // Video URL with optional playlist context
  if (vParam && VALID_ID.test(vParam)) {
    const listQuery = listParam && VALID_ID.test(listParam) ? `&list=${encodeURIComponent(listParam)}` : '';
    return {
      type: 'video',
      id: vParam,
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vParam)}?autoplay=1&rel=0&modestbranding=1${listQuery}`,
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(vParam)}${listQuery}`,
    };
  }

  // Short youtu.be/<id>
  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\//, '').split('/')[0];
    if (id && VALID_ID.test(id)) {
      return {
        type: 'video',
        id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`,
        watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      };
    }
  }

  // /embed/<id> or /live/<id>
  const parts = url.pathname.split('/').filter(Boolean);
  if ((parts[0] === 'embed' || parts[0] === 'live') && parts[1] && VALID_ID.test(parts[1])) {
    return {
      type: 'video',
      id: parts[1],
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(parts[1])}?autoplay=1&rel=0&modestbranding=1`,
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(parts[1])}`,
    };
  }

  return null;
}
