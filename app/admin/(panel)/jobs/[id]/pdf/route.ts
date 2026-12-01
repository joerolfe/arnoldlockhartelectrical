import { requireAdmin } from '@/lib/auth'
import { loadDocument } from '@/lib/documents'
import { buildDocumentPdf } from '@/lib/pdf'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const type = new URL(req.url).searchParams.get('type') === 'invoice' ? 'invoice' : 'quote'
  const { supabase } = await requireAdmin()
  const loaded = await loadDocument(supabase, id, type)
  if (!loaded) return new Response('Not found', { status: 404 })
  const pdf = await buildDocumentPdf(loaded.doc)
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${loaded.doc.number}.pdf"`,
      'Cache-Control': 'no-store',
    },
  })
}
