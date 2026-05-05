import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { id } = await params;
  const profile = await prisma.profile.findFirst({
    where: { id, userId: session.id }
  });

  if (!profile) {
    return NextResponse.redirect(new URL('/profiles', request.url));
  }

  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.set({
    name: 'nexttv_profile',
    value: profile.id,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
  return response;
}
