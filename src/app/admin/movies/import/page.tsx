import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { scrapeTmdbCatalogAction } from '@/app/admin/actions/movies';

export default async function ImportMoviesPage() {
  await requireAdmin();
  const hasTmdbKey = Boolean(process.env.TMDB_API_KEY);

  return (
    <main className='mx-auto w-full max-w-3xl px-6 py-8'>
      <div className='mb-6 flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>Raspar catalogo</h1>
          <p className='text-sm text-zinc-400'>Trae peliculas desde TMDB a la cola de curacion.</p>
        </div>
        <Link href='/admin' className='rounded-md border border-zinc-700 px-3 py-2 text-sm hover:border-zinc-500'>
          Volver
        </Link>
      </div>

      {!hasTmdbKey ? (
        <div className='rounded-lg border border-amber-700/50 bg-amber-950/30 p-4 text-sm text-amber-200'>
          Falta configurar <code>TMDB_API_KEY</code> para usar el importador.
        </div>
      ) : (
        <section className='rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
          <p className='text-sm text-zinc-300'>
            Este boton raspa peliculas populares desde la web (TMDB), guarda nombre, poster, ano, generos y sinopsis en la base
            de datos, y las deja en estado <strong>por curar</strong>.
          </p>
          <form action={scrapeTmdbCatalogAction} className='mt-4'>
            <button className='rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'>Raspar ahora</button>
          </form>
          <p className='mt-3 text-xs text-zinc-500'>
            Luego usa el boton <strong>Curar</strong> en el admin para subir el video desde disco a R2 y publicar.
          </p>
        </section>
      )}
    </main>
  );
}
