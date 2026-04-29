import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

function getEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

const r2 = new S3Client({
  region: 'auto',
  endpoint: getEnv('R2_ENDPOINT'),
  forcePathStyle: true,
  credentials: {
    accessKeyId: getEnv('R2_ACCESS_KEY_ID'),
    secretAccessKey: getEnv('R2_SECRET_ACCESS_KEY')
  }
});

// Explicitly validate all required R2 vars at startup.
getEnv('R2_ACCOUNT_ID');

export async function createSignedVideoUrl(videoKey: string) {
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: videoKey
  });

  return getSignedUrl(r2, command, { expiresIn: 60 * 60 });
}

