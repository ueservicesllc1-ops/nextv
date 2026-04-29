import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';

type NavbarProps = {
  role: 'ADMIN' | 'USER';
  userName: string;
  defaultQuery?: string;
};

export function Navbar({ role, userName, defaultQuery }: NavbarProps) {
  return (
    <header className='sticky top-0 z-50 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-xl'>
      <div className='mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3 md:px-8'>
        <div className='flex items-center gap-6'>
          <Link href='/' className='text-2xl font-black tracking-tight text-red-600'>
            NextTv
          </Link>
          <nav className='hidden items-center gap-4 text-sm text-zinc-300 md:flex'>
            <Link href='/' className='hover:text-white'>
              Inicio
            </Link>
            <Link href='/?genre=peliculas' className='hover:text-white'>
              Peliculas
            </Link>
            <Link href='/?genre=series' className='hover:text-white'>
              Series
            </Link>
            <Link href='/?genre=familia' className='hover:text-white'>
              Mi Lista
            </Link>
            {role === 'ADMIN' && (
              <Link href='/admin' className='rounded-md border border-zinc-700 px-2 py-1 text-xs hover:border-zinc-500'>
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className='flex items-center gap-3'>
          <form className='hidden lg:block'>
            <input
              name='q'
              defaultValue={defaultQuery ?? ''}
              placeholder='Buscar titulos...'
              className='w-64 rounded-full border-zinc-700 bg-zinc-900/90 px-4 py-2 text-sm'
            />
          </form>

          <div className='flex h-9 w-9 items-center justify-center rounded-full bg-zinc-700 text-sm font-semibold text-white'>
            {userName.slice(0, 1).toUpperCase()}
          </div>
          <form action={logoutAction}>
            <button className='rounded-md bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700'>
              Logout
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
