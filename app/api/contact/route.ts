import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { notifyOwner } from '@/lib/notify'
import { rateLimit } from '@/lib/rate-limit'

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().default(''),
  service: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(1).max(3000),
  website: z.string().optional(), // honeypot
})

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'
  if (!rateLimit(`contact:${ip}`, 5, 10 * 60_000)) return Response.json({ error: 'Too many requests' }, { status: 429 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'Invalid form' }, { status: 400 })
  const f = parsed.data
  if (f.website) return Response.json({ ok: true }) // bot

  const { error } = await supabaseAdmin().from('leads').insert({
    source: 'contact_form', name: f.name, email: f.email, phone: f.phone || null,
    service: f.service || null, description: f.message,
  })
  if (error) { console.error(error); return Response.json({ error: 'Could not save' }, { status: 500 }) }
  await notifyOwner(`New website enquiry: ${f.name}`, `${f.name}\n${f.email} ${f.phone}\n${f.service}\n\n${f.message}`)
  return Response.json({ ok: true })
}
