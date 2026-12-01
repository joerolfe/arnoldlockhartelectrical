import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { fmtDateTime } from '@/lib/dates'
import { btnGhost, Card, PageHeader } from '@/components/admin/ui'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireAdmin()
  const { data: s } = await supabase.from('chat_sessions').select('*, leads(id,name)').eq('id', id).maybeSingle()
  if (!s) notFound()
  return (
    <>
      <PageHeader title="Chat transcript" sub={fmtDateTime(s.created_at)} action={s.leads && <Link href={`/admin/leads/${s.leads.id}`} className={btnGhost}>Open lead: {s.leads.name}</Link>} />
      <Card className="max-w-2xl">
        <div className="space-y-3">
          {(s.messages as { role: string; content: string }[]).map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm ${m.role === 'user' ? 'bg-red-600 text-white' : 'bg-white/[0.06] text-gray-200'}`}>{m.content}</p>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
