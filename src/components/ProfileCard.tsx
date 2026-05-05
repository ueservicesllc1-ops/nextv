import Link from 'next/link';

type ProfileCardProps = {
  id: string;
  name: string;
  avatar: string;
  href?: string;
};

export function ProfileCard({ id, name, avatar, href = `/profiles/select/${id}` }: ProfileCardProps) {
  return (
    <Link href={href} className='group flex flex-col items-center gap-3'>
      <div className='profile-tile relative h-28 w-28 overflow-hidden rounded-md border border-zinc-700 bg-zinc-900 md:h-36 md:w-36'>
        <img src={avatar} alt={name} className='h-full w-full object-cover' />
        <div className='absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition group-hover:opacity-100' />
      </div>
      <p className='text-sm text-zinc-400 transition group-hover:text-white md:text-base'>{name}</p>
    </Link>
  );
}
