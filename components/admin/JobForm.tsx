import { CERT_TYPES, JOB_STATUSES, SERVICES } from '@/lib/config'
import { toInputValue } from '@/lib/dates'
import { btn, Field, input } from './ui'

export default function JobForm({ job, customers, action, submitLabel }: {
  job?: any; customers: { id: string; name: string }[]; action: (fd: FormData) => void | Promise<void>; submitLabel: string
}) {
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" className="sm:col-span-2"><input name="title" required defaultValue={job?.title ?? ''} className={input} placeholder="e.g. Consumer unit upgrade – 14 High St" /></Field>
      <Field label="Customer">
        <select name="customer_id" defaultValue={job?.customer_id ?? ''} className={input}>
          <option value="">— none —</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Service"><select name="service" defaultValue={job?.service ?? ''} className={input}><option value="">—</option>{SERVICES.map(s => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Status"><select name="status" defaultValue={job?.status ?? 'enquiry'} className={input}>{JOB_STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
      <Field label="Priority"><select name="priority" defaultValue={job?.priority ?? 'normal'} className={input}>{['low', 'normal', 'high', 'urgent'].map(p => <option key={p}>{p}</option>)}</select></Field>
      <Field label="Site address"><input name="address" defaultValue={job?.address ?? ''} className={input} /></Field>
      <Field label="Postcode"><input name="postcode" defaultValue={job?.postcode ?? ''} className={input} /></Field>
      <Field label="Start (UK time)"><input name="scheduled_start" type="datetime-local" defaultValue={toInputValue(job?.scheduled_start)} className={input} /></Field>
      <Field label="End (UK time)"><input name="scheduled_end" type="datetime-local" defaultValue={toInputValue(job?.scheduled_end)} className={input} /></Field>
      <Field label="Assigned to"><input name="assigned_to" defaultValue={job?.assigned_to ?? ''} className={input} placeholder="Electrician" /></Field>
      <Field label="Certificate"><select name="cert_type" defaultValue={job?.cert_type ?? 'none'} className={input}>{CERT_TYPES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}</select></Field>
      <label className="flex items-center gap-2 text-sm text-gray-300 sm:col-span-2"><input type="checkbox" name="cert_issued" defaultChecked={job?.cert_issued} className="h-4 w-4 accent-red-600" /> Certificate issued to customer</label>
      <Field label="Quote £"><input name="quote_amount" type="number" step="0.01" defaultValue={job?.quote_amount ?? ''} className={input} /></Field>
      <Field label="Final price £"><input name="final_amount" type="number" step="0.01" defaultValue={job?.final_amount ?? ''} className={input} /></Field>
      <Field label="Deposit paid £"><input name="deposit_paid" type="number" step="0.01" defaultValue={job?.deposit_paid ?? 0} className={input} /></Field>
      <Field label="Invoice number"><input name="invoice_number" defaultValue={job?.invoice_number ?? ''} className={input} /></Field>
      <Field label="Invoice date"><input name="invoice_date" type="date" defaultValue={job?.invoice_date ?? ''} className={input} /></Field>
      <Field label="Paid date"><input name="paid_date" type="date" defaultValue={job?.paid_date ?? ''} className={input} /></Field>
      <Field label="Scope of work" className="sm:col-span-2"><textarea name="description" rows={4} defaultValue={job?.description ?? ''} className={input} /></Field>
      <div className="sm:col-span-2"><button className={btn}>{submitLabel}</button></div>
    </form>
  )
}
