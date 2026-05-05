import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireActiveProfile, requireAuth } from '@/lib/auth';
import { FeaturedMovie } from '@/components/FeaturedMovie';
import { Navbar } from '@/components/Navbar';
import { resolvePosterUrl } from '@/lib/poster-url';

export default async function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  const profile = await requireActiveProfile();
  const { id } = await params;

  const movie = await prisma.movie.findFirst({
    where: { id, isPublished: true },
    include: { genres: { include: { genre: true } } }
  });

  if (!movie) notFound();
  const movieWithPoster = {
    ...movie,
    posterUrl: resolvePosterUrl(movie.posterUrl)
  };

  return (
    <div className='min-h-screen bg-zinc-950'>
      <Navbar role={session.role} userName={session.name} profileName={profile.name} profileAvatar={profile.avatar} />
      <main className='mx-auto w-full max-w-[1400px] px-4 py-8 md:px-8'>
        <Link href='/' className='mb-6 inline-flex text-sm text-zinc-400 hover:text-zinc-200'>
          Volver al catalogo
        </Link>

        <FeaturedMovie movie={movieWithPoster} />

        <section className='grid gap-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 md:grid-cols-[260px_1fr] md:p-8'>
          <img
            src={movieWithPoster.posterUrl}
            alt={movieWithPoster.title}
            className='w-full rounded-xl border border-zinc-700 object-cover shadow-lg shadow-black/40'
          />
          <div>
            <h2 className='text-2xl font-bold text-white md:text-3xl'>Sinopsis</h2>
            <p className='mt-4 leading-relaxed text-zinc-200'>{movieWithPoster.description}</p>
            <div className='mt-5 flex flex-wrap gap-2'>
              {movieWithPoster.genres.map(({ genre }) => (
                <span key={genre.id} className='rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-300'>
                  {genre.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

