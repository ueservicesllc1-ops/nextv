import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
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
    }
  });
}

export async function createSignedVideoUrl(videoKey: string) {
  getEnv('R2_ACCOUNT_ID');
  const bucketName = getEnv('R2_BUCKET_NAME');
  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: videoKey
  });

  return getSignedUrl(createR2Client(), command, { expiresIn: 60 * 60 });
}

