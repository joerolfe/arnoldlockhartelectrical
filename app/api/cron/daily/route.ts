import { supabaseAdmin } from '@/lib/supabase/admin'
import { COMPANY } from '@/lib/config'
import { formatSlot } from '@/lib/booking'
import { londonToUtc, londonYmd } from '@/lib/dates'
import { notifyOwner, sendVisitReminder } from '@/lib/notify'

// Runs once a day (see vercel.json): reminds customers about tomorrow's visits
// and sends Arnold a morning digest. Vercel sends "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const db = supabaseAdmin()
  const { y, m, d } = londonYmd()
  const dayStart = londonToUtc(y, m, d, 0), tomStart = londonToUtc(y, m, d + 1, 0), dayAfter = londonToUtc(y, m, d + 2, 0)

  // 1) Customer reminders for tomorrow's site visits
  const { data: tomorrow } = await db.from('bookings')
    .select('id, starts_at, leads(name,email,phone)')
    .eq('status', 'confirmed').eq('kind', 'site_visit').eq('reminder_sent', false)
    .gte('starts_at', tomStart.toISOString()).lt('starts_at', dayAfter.toISOString())
  let reminded = 0
  for (const b of (tomorrow ?? []) as any[]) {
    if (!b.leads) continue
    await sendVisitReminder(b.leads, formatSlot(b.starts_at))
    await db.from('bookings').update({ reminder_sent: true }).eq('id', b.id)
    reminded++
  }

  // 2) Morning digest for the owner
  const chaseBefore = new Date(Date.now() - COMPANY.chaseQuoteAfterDays * 86400_000).toISOString()
  const overdueBefore = new Date(Date.now() - COMPANY.overdueAfterDays * 86400_000).toISOString().slice(0, 10)
  const [visitsToday, visitsTomorrow, newLeads, chase, overdue, toInvoice] = await Promise.all([
    db.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'confirmed').gte('starts_at', dayStart.toISOString()).lt('starts_at', tomStart.toISOString()),
    db.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'confirmed').gte('starts_at', tomStart.toISOString()).lt('starts_at', dayAfter.toISOString()),
    db.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    db.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'quoted').lt('quoted_at', chaseBefore),
    db.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'invoiced').lt('invoice_date', overdueBefore),
    db.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
  ])
  const lines = [
    `Visits today: ${visitsToday.count ?? 0}, tomorrow: ${visitsTomorrow.count ?? 0}`,
    `New leads waiting: ${newLeads.count ?? 0}`,
    `Quotes to chase (${COMPANY.chaseQuoteAfterDays}+ days): ${chase.count ?? 0}`,
    `Completed, not yet invoiced: ${toInvoice.count ?? 0}`,
    `Invoices over ${COMPANY.overdueAfterDays} days: ${overdue.count ?? 0}`,
  ]
  const busy = [visitsToday, visitsTomorrow, newLeads, chase, overdue, toInvoice].some(r => (r.count ?? 0) > 0)
  if (busy) await notifyOwner('Morning summary', lines.join('\n'))

  return Response.json({ reminded, digestSent: busy })
}
