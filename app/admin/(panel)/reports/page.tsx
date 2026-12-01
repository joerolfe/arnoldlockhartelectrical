import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { money } from '@/lib/dates'
import { HBars, MonthlyChart, type MonthPoint } from '@/components/admin/charts'
import { btnGhost, Card, PageHeader, Stat } from '@/components/admin/ui'

const value = (j: any) => Number(j.final_amount ?? j.quote_amount ?? 0)
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export default async function ReportsPage() {
  const { supabase } = await requireAdmin()
  const now = new Date()
  const since = new Date(now.getFullYear(), now.getMonth() - 11, 1).toISOString()
  const since90 = new Date(now.getTime() - 90 * 86400_000)

  const [{ data: jobsRaw }, { data: costsRaw }, { data: leadsRaw }] = await Promise.all([
    supabase.from('jobs').select('id,status,service,quote_amount,final_amount,deposit_paid,paid_date,invoice_date').neq('status', 'cancelled'),
    supabase.from('job_costs').select('job_id,qty,unit_cost'),
    supabase.from('leads').select('source,status,created_at').gte('created_at', since),
  ])
  const jobs = jobsRaw ?? [], leads = leadsRaw ?? []
  const costByJob = new Map<string, number>()
  ;(costsRaw ?? []).forEach(c => costByJob.set(c.job_id, (costByJob.get(c.job_id) ?? 0) + Number(c.qty) * Number(c.unit_cost)))
  const paid = jobs.filter(j => j.status === 'paid' && j.paid_date)

  // Last 6 months, revenue + profit by month paid
  const months: MonthPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = ym(d)
    const inMonth = paid.filter(j => ym(new Date(j.paid_date)) === key)
    const revenue = inMonth.reduce((s, j) => s + value(j), 0)
    const costs = inMonth.reduce((s, j) => s + (costByJob.get(j.id) ?? 0), 0)
    months.push({ label: d.toLocaleDateString('en-GB', { month: 'short' }), revenue, profit: revenue - costs })
  }

  const p90 = paid.filter(j => new Date(j.paid_date) >= since90)
  const rev90 = p90.reduce((s, j) => s + value(j), 0)
  const profit90 = rev90 - p90.reduce((s, j) => s + (costByJob.get(j.id) ?? 0), 0)
  const avgJob = p90.length ? rev90 / p90.length : 0
  const l90 = leads.filter(l => new Date(l.created_at) >= since90)
  const won90 = l90.filter(l => l.status === 'won').length

  // Lead sources + win rate
  const SRC: Record<string, string> = { chat: 'AI chat', contact_form: 'Website form', phone: 'Phone', manual: 'Other / referral' }
  const sources = Object.entries(SRC).map(([k, label]) => {
    const l = l90.filter(x => x.source === k)
    const w = l.filter(x => x.status === 'won').length
    return { label, value: l.length, sub: l.length ? `${Math.round((w / l.length) * 100)}% won` : '' }
  }).filter(r => r.value > 0).sort((a, b) => b.value - a.value)

  // Funnel (cumulative stage reached; "lost" only counts as received)
  const order = ['new', 'contacted', 'visit_booked', 'quoted', 'won']
  const reached = (min: number) => l90.filter(l => order.indexOf(l.status) >= min).length
  const funnel = [
    { label: 'Leads received', value: l90.length },
    { label: 'Contacted', value: reached(1) },
    { label: 'Visit booked', value: reached(2) },
    { label: 'Quoted', value: reached(3) },
    { label: 'Won', value: reached(4) },
  ]

  // Revenue by service (paid, last 12 months)
  const bySvc = new Map<string, number>()
  paid.filter(j => new Date(j.paid_date) >= new Date(since)).forEach(j => bySvc.set(j.service ?? 'Other', (bySvc.get(j.service ?? 'Other') ?? 0) + value(j)))
  const services = [...bySvc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, v]) => ({ label, value: v }))

  // Receivables ageing
  const buckets = [['0-14 days', 0, 14], ['15-30 days', 15, 30], ['31-60 days', 31, 60], ['60+ days', 61, 9999]] as const
  const owed = jobs.filter(j => j.status === 'invoiced')
  const ageing = buckets.map(([label, lo, hi]) => ({
    label,
    value: owed.filter(j => {
      const age = j.invoice_date ? (now.getTime() - new Date(j.invoice_date).getTime()) / 86400_000 : 0
      return age >= lo && age <= hi
    }).reduce((s, j) => s + value(j) - Number(j.deposit_paid ?? 0), 0),
  }))

  return (
    <>
      <PageHeader title="Reports" sub="How the business is doing: money, leads and what's working" action={<Link href="/admin/reports/export" className={btnGhost}>Export jobs (CSV)</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Revenue, 90 days" value={money(rev90)} sub={`${p90.length} jobs paid`} />
        <Stat label="Profit, 90 days" value={money(profit90)} sub={rev90 ? `${Math.round((profit90 / rev90) * 100)}% margin` : 'After logged costs'} />
        <Stat label="Average job" value={money(avgJob)} sub="Paid jobs, 90 days" />
        <Stat label="Lead win rate" value={`${l90.length ? Math.round((won90 / l90.length) * 100) : 0}%`} sub={`${won90} won of ${l90.length} leads`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Revenue & profit by month" className="xl:col-span-2"><MonthlyChart data={months} /></Card>
        <Card title="Lead funnel (90 days)"><HBars rows={funnel} /></Card>
        <Card title="Where leads come from"><HBars rows={sources} /></Card>
        <Card title="Revenue by service (12 months)"><HBars rows={services} format={money} /></Card>
        <Card title="Money owed, by age"><HBars rows={ageing} format={money} color="#d28e05" /></Card>
      </div>
      <p className="mt-4 text-xs text-gray-600">Profit uses the internal costs logged on each job (materials and labour), so it&apos;s only as accurate as the costs entered.</p>
    </>
  )
}
