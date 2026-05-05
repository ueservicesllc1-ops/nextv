import { prisma } from '@/lib/prisma';

/**
 * Lee columnas de video desde Postgres con SQL crudo.
 * Asi sigue funcionando si `npx prisma generate` fallo (p. ej. EPERM en Windows con el DLL bloqueado)
 * y el cliente generado no incluye aun `videoKey360` / `videoKey720` / `videoKey1080`.
 */
export type MovieVideoRow = {
  id: string;
  isPublished: boolean;
  videoKey: string | null;
  videoKey360: string | null;
  videoKey720: string | null;
  videoKey1080: string | null;
  posterUrl: string;
};

export async function fetchMovieVideoRowById(movieId: string): Promise<MovieVideoRow | null> {
  const rows = await prisma.$queryRaw<MovieVideoRow[]>`
    SELECT id, "isPublished", "videoKey", "videoKey360", "videoKey720", "videoKey1080", "posterUrl"
    FROM "Movie"
    WHERE id = ${movieId}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export type MovieVideoKeysPayload = {
  videoKey: string | null;
  videoKey360: string | null;
  videoKey720: string | null;
  videoKey1080: string | null;
};

/** Escribe las cuatro claves en Postgres sin pasar por el tipo del cliente Prisma (util si `prisma generate` esta desfasado). */
export async function applyMovieVideoKeysRaw(movieId: string, keys: MovieVideoKeysPayload): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Movie"
    SET
      "videoKey" = ${keys.videoKey},
      "videoKey360" = ${keys.videoKey360},
      "videoKey720" = ${keys.videoKey720},
      "videoKey1080" = ${keys.videoKey1080}
    WHERE id = ${movieId}
  `;
}
