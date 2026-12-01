import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { addJobCost, addJobLine, addJobNote, deleteJob, deleteJobCost, deleteJobLine, emailDocument, updateJob } from '@/lib/actions'
import { COMPANY } from '@/lib/config'
import { totals } from '@/lib/pdf'
import { fmtDateTime, money } from '@/lib/dates'
import JobForm from '@/components/admin/JobForm'
import { btn, btnGhost, Card, input, JobBadge, PageHeader } from '@/components/admin/ui'

export default async function JobPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string; error?: string }> }) {
  const { id } = await params
  const { notice, error } = await searchParams
  const { supabase } = await requireAdmin()
  const { data: job } = await supabase.from('jobs').select('*, customers(id,name,phone,email)').eq('id', id).maybeSingle()
  if (!job) notFound()
  const [{ data: customers }, { data: costs }, { data: notes }, { data: activity }, { data: lines }] = await Promise.all([
    supabase.from('customers').select('id,name').order('name'),
    supabase.from('job_costs').select('*').eq('job_id', id).order('created_at'),
    supabase.from('job_notes').select('*').eq('job_id', id).order('created_at', { ascending: false }),
    supabase.from('job_activity').select('*').eq('job_id', id).order('created_at', { ascending: false }).limit(30),
    supabase.from('job_lines').select('*').eq('job_id', id).order('sort').order('created_at'),
  ])
  const lt = totals((lines ?? []).map(l => ({ description: '', qty: Number(l.qty), unit_price: Number(l.unit_price) })), COMPANY.vatRate)

  const revenue = Number(job.final_amount ?? job.quote_amount ?? 0)
  const costTotal = (costs ?? []).reduce((s, c) => s + Number(c.qty) * Number(c.unit_cost), 0)
  const profit = revenue - costTotal
  const margin = revenue ? Math.round((profit / revenue) * 100) : 0
  const balance = job.status === 'paid' ? 0 : revenue - Number(job.deposit_paid ?? 0)
  const addCost = addJobCost.bind(null, id)

  return (
    <>
      <PageHeader
        title={`${job.ref} · ${job.title}`}
        sub={job.customers?.name ? `${job.customers.name}${job.customers.phone ? ' · ' + job.customers.phone : ''}` : 'No customer linked'}
        action={<div className="flex items-center gap-2"><JobBadge status={job.status} />{job.customers?.id && <Link href={`/admin/customers/${job.customers.id}`} className={btnGhost}>Customer</Link>}</div>}
      />
      {notice && <p className="mb-4 rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300">{notice}</p>}
      {error && <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[['Revenue', money(revenue)], ['Costs', money(costTotal)], ['Profit', `${money(profit)} (${margin}%)`], ['Deposit paid', money(job.deposit_paid)], ['Balance due', money(balance)]].map(([l, v]) => (
          <div key={l} className="rounded-xl border border-white/10 bg-white/[0.02] p-4"><p className="text-[11px] uppercase tracking-wider text-gray-500">{l}</p><p className="mt-1 text-lg font-bold text-white">{v}</p></div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
        <Card title="Quote & invoice (what the customer sees)">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-gray-500"><th className="pb-2">Description</th><th className="pb-2 text-right">Qty</th><th className="pb-2 text-right">Unit £</th><th className="pb-2 text-right">Amount</th><th /></tr></thead>
              <tbody className="divide-y divide-white/5">
                {(lines ?? []).map(l => (
                  <tr key={l.id}><td className="py-2 pr-3 text-gray-200">{l.description}</td><td className="py-2 text-right text-gray-400">{Number(l.qty)}</td><td className="py-2 text-right text-gray-400">{money(l.unit_price)}</td><td className="py-2 text-right font-semibold text-white">{money(Number(l.qty) * Number(l.unit_price))}</td>
                    <td className="py-2 pl-3 text-right"><form action={deleteJobLine.bind(null, id, l.id)}><button className="text-gray-600 hover:text-red-400" aria-label="Remove line">✕</button></form></td></tr>
                ))}
                {(lines ?? []).length === 0 && <tr><td colSpan={5} className="py-3 text-gray-500">No lines yet. Add what you&apos;re charging for below.</td></tr>}
              </tbody>
            </table>
          </div>
          <form action={addJobLine.bind(null, id)} className="mt-3 grid grid-cols-6 gap-2 border-t border-white/10 pt-3">
            <input name="description" required placeholder="e.g. Supply and fit 14-way consumer unit" className={`${input} col-span-6 sm:col-span-3`} />
            <input name="qty" type="number" step="0.01" defaultValue={1} className={`${input} col-span-2 sm:col-span-1`} />
            <input name="unit_price" type="number" step="0.01" placeholder="£ each" className={`${input} col-span-2 sm:col-span-1`} />
            <button className={`${btnGhost} col-span-2 sm:col-span-1`}>Add line</button>
          </form>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-4">
            <div className="text-sm text-gray-400">
              <p>Subtotal {money(lt.net)}{COMPANY.vatRate > 0 ? ` · VAT ${money(lt.vat)}` : ' · no VAT'}</p>
              <p className="text-lg font-bold text-white">Total {money(lt.gross)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`/admin/jobs/${id}/pdf?type=quote`} target="_blank" className={btnGhost}>Quote PDF</a>
              <form action={emailDocument.bind(null, id, 'quote')}><button className={btn}>Email quote</button></form>
              <a href={`/admin/jobs/${id}/pdf?type=invoice`} target="_blank" className={btnGhost}>Invoice PDF</a>
              <form action={emailDocument.bind(null, id, 'invoice')}><button className={btn}>Email invoice</button></form>
            </div>
          </div>
        </Card>
        <Card title="Job details">
          <JobForm job={job} customers={customers ?? []} action={updateJob.bind(null, id)} submitLabel="Save changes" />
          <form action={deleteJob.bind(null, id)} className="mt-4"><button className="text-xs text-gray-500 hover:text-red-400">Delete job</button></form>
        </Card>
        </div>

        <div className="space-y-6">
          <Card title="Costs (materials & labour)">
            <ul className="divide-y divide-white/5 text-sm">
              {(costs ?? []).map(c => (
                <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                  <div><p className="text-gray-200">{c.description}</p><p className="text-xs text-gray-500">{c.kind} · {Number(c.qty)} × {money(c.unit_cost)}</p></div>
                  <div className="flex items-center gap-2"><span className="font-semibold text-white">{money(Number(c.qty) * Number(c.unit_cost))}</span>
                    <form action={deleteJobCost.bind(null, id, c.id)}><button className="text-gray-600 hover:text-red-400" aria-label="Remove">✕</button></form></div>
                </li>
              ))}
              {(costs ?? []).length === 0 && <li className="py-2 text-gray-500">No costs logged.</li>}
            </ul>
            <form action={addCost} className="mt-3 grid grid-cols-6 gap-2 border-t border-white/10 pt-3">
              <input name="description" placeholder="Item / hours" required className={`${input} col-span-6`} />
              <select name="kind" className={`${input} col-span-2`}><option value="material">Material</option><option value="labour">Labour</option><option value="other">Other</option></select>
              <input name="qty" type="number" step="0.01" defaultValue={1} className={`${input} col-span-2`} />
              <input name="unit_cost" type="number" step="0.01" placeholder="£ each" className={`${input} col-span-2`} />
              <button className={`${btnGhost} col-span-6`}>Add cost</button>
            </form>
          </Card>

          <Card title="Notes">
            <form action={addJobNote.bind(null, id)} className="space-y-2">
              <textarea name="body" rows={2} placeholder="Add a note…" className={input} />
              <button className={btn}>Add note</button>
            </form>
            <ul className="mt-4 space-y-3 text-sm">
              {(notes ?? []).map(n => (
                <li key={n.id} className="rounded-lg bg-white/[0.03] p-3"><p className="whitespace-pre-wrap text-gray-200">{n.body}</p><p className="mt-1 text-[11px] text-gray-500">{n.author} · {fmtDateTime(n.created_at)}</p></li>
              ))}
            </ul>
          </Card>

          <Card title="Activity">
            <ul className="space-y-2 text-xs text-gray-400">
              {(activity ?? []).map(a => <li key={a.id}><span className="text-gray-600">{fmtDateTime(a.created_at)}</span> — {a.message}</li>)}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
