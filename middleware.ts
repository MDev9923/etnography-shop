import { NextRequest, NextResponse } from 'next/server'

const comingSoon = process.env.COMING_SOON !== 'false'

export function middleware(request: NextRequest) {
  if (!comingSoon || request.nextUrl.pathname === '/') {
    return NextResponse.next()
  }

  return NextResponse.redirect(new URL('/', request.url))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
