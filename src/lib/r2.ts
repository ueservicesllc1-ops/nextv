import { Readable } from 'node:stream';
import { S3Client, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function getEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

function createR2Client() {
  return new S3Client({
    region: 'auto',
    endpoint: getEnv('R2_ENDPOINT'),
    forcePathStyle: true,
    credentials: {
      accessKeyId: getEnv('R2_ACCESS_KEY_ID'),
      secretAccessKey: getEnv('R2_SECRET_ACCESS_KEY')
    },
    /** Evita checksum CRC32 obligatorio en PutObject con cuerpo stream/buffer (R2 + SDK recientes). */
    requestChecksumCalculation: 'WHEN_REQUIRED'
  });
}

export async function createSignedVideoUrl(videoKey: string) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: videoKey
  });

  return getSignedUrl(createR2Client(), command, { expiresIn: 60 * 60 });
}

export async function createSignedObjectUrl(key: string, expiresIn = 60 * 60) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key
  });
  return getSignedUrl(createR2Client(), command, { expiresIn });
}

function sanitizeUploadSegment(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Same key layout as presigned uploads (movies/{draft}/{video|poster}-...). */
export function buildR2AdminUploadKey(params: {
  fileName: string;
  kind: 'video' | 'poster';
  draftId: string;
  title: string;
  /** Para varias calidades en la misma sesion: evita que 720p y 1080p pisen la misma clave. */
  videoVariant?: string;
}) {
  const { fileName, kind, draftId, title, videoVariant } = params;
  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || '' : '';
  const slugTitle = sanitizeUploadSegment(title || 'movie');
  const safeDraft = sanitizeUploadSegment(draftId);
  const suffix = kind === 'video' ? 'video' : 'poster';
  if (kind === 'video' && videoVariant?.trim()) {
    const role = sanitizeUploadSegment(videoVariant.trim());
    return `movies/${safeDraft}/${suffix}-${role}-${slugTitle}${ext ? `.${ext}` : ''}`;
  }
  return `movies/${safeDraft}/${suffix}-${slugTitle}${ext ? `.${ext}` : ''}`;
}

export async function putR2Object(params: {
  key: string;
  contentType: string;
  body: Buffer | Uint8Array | Readable;
}) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  await createR2Client().send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType
    })
  );
}

/**
 * Sube un `File` de FormData a R2 (mismo patron que posters: buffer).
 * `Readable.fromWeb(file.stream())` falla en varios entornos Node/Next con el SDK S3.
 */
export async function putR2ObjectFromFile(params: { key: string; contentType: string; file: File }) {
  const body = Buffer.from(await params.file.arrayBuffer());
  await putR2Object({ key: params.key, contentType: params.contentType, body });
}

export async function createSignedUploadUrl(params: {
  key: string;
  contentType: string;
  expiresIn?: number;
}) {
  const { key, contentType, expiresIn = 60 * 15 } = params;
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    ContentType: contentType
  });
  return getSignedUrl(createR2Client(), command, { expiresIn });
}

export function buildR2ObjectUrl(key: string) {
  const endpoint = getEnv('R2_ENDPOINT').replace(/\/$/, '');
  const bucketName = getEnv('R2_BUCKET_NAME');
  return `${endpoint}/${bucketName}/${key}`;
}

export async function r2ObjectExists(key: string) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new HeadObjectCommand({
    Bucket: bucketName,
    Key: key
  });

  try {
    await createR2Client().send(command);
    return true;
  } catch {
    return false;
  }
}

export async function deleteR2Object(key: string) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  await createR2Client().send(
    new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key
    })
  );
}

function sanitizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function uploadPosterToR2(params: {
  file: File;
  videoKey: string;
  title: string;
}) {
  const { file, videoKey, title } = params;
  const bucketName = getEnv('R2_BUCKET_NAME');
  const endpoint = getEnv('R2_ENDPOINT');

  const folder = videoKey.includes('/') ? videoKey.slice(0, videoKey.lastIndexOf('/')) : 'movies';
  const extFromName = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() : undefined;
  const ext = extFromName || (file.type === 'image/png' ? 'png' : 'jpg');
  const fileName = `poster-${sanitizeName(title)}-${Date.now()}.${ext}`;
  const key = `${folder}/${fileName}`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: Buffer.from(await file.arrayBuffer()),
    ContentType: file.type || 'image/jpeg'
  });

  await createR2Client().send(command);

  return {
    key,
    url: `${endpoint.replace(/\/$/, '')}/${bucketName}/${key}`
  };
}

