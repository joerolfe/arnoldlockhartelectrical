'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabaseBrowser } from '@/lib/supabase/browser'
import { btn, input, labelCls } from './ui'

export default function LoginForm({ error }: { error?: string }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(error === 'not_admin' ? 'That account does not have admin access.' : '')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg('')
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password })
    if (error) { setMsg('Incorrect email or password.'); setBusy(false); return }
    router.push('/admin'); router.refresh()
  }

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.15em] text-red-500">Arnold Lockhart</p>
        <h1 className="mt-1 text-2xl font-black text-white">Admin sign in</h1>
      </div>
      <div><label className={labelCls}>Email</label><input className={input} type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div><label className={labelCls}>Password</label><input className={input} type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></div>
      {msg && <p className="text-sm text-red-400">{msg}</p>}
      <button disabled={busy} className={`${btn} w-full disabled:opacity-60`}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}
