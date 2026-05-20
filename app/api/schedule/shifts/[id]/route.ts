import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/schedule/auth'
import { removeShift } from '@/lib/schedule/store'
import { weekStartISO } from '@/lib/schedule/dates'

function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  const host = req.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function DELETE(req: NextRequest, ctx: RouteContext<'/api/schedule/shifts/[id]'>) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  const user = await getSession()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id } = await ctx.params
  const week = req.nextUrl.searchParams.get('week')
  if (!week || !weekStartISO(week)) {
    return NextResponse.json({ error: 'invalid week' }, { status: 400 })
  }

  const removed = await removeShift(week, id, user.id)
  if (!removed) {
    return NextResponse.json({ error: 'not found' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
