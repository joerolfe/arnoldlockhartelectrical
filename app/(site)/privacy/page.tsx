import { BUSINESS } from '@/lib/config'

export const metadata = { title: 'Privacy notice | Arnold Lockhart Electrical Ltd' }

export default function PrivacyPage() {
  const h = 'mt-10 mb-3 text-xl font-bold text-white'
  const p = 'text-gray-400 leading-relaxed mb-3'
  return (
    <div className="mx-auto max-w-3xl px-5 pb-24 pt-36">
      <h1 className="text-4xl font-black text-white">Privacy notice</h1>
      <p className={`${p} mt-4`}>How {BUSINESS.name} (&ldquo;we&rdquo;) uses your personal information when you contact us, use our website chat or hire us.</p>

      <h2 className={h}>What we collect</h2>
      <p className={p}>Your name, phone number, email address, postcode and address of the work, a description of the job, and the messages you send through our website form or chat assistant. For customers we also keep quotes, invoices, certificates and job notes.</p>

      <h2 className={h}>Why we use it</h2>
      <p className={p}>To reply to your enquiry, arrange site visits, quote, carry out the work, issue invoices and electrical certificates, and send booking confirmations and reminders. Our lawful bases are taking steps at your request before a contract, performing the contract, our legitimate interests in running the business, and legal obligations such as tax and electrical certification records.</p>

      <h2 className={h}>Our website chat assistant</h2>
      <p className={p}>The chat is an automated assistant powered by AI. Your messages are processed by our AI provider to generate replies and are saved with your enquiry so our team can follow up. Please don&apos;t share payment card details or other sensitive information in the chat.</p>

      <h2 className={h}>Who we share it with</h2>
      <p className={p}>Only service providers that help us run the business, acting on our instructions: website hosting, database, email and text messaging, and AI providers. We don&apos;t sell your data or use it for third-party marketing.</p>

      <h2 className={h}>How long we keep it</h2>
      <p className={p}>Enquiries that don&apos;t lead to work are kept for a limited period so we can follow up. Records for completed jobs, including invoices and certificates, are kept for as long as we need them for legal, tax and safety reasons.</p>

      <h2 className={h}>Your rights</h2>
      <p className={p}>You can ask to see, correct or delete your information, or object to how we use it. Contact us at {BUSINESS.email} or {BUSINESS.phone}. You can also complain to the Information Commissioner&apos;s Office at ico.org.uk.</p>
    </div>
  )
}
