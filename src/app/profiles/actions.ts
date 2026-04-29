'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { avatars } from '@/lib/avatars';
import { requireAuth, setActiveProfileCookie } from '@/lib/auth';

export async function createProfileAction(formData: FormData) {
  const session = await requireAuth();
  const name = String(formData.get('name') ?? '').trim();
  const avatar = String(formData.get('avatar') ?? '').trim();

  if (!name || !avatar || !avatars.includes(avatar)) {
    redirect('/profiles/new?error=1');
  }

  const profileCount = await prisma.profile.count({
    where: { userId: session.id }
  });

  if (profileCount >= 4) {
    redirect('/profiles?error=max');
  }

  const profile = await prisma.profile.create({
    data: {
      name,
      avatar,
      userId: session.id
    }
  });

  await setActiveProfileCookie(profile.id);
  redirect('/');
}
