import { BOOKING } from './config'

const TZ = BOOKING.timezone

export function tzOffsetMs(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date)
  const g = (t: string) => Number(parts.find(p => p.type === t)!.value)
  return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second')) - date.getTime()
}

export function londonToUtc(y: number, m: number, d: number, h: number, min = 0) {
  const guess = Date.UTC(y, m, d, h, min)
  return new Date(guess - tzOffsetMs(new Date(guess)))
}

/** "2026-12-03T11:00" (as typed in a datetime-local box, UK time) -> ISO UTC, or null */
export function fromInputValue(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? '').trim()
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!m) return null
  return londonToUtc(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).toISOString()
}

/** ISO UTC -> "2026-12-03T11:00" in UK time for datetime-local inputs */
export function toInputValue(iso: string | null | undefined) {
  if (!iso) return ''
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(iso))
  const g = (t: string) => p.find(x => x.type === t)!.value
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`
}

export const fmtDateTime = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso)) : '—'

export const fmtDate = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso)) : '—'

export const dayKey = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))

export const money = (n: number | string | null | undefined) =>
  n === null || n === undefined || n === '' ? '—' : new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(n))

export const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim()
  return s === '' ? null : Number(s)
}
export const str = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim()
  return s === '' ? null : s
}

/** Today's calendar date in the UK as y / m (0-11) / d */
export function londonYmd(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const g = (t: string) => Number(p.find(x => x.type === t)!.value)
  return { y: g('year'), m: g('month') - 1, d: g('day') }
}
