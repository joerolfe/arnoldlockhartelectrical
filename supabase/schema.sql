-- Arnold & Lockhart Electrical: job tracker + lead capture schema
-- Run this in the Supabase SQL editor (once).

create extension if not exists pgcrypto;

-- ── Admins ──────────────────────────────────────────────────
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

-- ── Customers ───────────────────────────────────────────────
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  address text,
  postcode text,
  type text not null default 'domestic' check (type in ('domestic','commercial','landlord','other')),
  notes text,
  created_at timestamptz not null default now()
);

-- ── Leads (website form, AI chat, phone, manual) ────────────
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null default 'manual' check (source in ('chat','contact_form','phone','manual')),
  name text not null,
  email text,
  phone text,
  postcode text,
  address text,
  service text,
  description text,
  urgency text not null default 'flexible' check (urgency in ('emergency','asap','this_week','flexible')),
  status text not null default 'new' check (status in ('new','contacted','visit_booked','quoted','won','lost')),
  notes text,
  customer_id uuid references customers(id) on delete set null,
  job_id uuid,
  chat_session_id uuid
);

-- ── Jobs ────────────────────────────────────────────────────
create sequence if not exists job_ref_seq start 1001;

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('AL-' || nextval('job_ref_seq')),
  customer_id uuid references customers(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  title text not null,
  service text,
  status text not null default 'enquiry' check (status in
    ('enquiry','quoted','accepted','scheduled','in_progress','awaiting_parts','completed','invoiced','paid','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  address text,
  postcode text,
  description text,
  quote_amount numeric(10,2),
  deposit_paid numeric(10,2) not null default 0,
  final_amount numeric(10,2),
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  assigned_to text,
  cert_type text not null default 'none' check (cert_type in ('none','EIC','EICR','minor_works','fire_alarm','other')),
  cert_issued boolean not null default false,
  invoice_number text,
  invoice_date date,
  paid_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table jobs add column if not exists quoted_at timestamptz;

alter table leads drop constraint if exists leads_job_fk;
alter table leads add constraint leads_job_fk foreign key (job_id) references jobs(id) on delete set null;

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists jobs_touch on jobs;
create trigger jobs_touch before update on jobs for each row execute function touch_updated_at();

-- ── Job notes + cost lines + activity ───────────────────────
create table if not exists job_notes (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  body text not null,
  author text,
  created_at timestamptz not null default now()
);

create table if not exists job_costs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  kind text not null default 'material' check (kind in ('material','labour','other')),
  description text not null,
  qty numeric(10,2) not null default 1,
  unit_cost numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

-- Customer-facing quote/invoice lines (job_costs above are INTERNAL costs)
create table if not exists job_lines (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  description text not null,
  qty numeric(10,2) not null default 1,
  unit_price numeric(10,2) not null default 0,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists job_activity (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);

-- ── Bookings (site visits, jobs, calls) ─────────────────────
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'site_visit' check (kind in ('site_visit','job','call')),
  lead_id uuid references leads(id) on delete cascade,
  job_id uuid references jobs(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed','completed','cancelled','no_show')),
  notes text,
  reminder_sent boolean not null default false,
  created_at timestamptz not null default now()
);
-- one active site visit per start time (stops the chatbot double-booking a slot)
create unique index if not exists bookings_one_visit_per_slot
  on bookings (starts_at) where kind = 'site_visit' and status = 'confirmed';

-- ── AI chat transcripts ─────────────────────────────────────
create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  lead_id uuid references leads(id) on delete set null,
  messages jsonb not null default '[]'::jsonb
);

-- ── Row level security: only admins can read/write from the browser.
-- The public chat + contact form write through server routes using the service role key.
do $$
declare t text;
begin
  foreach t in array array['customers','leads','jobs','job_notes','job_costs','job_lines','job_activity','bookings','chat_sessions','admins']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "admin all" on %I', t);
    execute format('create policy "admin all" on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;

create index if not exists leads_status_idx on leads(status, created_at desc);
create index if not exists jobs_status_idx on jobs(status);
create index if not exists bookings_starts_idx on bookings(starts_at);

-- After creating your user in Supabase Auth, make them an admin:
--   insert into admins (user_id, name) select id, 'Owner' from auth.users where email = 'you@example.com';
