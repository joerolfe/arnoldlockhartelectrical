import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { JOB_STATUSES } from '@/lib/config'
import { setJobStatus } from '@/lib/actions'
import { fmtDate, fmtDateTime, money } from '@/lib/dates'
import { btn, btnGhost, input, JobBadge, PageHeader, priorityDot } from '@/components/admin/ui'

const NEXT: Record<string, string> = {
  enquiry: 'quoted', quoted: 'accepted', accepted: 'scheduled', scheduled: 'in_progress',
  in_progress: 'completed', awaiting_parts: 'in_progress', completed: 'invoiced', invoiced: 'paid',
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ view?: string; q?: string; status?: string }> }) {
  const { view, q, status } = await searchParams
  const { supabase } = await requireAdmin()
  let query = supabase.from('jobs').select('*, customers(name)').order('created_at', { ascending: false }).limit(300)
  if (status) query = query.eq('status', status)
  if (q) { const s = q.replace(/[,()%]/g, ' ').trim(); if (s) query = query.or(`title.ilike.%${s}%,ref.ilike.%${s}%,postcode.ilike.%${s}%`) }
  const { data } = await query
  const jobs = data ?? []
  const list = view === 'list' || !!status
  const columns = JOB_STATUSES.filter(s => s.key !== 'cancelled')

  return (
    <>
      <PageHeader title="Jobs" sub={`${jobs.length} jobs`} action={<Link href="/admin/jobs/new" className={btn}>New job</Link>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/admin/jobs" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${!list ? 'bg-white text-black' : 'bg-white/5 text-gray-300'}`}>Board</Link>
        <Link href="/admin/jobs?view=list" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${list && !status ? 'bg-white text-black' : 'bg-white/5 text-gray-300'}`}>List</Link>
        <form className="ml-auto"><input name="q" defaultValue={q} placeholder="Search ref, title, postcode…" className={`${input} w-64`} /><input type="hidden" name="view" value="list" /></form>
      </div>

      {!list ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <div className="flex min-w-max gap-3">
            {columns.map(col => {
              const items = jobs.filter(j => j.status === col.key)
              return (
                <div key={col.key} className="w-64 shrink-0 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/70">{col.label}</span>
                    <span className="text-xs text-gray-500">{items.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {items.map((j: any) => (
                      <div key={j.id} className="rounded-xl border border-white/10 bg-[#161616] p-3">
                        <Link href={`/admin/jobs/${j.id}`} className="block">
                          <div className="flex items-center gap-2 text-[11px] text-gray-500"><span className={`h-2 w-2 rounded-full ${priorityDot(j.priority)}`} />{j.ref}</div>
                          <p className="mt-1 text-sm font-semibold leading-snug text-white">{j.title}</p>
                          <p className="mt-1 text-xs text-gray-500">{j.customers?.name ?? 'No customer'}{j.postcode ? ` · ${j.postcode}` : ''}</p>
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-gray-300">{money(j.final_amount ?? j.quote_amount)}</span>
                            <span className="text-gray-500">{j.scheduled_start ? fmtDate(j.scheduled_start) : ''}</span>
                          </div>
                        </Link>
                        {NEXT[j.status] && (
                          <form action={setJobStatus.bind(null, j.id, NEXT[j.status])} className="mt-2.5">
                            <button className="w-full rounded-lg bg-white/5 py-1.5 text-[11px] font-semibold text-gray-300 hover:bg-white/10">→ {JOB_STATUSES.find(s => s.key === NEXT[j.status])?.label}</button>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {JOB_STATUSES.map(s => <Link key={s.key} href={`/admin/jobs?status=${s.key}`} className={`rounded-full px-3 py-1 text-xs font-semibold ${status === s.key ? 'bg-white text-black' : 'bg-white/5 text-gray-300'}`}>{s.label}</Link>)}
          </div>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-gray-500">
                <tr><th className="p-3">Ref</th><th className="p-3">Job</th><th className="p-3">Customer</th><th className="p-3">Status</th><th className="p-3">Scheduled</th><th className="p-3 text-right">Value</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {jobs.map((j: any) => (
                  <tr key={j.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 text-gray-400">{j.ref}</td>
                    <td className="p-3"><Link href={`/admin/jobs/${j.id}`} className="font-semibold text-white hover:text-red-400">{j.title}</Link></td>
                    <td className="p-3 text-gray-300">{j.customers?.name ?? '—'}</td>
                    <td className="p-3"><JobBadge status={j.status} /></td>
                    <td className="p-3 text-gray-400">{fmtDateTime(j.scheduled_start)}</td>
                    <td className="p-3 text-right text-gray-200">{money(j.final_amount ?? j.quote_amount)}</td>
                  </tr>
                ))}
                {jobs.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-500">No jobs found.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
