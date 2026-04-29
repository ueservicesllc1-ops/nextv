import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { logoutAction } from '@/app/actions/auth';
import { MovieGrid } from '@/components/MovieGrid';

type HomeProps = {
  searchParams: Promise<{ q?: string; genre?: string }>;
};

export default async function HomePage({ searchParams }: HomeProps) {
  const session = await requireAuth();
  const params = await searchParams;

  const q = params.q?.trim();
  const genre = params.genre?.trim();

  const genres = await prisma.genre.findMany({ orderBy: { name: 'asc' } });
  const movies = await prisma.movie.findMany({
    where: {
      ...(q
        ? {
            title: {
              contains: q,
              mode: 'insensitive'
            }
          }
        : {}),
      ...(genre
        ? {
            genres: {
              some: {
                genre: {
                  slug: genre
                }
              }
            }
          }
        : {})
    },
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
    <main className='mx-auto w-full max-w-7xl px-6 py-8'>
      <header className='mb-8 flex flex-wrap items-center justify-between gap-4'>
        <div>
          <h1 className='text-3xl font-bold'>NextTV</h1>
          <p className='text-sm text-zinc-400'>Catalogo familiar privado</p>
        </div>

        <div className='flex items-center gap-2'>
          {session.role === 'ADMIN' && (
            <Link
              href='/admin'
              className='rounded-md border border-zinc-700 px-3 py-2 text-sm hover:border-zinc-500'
            >
              Admin
            </Link>
          )}
          <form action={logoutAction}>
            <button className='rounded-md bg-zinc-800 px-3 py-2 text-sm hover:bg-zinc-700'>Salir</button>
          </form>
        </div>
      </header>

      <form className='mb-6 grid gap-3 md:grid-cols-[1fr_220px_auto]'>
        <input name='q' defaultValue={q ?? ''} placeholder='Buscar por titulo...' />
        <select name='genre' defaultValue={genre ?? ''}>
          <option value=''>Todos los generos</option>
          {genres.map((g) => (
            <option key={g.id} value={g.slug}>
              {g.name}
            </option>
          ))}
        </select>
        <button className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'>
          Filtrar
        </button>
      </form>

      <MovieGrid movies={movies} />
    </main>
  );
}

