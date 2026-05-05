/**
 * Aplica politica CORS al bucket R2 para subidas PUT desde el navegador (localhost + origenes extra).
 * Uso: npx tsx scripts/apply-r2-cors.ts
 * Origenes extra: variable R2_CORS_ORIGINS (coma separada), ej. https://mi-app.railway.app
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { S3Client, PutBucketCorsCommand } from '@aws-sdk/client-s3';

function loadEnvFile(filePath: string) {
  const abs = resolve(process.cwd(), filePath);
  if (!existsSync(abs)) return;
  const text = readFileSync(abs, 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile('.env.local');
loadEnvFile('.env');

function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Falta ${name} en .env o .env.local`);
  return v;
}

async function main() {
  const endpoint = requireEnv('R2_ENDPOINT');
  const bucket = requireEnv('R2_BUCKET_NAME');
  const accessKeyId = requireEnv('R2_ACCESS_KEY_ID');
  const secretAccessKey = requireEnv('R2_SECRET_ACCESS_KEY');

  const extra = (process.env.R2_CORS_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const allowedOrigins = Array.from(
    new Set([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      ...extra,
      ...(process.env.NEXT_PUBLIC_APP_URL ? [process.env.NEXT_PUBLIC_APP_URL.trim()] : [])
    ])
  );

  const client = new S3Client({
    region: 'auto',
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey }
  });

  await client.send(
    new PutBucketCorsCommand({
      Bucket: bucket,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: allowedOrigins,
            AllowedMethods: ['GET', 'PUT', 'HEAD'],
            AllowedHeaders: ['*'],
            ExposeHeaders: ['ETag', 'Content-Length', 'Accept-Ranges'],
            MaxAgeSeconds: 3600
          }
        ]
      }
    })
  );

  console.log('CORS aplicado correctamente al bucket:', bucket);
  console.log('AllowedOrigins:', allowedOrigins.join(', '));
}

main().catch((e) => {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(msg);
  if (msg.includes('AccessDenied') || msg.includes('Access Denied')) {
    console.error(
      '\nTu clave R2 no tiene permiso s3:PutBucketCORS. Opciones:\n' +
        '  1) Cloudflare Dashboard → R2 → tu bucket → Settings → CORS (pega el JSON de la pagina Curar).\n' +
        '  2) Crea un API Token R2 con permisos de administracion del bucket y ponlo en .env.local, luego vuelve a ejecutar: npm run r2:cors\n'
    );
  }
  process.exit(1);
});
