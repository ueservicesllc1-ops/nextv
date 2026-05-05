import Link from 'next/link';
import { notFound } from 'next/navigation';
import { updateMovieAction } from '@/app/admin/actions/movies';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export default async function EditMoviePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const movie = await prisma.movie.findUnique({
    where: { id },
    include: {
      genres: {
        include: { genre: true }
      }
    }
  });

  if (!movie) notFound();

  const action = updateMovieAction.bind(null, movie.id);

  return (
    <main className='mx-auto w-full max-w-3xl px-6 py-8'>
      <Link href='/admin' className='text-sm text-zinc-400 hover:text-zinc-200'>
        ? Volver
      </Link>

      <h1 className='mt-4 text-3xl font-bold'>Editar pelicula</h1>
      <form action={action} className='mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
        <input name='title' defaultValue={movie.title} required placeholder='Titulo' />
        <textarea
          name='description'
          defaultValue={movie.description}
          required
          placeholder='Descripcion'
          rows={5}
          className='w-full'
        />
        <div className='grid gap-4 md:grid-cols-2'>
          <input name='year' type='number' min={1900} max={2100} required defaultValue={movie.year} />
          <input name='durationMin' type='number' min={1} required defaultValue={movie.durationMin} />
        </div>
        <input
          name='genres'
          required
          defaultValue={movie.genres.map((g) => g.genre.name).join(', ')}
          placeholder='Generos separados por coma'
        />
        <div className='space-y-2'>
          <label className='block text-xs text-zinc-400'>Poster (nuevo archivo opcional, se sube a R2)</label>
          <input name='posterFile' type='file' accept='image/*' />
          <input name='posterUrl' required defaultValue={movie.posterUrl} placeholder='URL del poster' />
        </div>
        <p className='text-xs text-zinc-500'>
          Los videos no se editan aqui: para cambiar calidades usa de nuevo la pantalla de curar o sube una pelicula nueva.
        </p>

        <button className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'>
          Guardar cambios
        </button>
      </form>
    </main>
  );
}

