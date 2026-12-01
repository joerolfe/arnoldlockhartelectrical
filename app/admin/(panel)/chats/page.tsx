import Link from 'next/link'
import { requireAdmin } from '@/lib/auth'
import { fmtDateTime } from '@/lib/dates'
import { Card, PageHeader } from '@/components/admin/ui'

export default async function ChatsPage() {
  const { supabase } = await requireAdmin()
  const { data } = await supabase.from('chat_sessions').select('id,created_at,messages,leads(id,name)').order('updated_at', { ascending: false }).limit(100)
  const sessions = (data ?? []).filter((s: any) => (s.messages ?? []).length > 0)
  return (
    <>
      <PageHeader title="AI chats" sub="Every conversation the website assistant has had" />
      <Card>
        <ul className="divide-y divide-white/5">
          {sessions.map((s: any) => {
            const first = s.messages.find((m: any) => m.role === 'user')?.content ?? ''
            return (
              <li key={s.id}><Link href={`/admin/chats/${s.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-white/[0.02]">
                <div className="min-w-0"><p className="truncate font-semibold text-white">{s.leads?.name ?? 'No details captured'}</p><p className="max-w-xl truncate text-xs text-gray-500">{first}</p></div>
                <div className="text-right text-xs text-gray-500"><p>{fmtDateTime(s.created_at)}</p><p>{s.messages.length} messages{s.leads ? ' · lead saved' : ''}</p></div>
              </Link></li>
            )
          })}
          {sessions.length === 0 && <p className="py-4 text-sm text-gray-500">No chats yet.</p>}
        </ul>
      </Card>
    </>
  )
}
