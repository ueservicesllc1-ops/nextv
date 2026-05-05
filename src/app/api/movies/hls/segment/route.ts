import { NextResponse } from 'next/server';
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

export async function GET(request: Request) {
  await requireAuth();
  const url = new URL(request.url);
  const key = String(url.searchParams.get('key') ?? '').trim();

  if (!key || !key.startsWith('movies/')) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
  }

  try {
    const signed = await createSignedObjectUrl(key, 60 * 5);
    if (key.toLowerCase().endsWith('.m3u8')) {
      const res = await fetch(signed, { cache: 'no-store' });
      if (!res.ok) {
        return NextResponse.json({ error: 'Cannot load playlist' }, { status: 502 });
      }
      const text = await res.text();
      const origin = new URL(request.url).origin;
      const rewritten = text
        .split(/\r?\n/)
        .map((line) => {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) return line;
          if (/^https?:\/\//i.test(trimmed)) return line;
          const childKey = normalizeKey(key, trimmed);
          return `${origin}/api/movies/hls/segment?key=${encodeURIComponent(childKey)}`;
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

    return NextResponse.redirect(signed, {
      headers: {
        'Cache-Control': 'private, no-store'
      }
    });
  } catch {
    return NextResponse.json({ error: 'Cannot sign segment URL' }, { status: 500 });
  }
}

