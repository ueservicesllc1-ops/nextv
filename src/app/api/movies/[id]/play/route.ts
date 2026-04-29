import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSignedVideoUrl } from '@/lib/r2';
import { requireAuth } from '@/lib/auth';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;

  const movie = await prisma.movie.findUnique({
    where: { id },
    select: { id: true, videoKey: true }
  });

  if (!movie) {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
  }

  const url = await createSignedVideoUrl(movie.videoKey);

  return NextResponse.json(
    {
      url,
      expiresInSeconds: 3600
    },
    {
      headers: {
        'Cache-Control': 'no-store'
      }
    }
  );
}

