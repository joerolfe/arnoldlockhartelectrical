import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { createBooking, setBookingStatus } from '@/lib/actions'
import { dayKey, fmtDateTime } from '@/lib/dates'
import { btn, btnGhost, Card, Field, input, JobBadge, PageHeader } from '@/components/admin/ui'

type Item = { key: string; at: string; title: string; sub: string; href?: string; bookingId?: string; status?: string; jobStatus?: string }

export default async function CalendarPage() {
  const { supabase } = await requireAdmin()
  const now = new Date()
  const to = new Date(now.getTime() + 30 * 86400_000).toISOString()
  const from = new Date(now.getTime() - 2 * 86400_000).toISOString()
  const [{ data: bookings }, { data: jobs }, { data: openJobs }, { data: stale }] = await Promise.all([
    supabase.from('bookings').select('*, leads(id,name,phone,postcode,service), jobs(id,ref,title)').eq('status', 'confirmed').gte('starts_at', now.toISOString()).lte('starts_at', to).order('starts_at'),
    supabase.from('jobs').select('id,ref,title,postcode,status,scheduled_start').not('scheduled_start', 'is', null).gte('scheduled_start', from).lte('scheduled_start', to).not('status', 'in', '("cancelled","paid","invoiced")'),
    supabase.from('jobs').select('id,ref,title').not('status', 'in', '("cancelled","paid")').order('created_at', { ascending: false }).limit(100),
    supabase.from('bookings').select('*, leads(id,name)').eq('status', 'confirmed').lt('starts_at', now.toISOString()).order('starts_at', { ascending: false }).limit(10),
  ])

  const items: Item[] = [
    ...(bookings ?? []).map((b: any) => ({
      key: 'b' + b.id, at: b.starts_at, bookingId: b.id,
      title: `${b.kind.replace('_', ' ')} – ${b.leads?.name ?? b.jobs?.title ?? ''}`,
      sub: [b.leads?.postcode, b.leads?.service, b.leads?.phone, b.notes].filter(Boolean).join(' · '),
      href: b.leads?.id ? `/admin/leads/${b.leads.id}` : b.jobs?.id ? `/admin/jobs/${b.jobs.id}` : undefined,
    })),
    ...(jobs ?? []).map((j: any) => ({ key: 'j' + j.id, at: j.scheduled_start, title: `${j.ref} · ${j.title}`, sub: j.postcode ?? '', href: `/admin/jobs/${j.id}`, jobStatus: j.status })),
  ].sort((a, b) => a.at.localeCompare(b.at))

  const groups = new Map<string, Item[]>()
  items.forEach(i => { const k = dayKey(i.at); groups.set(k, [...(groups.get(k) ?? []), i]) })

  return (
    <>
      <PageHeader title="Calendar" sub="Next 30 days: site visits and scheduled jobs" />
      {(stale ?? []).length > 0 && (
        <Card title="Past visits needing an outcome" className="mb-6 border-orange-500/30">
          <ul className="space-y-2 text-sm">
            {(stale ?? []).map((b: any) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-gray-300">{fmtDateTime(b.starts_at)} · {b.leads?.name ?? 'Booking'}</span>
                <span className="flex gap-3 text-xs">
                  <form action={setBookingStatus.bind(null, b.id, 'completed')}><button className="text-green-400">Done</button></form>
                  <form action={setBookingStatus.bind(null, b.id, 'no_show')}><button className="text-orange-300">No show</button></form>
                  <form action={setBookingStatus.bind(null, b.id, 'cancelled')}><button className="text-gray-400">Cancel</button></form>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {groups.size === 0 && <p className="text-sm text-gray-500">Nothing scheduled.</p>}
          {[...groups.entries()].map(([day, list]) => (
            <div key={day}>
              <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-red-400">{day}</h2>
              <ul className="space-y-2">
                {list.map(i => (
                  <li key={i.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-sm">
                    <div>
                      <p className="font-semibold text-white">{i.href ? <Link href={i.href} className="hover:text-red-400">{i.title}</Link> : i.title}</p>
                      <p className="text-xs text-gray-500">{i.sub}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-gray-300">{fmtDateTime(i.at).split(', ').pop()}</span>
                      {i.jobStatus && <JobBadge status={i.jobStatus} />}
                      {i.bookingId && <form action={setBookingStatus.bind(null, i.bookingId, 'cancelled')}><button className="text-xs text-gray-500 hover:text-red-400">Cancel</button></form>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Card title="Add booking">
          <form action={createBooking} className="space-y-3">
            <Field label="Type"><select name="kind" className={input}><option value="site_visit">Site visit</option><option value="job">Job</option><option value="call">Call</option></select></Field>
            <Field label="When (UK time)"><input name="starts_at" type="datetime-local" required className={input} /></Field>
            <Field label="Length (minutes)"><input name="minutes" type="number" defaultValue={60} className={input} /></Field>
            <Field label="Linked job"><select name="job_id" className={input}><option value="">—</option>{(openJobs ?? []).map(j => <option key={j.id} value={j.id}>{j.ref} · {j.title}</option>)}</select></Field>
            <Field label="Notes"><input name="notes" className={input} /></Field>
            <button className={btn}>Add</button>
          </form>
          <p className="mt-4 text-xs text-gray-500">Anything booked here as a site visit also blocks that slot from the AI chat.</p>
        </Card>
      </div>
    </>
  )
}
