'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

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

export async function createMovieAction(formData: FormData) {
  await requireAdmin();

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const year = Number(formData.get('year'));
  const durationMin = Number(formData.get('durationMin'));
  const posterUrl = String(formData.get('posterUrl') ?? '').trim();
  const videoKey = String(formData.get('videoKey') ?? '').trim();
  const genreNames = splitGenres(String(formData.get('genres') ?? ''));

  const movie = await prisma.movie.create({
    data: {
      title,
      description,
      year,
      durationMin,
      posterUrl,
      videoKey
    }
  });

  for (const name of genreNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const genre = await prisma.genre.upsert({
      where: { slug },
      create: { slug, name },
      update: { name }
    });
    await prisma.movieGenre.create({
      data: {
        movieId: movie.id,
        genreId: genre.id
      }
    });
  }

  revalidatePath('/');
  revalidatePath('/admin');
  redirect('/admin');
}

export async function updateMovieAction(movieId: string, formData: FormData) {
  await requireAdmin();

  const title = String(formData.get('title') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const year = Number(formData.get('year'));
  const durationMin = Number(formData.get('durationMin'));
  const posterUrl = String(formData.get('posterUrl') ?? '').trim();
  const videoKey = String(formData.get('videoKey') ?? '').trim();
  const genreNames = splitGenres(String(formData.get('genres') ?? ''));

  await prisma.movie.update({
    where: { id: movieId },
    data: {
      title,
      description,
      year,
      durationMin,
      posterUrl,
      videoKey,
      genres: {
        deleteMany: {}
      }
    }
  });

  for (const name of genreNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const genre = await prisma.genre.upsert({
      where: { slug },
      create: { slug, name },
      update: { name }
    });
    await prisma.movieGenre.create({
      data: {
        movieId,
        genreId: genre.id
      }
    });
  }

  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath(`/movies/${movieId}`);
  redirect('/admin');
}

