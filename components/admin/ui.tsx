import Link from 'next/link'
import { JOB_STATUSES, LEAD_STATUSES } from '@/lib/config'

export const input =
  'w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-red-500/50 focus:outline-none'
export const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50'
export const btn = 'nav-cta inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-bold text-white'
export const btnGhost =
  'inline-flex items-center justify-center rounded-lg border border-white/10 px-3.5 py-2 text-sm font-medium text-gray-300 hover:bg-white/5'

export function Card({ title, action, children, className = '' }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.02] p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-white/70">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, sub, href }: { label: string; value: React.ReactNode; sub?: string; href?: string }) {
  const body = (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 transition-colors hover:border-white/20">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">{label}</p>
      <p className="mt-2 text-2xl font-black text-white sm:text-3xl">{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

export function Field({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  )
}

export function JobBadge({ status }: { status: string }) {
  const s = JOB_STATUSES.find(x => x.key === status)
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${s?.color ?? 'bg-white/10 text-gray-300'}`}>{s?.label ?? status}</span>
}
export function LeadBadge({ status }: { status: string }) {
  const s = LEAD_STATUSES.find(x => x.key === status)
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${s?.color ?? 'bg-white/10 text-gray-300'}`}>{s?.label ?? status}</span>
}
export function UrgencyBadge({ urgency }: { urgency: string }) {
  const c = urgency === 'emergency' ? 'bg-red-600 text-white' : urgency === 'asap' ? 'bg-orange-500/20 text-orange-300' : 'bg-white/10 text-gray-400'
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${c}`}>{urgency.replace('_', ' ')}</span>
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-black text-white sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-gray-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export const priorityDot = (p: string) =>
  p === 'urgent' ? 'bg-red-500' : p === 'high' ? 'bg-orange-400' : p === 'low' ? 'bg-gray-600' : 'bg-blue-400'
