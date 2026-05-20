import { NextRequest, NextResponse } from 'next/server'
import { isLineConfigured, setSession } from '@/lib/schedule/auth'

/** Dev-only login: lets you pick a display name when LINE Login isn't configured. */
export async function POST(req: NextRequest) {
  if (isLineConfigured()) {
    return NextResponse.redirect(new URL('/schedule', req.nextUrl.origin))
  }

  const form = await req.formData()
  const name = String(form.get('name') ?? '').trim().slice(0, 40)
  if (!name) {
    return NextResponse.redirect(new URL('/schedule?error=name_required', req.nextUrl.origin))
  }

  await setSession({
    id: `mock:${name.toLowerCase()}`,
    name,
    provider: 'mock',
  })
  return NextResponse.redirect(new URL('/schedule', req.nextUrl.origin), { status: 303 })
}
