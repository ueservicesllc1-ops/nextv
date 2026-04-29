import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { VideoPlayer } from '@/components/VideoPlayer';

export default async function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  const { id } = await params;

  const movie = await prisma.movie.findUnique({
    where: { id },
    include: { genres: { include: { genre: true } } }
  });

  if (!movie) notFound();

  return (
    <main className='mx-auto w-full max-w-6xl px-6 py-8'>
      <Link href='/' className='mb-6 inline-flex text-sm text-zinc-400 hover:text-zinc-200'>
        ? Volver al catalogo
      </Link>

      <section className='grid gap-8 lg:grid-cols-[300px_1fr]'>
        <img src={movie.posterUrl} alt={movie.title} className='w-full rounded-xl border border-zinc-800 object-cover' />

        <div>
          <h1 className='text-3xl font-bold'>{movie.title}</h1>
          <p className='mt-2 text-sm text-zinc-400'>
            {movie.year} • {movie.durationMin} min
          </p>
          <div className='mt-3 flex flex-wrap gap-2'>
            {movie.genres.map(({ genre }) => (
              <span key={genre.id} className='rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-300'>
                {genre.name}
              </span>
            ))}
          </div>
          <p className='mt-6 leading-relaxed text-zinc-200'>{movie.description}</p>
        </div>
      </section>

      <section className='mt-10'>
        <h2 className='mb-3 text-xl font-semibold'>Reproducir</h2>
        <VideoPlayer movieId={movie.id} />
      </section>
    </main>
  );
}

