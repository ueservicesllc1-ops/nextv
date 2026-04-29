import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export type SessionUser = {
  id: string;
  email: string;
  role: 'ADMIN' | 'USER';
  name: string;
};

const SESSION_COOKIE = 'nexttv_session';
const PROFILE_COOKIE = 'nexttv_profile';

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing JWT_SECRET');
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser) {
  return new SignJWT(user)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecret());
}

export async function getSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as SessionUser;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) redirect('/login');
  return session;
}

export async function requireAdmin() {
  const session = await requireAuth();
  if (session.role !== 'ADMIN') redirect('/');
  return session;
}

export async function setSessionCookie(token: string) {
  (await cookies()).set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
  (await cookies()).delete(PROFILE_COOKIE);
}

export async function getActiveProfileId() {
  return (await cookies()).get(PROFILE_COOKIE)?.value ?? null;
}

export async function setActiveProfileCookie(profileId: string) {
  (await cookies()).set({
    name: PROFILE_COOKIE,
    value: profileId,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearActiveProfileCookie() {
  (await cookies()).delete(PROFILE_COOKIE);
}

export async function requireActiveProfile() {
  const session = await requireAuth();
  const profileId = await getActiveProfileId();
  if (!profileId) redirect('/profiles');

  const profile = await prisma.profile.findFirst({
    where: { id: profileId, userId: session.id }
  });

  if (!profile) {
    await clearActiveProfileCookie();
    redirect('/profiles');
  }

  return profile;
}

