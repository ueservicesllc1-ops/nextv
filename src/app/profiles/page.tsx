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
    <main className='min-h-screen bg-zinc-950'>
      <ProfileSelector profiles={profiles} canAdd={profiles.length < 4} />
    </main>
  );
}
