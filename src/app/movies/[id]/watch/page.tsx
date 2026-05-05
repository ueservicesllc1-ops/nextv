import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireActiveProfile, requireAuth } from '@/lib/auth';
import { VideoPlayer } from '@/components/VideoPlayer';

export default async function MovieWatchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuth();
  await requireActiveProfile();
  const { id } = await params;

  const movie = await prisma.movie.findFirst({
    where: { id, isPublished: true },
    select: { id: true, title: true }
  });

  if (!movie) notFound();

  return (
    <main className='min-h-screen bg-black px-4 py-6 md:px-8'>
      <div className='mx-auto flex w-full max-w-6xl items-center justify-between gap-4 py-2'>
        <Link href={`/movies/${movie.id}`} className='rounded-md bg-zinc-900 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800'>
          Volver
        </Link>
        <h1 className='text-sm font-semibold text-zinc-200 md:text-base'>{movie.title}</h1>
      </div>

      <div className='mx-auto mt-4 w-full max-w-6xl'>
        <VideoPlayer movieId={movie.id} className='aspect-video w-full rounded-xl border border-zinc-800 bg-black shadow-2xl shadow-black/60' />
      </div>
    </main>
  );
}
