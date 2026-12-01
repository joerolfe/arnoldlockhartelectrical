import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { signOut } from '@/lib/actions'
import AdminNav from '@/components/admin/AdminNav'
import { btnGhost } from '@/components/admin/ui'

export const metadata = { title: 'Admin | Arnold Lockhart', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { supabase, name } = await requireAdmin()
  const { count } = await supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new')
  return (
    <div className="flex min-h-screen flex-1 flex-col lg:flex-row">
      <aside className="border-b border-white/10 bg-[#0e0e0e] p-3 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-3 flex items-center justify-between lg:mb-6 lg:block">
          <Link href="/admin" className="text-base font-black text-white">AL <span className="text-red-500">Admin</span></Link>
          <p className="hidden text-xs text-gray-500 lg:mt-1 lg:block">{name}</p>
        </div>
        <AdminNav newLeads={count ?? 0} />
        <div className="mt-3 flex gap-2 lg:mt-8 lg:flex-col">
          <Link href="/" target="_blank" className={btnGhost}>View site</Link>
          <form action={signOut}><button className={`${btnGhost} w-full`}>Sign out</button></form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
    </div>
  )
}
