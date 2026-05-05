import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSignedObjectUrl } from '@/lib/r2';
import { requireAuth } from '@/lib/auth';

function normalizeKey(baseKey: string, rel: string) {
  const baseParts = baseKey.split('/').slice(0, -1);
  const relParts = rel.split('/');
  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      baseParts.pop();
      continue;
    }
    baseParts.push(part);
  }
  return baseParts.join('/');
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;

  const movie = await prisma.movie.findUnique({
    where: { id },
    select: { id: true, isPublished: true, videoKey: true }
  });

  if (!movie || !movie.isPublished || !movie.videoKey || !movie.videoKey.endsWith('.m3u8')) {
    return NextResponse.json({ error: 'HLS not available' }, { status: 404 });
  }

  const signed = await createSignedObjectUrl(movie.videoKey, 60 * 5);
  const playlistRes = await fetch(signed, { cache: 'no-store' });
  if (!playlistRes.ok) {
    return NextResponse.json({ error: 'Unable to load playlist' }, { status: 502 });
  }
  const raw = await playlistRes.text();
  const origin = new URL(request.url).origin;

  const rewritten = raw
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return line;
      if (/^https?:\/\//i.test(trimmed)) return line;
      const segKey = normalizeKey(movie.videoKey!, trimmed);
      return `${origin}/api/movies/hls/segment?key=${encodeURIComponent(segKey)}`;
    })
    .join('\n');

  return new NextResponse(rewritten, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.apple.mpegurl',
      'Cache-Control': 'private, no-store'
    }
  });
}

