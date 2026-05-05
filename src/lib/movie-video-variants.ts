/** Higher = prefer on fast connections (kbps-ish ordering). */
const HINT: Record<string, number> = {
  '1080p': 5000,
  '720p': 2800,
  Archivo: 2200,
  '360p': 900
};

export type MovieVideoFields = {
  videoKey: string | null;
  videoKey360: string | null;
  videoKey720: string | null;
  videoKey1080: string | null;
};

export type PlayVariant = {
  label: string;
  key: string;
  hint: number;
};

export function collectPlayVariants(movie: MovieVideoFields): PlayVariant[] {
  const out: PlayVariant[] = [];
  if (movie.videoKey1080?.trim()) {
    out.push({ label: '1080p', key: movie.videoKey1080.trim(), hint: HINT['1080p'] });
  }
  if (movie.videoKey720?.trim()) {
    out.push({ label: '720p', key: movie.videoKey720.trim(), hint: HINT['720p'] });
  }
  if (movie.videoKey360?.trim()) {
    out.push({ label: '360p', key: movie.videoKey360.trim(), hint: HINT['360p'] });
  }
  if (movie.videoKey?.trim()) {
    const hasTier = Boolean(movie.videoKey1080 || movie.videoKey720 || movie.videoKey360);
    out.push({
      label: hasTier ? 'Archivo' : 'Video',
      key: movie.videoKey.trim(),
      hint: hasTier ? HINT.Archivo : HINT.Archivo
    });
  }
  out.sort((a, b) => b.hint - a.hint);
  return out;
}

export function pickInitialVariantIndex(variants: readonly { hint: number }[]): number {
  if (variants.length <= 1) return 0;
  const conn =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }).connection
      : undefined;
  const t = conn?.effectiveType?.toLowerCase() ?? '';
  if (t === '4g' || (conn?.downlink != null && conn.downlink >= 10)) {
    return 0;
  }
  if (t === '3g') {
    return Math.min(1, variants.length - 1);
  }
  if (t === '2g' || t === 'slow-2g') {
    return variants.length - 1;
  }
  return Math.min(1, variants.length - 1);
}
