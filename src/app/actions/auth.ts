'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { clearActiveProfileCookie, clearSessionCookie, createSessionToken, setSessionCookie } from '@/lib/auth';

export async function loginAction(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    redirect('/login?error=1');
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    redirect('/login?error=1');
  }

  const token = await createSessionToken({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name
  });

  await setSessionCookie(token);
  await clearActiveProfileCookie();
  redirect('/');
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect('/login');
}

