import { BOOKING } from './config'
import { supabaseAdmin } from './supabase/admin'
import { londonToUtc } from './dates'

const TZ = BOOKING.timezone

export function formatSlot(iso: string) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(iso))
}

export type Slot = { start: string; label: string }

export async function availableSlots(limit = 8): Promise<Slot[]> {
  const now = new Date()
  const earliest = now.getTime() + BOOKING.minLeadHours * 3600_000
  const latest = now.getTime() + BOOKING.daysAhead * 86400_000

  const { data: taken } = await supabaseAdmin()
    .from('bookings').select('starts_at')
    .eq('kind', 'site_visit').eq('status', 'confirmed')
    .gte('starts_at', new Date(now.getTime() - 86400_000).toISOString())
  const takenSet = new Set((taken ?? []).map(b => new Date(b.starts_at).getTime()))

  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(now)
  const g = (t: string) => Number(p.find(x => x.type === t)!.value)
  const [y, m, d] = [g('year'), g('month') - 1, g('day')]

  const out: Slot[] = []
  for (let i = 0; i <= BOOKING.daysAhead && out.length < limit; i++) {
    const dow = new Date(Date.UTC(y, m, d + i)).getUTCDay()
    if (!BOOKING.workDays.includes(dow)) continue
    for (const h of BOOKING.slotHours) {
      const start = londonToUtc(y, m, d + i, h)
      const t = start.getTime()
      if (t < earliest || t > latest || takenSet.has(t)) continue
      out.push({ start: start.toISOString(), label: formatSlot(start.toISOString()) })
      if (out.length >= limit) break
    }
  }
  return out
}

export async function isSlotOffered(startIso: string) {
  const t = new Date(startIso).getTime()
  if (Number.isNaN(t)) return false
  return (await availableSlots(200)).some(s => new Date(s.start).getTime() === t)
}
