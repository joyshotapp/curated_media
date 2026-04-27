import { NextResponse } from 'next/server'

const SESSION_COOKIE = 'cm_admin_session'

export function middleware(request) {
  const { pathname } = request.nextUrl

  // 只保護 /admin/* 但不擋 /admin/login 本身
  if (!pathname.startsWith('/admin') || pathname.startsWith('/admin/login')) {
    return NextResponse.next()
  }

  const sessionSecret = process.env.ADMIN_SESSION_SECRET
  if (!sessionSecret) {
    // 沒設環境變數時（開發模式）直接放行，避免把自己鎖住
    return NextResponse.next()
  }

  const session = request.cookies.get(SESSION_COOKIE)
  if (!session || session.value !== sessionSecret) {
    const loginUrl = new URL('/admin/login', request.url)
    loginUrl.searchParams.set('from', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
