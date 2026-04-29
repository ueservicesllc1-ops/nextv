import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export default async function AdminPage() {
  await requireAdmin();

  const movies = await prisma.movie.findMany({
    include: {
      genres: {
        include: {
          genre: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <main className='mx-auto w-full max-w-6xl px-6 py-8'>
      <header className='mb-8 flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>Admin dashboard</h1>
          <p className='text-sm text-zinc-400'>Gestiona peliculas y metadatos.</p>
        </div>
        <Link href='/admin/movies/new' className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'>
          + Nueva pelicula
        </Link>
      </header>

      <div className='overflow-hidden rounded-xl border border-zinc-800'>
        <table className='w-full text-left text-sm'>
          <thead className='bg-zinc-900'>
            <tr>
              <th className='px-4 py-3'>Titulo</th>
              <th className='px-4 py-3'>Ano</th>
              <th className='px-4 py-3'>Duracion</th>
              <th className='px-4 py-3'>Generos</th>
              <th className='px-4 py-3'>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {movies.map((movie) => (
              <tr key={movie.id} className='border-t border-zinc-800'>
                <td className='px-4 py-3'>{movie.title}</td>
                <td className='px-4 py-3'>{movie.year}</td>
                <td className='px-4 py-3'>{movie.durationMin} min</td>
                <td className='px-4 py-3'>{movie.genres.map((g) => g.genre.name).join(', ')}</td>
                <td className='px-4 py-3'>
                  <Link href={`/admin/movies/${movie.id}/edit`} className='text-brand-500 hover:text-brand-400'>
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

