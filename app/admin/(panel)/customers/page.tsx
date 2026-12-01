import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { createCustomer } from '@/lib/actions'
import { money } from '@/lib/dates'
import CustomerForm from '@/components/admin/CustomerForm'
import { Card, input, PageHeader } from '@/components/admin/ui'

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const { supabase } = await requireAdmin()
  let query = supabase.from('customers').select('*, jobs(id,status,final_amount,quote_amount)').order('created_at', { ascending: false }).limit(300)
  if (q) { const s = q.replace(/[,()%]/g, ' ').trim(); if (s) query = query.or(`name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%,postcode.ilike.%${s}%`) }
  const { data } = await query
  return (
    <>
      <PageHeader title="Customers" sub={`${(data ?? []).length} customers`} action={<form><input name="q" defaultValue={q} placeholder="Search…" className={`${input} w-56`} /></form>} />
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-gray-500"><tr><th className="p-3">Name</th><th className="p-3">Contact</th><th className="p-3">Type</th><th className="p-3">Jobs</th><th className="p-3 text-right">Lifetime value</th></tr></thead>
          <tbody className="divide-y divide-white/5">
            {(data ?? []).map((c: any) => {
              const paid = c.jobs.filter((j: any) => j.status === 'paid').reduce((s: number, j: any) => s + Number(j.final_amount ?? j.quote_amount ?? 0), 0)
              return (
                <tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="p-3"><Link href={`/admin/customers/${c.id}`} className="font-semibold text-white hover:text-red-400">{c.name}</Link></td>
                  <td className="p-3 text-gray-400">{c.phone ?? c.email ?? '—'}</td>
                  <td className="p-3 text-gray-400">{c.type}</td>
                  <td className="p-3 text-gray-300">{c.jobs.length}</td>
                  <td className="p-3 text-right text-gray-200">{money(paid)}</td>
                </tr>
              )
            })}
            {(data ?? []).length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-500">No customers yet. Converting a lead to a job creates one.</td></tr>}
          </tbody>
        </table>
      </div>
      <Card title="Add customer" className="mt-6"><CustomerForm action={createCustomer} label="Add customer" /></Card>
    </>
  )
}
