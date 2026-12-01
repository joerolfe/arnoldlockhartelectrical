This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Admin, job tracker and AI booking chat

1. Create a Supabase project, run `supabase/schema.sql` in the SQL editor.
2. Supabase Auth: create your user (email + password), then run
   `insert into admins (user_id, name) select id, 'Your name' from auth.users where email = 'you@example.com';`
3. Copy `.env.example` to `.env.local` and fill in the Supabase keys and `ANTHROPIC_API_KEY`
   (optional: `RESEND_API_KEY`, `RESEND_FROM`, `NOTIFY_EMAIL` for email alerts on new leads/bookings).
4. `npm run dev`, sign in at `/admin`. Same env vars go in Vercel.

Site-visit slots (days/hours) are set in `lib/config.ts` under `BOOKING`.

### Alerts, quotes and invoices

- Quotes/invoices: on a job, add lines under "Quote & invoice", then download the PDF or email it to the customer. Company, VAT and bank details come from the `COMPANY_*`, `VAT_RATE` and `BANK_*` env vars.
- Email (Resend) and text (Twilio) alerts are optional; see `.env.example`.
- `vercel.json` runs `/api/cron/daily` at 07:00 UTC: next-day visit reminders to customers and a morning summary to Arnold. Set `CRON_SECRET` in Vercel.
- The privacy notice at `/privacy` is a starting template: have Arnold confirm retention periods and providers before going live.
