import { loginAction } from '@/app/actions/auth';

export default function LoginPage() {
  return (
    <main className='flex min-h-screen items-center justify-center bg-gradient-to-b from-zinc-950 to-zinc-900 p-6'>
      <div className='w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 shadow-2xl backdrop-blur'>
        <h1 className='text-2xl font-semibold'>Bienvenido a NextTV</h1>
        <p className='mt-2 text-sm text-zinc-400'>Inicia sesion para ver el catalogo privado.</p>

        <form action={loginAction} className='mt-6 space-y-4'>
          <div>
            <label className='mb-1 block text-sm text-zinc-300'>Email</label>
            <input
              name='email'
              type='email'
              required
              placeholder='admin@nexttv.local'
              className='w-full'
              suppressHydrationWarning
            />
          </div>
          <div>
            <label className='mb-1 block text-sm text-zinc-300'>Contrasena</label>
            <input name='password' type='password' required className='w-full' suppressHydrationWarning />
          </div>
          <button
            type='submit'
            className='w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-medium hover:bg-brand-500'
            suppressHydrationWarning
          >
            Entrar
          </button>
        </form>
      </div>
    </main>
  );
}

