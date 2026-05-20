export interface SessionUser {
  /** Stable user id. For LINE this is the LINE userId; for mock it's `mock:<name>`. */
  id: string
  name: string
  avatar?: string
  provider: 'line' | 'mock'
}

export interface Shift {
  id: string
  userId: string
  userName: string
  userAvatar?: string
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  /** Minutes from midnight, e.g. 540 = 09:00. */
  start: number
  end: number
  note?: string
}

export interface NewShiftInput {
  date: string
  start: number
  end: number
  note?: string
}
