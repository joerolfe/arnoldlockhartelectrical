import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib'
import { BUSINESS, COMPANY } from './config'

export type DocLine = { description: string; qty: number; unit_price: number }
export type DocData = {
  kind: 'quote' | 'invoice'
  number: string
  date: Date
  dueOrValid: Date
  jobRef: string
  title: string
  description?: string | null
  customer: { name: string; address?: string | null; postcode?: string | null; email?: string | null; phone?: string | null }
  siteAddress?: string | null
  lines: DocLine[]
  depositPaid: number
  vatRate: number
  certificate?: string | null
}

export function totals(lines: DocLine[], vatRate: number) {
  const net = Math.round(lines.reduce((s, l) => s + l.qty * l.unit_price, 0) * 100) / 100
  const vat = Math.round(net * vatRate) / 100
  return { net, vat, gross: Math.round((net + vat) * 100) / 100 }
}

// Standard PDF fonts only support Windows-1252, so swap anything else for "?"
const clean = (s: string) => s.replace(/[^\x20-\x7E -ÿ–—‘’“”•€]/g, '?').replace(/\s+/g, ' ')
const gbp = (n: number) => '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

const RED = rgb(0.863, 0.149, 0.149)
const INK = rgb(0.07, 0.07, 0.07)
const GREY = rgb(0.42, 0.45, 0.5)
const RULE = rgb(0.88, 0.89, 0.9)
const TINT = rgb(0.965, 0.965, 0.97)

export async function buildDocumentPdf(d: DocData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`${d.kind === 'quote' ? 'Quote' : 'Invoice'} ${d.number}`)
  pdf.setAuthor(COMPANY.legalName)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  const W = 595.28, H = 841.89, M = 48
  const isInvoice = d.kind === 'invoice'
  let page!: PDFPage
  let y = 0

  const wrap = (text: string, f: PDFFont, size: number, maxW: number) => {
    const out: string[] = []
    for (const para of clean(text).split(/\n/)) {
      let line = ''
      for (const word of para.split(' ')) {
        const test = line ? line + ' ' + word : word
        if (f.widthOfTextAtSize(test, size) > maxW && line) { out.push(line); line = word } else line = test
      }
      out.push(line)
    }
    return out
  }
  const text = (t: string, x: number, yy: number, size = 10, f = font, color = INK) =>
    page.drawText(clean(t), { x, y: yy, size, font: f, color })
  const right = (t: string, xr: number, yy: number, size = 10, f = font, color = INK) =>
    page.drawText(clean(t), { x: xr - f.widthOfTextAtSize(clean(t), size), y: yy, size, font: f, color })

  const footer = (n: number, total: number) => {
    const p = pdf.getPage(n)
    p.drawLine({ start: { x: M, y: 52 }, end: { x: W - M, y: 52 }, thickness: 0.5, color: RULE })
    const bits = [COMPANY.legalName, COMPANY.companyNumber && `Company no. ${COMPANY.companyNumber}`, COMPANY.vatNumber && `VAT no. ${COMPANY.vatNumber}`].filter(Boolean).join('  ·  ')
    p.drawText(clean(bits), { x: M, y: 38, size: 8, font, color: GREY })
    const pg = `Page ${n + 1} of ${total}`
    p.drawText(pg, { x: W - M - font.widthOfTextAtSize(pg, 8), y: 38, size: 8, font, color: GREY })
  }

  const newPage = (first: boolean) => {
    page = pdf.addPage([W, H])
    page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: RED })
    if (first) return
    text(COMPANY.legalName, M, H - 40, 11, bold)
    right(`${isInvoice ? 'INVOICE' : 'QUOTE'} ${d.number} (continued)`, W - M, H - 40, 9, font, GREY)
    y = H - 80
  }

  // ── Page 1 header ────────────────────────────────────────
  newPage(true)
  text(COMPANY.legalName, M, H - 52, 17, bold)
  let ay = H - 68
  for (const l of COMPANY.address) { text(l, M, ay, 9, font, GREY); ay -= 12 }
  text(`${BUSINESS.phone}  ·  ${BUSINESS.email}`, M, ay, 9, font, GREY)

  right(isInvoice ? 'INVOICE' : 'QUOTE', W - M, H - 54, 26, bold, RED)
  const meta: [string, string][] = [
    [isInvoice ? 'Invoice no.' : 'Quote no.', d.number],
    ['Date', fmtDate(d.date)],
    [isInvoice ? 'Payment due' : 'Valid until', fmtDate(d.dueOrValid)],
    ['Job ref', d.jobRef],
  ]
  let my = H - 74
  for (const [k, v] of meta) { right(v, W - M, my, 9.5, bold); right(k, W - M - 110, my, 9.5, font, GREY); my -= 14 }

  y = Math.min(ay, my) - 30

  // Bill to / Site
  const colW = (W - 2 * M - 20) / 2
  const boxTop = y
  text(isInvoice ? 'BILL TO' : 'PREPARED FOR', M, y, 8, bold, GREY)
  text('SITE ADDRESS', M + colW + 20, y, 8, bold, GREY)
  let ly = y - 14, ry = y - 14
  for (const l of [d.customer.name, ...(d.customer.address ? wrap(d.customer.address, font, 10, colW) : []), d.customer.postcode ?? '', d.customer.email ?? '', d.customer.phone ?? ''].filter(Boolean)) {
    text(l, M, ly, 10, l === d.customer.name ? bold : font); ly -= 13
  }
  const siteLines = wrap(d.siteAddress || 'As above', font, 10, colW)
  for (const l of siteLines) { text(l, M + colW + 20, ry, 10); ry -= 13 }
  y = Math.min(ly, ry) - 16
  void boxTop

  // Job title + scope
  text(d.title, M, y, 12, bold); y -= 16
  if (d.description) {
    for (const l of wrap(d.description, font, 9.5, W - 2 * M)) { text(l, M, y, 9.5, font, GREY); y -= 12.5 }
  }
  y -= 12

  // ── Table ────────────────────────────────────────────────
  const cDesc = M + 8, cQty = W - M - 190, cUnit = W - M - 105, cTot = W - M - 8
  const header = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: TINT })
    text('DESCRIPTION', cDesc, y, 8, bold, GREY)
    right('QTY', cQty + 20, y, 8, bold, GREY)
    right('UNIT PRICE', cUnit + 20, y, 8, bold, GREY)
    right('AMOUNT', cTot, y, 8, bold, GREY)
    y -= 26
  }
  header()
  for (const l of d.lines) {
    const rows = wrap(l.description, font, 10, cQty - cDesc - 30)
    const h = rows.length * 13 + 12
    if (y - h < 120) { newPage(false); header() }
    rows.forEach((r, i) => text(r, cDesc, y - i * 13, 10))
    right(String(l.qty), cQty + 20, y, 10)
    right(gbp(l.unit_price), cUnit + 20, y, 10)
    right(gbp(l.qty * l.unit_price), cTot, y, 10, bold)
    const lineY = y - (rows.length - 1) * 13 - 8
    page.drawLine({ start: { x: M, y: lineY }, end: { x: W - M, y: lineY }, thickness: 0.5, color: RULE })
    y = lineY - 16
  }

  // ── Totals ───────────────────────────────────────────────
  const t = totals(d.lines, d.vatRate)
  const balance = isInvoice ? Math.max(0, t.gross - d.depositPaid) : t.gross
  const need = 70 + (isInvoice ? 150 : 90)
  if (y < need) { newPage(false) }
  y -= 14
  const tl = W - M - 190
  const row = (label: string, val: string, strong = false) => {
    text(label, tl, y, strong ? 11 : 10, strong ? bold : font, strong ? INK : GREY)
    right(val, W - M - 8, y, strong ? 12 : 10, strong ? bold : font)
    y -= strong ? 20 : 16
  }
  row('Subtotal', gbp(t.net))
  row(d.vatRate > 0 ? `VAT (${d.vatRate}%)` : 'VAT', d.vatRate > 0 ? gbp(t.vat) : 'Not applicable')
  page.drawLine({ start: { x: tl, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.5, color: RULE })
  row(isInvoice ? 'Total' : 'Total price', gbp(t.gross), true)
  if (isInvoice && d.depositPaid > 0) row('Deposit received', '-' + gbp(d.depositPaid))
  if (isInvoice) {
    y -= 12
    page.drawRectangle({ x: tl - 8, y: y - 8, width: W - M - tl + 8, height: 28, color: RED })
    text('BALANCE DUE', tl, y + 2, 10, bold, rgb(1, 1, 1))
    right(gbp(balance), W - M - 8, y + 1, 13, bold, rgb(1, 1, 1))
    y -= 40
  } else y -= 16

  // ── Notes / payment details ──────────────────────────────
  const note = (title: string, lines: string[]) => {
    text(title, M, y, 8, bold, GREY); y -= 13
    for (const l of lines) for (const r of wrap(l, font, 9.5, W - 2 * M)) { text(r, M, y, 9.5); y -= 12.5 }
    y -= 8
  }
  if (isInvoice) {
    const bank = [COMPANY.bankName && `Account name: ${COMPANY.bankName}`, COMPANY.sortCode && `Sort code: ${COMPANY.sortCode}`, COMPANY.accountNumber && `Account number: ${COMPANY.accountNumber}`, `Reference: ${d.number}`].filter(Boolean) as string[]
    if (y < 150) newPage(false)
    note('PAYMENT DETAILS', COMPANY.sortCode || COMPANY.accountNumber ? bank : [`Please contact us on ${BUSINESS.phone} for bank details.`, `Reference: ${d.number}`])
    note('TERMS', [`Payment is due within ${COMPANY.paymentTermsDays} days of the invoice date.`, d.certificate && d.certificate !== 'none' ? `Electrical certificate (${d.certificate}) issued on completion of work and payment.` : ''].filter(Boolean) as string[])
  } else {
    if (y < 150) newPage(false)
    note('TERMS', [
      `This quote is valid for ${COMPANY.quoteValidDays} days from the date above.`,
      'Price is based on the work described and a normal working site. Any additional work will be agreed with you before it starts.',
      d.certificate && d.certificate !== 'none' ? `An electrical certificate (${d.certificate}) will be issued on completion.` : '',
      'To accept, reply to this email or call us.',
    ].filter(Boolean) as string[])
  }

  const n = pdf.getPageCount()
  for (let i = 0; i < n; i++) footer(i, n)
  return pdf.save()
}
