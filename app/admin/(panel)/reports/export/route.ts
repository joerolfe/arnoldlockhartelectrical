import { requireAdmin } from '@/lib/auth'

// CSV cells starting with = + - @ can run as formulas in Excel, so prefix them.
const cell = (v: unknown) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function GET() {
  const { supabase } = await requireAdmin()
  const [{ data: jobs }, { data: costs }] = await Promise.all([
    supabase.from('jobs').select('ref,title,status,service,quote_amount,final_amount,invoice_number,invoice_date,paid_date,created_at,customers(name)').order('created_at', { ascending: false }),
    supabase.from('job_costs').select('job_id,qty,unit_cost'),
  ])
  void costs
  const rows = [['Ref', 'Title', 'Customer', 'Status', 'Service', 'Quote', 'Final', 'Invoice no', 'Invoice date', 'Paid date', 'Created']]
  ;(jobs ?? []).forEach((j: any) => rows.push([j.ref, j.title, j.customers?.name, j.status, j.service, j.quote_amount, j.final_amount, j.invoice_number, j.invoice_date, j.paid_date, j.created_at?.slice(0, 10)]))
  return new Response(rows.map(r => r.map(cell).join(',')).join('\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="jobs.csv"', 'Cache-Control': 'no-store' },
  })
}
