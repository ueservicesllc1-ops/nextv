import { NextResponse } from 'next/server';
import { createSignedVideoUrl } from '@/lib/r2';
import { requireAuth } from '@/lib/auth';
import { collectPlayVariants } from '@/lib/movie-video-variants';
import { fetchMovieVideoRowById } from '@/lib/movie-db-raw';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;

  const movie = await fetchMovieVideoRowById(id);

  if (!movie || !movie.isPublished) {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
  }

  const variants = collectPlayVariants(movie);
  if (!variants.length) {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
  }

  if (variants.length === 1) {
    const key = variants[0].key;
    const isHls = key.toLowerCase().endsWith('.m3u8');
    const url = isHls ? `/api/movies/${id}/hls/master` : await createSignedVideoUrl(key);
    return NextResponse.json(
      {
        url,
        type: isHls ? 'hls' : 'file',
        expiresInSeconds: 3600
      },
      {
        headers: { 'Cache-Control': 'no-store' }
      }
    );
  }

  const signed = await Promise.all(
    variants.map(async (v) => {
      const isHls = v.key.toLowerCase().endsWith('.m3u8');
      const url = isHls ? `/api/movies/${id}/hls/master` : await createSignedVideoUrl(v.key);
      return {
        label: v.label,
        url,
        type: (isHls ? 'hls' : 'file') as 'hls' | 'file',
        hint: v.hint
      };
    })
  );

  return NextResponse.json(
    {
      type: 'multi',
      variants: signed,
      expiresInSeconds: 3600
    },
    {
      headers: { 'Cache-Control': 'no-store' }
    }
  );
}
