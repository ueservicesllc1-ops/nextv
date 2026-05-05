import { NextResponse } from 'next/server';
import { createSignedObjectUrl } from '@/lib/r2';
import { requireAuth } from '@/lib/auth';

export async function GET(request: Request) {
  await requireAuth();
  const url = new URL(request.url);
  const key = String(url.searchParams.get('key') ?? '').trim();
  if (!key) {
    return NextResponse.json({ error: 'Missing key' }, { status: 400 });
  }

  try {
    const signed = await createSignedObjectUrl(key, 60 * 30);
    return NextResponse.redirect(signed, {
      headers: {
        'Cache-Control': 'private, no-store'
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Cannot sign poster URL';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

