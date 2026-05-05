const R2_BUCKET = process.env.R2_BUCKET_NAME ?? '';

function extractR2KeyFromUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (value.startsWith('movies/')) return value;

  try {
    const u = new URL(value);
    const path = u.pathname.replace(/^\/+/, '');
    if (!path) return null;
    const parts = path.split('/');
    if (parts.length < 2) return null;

    // endpoint style: /bucket/key...
    if (R2_BUCKET && parts[0] === R2_BUCKET) {
      return parts.slice(1).join('/');
    }

    // fallback: if contains movies/... in the path
    const moviesIdx = parts.findIndex((p) => p === 'movies');
    if (moviesIdx >= 0) {
      return parts.slice(moviesIdx).join('/');
    }
  } catch {
    return null;
  }

  return null;
}

export function resolvePosterUrl(rawPosterUrl: string) {
  const key = extractR2KeyFromUrl(rawPosterUrl);
  if (!key) return rawPosterUrl;
  return `/api/movies/poster?key=${encodeURIComponent(key)}`;
}

