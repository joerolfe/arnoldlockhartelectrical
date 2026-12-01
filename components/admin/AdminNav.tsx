'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/leads', label: 'Leads' },
  { href: '/admin/jobs', label: 'Jobs' },
  { href: '/admin/calendar', label: 'Calendar' },
  { href: '/admin/customers', label: 'Customers' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/chats', label: 'AI chats' },
]

export default function AdminNav({ newLeads }: { newLeads: number }) {
  const path = usePathname()
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {links.map(l => {
        const active = l.href === '/admin' ? path === '/admin' : path.startsWith(l.href)
        return (
          <Link key={l.href} href={l.href}
            className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${active ? 'bg-red-500/15 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
            {l.label}
            {l.label === 'Leads' && newLeads > 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">{newLeads}</span>}
          </Link>
        )
      })}
    </nav>
  )
}
