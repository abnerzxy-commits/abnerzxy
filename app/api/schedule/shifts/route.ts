import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { getSession } from '@/lib/schedule/auth'
import { addShift, listShifts } from '@/lib/schedule/store'
import { weekStartISO } from '@/lib/schedule/dates'
import type { Shift } from '@/lib/schedule/types'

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

export async function GET(req: NextRequest) {
  const week = req.nextUrl.searchParams.get('week')
  if (!week || !weekStartISO(week)) {
    return NextResponse.json({ error: 'invalid week' }, { status: 400 })
  }
  const shifts = await listShifts(week)
  return NextResponse.json({ shifts })
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }
  const user = await getSession()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let body: { date?: unknown; start?: unknown; end?: unknown; note?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 })
  }

  const date = typeof body.date === 'string' ? body.date : ''
  const start = Number(body.start)
  const end = Number(body.end)
  const week = weekStartISO(date)

  if (!week) {
    return NextResponse.json({ error: 'invalid date' }, { status: 400 })
  }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 1440 || start >= end) {
    return NextResponse.json({ error: 'invalid time range' }, { status: 400 })
  }

  const note =
    typeof body.note === 'string' ? body.note.replace(/[<>]/g, '').trim().slice(0, 80) : undefined

  const shift: Shift = {
    id: crypto.randomUUID(),
    userId: user.id,
    userName: user.name,
    userAvatar: user.avatar,
    date,
    start,
    end,
    note: note || undefined,
  }
  await addShift(week, shift)
  return NextResponse.json({ shift }, { status: 201 })
}
