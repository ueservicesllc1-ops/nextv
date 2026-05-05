import Link from 'next/link';
import { ProfileCard } from '@/components/ProfileCard';

type ProfileSelectorProps = {
  profiles: { id: string; name: string; avatar: string }[];
  canAdd: boolean;
};

export function ProfileSelector({ profiles, canAdd }: ProfileSelectorProps) {
  return (
    <section className='mx-auto w-full max-w-6xl px-4 py-16 text-center md:py-24'>
      <h1 className='text-4xl font-semibold tracking-tight text-zinc-100 md:text-6xl'>Quien eres?</h1>
      <p className='mt-3 text-sm text-zinc-500 md:text-base'>Elige tu perfil</p>

      <div className='mt-12 grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-5 md:gap-10'>
        {profiles.map((profile) => (
          <ProfileCard key={profile.id} id={profile.id} name={profile.name} avatar={profile.avatar} />
        ))}

        {canAdd && (
          <Link href='/profiles/new' className='group flex flex-col items-center gap-3'>
            <div className='flex h-28 w-28 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 transition duration-300 group-hover:scale-105 group-hover:border-zinc-400 md:h-36 md:w-36'>
              <span className='text-5xl text-zinc-500 transition group-hover:text-zinc-200'>+</span>
            </div>
            <p className='text-sm text-zinc-400 transition group-hover:text-white md:text-base'>Agregar perfil</p>
          </Link>
        )}
      </div>

      <Link
        href='/profiles'
        className='mt-14 inline-block border border-zinc-600 px-8 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-300 transition hover:border-zinc-300 hover:text-white'
      >
        Administrar perfiles
      </Link>
    </section>
  );
}
