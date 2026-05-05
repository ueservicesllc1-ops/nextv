import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { buildR2AdminUploadKey, buildR2ObjectUrl, putR2ObjectFromFile } from '@/lib/r2';

export const runtime = 'nodejs';
/** Large videos may take several minutes over slow links. */
export const maxDuration = 600;

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const draftId = String(formData.get('draftId') ?? '').trim();
    const title = String(formData.get('title') ?? 'movie').trim();
    const kind = formData.get('kind');
    const videoVariant = String(formData.get('videoVariant') ?? '').trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'Archivo invalido' }, { status: 400 });
    }
    if (!draftId || !title || (kind !== 'video' && kind !== 'poster')) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const contentType = file.type || 'application/octet-stream';
    const key = buildR2AdminUploadKey({
      fileName: file.name || 'upload.bin',
      kind,
      draftId,
      title,
      videoVariant: kind === 'video' ? videoVariant || undefined : undefined
    });

    await putR2ObjectFromFile({ key, contentType, file });

    return NextResponse.json({
      key,
      publicUrl: kind === 'poster' ? buildR2ObjectUrl(key) : null
    });
  } catch (error) {
    console.error('[api/admin/r2/upload]', error);
    const message = error instanceof Error ? error.message : 'Error subiendo archivo';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
