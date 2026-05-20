const pad2 = (n: number) => String(n).padStart(2, '0')

/** Local `YYYY-MM-DD` (not UTC, so it matches what the user sees). */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** Parse `YYYY-MM-DD` to a Date at local midnight. Returns null if malformed. */
export function parseISODate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

/** Monday-based start of the week containing `d`. */
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = (r.getDay() + 6) % 7 // Mon=0 ... Sun=6
  return addDays(r, -day)
}

export function weekStartISO(dateISO: string): string | null {
  const d = parseISODate(dateISO)
  return d ? toISODate(startOfWeek(d)) : null
}

export function minutesToLabel(min: number): string {
  return `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`
}

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']
