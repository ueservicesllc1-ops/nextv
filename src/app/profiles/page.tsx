import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { ProfileSelector } from '@/components/ProfileSelector';

export default async function ProfilesPage() {
  const session = await requireAuth();
  const profiles = await prisma.profile.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: 'asc' }
  });

  if (!profiles.length) {
    redirect('/profiles/new');
  }

  return (
    <main className='relative min-h-screen overflow-hidden bg-zinc-950'>
      <div className='pointer-events-none absolute inset-0'>
        <div className='absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-red-900/20 blur-3xl' />
        <div className='absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.06),_transparent_55%)]' />
      </div>
      <ProfileSelector profiles={profiles} canAdd={profiles.length < 4} />
    </main>
  );
}
