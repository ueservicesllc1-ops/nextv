import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { buildR2AdminUploadKey, buildR2ObjectUrl, createSignedUploadUrl } from '@/lib/r2';

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      fileName?: string;
      contentType?: string;
      kind?: 'video' | 'poster';
      draftId?: string;
      title?: string;
      videoVariant?: string;
    };

    const fileName = String(body.fileName ?? '').trim();
    const contentType = String(body.contentType ?? '').trim();
    const kind = body.kind;
    const draftId = String(body.draftId ?? '').trim();
    const title = String(body.title ?? 'movie').trim();
    const videoVariant = String(body.videoVariant ?? '').trim();

    if (!fileName || !contentType || !kind || !draftId) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const key = buildR2AdminUploadKey({
      fileName,
      kind,
      draftId,
      title: title || 'movie',
      videoVariant: kind === 'video' ? videoVariant || undefined : undefined
    });

    const uploadUrl = await createSignedUploadUrl({
      key,
      contentType
    });

    return NextResponse.json({
      key,
      uploadUrl,
      publicUrl: kind === 'poster' ? buildR2ObjectUrl(key) : null
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error creando URL de subida';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
