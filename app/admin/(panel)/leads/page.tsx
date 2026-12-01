import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { LEAD_STATUSES, SERVICES, URGENCIES } from '@/lib/config'
import { createLead } from '@/lib/actions'
import { fmtDate } from '@/lib/dates'
import { btn, Card, Field, input, LeadBadge, PageHeader, UrgencyBadge } from '@/components/admin/ui'

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams
  const { supabase } = await requireAdmin()
  let query = supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(200)
  if (status) query = query.eq('status', status)
  if (q) { const s = q.replace(/[,()%]/g, ' ').trim(); if (s) query = query.or(`name.ilike.%${s}%,phone.ilike.%${s}%,postcode.ilike.%${s}%,description.ilike.%${s}%`) }
  const { data: leads } = await query

  return (
    <>
      <PageHeader title="Leads" sub="Website form, AI chat and manual enquiries" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/leads" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${!status ? 'bg-white text-black' : 'bg-white/5 text-gray-300'}`}>All</Link>
        {LEAD_STATUSES.map(s => (
          <Link key={s.key} href={`/admin/leads?status=${s.key}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === s.key ? 'bg-white text-black' : 'bg-white/5 text-gray-300'}`}>{s.label}</Link>
        ))}
        <form className="ml-auto"><input name="q" defaultValue={q} placeholder="Search name, phone, postcode…" className={`${input} w-64`} />{status && <input type="hidden" name="status" value={status} />}</form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-gray-500">
            <tr><th className="p-3">Name</th><th className="p-3">Service</th><th className="p-3">Where</th><th className="p-3">Urgency</th><th className="p-3">Source</th><th className="p-3">Status</th><th className="p-3">Received</th></tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {(leads ?? []).map(l => (
              <tr key={l.id} className="hover:bg-white/[0.02]">
                <td className="p-3"><Link href={`/admin/leads/${l.id}`} className="font-semibold text-white hover:text-red-400">{l.name}</Link><p className="text-xs text-gray-500">{l.phone}</p></td>
                <td className="p-3 text-gray-300">{l.service ?? '—'}</td>
                <td className="p-3 text-gray-400">{l.postcode ?? '—'}</td>
                <td className="p-3"><UrgencyBadge urgency={l.urgency} /></td>
                <td className="p-3 text-gray-400">{l.source.replace('_', ' ')}</td>
                <td className="p-3"><LeadBadge status={l.status} /></td>
                <td className="p-3 text-gray-400">{fmtDate(l.created_at)}</td>
              </tr>
            ))}
            {(leads ?? []).length === 0 && <tr><td colSpan={7} className="p-8 text-center text-gray-500">No leads found.</td></tr>}
          </tbody>
        </table>
      </div>

      <Card title="Add a lead (phone call, referral…)" className="mt-6">
        <form action={createLead} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Name"><input name="name" required className={input} /></Field>
          <Field label="Phone"><input name="phone" className={input} /></Field>
          <Field label="Email"><input name="email" type="email" className={input} /></Field>
          <Field label="Postcode"><input name="postcode" className={input} /></Field>
          <Field label="Service"><select name="service" className={input}><option value="">—</option>{SERVICES.map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Urgency"><select name="urgency" className={input}>{URGENCIES.map(u => <option key={u} value={u}>{u.replace('_', ' ')}</option>)}</select></Field>
          <Field label="Source"><select name="source" className={input}><option value="phone">Phone</option><option value="manual">Other / referral</option></select></Field>
          <Field label="Details" className="sm:col-span-2"><textarea name="description" rows={2} className={input} /></Field>
          <div className="flex items-end"><button className={btn}>Add lead</button></div>
        </form>
      </Card>
    </>
  )
}
