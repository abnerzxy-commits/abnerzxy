import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { isLineConfigured } from '@/lib/schedule/auth'

const STATE_COOKIE = 'line_oauth_state'

function callbackUrl(req: NextRequest): string {
  return process.env.LINE_LOGIN_CALLBACK_URL || `${req.nextUrl.origin}/api/auth/line/callback`
}

export async function GET(req: NextRequest) {
  if (!isLineConfigured()) {
    return NextResponse.redirect(new URL('/schedule?error=line_unconfigured', req.nextUrl.origin))
  }

  const state = crypto.randomBytes(16).toString('hex')
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.LINE_CHANNEL_ID!,
    redirect_uri: callbackUrl(req),
    state,
    scope: 'profile openid',
  })

  const res = NextResponse.redirect(
    `https://access.line.me/oauth2/v2.1/authorize?${params.toString()}`,
  )
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  })
  return res
}
