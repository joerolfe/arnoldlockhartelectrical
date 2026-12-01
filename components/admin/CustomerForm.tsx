import { btn, Field, input } from './ui'

export default function CustomerForm({ customer, action, label }: { customer?: any; action: (fd: FormData) => void | Promise<void>; label: string }) {
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name"><input name="name" required defaultValue={customer?.name ?? ''} className={input} /></Field>
      <Field label="Type"><select name="type" defaultValue={customer?.type ?? 'domestic'} className={input}>{['domestic', 'commercial', 'landlord', 'other'].map(t => <option key={t}>{t}</option>)}</select></Field>
      <Field label="Phone"><input name="phone" defaultValue={customer?.phone ?? ''} className={input} /></Field>
      <Field label="Email"><input name="email" type="email" defaultValue={customer?.email ?? ''} className={input} /></Field>
      <Field label="Address"><input name="address" defaultValue={customer?.address ?? ''} className={input} /></Field>
      <Field label="Postcode"><input name="postcode" defaultValue={customer?.postcode ?? ''} className={input} /></Field>
      <Field label="Notes" className="sm:col-span-2"><textarea name="notes" rows={3} defaultValue={customer?.notes ?? ''} className={input} /></Field>
      <div className="sm:col-span-2"><button className={btn}>{label}</button></div>
    </form>
  )
}
