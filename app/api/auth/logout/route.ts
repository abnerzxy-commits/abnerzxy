import { NextRequest, NextResponse } from 'next/server'
import { clearSession } from '@/lib/schedule/auth'

export async function POST(req: NextRequest) {
  await clearSession()
  return NextResponse.redirect(new URL('/schedule', req.nextUrl.origin), { status: 303 })
}
