import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE_NAMES = [
  'better-auth.session_token',
  '__Secure-better-auth.session_token',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get('host') || '').split(':')[0].toLowerCase();

  if (host === 'status.zyvan.dev' && pathname === '/') {
    const statusUrl = request.nextUrl.clone();
    statusUrl.pathname = '/status';
    return NextResponse.rewrite(statusUrl);
  }

  if (host === 'app.zyvan.dev' && pathname === '/') {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashUrl);
  }

  if (pathname.startsWith('/dashboard')) {
    const hasSessionCookie = SESSION_COOKIE_NAMES.some((name) =>
      Boolean(request.cookies.get(name)?.value)
    );

    if (!hasSessionCookie) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/dashboard/:path*'],
};
