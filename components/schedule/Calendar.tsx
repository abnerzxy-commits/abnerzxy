'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  addDays,
  minutesToLabel,
  startOfWeek,
  toISODate,
  WEEKDAY_LABELS,
} from '@/lib/schedule/dates'
import type { SessionUser, Shift } from '@/lib/schedule/types'

const HOUR_HEIGHT = 48
const PX_PER_MIN = HOUR_HEIGHT / 60
const SNAP = 30
const HOURS = Array.from({ length: 24 }, (_, i) => i)

function hueFor(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360
  return h
}

interface Positioned {
  shift: Shift
  col: number
  cols: number
}

/** Lay overlapping shifts into side-by-side sub-columns within a day. */
function layoutDay(shifts: Shift[]): Positioned[] {
  const sorted = [...shifts].sort((a, b) => a.start - b.start || a.end - b.end)
  const result: Positioned[] = []
  let cluster: Shift[] = []
  let clusterEnd = -1

  const flush = () => {
    const colEnds: number[] = []
    const placed: { shift: Shift; col: number }[] = []
    for (const shift of cluster) {
      let c = 0
      while (c < colEnds.length && colEnds[c] > shift.start) c++
      colEnds[c] = shift.end
      placed.push({ shift, col: c })
    }
    for (const p of placed) result.push({ ...p, cols: colEnds.length })
    cluster = []
    clusterEnd = -1
  }

  for (const shift of sorted) {
    if (cluster.length && shift.start >= clusterEnd) flush()
    cluster.push(shift)
    clusterEnd = Math.max(clusterEnd, shift.end)
  }
  flush()
  return result
}

type Draft =
  | { mode: 'create'; date: string; start: number; end: number }
  | { mode: 'view'; shift: Shift }

export default function Calendar({ user }: { user: SessionUser | null }) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mineOnly, setMineOnly] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const weekStartISO = toISODate(weekStart)
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  )
  const todayISO = toISODate(new Date())

  const loadWeek = useCallback(async (iso: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/schedule/shifts?week=${iso}`)
      if (!res.ok) throw new Error()
      const data = (await res.json()) as { shifts: Shift[] }
      setShifts(data.shifts)
    } catch {
      setError('載入失敗，請重新整理')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadWeek(weekStartISO)
  }, [weekStartISO, loadWeek])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 8 * HOUR_HEIGHT
  }, [])

  const visible = mineOnly && user ? shifts.filter((s) => s.userId === user.id) : shifts

  const handleColumnClick = (dateISO: string, e: React.MouseEvent<HTMLDivElement>) => {
    if (!user) {
      setError('請先登入才能排班')
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - rect.top
    let start = Math.floor(y / PX_PER_MIN / SNAP) * SNAP
    start = Math.max(0, Math.min(start, 1440 - SNAP))
    const end = Math.min(start + 60, 1440)
    setDraft({ mode: 'create', date: dateISO, start, end })
  }

  const createShift = async (date: string, start: number, end: number, note: string) => {
    const res = await fetch('/api/schedule/shifts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, start, end, note }),
    })
    if (res.status === 201) {
      const { shift } = (await res.json()) as { shift: Shift }
      setShifts((prev) => [...prev, shift])
      setDraft(null)
    } else if (res.status === 401) {
      setError('登入已過期，請重新登入')
      setDraft(null)
    } else {
      setError('儲存失敗，請重試')
    }
  }

  const deleteShift = async (shift: Shift) => {
    const res = await fetch(
      `/api/schedule/shifts/${shift.id}?week=${weekStartISO}`,
      { method: 'DELETE' },
    )
    if (res.ok) {
      setShifts((prev) => prev.filter((s) => s.id !== shift.id))
      setDraft(null)
    } else {
      setError('刪除失敗，請重試')
    }
  }

  const monthLabel = `${weekStart.getFullYear()}年 ${weekStart.getMonth() + 1}月`

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 px-4 py-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setWeekStart((w) => addDays(w, -7))}
            aria-label="上一週"
            className="rounded-md px-2 py-1 text-gray-600 hover:bg-gray-100"
          >
            ‹
          </button>
          <button
            onClick={() => setWeekStart(startOfWeek(new Date()))}
            className="rounded-md border border-gray-300 px-3 py-1 text-sm font-medium hover:bg-gray-50"
          >
            今天
          </button>
          <button
            onClick={() => setWeekStart((w) => addDays(w, 7))}
            aria-label="下一週"
            className="rounded-md px-2 py-1 text-gray-600 hover:bg-gray-100"
          >
            ›
          </button>
        </div>
        <span className="text-sm font-semibold">{monthLabel}</span>
        <div className="ml-auto flex items-center gap-3">
          {loading && <span className="text-xs text-gray-400">載入中…</span>}
          {user && (
            <label className="flex cursor-pointer items-center gap-1.5 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={mineOnly}
                onChange={(e) => setMineOnly(e.target.checked)}
                className="accent-emerald-600"
              />
              只看我的
            </label>
          )}
        </div>
      </div>

      {error && (
        <p className="bg-amber-50 px-4 py-1.5 text-center text-sm text-amber-800">{error}</p>
      )}

      {/* Scrollable grid */}
      <div ref={scrollRef} className="relative flex-1 overflow-auto">
        <div className="min-w-[760px]">
          {/* Day header row */}
          <div className="sticky top-0 z-20 flex border-b border-gray-200 bg-white">
            <div className="w-14 shrink-0" />
            {days.map((d, i) => {
              const iso = toISODate(d)
              const isToday = iso === todayISO
              return (
                <div
                  key={iso}
                  className="flex-1 border-l border-gray-100 py-2 text-center"
                >
                  <div className="text-xs text-gray-500">週{WEEKDAY_LABELS[i]}</div>
                  <div
                    className={`mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      isToday ? 'bg-emerald-600 text-white' : 'text-gray-800'
                    }`}
                  >
                    {d.getDate()}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Body */}
          <div className="flex">
            {/* Time gutter */}
            <div className="w-14 shrink-0">
              {HOURS.map((h) => (
                <div
                  key={h}
                  style={{ height: HOUR_HEIGHT }}
                  className="relative border-t border-transparent"
                >
                  <span className="absolute -top-2 right-1.5 text-[11px] text-gray-400">
                    {h > 0 ? minutesToLabel(h * 60) : ''}
                  </span>
                </div>
              ))}
            </div>

            {/* Day columns */}
            {days.map((d) => {
              const iso = toISODate(d)
              const dayShifts = visible.filter((s) => s.date === iso)
              const positioned = layoutDay(dayShifts)
              return (
                <div
                  key={iso}
                  onClick={(e) => handleColumnClick(iso, e)}
                  className="relative flex-1 cursor-pointer border-l border-gray-100"
                  style={{ height: 24 * HOUR_HEIGHT }}
                >
                  {/* Hour grid lines */}
                  {HOURS.map((h) => (
                    <div
                      key={h}
                      style={{ top: h * HOUR_HEIGHT }}
                      className="pointer-events-none absolute inset-x-0 border-t border-gray-100"
                    />
                  ))}

                  {positioned.map(({ shift, col, cols }) => {
                    const mine = user?.id === shift.userId
                    const hue = hueFor(shift.userId)
                    const top = shift.start * PX_PER_MIN
                    const height = Math.max((shift.end - shift.start) * PX_PER_MIN - 2, 16)
                    const widthPct = 100 / cols
                    return (
                      <button
                        key={shift.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          setDraft({ mode: 'view', shift })
                        }}
                        style={{
                          top,
                          height,
                          left: `calc(${col * widthPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          backgroundColor: `hsl(${hue} 85% 94%)`,
                          borderColor: `hsl(${hue} 70% 45%)`,
                        }}
                        className={`absolute overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-left text-[11px] leading-tight shadow-sm transition-shadow hover:shadow-md ${
                          mine ? 'ring-1 ring-emerald-500/40' : ''
                        }`}
                      >
                        <span
                          className="block font-semibold"
                          style={{ color: `hsl(${hue} 70% 30%)` }}
                        >
                          {shift.userName}
                        </span>
                        <span className="block text-gray-500">
                          {minutesToLabel(shift.start)}–{minutesToLabel(shift.end)}
                        </span>
                        {shift.note && (
                          <span className="block truncate text-gray-600">{shift.note}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {draft && (
        <ShiftDialog
          draft={draft}
          user={user}
          onClose={() => setDraft(null)}
          onCreate={createShift}
          onDelete={deleteShift}
        />
      )}
    </div>
  )
}

const TIME_OPTIONS = Array.from({ length: (1440 / SNAP) + 1 }, (_, i) => i * SNAP)

function ShiftDialog({
  draft,
  user,
  onClose,
  onCreate,
  onDelete,
}: {
  draft: Draft
  user: SessionUser | null
  onClose: () => void
  onCreate: (date: string, start: number, end: number, note: string) => void
  onDelete: (shift: Shift) => void
}) {
  const isCreate = draft.mode === 'create'
  const [start, setStart] = useState(isCreate ? draft.start : draft.shift.start)
  const [end, setEnd] = useState(isCreate ? draft.end : draft.shift.end)
  const [note, setNote] = useState(isCreate ? '' : draft.shift.note ?? '')
  const [saving, setSaving] = useState(false)

  const date = isCreate ? draft.date : draft.shift.date
  const canEdit = !isCreate && user?.id === draft.shift.userId
  const valid = start < end

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-bold">
          {isCreate ? '新增時段' : draft.shift.userName + ' 的時段'}
        </h2>
        <p className="mt-0.5 text-sm text-gray-500">{date}</p>

        {isCreate ? (
          <>
            <div className="mt-4 flex items-center gap-2">
              <select
                value={start}
                onChange={(e) => setStart(Number(e.target.value))}
                className="flex-1 rounded-lg border border-gray-300 px-2 py-2 text-sm"
              >
                {TIME_OPTIONS.slice(0, -1).map((m) => (
                  <option key={m} value={m}>
                    {minutesToLabel(m)}
                  </option>
                ))}
              </select>
              <span className="text-gray-400">至</span>
              <select
                value={end}
                onChange={(e) => setEnd(Number(e.target.value))}
                className="flex-1 rounded-lg border border-gray-300 px-2 py-2 text-sm"
              >
                {TIME_OPTIONS.slice(1).map((m) => (
                  <option key={m} value={m}>
                    {minutesToLabel(m)}
                  </option>
                ))}
              </select>
            </div>
            {!valid && (
              <p className="mt-1 text-xs text-red-600">結束時間必須晚於開始時間</p>
            )}
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              placeholder="備註（選填）"
              className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <div className="mt-5 flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                disabled={!valid || saving}
                onClick={async () => {
                  setSaving(true)
                  await onCreate(date, start, end, note)
                  setSaving(false)
                }}
                className="flex-1 rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                儲存
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-4 text-sm text-gray-700">
              {minutesToLabel(draft.shift.start)} – {minutesToLabel(draft.shift.end)}
            </p>
            {draft.shift.note && (
              <p className="mt-1 text-sm text-gray-600">{draft.shift.note}</p>
            )}
            <div className="mt-5 flex gap-2">
              <button
                onClick={onClose}
                className="flex-1 rounded-lg border border-gray-300 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                關閉
              </button>
              {canEdit && (
                <button
                  disabled={saving}
                  onClick={async () => {
                    setSaving(true)
                    await onDelete(draft.shift)
                    setSaving(false)
                  }}
                  className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  刪除
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
