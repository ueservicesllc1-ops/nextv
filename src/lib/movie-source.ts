export type QuickMovieResult = {
  sourceId: number;
  title: string;
  overview: string;
  releaseDate: string;
  year: number;
  durationMin: number;
  posterUrl: string;
  genres: string[];
};

type ItunesMovie = {
  trackId: number;
  trackName: string;
  longDescription?: string;
  shortDescription?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
};

export async function searchPublicMovies(query: string): Promise<QuickMovieResult[]> {
  if (!query.trim()) return [];

  const url = new URL('https://itunes.apple.com/search');
  url.searchParams.set('term', query);
  url.searchParams.set('media', 'movie');
  url.searchParams.set('entity', 'movie');
  url.searchParams.set('limit', '20');

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) return [];

  const data = (await res.json()) as { results: ItunesMovie[] };
  return data.results.map((movie) => {
    const releaseDate = movie.releaseDate ?? '';
    const year = Number(releaseDate.slice(0, 4)) || new Date().getFullYear();
    const durationMin = movie.trackTimeMillis ? Math.max(1, Math.round(movie.trackTimeMillis / 60000)) : 120;
    const posterUrl = movie.artworkUrl100 ? movie.artworkUrl100.replace('100x100bb', '600x600bb') : '';
    return {
      sourceId: movie.trackId,
      title: movie.trackName ?? 'Sin titulo',
      overview: movie.longDescription || movie.shortDescription || 'Sinopsis no disponible',
      releaseDate,
      year,
      durationMin,
      posterUrl,
      genres: movie.primaryGenreName ? [movie.primaryGenreName] : []
    };
  });
}

type SampleMovie = {
  id: number;
  title?: string;
  posterURL?: string;
  imdbId?: string;
};

const SAMPLE_MOVIE_ENDPOINTS: Record<string, string> = {
  action: 'action-adventure',
  drama: 'drama',
  comedy: 'comedy',
  horror: 'horror',
  family: 'family',
  animation: 'animation',
  mystery: 'mystery',
  classic: 'classic'
};

export async function scrapePublicMoviesByGenre(params: {
  amount: number;
  genre: string;
}): Promise<QuickMovieResult[]> {
  const selectedGenre = params.genre.toLowerCase();
  const endpointKeys = selectedGenre === 'all' ? Object.keys(SAMPLE_MOVIE_ENDPOINTS) : [selectedGenre];
  const items: QuickMovieResult[] = [];
  const seen = new Set<string>();

  for (const key of endpointKeys) {
    const endpoint = SAMPLE_MOVIE_ENDPOINTS[key];
    if (!endpoint) continue;

    const url = `https://api.sampleapis.com/movies/${endpoint}`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) continue;
    const rawData = (await res.json()) as unknown;
    const data = Array.isArray(rawData) ? (rawData as SampleMovie[]) : [];

    for (const movie of data) {
      if (items.length >= params.amount) break;
      const title = (movie.title ?? '').trim();
      const posterUrl = (movie.posterURL ?? '').trim();
      if (!title || !posterUrl) continue;
      const dedupeKey = `${title.toLowerCase()}-${key}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      items.push({
        sourceId: Number(movie.id) || Math.floor(Math.random() * 1_000_000_000),
        title,
        overview: 'Sinopsis no disponible en fuente publica',
        releaseDate: '',
        year: new Date().getFullYear(),
        durationMin: 120,
        posterUrl,
        genres: [key]
      });
    }
  }

  return items.slice(0, params.amount);
}

function toText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function normalizeTitleForMatch(title: string) {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toGenres(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((v) => toText(v)).filter(Boolean);
  }
  const text = toText(value);
  return text ? [text] : [];
}

function parseYearFromUnknown(value: unknown) {
  const text = toText(value);
  const match = text.match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : new Date().getFullYear();
}

function mapRecordToQuickMovie(record: Record<string, unknown>, fallbackGenre: string): QuickMovieResult | null {
  const title = toText(record.title) || toText(record.name);
  const posterUrl = toText(record.posterURL) || toText(record.posterUrl) || toText(record.image) || toText(record.imageUrl);
  if (!title || !posterUrl) return null;

  const genres = toGenres(record.genres ?? record.genre ?? record.category);
  return {
    sourceId: Number(record.id) || Math.floor(Math.random() * 1_000_000_000),
    title,
    overview: toText(record.overview) || toText(record.description) || toText(record.plot) || 'Sinopsis no disponible',
    releaseDate: toText(record.releaseDate) || toText(record.released) || '',
    year: parseYearFromUnknown(record.year ?? record.releaseDate ?? record.released ?? record.datePublished),
    durationMin: Number(record.durationMin) || Number(record.runtime) || 120,
    posterUrl,
    genres: genres.length ? genres : [fallbackGenre]
  };
}

function extractRecordsFromJson(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as Record<string, unknown>;
  for (const key of ['results', 'movies', 'items', 'data']) {
    const value = obj[key];
    if (Array.isArray(value)) return value.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
    if (value && typeof value === 'object') {
      const nested = value as Record<string, unknown>;
      for (const nestedKey of ['results', 'movies', 'items']) {
        const nestedValue = nested[nestedKey];
        if (Array.isArray(nestedValue)) {
          return nestedValue.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
        }
      }
    }
  }
  return [];
}

export async function scrapeMoviesFromCustomUrl(params: {
  sourceUrl: string;
  amount: number;
  genre: string;
}): Promise<QuickMovieResult[]> {
  const sourceUrl = params.sourceUrl.trim();
  if (!sourceUrl) return [];

  const response = await fetch(sourceUrl, { cache: 'no-store' });
  if (!response.ok) return [];

  const contentType = response.headers.get('content-type') || '';
  const items: QuickMovieResult[] = [];
  const seen = new Set<string>();
  const fallbackGenre = params.genre === 'all' ? 'general' : params.genre;
  let sourceHost = '';
  try {
    sourceHost = new URL(sourceUrl).hostname.toLowerCase();
  } catch {
    sourceHost = '';
  }

  if (contentType.includes('application/json')) {
    const data = (await response.json()) as unknown;
    const records = extractRecordsFromJson(data);
    for (const record of records) {
      const movie = mapRecordToQuickMovie(record, fallbackGenre);
      if (!movie) continue;
      if (params.genre !== 'all' && !movie.genres.some((g) => g.toLowerCase().includes(params.genre.toLowerCase()))) continue;
      const dedupe = `${movie.title.toLowerCase()}-${movie.year}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      items.push(movie);
      if (items.length >= params.amount) break;
    }
    return items;
  }

  const html = await response.text();
  if (sourceHost.includes('repelishd.run')) {
    const genrePages: Array<{ path: string; genre: string }> = [
      { path: '/accion/', genre: 'Accion' },
      { path: '/suspenso/', genre: 'Suspenso' },
      { path: '/animacion/', genre: 'Animacion' },
      { path: '/aventuras/', genre: 'Aventura' },
      { path: '/comedia/', genre: 'Comedia' },
      { path: '/drama/', genre: 'Drama' },
      { path: '/terror/', genre: 'Terror' },
      { path: '/romance/', genre: 'Romance' }
    ];
    const titleGenreMap = new Map<string, Set<string>>();
    for (const genrePage of genrePages) {
      try {
        const genreHtml = await fetch(`https://repelishd.run${genrePage.path}`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
        if (!genreHtml) continue;
        const genreBlocks = genreHtml.match(/<article class="item movies">[\s\S]*?<\/article>/gi) ?? [];
        for (const block of genreBlocks) {
          const titleMatch = block.match(/<h3><a[^>]*>([\s\S]*?)<\/a><\/h3>/i);
          const title = decodeHtmlEntities((titleMatch?.[1] ?? '').replace(/<[^>]+>/g, '').trim());
          if (!title) continue;
          const key = normalizeTitleForMatch(title);
          if (!key) continue;
          if (!titleGenreMap.has(key)) titleGenreMap.set(key, new Set<string>());
          titleGenreMap.get(key)?.add(genrePage.genre);
        }
      } catch {
        continue;
      }
    }

    const pagesNeeded = Math.max(1, Math.ceil(params.amount / 30));
    const pageUrls: string[] = [];
    const baseListing = sourceUrl.includes('/cine') ? sourceUrl.replace(/\/$/, '') : 'https://repelishd.run/cine';
    for (let page = 1; page <= pagesNeeded; page += 1) {
      pageUrls.push(page === 1 ? baseListing : `${baseListing}/page/${page}/`);
    }

    for (const pageUrl of pageUrls) {
      if (items.length >= params.amount) break;
      let pageHtml = '';
      try {
        pageHtml = await fetch(pageUrl, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
      } catch {
        pageHtml = '';
      }
      if (!pageHtml) continue;

      const articleBlocks = pageHtml.match(/<article class="item movies">[\s\S]*?<\/article>/gi) ?? [];
      for (const block of articleBlocks) {
        if (items.length >= params.amount) break;
        const titleMatch = block.match(/<h3><a[^>]*>([\s\S]*?)<\/a><\/h3>/i);
        const title = decodeHtmlEntities((titleMatch?.[1] ?? '').replace(/<[^>]+>/g, '').trim());
        if (!title) continue;

        const yearMatch = block.match(/<span>(\d{4})<\/span>/i);
        const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

        const posterMatch = block.match(/<img[^>]+src="([^"]+)"/i);
        const posterRaw = posterMatch?.[1]?.trim() ?? '';
        const posterUrl = posterRaw.startsWith('http') ? posterRaw : `https://repelishd.run${posterRaw.startsWith('/') ? '' : '/'}${posterRaw}`;
        if (!posterRaw) continue;

        const linkMatch = block.match(/<a href="([^"]+\/ver-pelicula\/[^"]+)"/i);
        const detailUrl = linkMatch?.[1]?.startsWith('http')
          ? linkMatch[1]
          : `https://repelishd.run${(linkMatch?.[1] ?? '').startsWith('/') ? '' : '/'}${linkMatch?.[1] ?? ''}`;

        let overview = 'Sinopsis no disponible';
        if (detailUrl) {
          try {
            const detailHtml = await fetch(detailUrl, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
            const descMatch = detailHtml.match(/<meta name="description" content="([^"]+)"/i);
            if (descMatch?.[1]) {
              overview = decodeHtmlEntities(descMatch[1]).replace(/\s+/g, ' ').trim();
            }
          } catch {
            overview = 'Sinopsis no disponible';
          }
        }

        const dedupe = `${title.toLowerCase()}-${year}`;
        if (seen.has(dedupe)) continue;
        seen.add(dedupe);
        const mappedGenres = Array.from(titleGenreMap.get(normalizeTitleForMatch(title)) ?? []);
        const genres = mappedGenres.length ? mappedGenres : [fallbackGenre];

        items.push({
          sourceId: Math.floor(Math.random() * 1_000_000_000),
          title,
          overview,
          releaseDate: '',
          year,
          durationMin: 120,
          posterUrl,
          genres
        });
      }
    }
    return items.slice(0, params.amount);
  }

  const jsonLdMatches = Array.from(html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi));
  for (const match of jsonLdMatches) {
    const raw = match[1]?.trim();
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as unknown;
      const records = extractRecordsFromJson(parsed);
      for (const record of records) {
        const movie = mapRecordToQuickMovie(record, fallbackGenre);
        if (!movie) continue;
        const dedupe = `${movie.title.toLowerCase()}-${movie.year}`;
        if (seen.has(dedupe)) continue;
        seen.add(dedupe);
        items.push(movie);
        if (items.length >= params.amount) return items;
      }
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        const single = mapRecordToQuickMovie(parsed as Record<string, unknown>, fallbackGenre);
        if (single) items.push(single);
      }
    } catch {
      continue;
    }
  }

  return items.slice(0, params.amount);
}
