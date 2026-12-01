import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { LEAD_STATUSES, SERVICES, URGENCIES } from '@/lib/config'
import { convertLeadToJob, createBooking, deleteLead, setBookingStatus, updateLead } from '@/lib/actions'
import { fmtDate, fmtDateTime } from '@/lib/dates'
import { btn, btnGhost, Card, Field, input, LeadBadge, PageHeader } from '@/components/admin/ui'

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireAdmin()
  const { data: lead } = await supabase.from('leads').select('*').eq('id', id).maybeSingle()
  if (!lead) notFound()
  const [{ data: bookings }, { data: job }] = await Promise.all([
    supabase.from('bookings').select('*').eq('lead_id', id).order('starts_at'),
    lead.job_id ? supabase.from('jobs').select('id,ref,title').eq('id', lead.job_id).maybeSingle() : Promise.resolve({ data: null }),
  ])

  return (
    <>
      <PageHeader
        title={lead.name}
        sub={`${lead.source.replace('_', ' ')} · received ${fmtDate(lead.created_at)}`}
        action={<div className="flex gap-2">
          {lead.phone && <a href={`tel:${lead.phone}`} className={btnGhost}>Call</a>}
          {lead.email && <a href={`mailto:${lead.email}`} className={btnGhost}>Email</a>}
          {job ? <Link href={`/admin/jobs/${job.id}`} className={btn}>Open {job.ref}</Link>
            : <form action={convertLeadToJob.bind(null, id)}><button className={btn}>Convert to job</button></form>}
        </div>}
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Details" className="xl:col-span-2">
          <form action={updateLead.bind(null, id)} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><input name="name" defaultValue={lead.name} className={input} required /></Field>
            <Field label="Status"><select name="status" defaultValue={lead.status} className={input}>{LEAD_STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
            <Field label="Phone"><input name="phone" defaultValue={lead.phone ?? ''} className={input} /></Field>
            <Field label="Email"><input name="email" defaultValue={lead.email ?? ''} className={input} /></Field>
            <Field label="Postcode"><input name="postcode" defaultValue={lead.postcode ?? ''} className={input} /></Field>
            <Field label="Address"><input name="address" defaultValue={lead.address ?? ''} className={input} /></Field>
            <Field label="Service"><select name="service" defaultValue={lead.service ?? ''} className={input}><option value="">—</option>{SERVICES.map(s => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Urgency"><select name="urgency" defaultValue={lead.urgency} className={input}>{URGENCIES.map(u => <option key={u} value={u}>{u.replace('_', ' ')}</option>)}</select></Field>
            <Field label="What they need" className="sm:col-span-2"><textarea name="description" rows={4} defaultValue={lead.description ?? ''} className={input} /></Field>
            <Field label="Internal notes" className="sm:col-span-2"><textarea name="notes" rows={3} defaultValue={lead.notes ?? ''} className={input} /></Field>
            <div className="flex gap-2 sm:col-span-2"><button className={btn}>Save</button></div>
          </form>
          <form action={deleteLead.bind(null, id)} className="mt-4"><button className="text-xs text-gray-500 hover:text-red-400">Delete lead</button></form>
        </Card>

        <div className="space-y-6">
          <Card title="Bookings">
            <ul className="space-y-3 text-sm">
              {(bookings ?? []).map(b => (
                <li key={b.id} className="rounded-lg bg-white/[0.03] p-3">
                  <p className="font-semibold text-white">{fmtDateTime(b.starts_at)} <span className="font-normal text-gray-500">· {b.kind.replace('_', ' ')} · {b.status}</span></p>
                  {b.status === 'confirmed' && (
                    <div className="mt-2 flex gap-3 text-xs">
                      <form action={setBookingStatus.bind(null, b.id, 'completed')}><button className="text-green-400">Mark done</button></form>
                      <form action={setBookingStatus.bind(null, b.id, 'cancelled')}><button className="text-gray-400 hover:text-red-400">Cancel</button></form>
                    </div>
                  )}
                </li>
              ))}
              {(bookings ?? []).length === 0 && <p className="text-gray-500">No visit booked yet.</p>}
            </ul>
            <form action={createBooking} className="mt-4 space-y-3 border-t border-white/10 pt-4">
              <input type="hidden" name="lead_id" value={id} />
              <input type="hidden" name="kind" value="site_visit" />
              <Field label="Book a site visit (UK time)"><input name="starts_at" type="datetime-local" required className={input} /></Field>
              <button className={btnGhost}>Add visit</button>
            </form>
          </Card>
          {lead.chat_session_id && <Link href={`/admin/chats/${lead.chat_session_id}`} className={`${btnGhost} w-full`}>View AI chat transcript</Link>}
          <p className="text-center"><LeadBadge status={lead.status} /></p>
        </div>
      </div>
    </>
  )
}
