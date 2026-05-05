'use server';

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { deleteR2Object, r2ObjectExists, uploadPosterToR2 } from '@/lib/r2';
import { discoverTmdbMovies, discoverTmdbMoviesByGenre, getTmdbMovieGenres, getTmdbPosterUrl } from '@/lib/tmdb';
import { scrapeMoviesFromCustomUrl, scrapePublicMoviesByGenre } from '@/lib/movie-source';
import { scrapeSingleMovieFromUrl } from '@/lib/movie-page-scrape';
import { applyMovieVideoKeysRaw, fetchMovieVideoRowById } from '@/lib/movie-db-raw';

function splitGenres(raw: string) {
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean)
    )
  );
}

function cleanSynopsis(raw: string) {
  let text = raw.trim();
  if (!text) return 'Sinopsis no disponible';

  // Remove common scraper boilerplate from streaming pages.
  text = text.replace(
    /^Descargar pel[ií]cula o Ver .*? online en espa[ñn]ol, latino, castellano en HD Gratis,\s*/i,
    ''
  );
  text = text.replace(/^Ver .*? online.*?Gratis,\s*/i, '');

  // De-duplicate repeated sentences.
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const sentence of sentences) {
    const key = sentence.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(sentence);
  }
  text = (unique.length ? unique.join(' ') : text).trim();

  return text || 'Sinopsis no disponible';
}

async function linkGenres(movieId: string, genreNames: string[]) {
  for (const nameRaw of genreNames) {
    const name = nameRaw.trim();
    if (!name) continue;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const genre = await prisma.genre.upsert({
      where: { slug },
      create: { slug, name },
      update: { name }
    });
    await prisma.movieGenre.upsert({
      where: {
        movieId_genreId: {
          movieId,
          genreId: genre.id
        }
      },
      create: {
        movieId,
        genreId: genre.id
      },
      update: {}
    });
  }
}

export async function scrapeTmdbCatalogAction(formData: FormData) {
  await requireAdmin();
  const run = Date.now();

  const amount = Number(formData.get('amount') ?? 200);
  const genreRaw = String(formData.get('genre') ?? 'all').trim();
  const sourceUrl = String(formData.get('sourceUrl') ?? '').trim();
  const genreId = Number(genreRaw);
  const genreFilter = genreRaw === 'all' || Number.isFinite(genreId) ? '' : genreRaw.toLowerCase();
  const normalizedAmount = Number.isFinite(amount) ? Math.min(Math.max(amount, 20), 1000) : 200;
  const hasTmdbKey = Boolean(process.env.TMDB_API_KEY);
  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  if (sourceUrl) {
    const movies = await scrapeMoviesFromCustomUrl({
      sourceUrl,
      amount: normalizedAmount,
      genre: genreFilter || 'all'
    });
    if (!movies.length) {
      const sourceHost = (() => {
        try {
          return new URL(sourceUrl).hostname || 'custom-url';
        } catch {
          return 'custom-url';
        }
      })();
      redirect(`/admin?scrape=empty-url&source=${sourceHost}&run=${run}`);
    }

    for (const item of movies) {
      if (!item.posterUrl) {
        skippedCount += 1;
        continue;
      }
      const existing = await prisma.movie.findFirst({
        where: {
          title: item.title
        }
      });
      const movie = existing
        ? await prisma.movie.update({
            where: { id: existing.id },
            data: {
              description: cleanSynopsis(item.overview || ''),
              year: item.year || new Date().getFullYear(),
              durationMin: item.durationMin || 120,
              posterUrl: item.posterUrl
            }
          })
        : await prisma.movie.create({
            data: {
              title: item.title || 'Sin titulo',
              description: cleanSynopsis(item.overview || ''),
              year: item.year || new Date().getFullYear(),
              durationMin: item.durationMin || 120,
              posterUrl: item.posterUrl,
              isPublished: false
            }
          });
      if (existing) updatedCount += 1;
      else createdCount += 1;
      await linkGenres(movie.id, item.genres);
    }
  } else if (hasTmdbKey) {
    const tmdbGenres = await getTmdbMovieGenres();
    const genresMap = new Map(tmdbGenres.map((genre) => [genre.id, genre.name]));
    const pagesToScrape = Math.min(Math.max(Math.ceil(normalizedAmount / 20), 1), 50);

    for (let page = 1; page <= pagesToScrape; page += 1) {
      const movies = Number.isFinite(genreId) && genreId > 0 ? await discoverTmdbMoviesByGenre({ genreId, page }) : await discoverTmdbMovies({ page });
      for (const item of movies) {
        const title = item.title?.trim();
        const posterUrl = getTmdbPosterUrl(item.poster_path);
        if (!title || !posterUrl) continue;

        const year = Number((item.release_date || '').slice(0, 4)) || new Date().getFullYear();

        const existing = await prisma.movie.findFirst({
          where: { tmdbId: item.id }
        });

        const movie = existing
          ? await prisma.movie.update({
              where: { id: existing.id },
              data: {
                title,
                description: cleanSynopsis(item.overview?.trim() || ''),
                year,
                posterUrl
              }
            })
          : await prisma.movie.create({
              data: {
                tmdbId: item.id,
                title,
                description: cleanSynopsis(item.overview?.trim() || ''),
                year,
                durationMin: 120,
                posterUrl,
                isPublished: false
              }
            });
        if (existing) updatedCount += 1;
        else createdCount += 1;

        const genreNames = (item.genre_ids ?? []).map((tmdbGenreId) => genresMap.get(tmdbGenreId)).filter(Boolean) as string[];
        await linkGenres(movie.id, genreNames);
      }
    }
  } else {
    const movies = await scrapePublicMoviesByGenre({
      amount: normalizedAmount,
      genre: genreFilter || 'all'
    });

    for (const item of movies) {
      if (!item.posterUrl) {
        skippedCount += 1;
        continue;
      }

      const existing = await prisma.movie.findFirst({
        where: {
          tmdbId: null,
          title: item.title
        }
      });

      const movie = existing
        ? await prisma.movie.update({
            where: { id: existing.id },
            data: {
              description: cleanSynopsis(item.overview || ''),
              year: item.year || new Date().getFullYear(),
              durationMin: item.durationMin || 120,
              posterUrl: item.posterUrl
            }
          })
        : await prisma.movie.create({
            data: {
              title: item.title || 'Sin titulo',
              description: cleanSynopsis(item.overview || ''),
              year: item.year || new Date().getFullYear(),
              durationMin: item.durationMin || 120,
              posterUrl: item.posterUrl,
              isPublished: false
            }
          });
      if (existing) updatedCount += 1;
      else createdCount += 1;

      await linkGenres(movie.id, item.genres);
    }
  }

  revalidatePath('/admin');
  revalidatePath('/admin/movies/import');
  const source = sourceUrl
    ? (() => {
        try {
          return new URL(sourceUrl).hostname || 'custom-url';
        } catch {
          return 'custom-url';
        }
      })()
    : hasTmdbKey
      ? 'tmdb'
      : 'sampleapis';
  redirect(`/admin?scrape=ok&created=${createdCount}&updated=${updatedCount}&skipped=${skippedCount}&source=${source}&run=${run}`);
}

export async function clearPendingMoviesAction() {
  await requireAdmin();

  const result = await prisma.movie.deleteMany({
    where: {
      isPublished: false
    }
  });

  revalidatePath('/admin');
  revalidatePath('/');
  redirect(`/admin?cleared=${result.count}`);
}

export async function createMovieAction(formData: FormData) {
  await requireAdmin();

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const year = Number(formData.get('year'));
  const durationMin = Number(formData.get('durationMin'));
  const posterUrlInput = String(formData.get('posterUrl') ?? '').trim();
  const posterFile = formData.get('posterFile');
  const videoKey = String(formData.get('videoKey') ?? '').trim();
  const videoKey360 = String(formData.get('videoKey360') ?? '').trim();
  const videoKey720 = String(formData.get('videoKey720') ?? '').trim();
  const videoKey1080 = String(formData.get('videoKey1080') ?? '').trim();
  const genreNames = splitGenres(String(formData.get('genres') ?? ''));
  let posterUrl = posterUrlInput;

  const folderHint = videoKey || videoKey1080 || videoKey720 || videoKey360;

  if (posterFile instanceof File && posterFile.size > 0) {
    const uploaded = await uploadPosterToR2({
      file: posterFile,
      videoKey: folderHint,
      title
    });
    posterUrl = uploaded.url;
  }

  if (!posterUrl) {
    redirect('/admin/movies/new?error=poster');
  }

  if (!folderHint) {
    redirect('/admin/movies/new?error=video');
  }

  const vk = (s: string) => (s ? s : null);
  const firstKey = vk(videoKey) || vk(videoKey1080) || vk(videoKey720) || vk(videoKey360);

  const movie = await prisma.movie.create({
    data: {
      title,
      description,
      year,
      durationMin,
      posterUrl,
      videoKey: firstKey,
      isPublished: true
    }
  });

  await applyMovieVideoKeysRaw(movie.id, {
    videoKey: vk(videoKey),
    videoKey360: vk(videoKey360),
    videoKey720: vk(videoKey720),
    videoKey1080: vk(videoKey1080)
  });

  await linkGenres(movie.id, genreNames);

  revalidatePath('/');
  revalidatePath('/admin');
  redirect('/admin');
}

export async function createHelperAccountAction(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  const email = String(formData.get('email') ?? '')
    .trim()
    .toLowerCase();
  const password = String(formData.get('password') ?? '');

  if (!name || !email || !password || password.length < 6) {
    redirect('/admin?helper=invalid');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect('/admin?helper=exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'ADMIN'
    }
  });

  revalidatePath('/admin');
  redirect('/admin?helper=created');
}

export async function updateMovieAction(movieId: string, formData: FormData) {
  await requireAdmin();

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const year = Number(formData.get('year'));
  const durationMin = Number(formData.get('durationMin'));
  const posterUrlInput = String(formData.get('posterUrl') ?? '').trim();
  const posterFile = formData.get('posterFile');
  const genreNames = splitGenres(String(formData.get('genres') ?? ''));
  let posterUrl = posterUrlInput;

  const existing = await fetchMovieVideoRowById(movieId);

  const folderKey =
    existing?.videoKey || existing?.videoKey720 || existing?.videoKey1080 || existing?.videoKey360 || 'movies';

  if (posterFile instanceof File && posterFile.size > 0) {
    const uploaded = await uploadPosterToR2({
      file: posterFile,
      videoKey: folderKey,
      title
    });
    posterUrl = uploaded.url;
  }

  await prisma.movie.update({
    where: { id: movieId },
    data: {
      title,
      description,
      year,
      durationMin,
      posterUrl,
      genres: {
        deleteMany: {}
      }
    }
  });

  await linkGenres(movieId, genreNames);

  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath(`/movies/${movieId}`);
  redirect('/admin');
}

export async function importMovieFromInfoUrlAction(formData: FormData) {
  await requireAdmin();

  const infoUrlRaw = String(formData.get('infoUrl') ?? '').trim();
  const normalizeGrantorrentUrl = (raw: string) => {
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if (host.endsWith('grantorrent.quest')) {
        u.hostname = host.replace(/grantorrent\.quest$/, 'grantorrent.org');
      }
      return u.toString();
    } catch {
      return raw;
    }
  };
  const infoUrl = normalizeGrantorrentUrl(infoUrlRaw);
  if (!infoUrl) {
    redirect('/admin/movies/add-manual?error=missing');
  }

  try {
    const u = new URL(infoUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      redirect('/admin/movies/add-manual?error=invalid-url');
    }
  } catch {
    redirect('/admin/movies/add-manual?error=invalid-url');
  }

  let scraped: Awaited<ReturnType<typeof scrapeSingleMovieFromUrl>> = null;
  try {
    scraped = await scrapeSingleMovieFromUrl(infoUrl);
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('blocked-by-cloudflare')) {
      redirect('/admin/movies/add-manual?error=blocked');
    }
    redirect('/admin/movies/add-manual?error=fetch');
  }
  if (!scraped) {
    redirect('/admin/movies/add-manual?error=no-data');
  }

  const description = cleanSynopsis(scraped.overview);

  const existing = await prisma.movie.findFirst({
    where: {
      title: scraped.title,
      year: scraped.year
    }
  });
  if (existing) {
    redirect(`/admin/movies/${existing.id}/curate?note=exists`);
  }

  const movie = await prisma.movie.create({
    data: {
      title: scraped.title,
      description,
      year: scraped.year,
      durationMin: scraped.durationMin,
      posterUrl: scraped.posterUrl,
      isPublished: false
    }
  });

  await linkGenres(movie.id, scraped.genres);

  revalidatePath('/admin');
  revalidatePath(`/admin/movies/${movie.id}/curate`);
  redirect(`/admin/movies/${movie.id}/curate?from=manual`);
}

export async function curateMovieAction(movieId: string, formData: FormData) {
  await requireAdmin();

  const videoKey = String(formData.get('videoKey') ?? '').trim();
  const videoKey360 = String(formData.get('videoKey360') ?? '').trim();
  const videoKey720 = String(formData.get('videoKey720') ?? '').trim();
  const videoKey1080 = String(formData.get('videoKey1080') ?? '').trim();

  const durationMinInput = Number(formData.get('durationMin'));
  const description = cleanSynopsis(String(formData.get('description') ?? ''));
  const selectedGenres = formData
    .getAll('genres')
    .map((value) => String(value).trim())
    .filter(Boolean);
  const genreNames = selectedGenres.length ? selectedGenres : splitGenres(String(formData.get('genres') ?? ''));

  const hasAnyVideo = Boolean(videoKey || videoKey360 || videoKey720 || videoKey1080);

  if (!hasAnyVideo || !durationMinInput || durationMinInput < 1 || !genreNames.length || !description) {
    redirect(`/admin/movies/${movieId}/curate?error=invalid`);
  }

  const keysToVerify = [videoKey, videoKey360, videoKey720, videoKey1080].filter(Boolean);
  for (const key of keysToVerify) {
    const videoExists = await r2ObjectExists(key);
    if (!videoExists) {
      redirect(`/admin/movies/${movieId}/curate?error=video-missing`);
    }
  }

  const vk = (s: string) => (s ? s : null);
  const firstKey = vk(videoKey) || vk(videoKey1080) || vk(videoKey720) || vk(videoKey360);

  await prisma.movie.update({
    where: { id: movieId },
    data: {
      videoKey: firstKey,
      isPublished: true,
      durationMin: durationMinInput,
      description,
      genres: {
        deleteMany: {}
      }
    }
  });

  await applyMovieVideoKeysRaw(movieId, {
    videoKey: vk(videoKey),
    videoKey360: vk(videoKey360),
    videoKey720: vk(videoKey720),
    videoKey1080: vk(videoKey1080)
  });

  await linkGenres(movieId, genreNames);

  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath(`/movies/${movieId}`);
  revalidatePath(`/movies/${movieId}/watch`);
  redirect('/admin');
}

function extractR2KeyFromPosterUrl(rawPosterUrl: string) {
  const value = rawPosterUrl.trim();
  if (!value) return null;
  if (value.startsWith('movies/')) return value;

  try {
    if (value.startsWith('/api/movies/poster')) {
      const internal = new URL(value, 'http://localhost');
      const key = internal.searchParams.get('key');
      return key?.trim() || null;
    }

    const u = new URL(value);
    const keyFromQuery = u.searchParams.get('key');
    if (keyFromQuery?.trim()) return keyFromQuery.trim();

    const path = u.pathname.replace(/^\/+/, '');
    const parts = path.split('/');
    const bucket = process.env.R2_BUCKET_NAME;
    if (bucket && parts[0] === bucket) {
      return parts.slice(1).join('/');
    }

    const idx = parts.findIndex((p) => p === 'movies');
    if (idx >= 0) return parts.slice(idx).join('/');
  } catch {
    return null;
  }

  return null;
}

export async function deleteMovieAction(formData: FormData) {
  await requireAdmin();

  const movieId = String(formData.get('movieId') ?? '').trim();
  const mode = String(formData.get('deleteMode') ?? 'next-only').trim();
  const removeFromR2 = mode === 'next-r2';

  if (!movieId) {
    redirect('/admin?error=delete-missing-id');
  }

  const movie = await fetchMovieVideoRowById(movieId);

  if (!movie) {
    redirect('/admin?error=delete-not-found');
  }

  if (removeFromR2) {
    const keys = new Set<string>();
    if (movie.videoKey) keys.add(movie.videoKey);
    if (movie.videoKey360) keys.add(movie.videoKey360);
    if (movie.videoKey720) keys.add(movie.videoKey720);
    if (movie.videoKey1080) keys.add(movie.videoKey1080);
    const posterKey = extractR2KeyFromPosterUrl(movie.posterUrl ?? '');
    if (posterKey) keys.add(posterKey);

    for (const key of keys) {
      try {
        await deleteR2Object(key);
      } catch {
        // Si el objeto ya no existe o no se puede borrar, no bloqueamos el borrado en DB.
      }
    }
  }

  await prisma.$transaction([
    prisma.movieGenre.deleteMany({ where: { movieId: movie.id } }),
    prisma.movie.delete({ where: { id: movie.id } })
  ]);

  revalidatePath('/');
  revalidatePath('/admin');
  redirect(`/admin?deleted=1&mode=${removeFromR2 ? 'next-r2' : 'next-only'}`);
}

