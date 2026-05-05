import { requireAdmin } from '@/lib/auth';
import Link from 'next/link';
import { AdminMovieUploadForm } from '@/components/AdminMovieUploadForm';

type Props = { searchParams: Promise<{ error?: string }> };

export default async function NewMoviePage({ searchParams }: Props) {
  await requireAdmin();
  const { error } = await searchParams;

  return (
    <main className='mx-auto w-full max-w-3xl px-6 py-8'>
      <Link href='/admin' className='text-sm text-zinc-400 hover:text-zinc-200'>
        Volver
      </Link>

      <h1 className='mt-4 text-3xl font-bold'>Nueva pelicula</h1>
      <p className='mt-2 text-sm text-zinc-400'>Sube poster y uno o varios videos a R2, sin claves manuales.</p>

      {error === 'video' && (
        <p className='mt-4 rounded-md border border-amber-700 bg-amber-950/30 p-3 text-sm text-amber-200'>
          Debes subir al menos un archivo de video (unico, 360p, 720p o 1080p).
        </p>
      )}

      <AdminMovieUploadForm />
    </main>
  );
}
