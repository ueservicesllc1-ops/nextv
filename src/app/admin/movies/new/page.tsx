import { createMovieAction } from '@/app/admin/actions/movies';
import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';

export default async function NewMoviePage() {
  await requireAdmin();

  return (
    <main className='mx-auto w-full max-w-3xl px-6 py-8'>
      <Link href='/admin' className='text-sm text-zinc-400 hover:text-zinc-200'>
        ? Volver
      </Link>

      <h1 className='mt-4 text-3xl font-bold'>Nueva pelicula</h1>
      <form action={createMovieAction} className='mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
        <input name='title' required placeholder='Titulo' />
        <textarea name='description' required placeholder='Descripcion' rows={5} className='w-full' />
        <div className='grid gap-4 md:grid-cols-2'>
          <input name='year' type='number' min={1900} max={2100} required placeholder='Ano' />
          <input name='durationMin' type='number' min={1} required placeholder='Duracion en minutos' />
        </div>
        <input name='genres' required placeholder='Generos separados por coma. Ej: Accion, Drama' />
        <input name='posterUrl' required placeholder='URL del poster (R2/public/CDN)' />
        <input name='videoKey' required placeholder='videoKey de R2. Ej: movies/inception.mp4' />

        <button className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'>
          Crear pelicula
        </button>
      </form>
    </main>
  );
}

