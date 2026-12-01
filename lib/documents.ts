import type { SupabaseClient } from '@supabase/supabase-js'
import { COMPANY, BUSINESS } from './config'
import { totals, type DocData } from './pdf'

const digits = (ref: string) => ref.replace(/\D/g, '')

export const quoteNumber = (ref: string) => `Q-${digits(ref)}`
export const invoiceNumber = (job: { ref: string; invoice_number?: string | null }) => job.invoice_number || `INV-${digits(job.ref)}`

export async function loadDocument(supabase: SupabaseClient, jobId: string, kind: 'quote' | 'invoice') {
  const { data: job } = await supabase.from('jobs').select('*, customers(*)').eq('id', jobId).maybeSingle()
  if (!job) return null
  const { data: lines } = await supabase.from('job_lines').select('*').eq('job_id', jobId).order('sort').order('created_at')

  let docLines = (lines ?? []).map(l => ({ description: l.description as string, qty: Number(l.qty), unit_price: Number(l.unit_price) }))
  if (docLines.length === 0) {
    const amount = Number(job.final_amount ?? job.quote_amount ?? 0)
    if (amount > 0) docLines = [{ description: job.service ? `${job.service}: as described` : 'Electrical works as described', qty: 1, unit_price: amount }]
  }

  const c = job.customers
  const doc: DocData = {
    kind,
    number: kind === 'quote' ? quoteNumber(job.ref) : invoiceNumber(job),
    date: kind === 'invoice' && job.invoice_date ? new Date(job.invoice_date) : new Date(),
    dueOrValid: new Date((kind === 'invoice' && job.invoice_date ? new Date(job.invoice_date).getTime() : Date.now()) + (kind === 'quote' ? COMPANY.quoteValidDays : COMPANY.paymentTermsDays) * 86400_000),
    jobRef: job.ref,
    title: job.title,
    description: job.description,
    customer: { name: c?.name ?? 'Customer', address: c?.address, postcode: c?.postcode, email: c?.email, phone: c?.phone },
    siteAddress: [job.address, job.postcode].filter(Boolean).join(', ') || null,
    lines: docLines,
    depositPaid: Number(job.deposit_paid ?? 0),
    vatRate: COMPANY.vatRate,
    certificate: job.cert_type,
  }
  return { job, doc, to: (c?.email as string | undefined) ?? null, totals: totals(docLines, COMPANY.vatRate), business: BUSINESS }
}

/** Keep jobs.quote_amount in step with the customer-facing lines (incl. VAT). */
export async function recalcQuote(supabase: SupabaseClient, jobId: string) {
  const { data: lines } = await supabase.from('job_lines').select('qty,unit_price').eq('job_id', jobId)
  if (!lines || lines.length === 0) return
  const t = totals(lines.map(l => ({ description: '', qty: Number(l.qty), unit_price: Number(l.unit_price) })), COMPANY.vatRate)
  await supabase.from('jobs').update({ quote_amount: t.gross }).eq('id', jobId)
}
