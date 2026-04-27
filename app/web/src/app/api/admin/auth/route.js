import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const SESSION_COOKIE = 'cm_admin_session'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 天

export async function POST(request) {
  try {
    const { password } = await request.json()

    const correctPassword = process.env.ADMIN_PASSWORD
    const sessionSecret   = process.env.ADMIN_SESSION_SECRET

    if (!correctPassword || !sessionSecret) {
      // 未設定環境變數 → 開發模式，直接通過
      const res = NextResponse.json({ ok: true, dev_mode: true })
      res.cookies.set(SESSION_COOKIE, 'dev', {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: COOKIE_MAX_AGE,
      })
      return res
    }

    if (password !== correctPassword) {
      return NextResponse.json({ ok: false, error: 'wrong_password' }, { status: 401 })
    }

    const res = NextResponse.json({ ok: true })
    res.cookies.set(SESSION_COOKIE, sessionSecret, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    })
    return res
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_request' }, { status: 400 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE, '', { maxAge: 0, path: '/' })
  return res
}
