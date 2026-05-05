import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { importMovieFromInfoUrlAction } from '@/app/admin/actions/movies';
import { AdminManualImportSubmitButton } from '@/components/AdminManualImportSubmitButton';

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

const ERROR_TEXT: Record<string, string> = {
  missing: 'Pega una URL con la informacion de la pelicula.',
  'invalid-url': 'La URL no es valida (solo http o https).',
  'no-data': 'No se pudo leer titulo y poster desde esa pagina. Prueba la URL de la ficha de la pelicula (no la lista completa).',
  fetch: 'No se pudo descargar la pagina (timeout o bloqueo).',
  blocked: 'Ese sitio bloquea scrapers (Cloudflare). Usa otra fuente para metadatos o agrega la pelicula manual (titulo/sinopsis/foto) y luego sube video.'
};

export default async function AddManualMoviePage({ searchParams }: PageProps) {
  await requireAdmin();
  const params = await searchParams;
  const errKey = params.error ?? '';
  const errMsg = errKey ? ERROR_TEXT[errKey] ?? 'Error desconocido.' : '';

  return (
    <main className='mx-auto w-full max-w-2xl px-6 py-8'>
      <Link href='/admin' className='text-sm text-zinc-400 hover:text-zinc-200'>
        Volver al admin
      </Link>

      <h1 className='mt-4 text-3xl font-bold'>Agregar pelicula manual</h1>
      <p className='mt-2 text-sm text-zinc-400'>
        Pega la URL de la ficha donde salga el titulo, poster y sinopsis (por ejemplo una pagina de pelicula con metadatos o JSON-LD). Se crea la entrada en
        &quot;por curar&quot; y luego subes el archivo de video.
      </p>

      {errMsg && (
        <div className='mt-4 rounded-lg border border-amber-700/50 bg-amber-950/30 p-3 text-sm text-amber-200'>{errMsg}</div>
      )}

      <form action={importMovieFromInfoUrlAction} className='mt-6 space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6'>
        <label className='block text-sm font-medium text-zinc-200' htmlFor='infoUrl'>
          URL de la ficha de la pelicula
        </label>
        <input
          id='infoUrl'
          name='infoUrl'
          type='url'
          required
          placeholder='https://...'
          className='w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm'
        />
        <p className='text-xs text-zinc-500'>
          Funciona con muchas fichas que usan Open Graph o datos estructurados (schema.org Movie). En sitios tipo listados torrent, usa el enlace directo a una
          pelicula, no la portada del sitio.
        </p>
        <AdminManualImportSubmitButton />
      </form>
    </main>
  );
}
