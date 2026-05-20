import { NextRequest, NextResponse } from 'next/server'
import { setSession } from '@/lib/schedule/auth'

const STATE_COOKIE = 'line_oauth_state'

function callbackUrl(req: NextRequest): string {
  return process.env.LINE_LOGIN_CALLBACK_URL || `${req.nextUrl.origin}/api/auth/line/callback`
}

function fail(req: NextRequest, reason: string) {
  return NextResponse.redirect(new URL(`/schedule?error=${reason}`, req.nextUrl.origin))
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const savedState = req.cookies.get(STATE_COOKIE)?.value

  if (!code || !state || !savedState || state !== savedState) {
    return fail(req, 'state_mismatch')
  }

  const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl(req),
      client_id: process.env.LINE_CHANNEL_ID!,
      client_secret: process.env.LINE_CHANNEL_SECRET!,
    }),
  })
  if (!tokenRes.ok) return fail(req, 'token_exchange')
  const token = (await tokenRes.json()) as { access_token?: string }
  if (!token.access_token) return fail(req, 'token_exchange')

  const profileRes = await fetch('https://api.line.me/v2/profile', {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  if (!profileRes.ok) return fail(req, 'profile')
  const profile = (await profileRes.json()) as {
    userId: string
    displayName: string
    pictureUrl?: string
  }

  await setSession({
    id: profile.userId,
    name: profile.displayName,
    avatar: profile.pictureUrl,
    provider: 'line',
  })

  const res = NextResponse.redirect(new URL('/schedule', req.nextUrl.origin))
  res.cookies.delete(STATE_COOKIE)
  return res
}
