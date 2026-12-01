'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Msg = { role: 'user' | 'assistant'; content: string }

const GREETING: Msg = {
  role: 'assistant',
  content: "Hi, I'm the Arnold Lockhart assistant. Tell me what electrical work you need and I can get a free site visit booked in.",
}

export default function ChatWidget() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([GREETING])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [sessionId, setSessionId] = useState<string | undefined>()
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const s = sessionStorage.getItem('al-chat')
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (s) { const p = JSON.parse(s); setMsgs(p.msgs); setSessionId(p.sessionId) }
    } catch {}
  }, [])
  useEffect(() => {
    try { sessionStorage.setItem('al-chat', JSON.stringify({ msgs, sessionId })) } catch {}
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, sessionId, open])

  if (pathname.startsWith('/admin')) return null

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    const next = [...msgs, { role: 'user' as const, content: text }]
    setMsgs(next); setInput(''); setBusy(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // the greeting is UI only; API history must start with a user turn
        body: JSON.stringify({ sessionId, messages: next.slice(1) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSessionId(data.sessionId)
      setMsgs(m => [...m, { role: 'assistant', content: data.reply }])
    } catch (err) {
      setMsgs(m => [...m, { role: 'assistant', content: `Sorry, I couldn't send that. Please call us on 07878 009694.` }])
    } finally { setBusy(false) }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="nav-cta fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold text-white shadow-2xl"
          aria-label="Open chat"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h8M8 14h5m-9 6l2.5-3H19a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v14z" /></svg>
          Book a visit
        </button>
      )}
      {open && (
        <div className="fixed inset-x-3 bottom-3 z-[60] flex h-[min(34rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#161616] shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[24rem]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-white">Arnold Lockhart Electrical</p>
              <p className="text-[11px] text-gray-500">Automated assistant · free site visits</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1.5 text-gray-400 hover:bg-white/10 hover:text-white">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === 'user' ? 'bg-red-600 text-white' : 'bg-white/[0.06] text-gray-200'}`}>{m.content}</p>
              </div>
            ))}
            {busy && <p className="text-xs text-gray-500">Typing…</p>}
            <div ref={endRef} />
          </div>
          <p className="px-4 pb-2 text-[11px] leading-snug text-gray-600">Automated AI assistant. We save your details to arrange your visit. <Link href="/privacy" className="underline hover:text-gray-400">Privacy notice</Link></p>
          <form onSubmit={send} className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={input} onChange={e => setInput(e.target.value)} maxLength={1500}
              placeholder="Type your message…"
              className="min-w-0 flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:border-red-500/50 focus:outline-none"
            />
            <button disabled={busy || !input.trim()} className="nav-cta rounded-full px-4 text-sm font-bold text-white disabled:opacity-50">Send</button>
          </form>
        </div>
      )}
    </>
  )
}
