import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';

type NavbarProps = {
  role: 'ADMIN' | 'USER';
  userName: string;
  profileName: string;
  profileAvatar: string;
  defaultQuery?: string;
};

export function Navbar({ role, userName, profileName, profileAvatar, defaultQuery }: NavbarProps) {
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

          <details className='group relative'>
            <summary className='flex list-none cursor-pointer items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900/90 px-2 py-1.5'>
              <img src={profileAvatar} alt={profileName} className='h-7 w-7 rounded-full object-cover' />
              <div className='hidden text-left md:block'>
                <p className='text-xs text-zinc-200'>{profileName}</p>
                <p className='text-[10px] text-zinc-400'>{userName}</p>
              </div>
            </summary>
            <div className='absolute right-0 mt-2 w-44 rounded-md border border-zinc-700 bg-zinc-900 p-2 shadow-2xl'>
              <Link href='/profiles' className='block rounded px-2 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800'>
                Cambiar perfil
              </Link>
              <form action={logoutAction}>
                <button className='mt-1 block w-full rounded px-2 py-1.5 text-left text-xs text-zinc-200 hover:bg-zinc-800'>
                  Logout
                </button>
              </form>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
