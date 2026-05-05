import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { CreateProfileForm } from '@/components/CreateProfileForm';

export default async function NewProfilePage() {
  const session = await requireAuth();
  const profileCount = await prisma.profile.count({
    where: { userId: session.id }
  });

  if (profileCount >= 4) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-zinc-950 p-6'>
        <div className='rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 text-center'>
          <p className='text-zinc-200'>Ya alcanzaste el maximo de 4 perfiles.</p>
          <Link href='/profiles' className='mt-4 inline-block rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white'>
            Volver a perfiles
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className='relative min-h-screen overflow-hidden bg-zinc-950 px-4 py-12'>
      <div className='pointer-events-none absolute inset-0'>
        <div className='absolute top-10 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-red-900/15 blur-3xl' />
      </div>
      <div className='mx-auto max-w-xl text-center'>
        <h1 className='text-4xl font-semibold tracking-tight text-white'>Crear perfil</h1>
        <p className='mt-2 text-sm text-zinc-400'>Puedes crear hasta 4 perfiles por cuenta.</p>
      </div>
      <CreateProfileForm />
    </main>
  );
}
