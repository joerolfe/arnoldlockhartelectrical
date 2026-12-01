import { requireAdmin } from '@/lib/auth'
import { createJob } from '@/lib/actions'
import JobForm from '@/components/admin/JobForm'
import { Card, PageHeader } from '@/components/admin/ui'

export default async function NewJob({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams
  const { supabase } = await requireAdmin()
  const { data: customers } = await supabase.from('customers').select('id,name').order('name')
  return (
    <>
      <PageHeader title="New job" />
      <Card><JobForm customers={customers ?? []} job={customer ? { customer_id: customer } : undefined} action={createJob} submitLabel="Create job" /></Card>
    </>
  )
}
