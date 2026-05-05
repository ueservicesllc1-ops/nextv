import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { curateMovieAction } from '@/app/admin/actions/movies';
import { AdminCurateMovieForm } from '@/components/AdminCurateMovieForm';
import { resolvePosterUrl } from '@/lib/poster-url';

type CuratePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; note?: string }>;
};

export default async function CurateMoviePage({ params, searchParams }: CuratePageProps) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const fromManual = query.from === 'manual';
  const noteExists = query.note === 'exists';

  const movie = await prisma.movie.findUnique({
    where: { id },
    include: {
      genres: {
        include: { genre: true }
      }
    }
  });

  if (!movie) notFound();
  const movieWithPoster = {
    ...movie,
    posterUrl: resolvePosterUrl(movie.posterUrl)
  };

  const allGenres = await prisma.genre.findMany({
    orderBy: { name: 'asc' }
  });
  const missingR2Env = [
    'R2_ENDPOINT',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
    'R2_BUCKET_NAME',
    'R2_ACCOUNT_ID'
  ].filter((name) => !process.env[name]);

  const action = curateMovieAction.bind(null, movie.id);
  const currentGenres = movie.genres.map((g) => g.genre.name);

  return (
    <main className='mx-auto w-full max-w-3xl px-6 py-8'>
      <Link href='/admin' className='text-sm text-zinc-400 hover:text-zinc-200'>
        Volver
      </Link>

      <h1 className='mt-4 text-3xl font-bold'>Curar pelicula</h1>
      <p className='mt-2 text-sm text-zinc-400'>
        Sube uno o varios videos (360 / 720 / 1080) para publicar:{' '}
        <span className='font-medium text-zinc-200'>{movieWithPoster.title}</span>
      </p>
      <p className='mt-1 text-xs text-zinc-500'>
        Al menos un archivo por pelicula. La subida va directo a R2 desde el navegador (no pasa por Railway).
      </p>
      {fromManual && (
        <p className='mt-3 rounded-lg border border-emerald-700/40 bg-emerald-950/25 p-3 text-sm text-emerald-200'>
          Pelicula importada desde URL. Elige el archivo de video debajo y pulsa Curar y publicar cuando termine la subida.
        </p>
      )}
      {noteExists && (
        <p className='mt-3 rounded-lg border border-zinc-600 bg-zinc-900/80 p-3 text-sm text-zinc-300'>
          Ya existia una pelicula con el mismo titulo y año; te llevamos aqui para que subas el video o edites datos.
        </p>
      )}
      {missingR2Env.length > 0 && (
        <p className='mt-3 rounded-lg border border-amber-700/50 bg-amber-950/30 p-3 text-xs text-amber-200'>
          Falta configurar R2 para subir video: {missingR2Env.join(', ')}
        </p>
      )}

      <details className='mt-3 rounded-lg border border-zinc-700 bg-zinc-950/50 p-3 text-xs text-zinc-400'>
        <summary className='cursor-pointer font-medium text-zinc-300'>CORS en R2 (una vez): si la subida falla en el navegador</summary>
        <p className='mt-2'>
          Desde la carpeta del proyecto (con credenciales en <code className='text-zinc-300'>.env.local</code>) puedes intentar:{' '}
          <code className='rounded bg-zinc-900 px-1 text-zinc-200'>npm run r2:cors</code> — requiere un token con permiso de CORS en el bucket; si da
          Access Denied, usa el panel de Cloudflare.
        </p>
        <p className='mt-2'>
          En Cloudflare: R2 → tu bucket → Settings → CORS. Pega una regla que incluya tu origen (localhost y tu dominio en produccion). Ejemplo:
        </p>
        <pre className='mt-2 overflow-x-auto rounded border border-zinc-800 bg-zinc-950 p-2 text-[11px] leading-relaxed text-zinc-300'>
{`[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://TU-DOMINIO.com"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag", "Content-Length"],
    "MaxAgeSeconds": 3600
  }
]`}
        </pre>
      </details>

      <article className='mt-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
        <div className='flex gap-4'>
          <img src={movieWithPoster.posterUrl} alt={movieWithPoster.title} className='h-40 w-28 rounded-md object-cover' />
          <div className='min-w-0 flex-1'>
            <h2 className='text-lg font-semibold'>{movieWithPoster.title}</h2>
            <p className='text-xs text-zinc-400'>{movieWithPoster.year}</p>
            <p className='mt-2 line-clamp-4 text-sm text-zinc-300'>{movieWithPoster.description}</p>
            <p className='mt-2 text-xs text-zinc-400'>{movieWithPoster.genres.map((g) => g.genre.name).join(', ')}</p>
          </div>
        </div>
      </article>

      <form action={action} className='mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
        <AdminCurateMovieForm
          title={movieWithPoster.title}
          defaultDurationMin={movieWithPoster.durationMin}
          defaultGenres={currentGenres}
          availableGenres={allGenres.map((genre) => genre.name)}
          defaultDescription={movieWithPoster.description}
        />
      </form>
    </main>
  );
}
