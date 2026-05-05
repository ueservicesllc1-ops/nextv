import { type NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC_PATHS = ['/login'];

/** Archivos en /public u otros estáticos: sin cookie (no usar pathname.includes('.') — rompe rutas raras). */
const STATIC_FILE = /\.(ico|png|jpe?g|gif|webp|svg|txt|xml|json|webmanifest|woff2?|ttf|eot|map)$/i;

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Missing JWT_SECRET');
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname === '/favicon.ico' ||
    STATIC_FILE.test(pathname) ||
    PUBLIC_PATHS.includes(pathname)
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('nexttv_session')?.value;
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    await jwtVerify(token, getSecret());
    const needsProfile = !pathname.startsWith('/profiles');
    const profileId = request.cookies.get('nexttv_profile')?.value;

    if (needsProfile && !profileId) {
      return NextResponse.redirect(new URL('/profiles', request.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
};

