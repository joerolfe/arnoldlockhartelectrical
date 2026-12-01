import { redirect } from 'next/navigation'
import { supabaseServer } from './supabase/server'

// Call at the top of every admin page/layout: verifies login AND admin rights.
export async function requireAdmin() {
  const supabase = await supabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')
  const { data: admin } = await supabase.from('admins').select('user_id,name').eq('user_id', user.id).maybeSingle()
  if (!admin) redirect('/admin/login?error=not_admin')
  return { supabase, user, name: admin.name ?? user.email ?? 'Admin' }
}
