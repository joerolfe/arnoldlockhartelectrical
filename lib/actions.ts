'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from './auth'
import { fromInputValue, num, str } from './dates'
import { supabaseServer } from './supabase/server'
import { BUSINESS, COMPANY } from './config'
import { loadDocument, recalcQuote } from './documents'
import { buildDocumentPdf } from './pdf'
import { emailHtml, sendEmail } from './notify'

const today = () => new Date().toISOString().slice(0, 10)

// ── Auth ───────────────────────────────────────────────────
export async function signOut() {
  const supabase = await supabaseServer()
  await supabase.auth.signOut()
  redirect('/admin/login')
}

// ── Leads ──────────────────────────────────────────────────
export async function createLead(fd: FormData) {
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from('leads').insert({
    source: str(fd.get('source')) ?? 'manual', name: str(fd.get('name')) ?? 'Unnamed',
    phone: str(fd.get('phone')), email: str(fd.get('email')), postcode: str(fd.get('postcode')),
    address: str(fd.get('address')), service: str(fd.get('service')), description: str(fd.get('description')),
    urgency: str(fd.get('urgency')) ?? 'flexible',
  }).select('id').single()
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
  redirect(`/admin/leads/${data.id}`)
}

export async function updateLead(id: string, fd: FormData) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('leads').update({
    name: str(fd.get('name')) ?? 'Unnamed', phone: str(fd.get('phone')), email: str(fd.get('email')),
    postcode: str(fd.get('postcode')), address: str(fd.get('address')), service: str(fd.get('service')),
    description: str(fd.get('description')), urgency: str(fd.get('urgency')) ?? 'flexible',
    status: str(fd.get('status')) ?? 'new', notes: str(fd.get('notes')),
  }).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
}

export async function convertLeadToJob(id: string) {
  const { supabase } = await requireAdmin()
  const { data: lead } = await supabase.from('leads').select('*').eq('id', id).single()
  if (!lead) throw new Error('Lead not found')
  if (lead.job_id) redirect(`/admin/jobs/${lead.job_id}`)

  let customerId = lead.customer_id as string | null
  if (!customerId) {
    const filters = [lead.phone && `phone.eq.${lead.phone}`, lead.email && `email.eq.${lead.email}`].filter(Boolean)
    if (filters.length) {
      const { data: existing } = await supabase.from('customers').select('id').or(filters.join(',')).limit(1).maybeSingle()
      customerId = existing?.id ?? null
    }
  }
  if (!customerId) {
    const { data: c, error } = await supabase.from('customers').insert({
      name: lead.name, email: lead.email, phone: lead.phone, address: lead.address, postcode: lead.postcode,
    }).select('id').single()
    if (error) throw new Error(error.message)
    customerId = c.id
  }
  const { data: job, error } = await supabase.from('jobs').insert({
    customer_id: customerId, lead_id: id, title: `${lead.service ?? 'Electrical work'} – ${lead.name}`,
    service: lead.service, description: lead.description, address: lead.address, postcode: lead.postcode,
    priority: lead.urgency === 'emergency' ? 'urgent' : lead.urgency === 'asap' ? 'high' : 'normal',
  }).select('id').single()
  if (error) throw new Error(error.message)
  await supabase.from('leads').update({ job_id: job.id, customer_id: customerId, status: 'won' }).eq('id', id)
  await supabase.from('job_activity').insert({ job_id: job.id, message: 'Job created from lead' })
  revalidatePath('/admin', 'layout')
  redirect(`/admin/jobs/${job.id}`)
}

export async function deleteLead(id: string) {
  const { supabase } = await requireAdmin()
  await supabase.from('leads').delete().eq('id', id)
  revalidatePath('/admin', 'layout')
  redirect('/admin/leads')
}

// ── Customers ──────────────────────────────────────────────
function customerFields(fd: FormData) {
  return {
    name: str(fd.get('name')) ?? 'Unnamed', email: str(fd.get('email')), phone: str(fd.get('phone')),
    address: str(fd.get('address')), postcode: str(fd.get('postcode')), type: str(fd.get('type')) ?? 'domestic',
    notes: str(fd.get('notes')),
  }
}
export async function createCustomer(fd: FormData) {
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from('customers').insert(customerFields(fd)).select('id').single()
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
  redirect(`/admin/customers/${data.id}`)
}
export async function updateCustomer(id: string, fd: FormData) {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('customers').update(customerFields(fd)).eq('id', id)
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
}

// ── Jobs ───────────────────────────────────────────────────
function jobFields(fd: FormData) {
  return {
    title: str(fd.get('title')) ?? 'Untitled job', customer_id: str(fd.get('customer_id')),
    service: str(fd.get('service')), status: str(fd.get('status')) ?? 'enquiry', priority: str(fd.get('priority')) ?? 'normal',
    address: str(fd.get('address')), postcode: str(fd.get('postcode')), description: str(fd.get('description')),
    quote_amount: num(fd.get('quote_amount')), deposit_paid: num(fd.get('deposit_paid')) ?? 0,
    final_amount: num(fd.get('final_amount')),
    scheduled_start: fromInputValue(fd.get('scheduled_start')), scheduled_end: fromInputValue(fd.get('scheduled_end')),
    assigned_to: str(fd.get('assigned_to')), cert_type: str(fd.get('cert_type')) ?? 'none',
    cert_issued: fd.get('cert_issued') === 'on', invoice_number: str(fd.get('invoice_number')),
    invoice_date: str(fd.get('invoice_date')), paid_date: str(fd.get('paid_date')),
  }
}

export async function createJob(fd: FormData) {
  const { supabase } = await requireAdmin()
  const { data, error } = await supabase.from('jobs').insert(jobFields(fd)).select('id').single()
  if (error) throw new Error(error.message)
  await supabase.from('job_activity').insert({ job_id: data.id, message: 'Job created' })
  revalidatePath('/admin', 'layout')
  redirect(`/admin/jobs/${data.id}`)
}

export async function updateJob(id: string, fd: FormData) {
  const { supabase } = await requireAdmin()
  const { data: old } = await supabase.from('jobs').select('status').eq('id', id).single()
  const f: Record<string, unknown> & ReturnType<typeof jobFields> = jobFields(fd)
  if (f.status === 'invoiced' && !f.invoice_date) f.invoice_date = today()
  if (f.status === 'paid' && !f.paid_date) f.paid_date = today()
  if (f.status === 'quoted' && old?.status !== 'quoted') f.quoted_at = new Date().toISOString()
  const { error } = await supabase.from('jobs').update(f).eq('id', id)
  if (error) throw new Error(error.message)
  if (old && old.status !== f.status) {
    await supabase.from('job_activity').insert({ job_id: id, message: `Status changed: ${old.status} → ${f.status}` })
  }
  revalidatePath('/admin', 'layout')
}

export async function setJobStatus(id: string, status: string) {
  const { supabase } = await requireAdmin()
  const patch: Record<string, unknown> = { status }
  if (status === 'invoiced') patch.invoice_date = today()
  if (status === 'paid') patch.paid_date = today()
  if (status === 'quoted') patch.quoted_at = new Date().toISOString()
  await supabase.from('jobs').update(patch).eq('id', id)
  await supabase.from('job_activity').insert({ job_id: id, message: `Status changed to ${status}` })
  revalidatePath('/admin', 'layout')
}

export async function deleteJob(id: string) {
  const { supabase } = await requireAdmin()
  await supabase.from('jobs').delete().eq('id', id)
  revalidatePath('/admin', 'layout')
  redirect('/admin/jobs')
}

export async function addJobNote(jobId: string, fd: FormData) {
  const { supabase, name } = await requireAdmin()
  const body = str(fd.get('body'))
  if (!body) return
  await supabase.from('job_notes').insert({ job_id: jobId, body, author: name })
  revalidatePath(`/admin/jobs/${jobId}`)
}

export async function addJobCost(jobId: string, fd: FormData) {
  const { supabase } = await requireAdmin()
  const description = str(fd.get('description'))
  if (!description) return
  await supabase.from('job_costs').insert({
    job_id: jobId, description, kind: str(fd.get('kind')) ?? 'material',
    qty: num(fd.get('qty')) ?? 1, unit_cost: num(fd.get('unit_cost')) ?? 0,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
}

export async function deleteJobCost(jobId: string, costId: string) {
  const { supabase } = await requireAdmin()
  await supabase.from('job_costs').delete().eq('id', costId)
  revalidatePath(`/admin/jobs/${jobId}`)
}

// ── Bookings / calendar ────────────────────────────────────
export async function createBooking(fd: FormData) {
  const { supabase } = await requireAdmin()
  const start = fromInputValue(fd.get('starts_at'))
  if (!start) return
  const mins = num(fd.get('minutes')) ?? 60
  const { error } = await supabase.from('bookings').insert({
    kind: str(fd.get('kind')) ?? 'site_visit', lead_id: str(fd.get('lead_id')), job_id: str(fd.get('job_id')),
    starts_at: start, ends_at: new Date(new Date(start).getTime() + mins * 60_000).toISOString(), notes: str(fd.get('notes')),
  })
  if (error) throw new Error(error.message)
  revalidatePath('/admin', 'layout')
}

export async function setBookingStatus(id: string, status: string) {
  const { supabase } = await requireAdmin()
  await supabase.from('bookings').update({ status }).eq('id', id)
  revalidatePath('/admin', 'layout')
}

// ── Quote / invoice lines + sending ─────────────────────────
export async function addJobLine(jobId: string, fd: FormData) {
  const { supabase } = await requireAdmin()
  const description = str(fd.get('description'))
  if (!description) return
  const { count } = await supabase.from('job_lines').select('id', { count: 'exact', head: true }).eq('job_id', jobId)
  await supabase.from('job_lines').insert({
    job_id: jobId, description, qty: num(fd.get('qty')) ?? 1, unit_price: num(fd.get('unit_price')) ?? 0, sort: count ?? 0,
  })
  await recalcQuote(supabase, jobId)
  revalidatePath(`/admin/jobs/${jobId}`)
}

export async function deleteJobLine(jobId: string, lineId: string) {
  const { supabase } = await requireAdmin()
  await supabase.from('job_lines').delete().eq('id', lineId)
  await recalcQuote(supabase, jobId)
  revalidatePath(`/admin/jobs/${jobId}`)
}

export async function emailDocument(jobId: string, kind: 'quote' | 'invoice') {
  const { supabase, name } = await requireAdmin()
  const back = (msg: string, ok = false) => redirect(`/admin/jobs/${jobId}?${ok ? 'notice' : 'error'}=${encodeURIComponent(msg)}`)

  const loaded = await loadDocument(supabase, jobId, kind)
  if (!loaded) return back('Job not found')
  const { job, doc, to, totals: t } = loaded
  if (!to) return back('This customer has no email address. Add one on their customer page first.')
  if (doc.lines.length === 0) return back('Add at least one line (or a quote amount) before sending.')

  const first = doc.customer.name.split(' ')[0]
  const pdf = await buildDocumentPdf(doc)
  const subject = kind === 'quote' ? `Your quote ${doc.number} from ${BUSINESS.name}` : `Invoice ${doc.number} from ${BUSINESS.name}`
  const bodyLines = kind === 'quote'
    ? [`Hi ${first},`, `Thanks for getting in touch. Please find your quote ${doc.number} attached for ${doc.title}, totalling £${t.gross.toFixed(2)}.`, `It's valid for ${COMPANY.quoteValidDays} days. To go ahead, just reply to this email or call ${BUSINESS.phone}.`]
    : [`Hi ${first},`, `Please find invoice ${doc.number} attached for ${doc.title}. The amount due is £${Math.max(0, t.gross - doc.depositPaid).toFixed(2)}, payable within ${COMPANY.paymentTermsDays} days.`, `Bank details are on the invoice. Thank you for your business.`]
  const res = await sendEmail({
    to, subject, text: bodyLines.join('\n\n'), html: emailHtml(kind === 'quote' ? 'Your quote' : 'Your invoice', bodyLines),
    attachments: [{ filename: `${doc.number}.pdf`, content: pdf }],
  })
  if (!res.ok) return back(res.error ?? 'Could not send email')

  const patch: Record<string, unknown> = {}
  if (kind === 'quote') {
    patch.quoted_at = new Date().toISOString()
    if (['enquiry', 'quoted'].includes(job.status)) patch.status = 'quoted'
  } else {
    patch.invoice_number = doc.number
    if (!job.invoice_date) patch.invoice_date = today()
    if (job.final_amount == null) patch.final_amount = t.gross
    if (['completed', 'invoiced'].includes(job.status)) patch.status = 'invoiced'
  }
  await supabase.from('jobs').update(patch).eq('id', jobId)
  await supabase.from('job_activity').insert({ job_id: jobId, message: `${kind === 'quote' ? 'Quote' : 'Invoice'} ${doc.number} emailed to ${to} by ${name}` })
  revalidatePath('/admin', 'layout')
  back(`${kind === 'quote' ? 'Quote' : 'Invoice'} emailed to ${to}`, true)
}
