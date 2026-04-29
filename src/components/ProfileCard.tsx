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
      <div className='h-28 w-28 overflow-hidden rounded-full border-2 border-zinc-700 bg-zinc-900 transition duration-300 group-hover:scale-105 group-hover:border-red-500 md:h-36 md:w-36'>
        <img src={avatar} alt={name} className='h-full w-full object-cover' />
      </div>
      <p className='text-sm text-zinc-300 group-hover:text-white md:text-base'>{name}</p>
    </Link>
  );
}
