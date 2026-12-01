export const BUSINESS = {
  name: 'Arnold Lockhart Electrical Ltd',
  phone: '07878 009694',
  phoneHref: 'tel:07878009694',
  email: 'contact@alhelectrical.co.uk',
  area: 'Burton-on-Trent, the Midlands and nationwide',
}

export const SERVICES = [
  'Domestic Electrical',
  'Commercial Electrical',
  'Fire Alarm Systems',
  'CCTV & Security',
  'Consumer Unit Upgrade',
  'EICR / Testing',
  'EV Charger Installation',
  'Air Con / Solar / Ventilation',
  'Other',
] as const

export const JOB_STATUSES = [
  { key: 'enquiry', label: 'Enquiry', color: 'bg-gray-500/20 text-gray-300' },
  { key: 'quoted', label: 'Quoted', color: 'bg-blue-500/20 text-blue-300' },
  { key: 'accepted', label: 'Accepted', color: 'bg-cyan-500/20 text-cyan-300' },
  { key: 'scheduled', label: 'Scheduled', color: 'bg-violet-500/20 text-violet-300' },
  { key: 'in_progress', label: 'In progress', color: 'bg-amber-500/20 text-amber-300' },
  { key: 'awaiting_parts', label: 'Awaiting parts', color: 'bg-orange-500/20 text-orange-300' },
  { key: 'completed', label: 'Completed', color: 'bg-emerald-500/20 text-emerald-300' },
  { key: 'invoiced', label: 'Invoiced', color: 'bg-pink-500/20 text-pink-300' },
  { key: 'paid', label: 'Paid', color: 'bg-green-500/20 text-green-300' },
  { key: 'cancelled', label: 'Cancelled', color: 'bg-red-500/20 text-red-300' },
] as const

export const LEAD_STATUSES = [
  { key: 'new', label: 'New', color: 'bg-red-500/20 text-red-300' },
  { key: 'contacted', label: 'Contacted', color: 'bg-blue-500/20 text-blue-300' },
  { key: 'visit_booked', label: 'Visit booked', color: 'bg-violet-500/20 text-violet-300' },
  { key: 'quoted', label: 'Quoted', color: 'bg-amber-500/20 text-amber-300' },
  { key: 'won', label: 'Won', color: 'bg-green-500/20 text-green-300' },
  { key: 'lost', label: 'Lost', color: 'bg-gray-500/20 text-gray-400' },
] as const

export const URGENCIES = ['emergency', 'asap', 'this_week', 'flexible'] as const
export const CERT_TYPES = [
  { key: 'none', label: 'None' },
  { key: 'EIC', label: 'EIC' },
  { key: 'EICR', label: 'EICR' },
  { key: 'minor_works', label: 'Minor Works' },
  { key: 'fire_alarm', label: 'Fire alarm cert' },
  { key: 'other', label: 'Other' },
] as const

// Site-visit booking rules used by the AI chat
export const BOOKING = {
  timezone: 'Europe/London',
  slotHours: [9, 11, 13, 15], // local start hours, 1 hour visits
  visitMinutes: 60,
  workDays: [1, 2, 3, 4, 5], // Mon-Fri
  daysAhead: 14,
  minLeadHours: 18,
}

// Company details printed on quotes and invoices. Set these in .env.local / Vercel
// so documents never go out with placeholders.
const env = (k: string, fallback: string) => process.env[k] || fallback
export const COMPANY = {
  legalName: env('COMPANY_NAME', 'Arnold Lockhart Electrical Ltd'),
  address: env('COMPANY_ADDRESS', 'Burton-on-Trent, Staffordshire').split('|'), // use | for line breaks
  companyNumber: env('COMPANY_NUMBER', ''),
  vatNumber: env('COMPANY_VAT_NUMBER', ''),
  vatRate: Number(env('VAT_RATE', '0')), // 0 if not VAT registered, 20 if registered
  bankName: env('BANK_ACCOUNT_NAME', ''),
  sortCode: env('BANK_SORT_CODE', ''),
  accountNumber: env('BANK_ACCOUNT_NUMBER', ''),
  paymentTermsDays: Number(env('PAYMENT_TERMS_DAYS', '14')),
  quoteValidDays: Number(env('QUOTE_VALID_DAYS', '30')),
  chaseQuoteAfterDays: 7,
  overdueAfterDays: 30,
}
