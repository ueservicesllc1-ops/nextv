import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAuth, setActiveProfileCookie } from '@/lib/auth';

export default async function SelectProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  const { id } = await params;

  const profile = await prisma.profile.findFirst({
    where: { id, userId: session.id }
  });

  if (!profile) notFound();

  await setActiveProfileCookie(profile.id);
  redirect('/');
}
