import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { JOB_STATUSES } from '@/lib/config'
import { fmtDate, fmtDateTime, money } from '@/lib/dates'
import { COMPANY } from '@/lib/config'
import { Card, JobBadge, LeadBadge, PageHeader, Stat, UrgencyBadge } from '@/components/admin/ui'

const value = (j: { final_amount: number | null; quote_amount: number | null }) => Number(j.final_amount ?? j.quote_amount ?? 0)

export default async function Dashboard() {
  const { supabase } = await requireAdmin()
  const nowIso = new Date().toISOString()
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)

  const [{ data: jobs }, { data: leads }, { data: bookings }] = await Promise.all([
    supabase.from('jobs').select('id,ref,title,status,priority,quote_amount,final_amount,deposit_paid,scheduled_start,cert_type,cert_issued,invoice_date,paid_date,quoted_at,customers(name)').neq('status', 'cancelled'),
    supabase.from('leads').select('id,name,service,urgency,status,source,created_at,postcode').order('created_at', { ascending: false }).limit(60),
    supabase.from('bookings').select('id,kind,starts_at,leads(id,name,phone,postcode,service),jobs(id,ref,title)').eq('status', 'confirmed').gte('starts_at', nowIso).order('starts_at').limit(8),
  ])
  const J = jobs ?? [], L = leads ?? []

  const newLeads = L.filter(l => l.status === 'new')
  const open = J.filter(j => !['paid', 'cancelled'].includes(j.status))
  const quotedValue = J.filter(j => j.status === 'quoted').reduce((s, j) => s + value(j), 0)
  const outstanding = J.filter(j => j.status === 'invoiced').reduce((s, j) => s + value(j) - Number(j.deposit_paid ?? 0), 0)
  const revenueMonth = J.filter(j => j.status === 'paid' && j.paid_date && new Date(j.paid_date) >= monthStart).reduce((s, j) => s + value(j), 0)
  const toInvoice = J.filter(j => j.status === 'completed')
  const certsDue = J.filter(j => ['completed', 'invoiced', 'paid'].includes(j.status) && j.cert_type !== 'none' && !j.cert_issued)
  // eslint-disable-next-line react-hooks/purity
  const overdue = J.filter(j => j.status === 'invoiced' && j.invoice_date && Date.now() - new Date(j.invoice_date).getTime() > 30 * 86400_000)
  // eslint-disable-next-line react-hooks/purity
  const chase = J.filter(j => j.status === 'quoted' && j.quoted_at && Date.now() - new Date(j.quoted_at).getTime() > COMPANY.chaseQuoteAfterDays * 86400_000)
    // eslint-disable-next-line react-hooks/purity
    .map(j => ({ j, days: Math.floor((Date.now() - new Date(j.quoted_at).getTime()) / 86400_000) }))

  const counts = JOB_STATUSES.filter(s => s.key !== 'cancelled').map(s => ({ ...s, n: J.filter(j => j.status === s.key).length }))
  const maxN = Math.max(1, ...counts.map(c => c.n))

  return (
    <>
      <PageHeader title="Dashboard" sub="Leads, jobs and cash at a glance" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="New leads" value={newLeads.length} sub="Awaiting first contact" href="/admin/leads?status=new" />
        <Stat label="Open jobs" value={open.length} sub={`${J.filter(j => j.status === 'in_progress').length} in progress`} href="/admin/jobs" />
        <Stat label="Quoted (pipeline)" value={money(quotedValue)} sub={`${J.filter(j => j.status === 'quoted').length} quotes out`} />
        <Stat label="Outstanding" value={money(outstanding)} sub={overdue.length ? `${overdue.length} over 30 days` : 'Invoiced, unpaid'} />
        <Stat label="Paid this month" value={money(revenueMonth)} />
        <Stat label="To invoice" value={toInvoice.length} sub="Completed, not invoiced" href="/admin/jobs?view=list&status=completed" />
        <Stat label="Certs to issue" value={certsDue.length} sub="EIC / EICR etc." />
        <Stat label="Quotes to chase" value={chase.length} sub={`Sent ${COMPANY.chaseQuoteAfterDays}+ days ago, no answer`} href="/admin/jobs?status=quoted" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Upcoming visits & jobs" className="xl:col-span-2" action={<Link href="/admin/calendar" className="text-xs font-medium text-red-400 hover:text-red-300">Calendar</Link>}>
          {(bookings ?? []).length === 0 ? <p className="text-sm text-gray-500">Nothing booked.</p> : (
            <ul className="divide-y divide-white/5">
              {(bookings ?? []).map((b: any) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-white">{b.leads?.name ?? b.jobs?.title ?? 'Booking'}</p>
                    <p className="text-xs text-gray-500">{b.kind.replace('_', ' ')}{b.leads?.postcode ? ` · ${b.leads.postcode}` : ''}{b.leads?.service ? ` · ${b.leads.service}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-300">{fmtDateTime(b.starts_at)}</p>
                    {b.leads?.id && <Link href={`/admin/leads/${b.leads.id}`} className="text-xs text-red-400">Open lead</Link>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Job pipeline">
          <ul className="space-y-2.5">
            {counts.map(c => (
              <li key={c.key} className="flex items-center gap-3 text-xs">
                <span className="w-24 text-gray-400">{c.label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/5"><span className="block h-full rounded-full bg-red-500/70" style={{ width: `${(c.n / maxN) * 100}%` }} /></span>
                <span className="w-5 text-right font-bold text-white">{c.n}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Latest leads" className="xl:col-span-2" action={<Link href="/admin/leads" className="text-xs font-medium text-red-400 hover:text-red-300">All leads</Link>}>
          <ul className="divide-y divide-white/5">
            {L.slice(0, 6).map(l => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-white/[0.02]">
                  <div>
                    <p className="font-semibold text-white">{l.name}</p>
                    <p className="text-xs text-gray-500">{l.service ?? 'No service'} · {l.source.replace('_', ' ')} · {fmtDate(l.created_at)}</p>
                  </div>
                  <div className="flex gap-2"><UrgencyBadge urgency={l.urgency} /><LeadBadge status={l.status} /></div>
                </Link>
              </li>
            ))}
            {L.length === 0 && <p className="text-sm text-gray-500">No leads yet.</p>}
          </ul>
        </Card>

        <Card title="Needs attention">
          <ul className="space-y-3 text-sm">
            {[...toInvoice.map(j => ({ j, msg: 'Completed – send invoice' })), ...certsDue.map(j => ({ j, msg: `Issue ${j.cert_type}` })), ...chase.map(({ j, days }) => ({ j, msg: `Quote sent ${days} days ago: chase` })), ...overdue.map(j => ({ j, msg: 'Invoice over 30 days' }))].slice(0, 8).map(({ j, msg }, i) => (
              <li key={i}><Link href={`/admin/jobs/${j.id}`} className="flex items-center justify-between gap-2 hover:text-white">
                <span className="text-gray-300">{j.ref} · {j.title}</span><span className="shrink-0 text-xs text-orange-300">{msg}</span></Link></li>
            ))}
            {toInvoice.length + certsDue.length + overdue.length + chase.length === 0 && <p className="text-gray-500">All clear.</p>}
          </ul>
        </Card>
      </div>
    </>
  )
}
