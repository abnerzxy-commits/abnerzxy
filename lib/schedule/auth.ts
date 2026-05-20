import { cookies } from 'next/headers'
import crypto from 'node:crypto'
import type { SessionUser } from './types'

export const SESSION_COOKIE = 'sched_session'
const MAX_AGE = 60 * 60 * 24 * 30 // 30 days

function secret(): string {
  return process.env.SESSION_SECRET || 'dev-insecure-secret-change-me'
}

function sign(data: string): string {
  return crypto.createHmac('sha256', secret()).update(data).digest('base64url')
}

function encode(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function decode(token: string): SessionUser | null {
  const [payload, sig] = token.split('.')
  if (!payload || !sig) return null
  const expected = sign(payload)
  // timingSafeEqual throws on length mismatch; guard first.
  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString())
  } catch {
    return null
  }
}

/** Reads and verifies the current session, or null. */
export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  return decode(token)
}

/** Sets the signed session cookie. Must be called in a Route Handler / Server Action. */
export async function setSession(user: SessionUser): Promise<void> {
  ;(await cookies()).set(SESSION_COOKIE, encode(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function clearSession(): Promise<void> {
  ;(await cookies()).delete(SESSION_COOKIE)
}

export function isLineConfigured(): boolean {
  return Boolean(process.env.LINE_CHANNEL_ID && process.env.LINE_CHANNEL_SECRET)
}
