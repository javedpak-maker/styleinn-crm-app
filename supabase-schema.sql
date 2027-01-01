-- ============================================================================
-- Style Inn Multi-Tenant Customer Management & Sales CRM
-- Supabase PostgreSQL Schema with Strict Row Level Security (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. COMPANIES (Multi-Tenant Root)
-- ----------------------------------------------------------------------------
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  owner_name text not null,
  owner_email text,
  phone text not null,
  address text not null default '',
  city text not null default '',
  logo_url text,
  owner_pin text not null default '1234',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. SALES REPS / PARTNERS
-- ----------------------------------------------------------------------------
create table if not exists public.sales_reps (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  phone text not null default '',
  commission_percent numeric not null default 10 check (commission_percent >= 0 and commission_percent <= 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_reps_company_id on public.sales_reps(company_id);

-- ----------------------------------------------------------------------------
-- 3. LEADS / OPPORTUNITIES
-- ----------------------------------------------------------------------------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  assigned_rep_id uuid references public.sales_reps(id) on delete set null,
  customer_name text not null,
  business_name text not null default '',
  phone text not null,
  email text default '',
  city text not null default '',
  source text not null default 'WhatsApp' check (source in ('WhatsApp', 'Facebook Ads', 'Cold Call', 'Referral', 'Website')),
  interested_in text not null default '',
  deal_value_pkr numeric not null default 0 check (deal_value_pkr >= 0),
  commission_pkr numeric not null default 0 check (commission_pkr >= 0),
  stage text not null default 'new' check (stage in ('new', 'contacted', 'demo', 'quoted', 'won', 'lost')),
  next_followup_date date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_company_id on public.leads(company_id);
create index if not exists idx_leads_stage on public.leads(company_id, stage);
create index if not exists idx_leads_followup on public.leads(company_id, next_followup_date);

-- Auto-update updated_at trigger
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. WHATSAPP TEMPLATES
-- ----------------------------------------------------------------------------
create table if not exists public.whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  message_body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_templates_company_id on public.whatsapp_templates(company_id);

-- ----------------------------------------------------------------------------
-- 5. HELPER FUNCTIONS FOR RLS
-- ----------------------------------------------------------------------------
create or replace function public.get_my_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.companies where owner_user_id = auth.uid() limit 1;
$$;

-- Optional: Replace 'admin@styleinn.co.uk' with your VITE_SUPER_ADMIN_EMAIL
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = lower('admin@styleinn.co.uk');
$$;

-- ----------------------------------------------------------------------------
-- 6. ENABLE ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.companies enable row level security;
alter table public.sales_reps enable row level security;
alter table public.leads enable row level security;
alter table public.whatsapp_templates enable row level security;

-- Companies policies: Owner sees own company; Super Admin manages all companies
drop policy if exists "companies_select_own_or_admin" on public.companies;
create policy "companies_select_own_or_admin"
  on public.companies for select
  using (owner_user_id = auth.uid() or public.is_super_admin());

drop policy if exists "companies_insert_admin" on public.companies;
create policy "companies_insert_admin"
  on public.companies for insert
  with check (public.is_super_admin() or owner_user_id = auth.uid());

drop policy if exists "companies_update_own_or_admin" on public.companies;
create policy "companies_update_own_or_admin"
  on public.companies for update
  using (owner_user_id = auth.uid() or public.is_super_admin())
  with check (owner_user_id = auth.uid() or public.is_super_admin());

drop policy if exists "companies_delete_admin" on public.companies;
create policy "companies_delete_admin"
  on public.companies for delete
  using (public.is_super_admin());

-- Sales reps policies: Strictly scoped to company_id
drop policy if exists "sales_reps_tenant_isolation" on public.sales_reps;
create policy "sales_reps_tenant_isolation"
  on public.sales_reps for all
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

-- Leads policies: Strictly scoped to company_id
drop policy if exists "leads_tenant_isolation" on public.leads;
create policy "leads_tenant_isolation"
  on public.leads for all
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

-- WhatsApp templates policies: Strictly scoped to company_id
drop policy if exists "whatsapp_templates_tenant_isolation" on public.whatsapp_templates;
create policy "whatsapp_templates_tenant_isolation"
  on public.whatsapp_templates for all
  using (company_id = public.get_my_company_id())
  with check (company_id = public.get_my_company_id());

-- ----------------------------------------------------------------------------
-- 7. DEFAULT WHATSAPP TEMPLATES TRIGGER FOR NEW COMPANIES
-- ----------------------------------------------------------------------------
create or replace function public.seed_default_whatsapp_templates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.whatsapp_templates (company_id, title, message_body) values
    (new.id, 'Intro', 'Assalam-o-Alaikum {name}! Thank you for contacting ' || new.name || '. We received your inquiry for {business} and would love to share tailored options with you. When is a good time for a quick 5-minute call?'),
    (new.id, 'Send Demo', 'Assalam-o-Alaikum {name}, here is the quick walkthrough & brochure for {business} as discussed. Please let us know if you would like to schedule a live site visit or online demo this week.'),
    (new.id, 'Gentle Follow-Up', 'Assalam-o-Alaikum {name}, hope you are doing well! Just following up on our recent conversation regarding {business}. Let us know if you have any questions — happy to help.'),
    (new.id, 'Quotation Reminder', 'Assalam-o-Alaikum {name}, sharing a quick reminder regarding the proposal we sent for {business}. Pricing is valid this week — let us know if you would like us to lock in your slot.');
  return new;
end;
$$;

drop trigger if exists trg_seed_whatsapp_templates on public.companies;
create trigger trg_seed_whatsapp_templates
  after insert on public.companies
  for each row execute function public.seed_default_whatsapp_templates();
