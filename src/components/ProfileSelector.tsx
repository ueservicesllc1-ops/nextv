import Link from 'next/link';
import { ProfileCard } from '@/components/ProfileCard';

type ProfileSelectorProps = {
  profiles: { id: string; name: string; avatar: string }[];
  canAdd: boolean;
};

export function ProfileSelector({ profiles, canAdd }: ProfileSelectorProps) {
  return (
    <section className='mx-auto w-full max-w-5xl px-4 py-10 text-center'>
      <h1 className='text-3xl font-bold text-white md:text-5xl'>Quien esta viendo?</h1>
      <p className='mt-3 text-sm text-zinc-400'>Selecciona un perfil para continuar</p>

      <div className='mt-10 grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-4'>
        {profiles.map((profile) => (
          <ProfileCard key={profile.id} id={profile.id} name={profile.name} avatar={profile.avatar} />
        ))}

        {canAdd && (
          <Link href='/profiles/new' className='group flex flex-col items-center gap-3'>
            <div className='flex h-28 w-28 items-center justify-center rounded-full border-2 border-dashed border-zinc-600 bg-zinc-900 transition group-hover:scale-105 group-hover:border-zinc-300 md:h-36 md:w-36'>
              <span className='text-4xl text-zinc-300'>+</span>
            </div>
            <p className='text-sm text-zinc-300 group-hover:text-white md:text-base'>Agregar perfil</p>
          </Link>
        )}
      </div>
    </section>
  );
}
