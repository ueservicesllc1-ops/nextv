type TmdbSearchMovie = {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  poster_path: string | null;
  genre_ids?: number[];
};

type TmdbGenre = {
  id: number;
  name: string;
};

type TmdbMovieDetail = {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  runtime: number | null;
  poster_path: string | null;
  genres: { id: number; name: string }[];
};

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w780';

function getTmdbApiKey() {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error('Missing TMDB_API_KEY');
  return key;
}

export function getTmdbPosterUrl(path: string | null) {
  return path ? `${TMDB_IMAGE_BASE}${path}` : '';
}

export async function searchTmdbMovies(query: string) {
  if (!query.trim()) return [];
  const key = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE}/search/movie`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('query', query);
  url.searchParams.set('language', 'es-ES');
  url.searchParams.set('include_adult', 'false');

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('TMDB search failed');
  const data = (await res.json()) as { results: TmdbSearchMovie[] };
  return data.results.slice(0, 12);
}

export async function getTmdbMovieDetail(movieId: number) {
  const key = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE}/movie/${movieId}`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'es-ES');

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('TMDB detail failed');
  return (await res.json()) as TmdbMovieDetail;
}

export async function getTmdbMovieGenres() {
  const key = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE}/genre/movie/list`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'es-ES');

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('TMDB genres failed');
  const data = (await res.json()) as { genres: TmdbGenre[] };
  return data.genres;
}

export async function discoverTmdbMoviesByGenre(params: { genreId: number; page?: number }) {
  const key = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE}/discover/movie`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'es-ES');
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('sort_by', 'popularity.desc');
  url.searchParams.set('with_genres', String(params.genreId));
  url.searchParams.set('page', String(params.page ?? 1));

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('TMDB discover failed');
  const data = (await res.json()) as { results: TmdbSearchMovie[] };
  return data.results.slice(0, 20);
}

export async function discoverTmdbMovies(params?: { page?: number }) {
  const key = getTmdbApiKey();
  const url = new URL(`${TMDB_BASE}/discover/movie`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'es-ES');
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('sort_by', 'popularity.desc');
  url.searchParams.set('page', String(params?.page ?? 1));

  const res = await fetch(url.toString(), { cache: 'no-store' });
  if (!res.ok) throw new Error('TMDB discover failed');
  const data = (await res.json()) as { results: TmdbSearchMovie[] };
  return data.results;
}
