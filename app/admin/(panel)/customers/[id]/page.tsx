import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { updateCustomer } from '@/lib/actions'
import { money } from '@/lib/dates'
import CustomerForm from '@/components/admin/CustomerForm'
import { btn, Card, JobBadge, PageHeader } from '@/components/admin/ui'

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireAdmin()
  const { data: customer } = await supabase.from('customers').select('*').eq('id', id).maybeSingle()
  if (!customer) notFound()
  const { data: jobs } = await supabase.from('jobs').select('id,ref,title,status,quote_amount,final_amount').eq('customer_id', id).order('created_at', { ascending: false })
  return (
    <>
      <PageHeader title={customer.name} sub={customer.type} action={<Link href={`/admin/jobs/new?customer=${id}`} className={btn}>New job</Link>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Details" className="xl:col-span-2"><CustomerForm customer={customer} action={updateCustomer.bind(null, id)} label="Save" /></Card>
        <Card title="Jobs">
          <ul className="divide-y divide-white/5 text-sm">
            {(jobs ?? []).map(j => (
              <li key={j.id}><Link href={`/admin/jobs/${j.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:text-white">
                <span className="text-gray-300">{j.ref} · {j.title}</span><span className="flex items-center gap-2"><span className="text-xs text-gray-500">{money(j.final_amount ?? j.quote_amount)}</span><JobBadge status={j.status} /></span></Link></li>
            ))}
            {(jobs ?? []).length === 0 && <li className="py-2 text-gray-500">No jobs yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  )
}
