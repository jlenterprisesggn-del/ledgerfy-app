-- ============================================================================
-- LEDGERFY.IN — Multi-Tenant PostgreSQL + Row-Level Security (RLS) Schema
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Organizations (Multi-tenant business workspaces)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text default '',
  gstin text not null,
  state_code char(2) not null default '06',
  phone text default '',
  email text default '',
  dispatch_address text default '',
  registered_address text default '',
  dispatch_pincode text default '122001',
  bank_name text default '',
  bank_account_no text default '',
  bank_ifsc text default '',
  upi_id text default '',
  invoice_prefix text not null default 'LF/26-27/',
  next_invoice_seq integer not null default 1,
  default_terms text default '1. Goods once sold will not be taken back.
2. Payment due within 15 days.',
  plan_tier text not null default 'free' check (plan_tier in ('free', 'starter', 'pro')),
  subscription_status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Organization Members (Maps Supabase Auth users to workspaces)
create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'staff')),
  created_at timestamptz not null default now(),
  unique(org_id, user_id)
);

-- 3. Parties (B2B & B2C Customers)
create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  legal_name text default '',
  gstin text default '',
  pan text default '',
  constitution text default '',
  state_code char(2) not null,
  phone text default '',
  email text default '',
  address text not null,
  pincode text not null,
  gstin_status text default '',
  gstin_verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Inventory / Product & Service Catalog (HSN/SAC)
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  category text not null default 'General',
  hsn_sac text not null,
  unit text not null default 'PCS',
  rate numeric(12,2) not null default 0,
  gst_rate numeric(5,2) not null default 18 check (gst_rate in (0, 5, 12, 18, 28)),
  stock_qty numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

-- 5. GST Invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  party_id uuid references public.parties(id) on delete set null,
  invoice_number text not null,
  doc_type text not null default 'Tax Invoice',
  invoice_date date not null default current_date,
  due_date date,
  po_number text default '',
  reverse_charge boolean not null default false,
  -- Snapshot of buyer at time of invoicing (immutable for GST audit compliance)
  buyer_name text not null,
  buyer_gstin text default '',
  buyer_state_code char(2) not null,
  buyer_address text not null,
  buyer_pincode text not null,
  buyer_phone text default '',
  -- Tax totals
  is_inter_state boolean not null default false,
  freight_amount numeric(12,2) not null default 0,
  freight_gst_rate numeric(5,2) not null default 18,
  taxable_total numeric(14,2) not null default 0,
  cgst_total numeric(14,2) not null default 0,
  sgst_total numeric(14,2) not null default 0,
  igst_total numeric(14,2) not null default 0,
  round_off numeric(8,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  -- Payment & EWB
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Partial', 'Paid')),
  paid_amount numeric(14,2) not null default 0,
  payment_ref text default '',
  ewb_required boolean not null default false,
  ewb_no text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  unique(org_id, invoice_number)
);

-- 6. Invoice Line Items
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  description text not null,
  hsn_sac text not null,
  qty numeric(12,3) not null,
  unit text not null default 'PCS',
  rate numeric(12,2) not null,
  discount_pct numeric(5,2) not null default 0,
  gst_rate numeric(5,2) not null default 18,
  taxable_value numeric(14,2) not null,
  tax_amount numeric(14,2) not null,
  line_total numeric(14,2) not null
);

-- 7. E-Way Bills (Rule 138 Part-A & Part-B)
create table if not exists public.eway_bills (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  ewb_no text not null,
  supply_type char(1) not null default 'O',
  sub_supply_type text not null default 'Supply',
  doc_type text not null default 'INV',
  doc_no text not null,
  doc_date date not null,
  from_pincode text not null,
  to_pincode text not null,
  to_gstin text not null default 'URP',
  to_name text not null,
  to_state_code char(2) not null,
  main_hsn text not null,
  taxable_value numeric(14,2) not null,
  cgst_value numeric(14,2) not null default 0,
  sgst_value numeric(14,2) not null default 0,
  igst_value numeric(14,2) not null default 0,
  total_value numeric(14,2) not null,
  -- Part-B Transport
  trans_mode text not null default '1',
  vehicle_type char(1) not null default 'R' check (vehicle_type in ('R', 'O')),
  vehicle_no text not null,
  distance_km integer not null,
  transporter_name text default '',
  transporter_id text default '',
  lr_no text default '',
  lr_date date,
  valid_days integer not null default 1,
  valid_until timestamptz not null,
  status text not null default 'Active' check (status in ('Active', 'Cancelled', 'Expired')),
  nic_raw_response jsonb default '{}'::jsonb,
  audit_history jsonb not null default '[]'::jsonb,
  generated_at timestamptz not null default now()
);

-- 8. Shared GSTIN Lookup Cache (Reduces GSP API billing costs)
create table if not exists public.gstin_lookup_cache (
  gstin char(15) primary key,
  legal_name text,
  trade_name text,
  status text,
  taxpayer_type text,
  state_code char(2),
  address text,
  pincode text,
  raw_payload jsonb not null default '{}'::jsonb,
  fetched_at timestamptz not null default now()
);

-- Indexes for fast queries
create index if not exists idx_invoices_org_date on public.invoices(org_id, invoice_date desc);
create index if not exists idx_eway_bills_org on public.eway_bills(org_id, generated_at desc);
create index if not exists idx_parties_org_gstin on public.parties(org_id, gstin);
create index if not exists idx_items_org on public.items(org_id);

-- Helper function for RLS
create or replace function public.is_org_member(target_org_id uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from public.organization_members
    where org_id = target_org_id and user_id = auth.uid()
  );
$$;

-- Enable Row-Level Security on all tenant tables
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.parties enable row level security;
alter table public.items enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.eway_bills enable row level security;

-- RLS Policies
create policy "Members view own org" on public.organizations
  for select using (public.is_org_member(id));
create policy "Owners update own org" on public.organizations
  for update using (public.is_org_member(id));

create policy "Members view own memberships" on public.organization_members
  for select using (user_id = auth.uid());

create policy "Tenant isolation: parties" on public.parties
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));

create policy "Tenant isolation: items" on public.items
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));

create policy "Tenant isolation: invoices" on public.invoices
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));

create policy "Tenant isolation: invoice_items" on public.invoice_items
  for all using (
    exists (select 1 from public.invoices i where i.id = invoice_id and public.is_org_member(i.org_id))
  );

create policy "Tenant isolation: eway_bills" on public.eway_bills
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
