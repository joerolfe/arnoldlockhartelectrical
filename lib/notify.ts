import { BUSINESS } from './config'

// ── Email (Resend) and SMS (Twilio). Everything is optional: with no keys set
// these quietly do nothing, so the site still works in development.

export type Attachment = { filename: string; content: Buffer | Uint8Array }

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export function emailHtml(heading: string, lines: string[]) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#dc2626;padding:18px 24px;color:#fff;font-weight:800;font-size:16px">${esc(BUSINESS.name)}</td></tr>
<tr><td style="padding:24px;color:#111;font-size:15px;line-height:1.55">
<h2 style="margin:0 0 14px;font-size:20px">${esc(heading)}</h2>
${lines.map(l => `<p style="margin:0 0 12px">${esc(l)}</p>`).join('')}
</td></tr>
<tr><td style="padding:16px 24px;background:#fafafa;color:#6b7280;font-size:12px">${esc(BUSINESS.name)} · ${esc(BUSINESS.phone)} · ${esc(BUSINESS.email)}</td></tr>
</table></td></tr></table></body></html>`
}

export async function sendEmail(opts: {
  to: string; subject: string; text: string; html?: string; attachments?: Attachment[]; replyTo?: string
}): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM
  if (!key || !from) return { ok: false, error: 'Email is not configured (RESEND_API_KEY / RESEND_FROM)' }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: opts.to, subject: opts.subject, text: opts.text, html: opts.html,
        reply_to: opts.replyTo ?? process.env.NOTIFY_EMAIL ?? BUSINESS.email,
        attachments: opts.attachments?.map(a => ({ filename: a.filename, content: Buffer.from(a.content).toString('base64') })),
      }),
    })
    if (!res.ok) return { ok: false, error: `Email provider said ${res.status}` }
    return { ok: true }
  } catch (e) {
    console.error('sendEmail failed', e)
    return { ok: false, error: 'Could not reach email provider' }
  }
}

/** UK numbers only: 07xxx -> +447xxx. Returns null if it doesn't look like a mobile we can text. */
export function normalisePhone(raw?: string | null) {
  if (!raw) return null
  const d = raw.replace(/[^\d+]/g, '')
  if (/^\+447\d{9}$/.test(d)) return d
  if (/^447\d{9}$/.test(d)) return '+' + d
  if (/^07\d{9}$/.test(d)) return '+44' + d.slice(1)
  return null
}

export async function sendSms(to: string | null | undefined, body: string): Promise<{ ok: boolean; error?: string }> {
  const sid = process.env.TWILIO_ACCOUNT_SID, token = process.env.TWILIO_AUTH_TOKEN, from = process.env.TWILIO_FROM
  const num = normalisePhone(to)
  if (!sid || !token || !from) return { ok: false, error: 'SMS is not configured' }
  if (!num) return { ok: false, error: 'No valid UK mobile number' }
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: num, From: from, Body: body.slice(0, 600) }),
    })
    return res.ok ? { ok: true } : { ok: false, error: `SMS provider said ${res.status}` }
  } catch (e) {
    console.error('sendSms failed', e)
    return { ok: false, error: 'Could not reach SMS provider' }
  }
}

/** Alert the business owner by email and text. */
export async function notifyOwner(subject: string, text: string) {
  const to = process.env.NOTIFY_EMAIL
  await Promise.all([
    to ? sendEmail({ to, subject, text, html: emailHtml(subject, text.split('\n').filter(Boolean)) }) : null,
    process.env.NOTIFY_PHONE ? sendSms(process.env.NOTIFY_PHONE, `${subject}\n${text}`.slice(0, 300)) : null,
  ])
}

type Person = { name: string; email?: string | null; phone?: string | null }

export async function sendBookingConfirmation(p: Person, when: string) {
  const first = p.name.split(' ')[0]
  const text = `Hi ${first}, your free site visit with ${BUSINESS.name} is booked for ${when}. If you need to change it please call ${BUSINESS.phone}.`
  await Promise.all([
    p.email ? sendEmail({ to: p.email, subject: `Your site visit is booked: ${when}`, text, html: emailHtml('Your site visit is booked', [`Hi ${first},`, `We've booked your free site visit for ${when}.`, `If you need to change it, call us on ${BUSINESS.phone}.`]) }) : null,
    process.env.SMS_CUSTOMERS === 'true' ? sendSms(p.phone, text) : null,
  ])
}

export async function sendVisitReminder(p: Person, when: string) {
  const first = p.name.split(' ')[0]
  const text = `Reminder: your site visit with ${BUSINESS.name} is tomorrow, ${when}. Need to rearrange? Call ${BUSINESS.phone}.`
  await Promise.all([
    p.email ? sendEmail({ to: p.email, subject: `Reminder: site visit tomorrow, ${when}`, text, html: emailHtml('Site visit tomorrow', [`Hi ${first},`, `Just a reminder that we're visiting tomorrow: ${when}.`, `Need to rearrange? Call ${BUSINESS.phone}.`]) }) : null,
    process.env.SMS_CUSTOMERS === 'true' ? sendSms(p.phone, text) : null,
  ])
}
