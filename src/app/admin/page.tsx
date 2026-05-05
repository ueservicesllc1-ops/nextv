import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import {
  clearPendingMoviesAction,
  createHelperAccountAction,
  scrapeTmdbCatalogAction
} from '@/app/admin/actions/movies';
import { getTmdbMovieGenres } from '@/lib/tmdb';
import { AdminScrapeSubmitButton } from '@/components/AdminScrapeSubmitButton';
import { AdminPendingMoviesSearch } from '@/components/AdminPendingMoviesSearch';
import { AdminDeleteMovieActions } from '@/components/AdminDeleteMovieActions';

type AdminPageProps = {
  searchParams: Promise<{
    scrape?: string;
    created?: string;
    updated?: string;
    skipped?: string;
    source?: string;
    cleared?: string;
    run?: string;
    deleted?: string;
    mode?: string;
    helper?: string;
  }>;
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const didScrape = params.scrape === 'ok';
  const emptyFromUrl = params.scrape === 'empty-url';
  const created = Number(params.created ?? 0) || 0;
  const updated = Number(params.updated ?? 0) || 0;
  const skipped = Number(params.skipped ?? 0) || 0;
  const cleared = Number(params.cleared ?? 0) || 0;
  const run = params.run ? Number(params.run) : 0;
  const source = params.source ? decodeURIComponent(params.source) : 'fuente desconocida';
  const deleted = params.deleted === '1';
  const deletedMode = params.mode === 'next-r2' ? 'next-r2' : 'next-only';
  const helper = params.helper ?? '';
  const hasTmdbKey = Boolean(process.env.TMDB_API_KEY?.trim());
  let tmdbGenres: Awaited<ReturnType<typeof getTmdbMovieGenres>> = [];
  if (hasTmdbKey) {
    try {
      tmdbGenres = await getTmdbMovieGenres();
    } catch {
      // Clave invalida, red, rate limit, etc.: no tumbar todo /admin
      tmdbGenres = [];
    }
  }
  const useTmdbGenreList = hasTmdbKey && tmdbGenres.length > 0;
  const fallbackGenres = [
    { value: 'all', label: 'Todos los generos' },
    { value: 'action', label: 'Accion' },
    { value: 'drama', label: 'Drama' },
    { value: 'comedy', label: 'Comedia' },
    { value: 'thriller', label: 'Thriller' },
    { value: 'horror', label: 'Terror' },
    { value: 'romance', label: 'Romance' },
    { value: 'family', label: 'Familiar' }
  ];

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
  const pendingMovies = movies.filter((movie) => !movie.isPublished);
  const publishedMovies = movies.filter((movie) => movie.isPublished);
  const pendingRows = pendingMovies.map((movie) => ({
    id: movie.id,
    title: movie.title,
    year: movie.year,
    genreNames: movie.genres.map((g) => g.genre.name).join(', ')
  }));

  return (
    <main className='mx-auto w-full max-w-6xl px-6 py-8'>
      <header className='mb-8 flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>Admin dashboard</h1>
          <p className='text-sm text-zinc-400'>Raspa metadatos, cura videos y publica catalogo.</p>
        </div>
        <div className='flex flex-wrap items-center justify-end gap-2'>
          <Link
            href='/admin/movies/new'
            className='rounded-md border border-brand-500 bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-500'
          >
            Subir pelicula manual (foto + sinopsis + video)
          </Link>
          <Link
            href='/admin/movies/add-manual'
            className='rounded-md border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700'
          >
            Agregar peli manual
          </Link>
          <form action={scrapeTmdbCatalogAction} className='flex flex-wrap items-center gap-2'>
            <select name='amount' defaultValue='200' className='rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm'>
              <option value='100'>100 peliculas</option>
              <option value='200'>200 peliculas</option>
              <option value='500'>500 peliculas</option>
              <option value='1000'>1000 peliculas</option>
            </select>
            <select
              name='genre'
              defaultValue={useTmdbGenreList ? '0' : 'all'}
              className='min-w-[220px] rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm'
            >
              {useTmdbGenreList ? (
                <>
                  <option value='0'>Todos los generos</option>
                  {tmdbGenres.map((genre) => (
                    <option key={genre.id} value={genre.id}>
                      {genre.name}
                    </option>
                  ))}
                </>
              ) : (
                <>
                  {fallbackGenres.map((genre) => (
                    <option key={genre.value} value={genre.value}>
                      {genre.label}
                    </option>
                  ))}
                </>
              )}
            </select>
            <input
              name='sourceUrl'
              placeholder='URL opcional para raspar (json/html)'
              className='min-w-[320px] rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm'
            />
            <AdminScrapeSubmitButton />
          </form>
        </div>
      </header>

      <header className='mb-4'>
        <div className='text-xs text-zinc-500'>
          Puedes raspar por cantidad total o por un genero especifico sin pagar API. Las peliculas nuevas entran en &quot;por curar&quot;.
        </div>
      </header>

      {didScrape && (
        <div className='mb-6 rounded-lg border border-emerald-700/50 bg-emerald-950/30 p-4 text-sm text-emerald-200'>
          Raspado completado ({source}): {created} nuevas, {updated} actualizadas, {skipped} omitidas.
          {run > 0 && (
            <span className='ml-2 text-emerald-300/80'>({new Date(run).toISOString().slice(11, 19)} UTC)</span>
          )}
        </div>
      )}

      {emptyFromUrl && (
        <div className='mb-6 rounded-lg border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-200'>
          Se uso tu URL ({source}), pero no expone una lista parseable de peliculas en JSON o JSON-LD. Pasa una URL de API JSON directa o
          una pagina que tenga metadata estructurada.
        </div>
      )}

      {cleared > 0 && (
        <div className='mb-6 rounded-lg border border-zinc-700 bg-zinc-900/60 p-4 text-sm text-zinc-200'>
          Lista limpiada: se eliminaron {cleared} peliculas pendientes por curar.
        </div>
      )}

      {deleted && (
        <div className='mb-6 rounded-lg border border-red-700/50 bg-red-950/30 p-4 text-sm text-red-200'>
          Pelicula eliminada {deletedMode === 'next-r2' ? 'de NextTV y R2' : 'de NextTV'}.
        </div>
      )}

      {helper === 'created' && (
        <div className='mb-6 rounded-lg border border-emerald-700/50 bg-emerald-950/30 p-4 text-sm text-emerald-200'>
          Ayudante creado con acceso admin.
        </div>
      )}
      {helper === 'exists' && (
        <div className='mb-6 rounded-lg border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-200'>
          Ya existe una cuenta con ese correo.
        </div>
      )}
      {helper === 'invalid' && (
        <div className='mb-6 rounded-lg border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-200'>
          Datos invalidos. Nombre, correo y contrasena (minimo 6 caracteres) son obligatorios.
        </div>
      )}

      <section className='mb-8 rounded-xl border border-zinc-800 p-4'>
        <div className='mb-3 flex items-center justify-between gap-3'>
          <h2 className='text-xl font-semibold'>Peliculas por curar ({pendingMovies.length})</h2>
          <form action={clearPendingMoviesAction}>
            <button
              disabled={!pendingMovies.length}
              className='rounded-md border border-red-700/70 bg-red-950/40 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/40 disabled:cursor-not-allowed disabled:opacity-50'
            >
              Limpiar lista
            </button>
          </form>
        </div>
        <AdminPendingMoviesSearch movies={pendingRows} />
      </section>

      <section className='mb-8 rounded-xl border border-zinc-800 bg-zinc-900/30 p-4'>
        <h2 className='text-lg font-semibold'>Agregar ayudante</h2>
        <p className='mt-1 text-xs text-zinc-400'>
          Crea una cuenta para que otra persona entre al panel y suba/edite peliculas.
        </p>
        <form action={createHelperAccountAction} className='mt-3 grid gap-3 md:grid-cols-4'>
          <input
            name='name'
            required
            placeholder='Nombre'
            className='rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm'
          />
          <input
            name='email'
            type='email'
            required
            placeholder='ayudante@email.com'
            className='rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm'
          />
          <input
            name='password'
            type='password'
            required
            minLength={6}
            placeholder='Contrasena'
            className='rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm'
          />
          <button
            type='submit'
            className='rounded-md border border-brand-500 bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-500'
          >
            Crear ayudante
          </button>
        </form>
      </section>

      <div className='overflow-hidden rounded-xl border border-zinc-800'>
        <h2 className='border-b border-zinc-800 bg-zinc-900 px-4 py-3 text-xl font-semibold'>Catalogo publicado ({publishedMovies.length})</h2>
        <table className='w-full text-left text-sm'>
          <thead className='bg-zinc-900/60'>
            <tr>
              <th className='px-4 py-3'>Titulo</th>
              <th className='px-4 py-3'>Ano</th>
              <th className='px-4 py-3'>Duracion</th>
              <th className='px-4 py-3'>Generos</th>
              <th className='px-4 py-3'>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {publishedMovies.map((movie) => (
              <tr key={movie.id} className='border-t border-zinc-800'>
                <td className='px-4 py-3'>{movie.title}</td>
                <td className='px-4 py-3'>{movie.year}</td>
                <td className='px-4 py-3'>{movie.durationMin} min</td>
                <td className='px-4 py-3'>{movie.genres.map((g) => g.genre.name).join(', ')}</td>
                <td className='px-4 py-3'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Link href={`/admin/movies/${movie.id}/edit`} className='text-brand-500 hover:text-brand-400'>
                      Editar
                    </Link>
                    <AdminDeleteMovieActions movieId={movie.id} title={movie.title} />
                  </div>
                </td>
              </tr>
            ))}
            {!publishedMovies.length && (
              <tr className='border-t border-zinc-800'>
                <td className='px-4 py-4 text-zinc-400' colSpan={5}>
                  Aun no hay peliculas publicadas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

