-- ============================================================================
-- LEDGERFY v3 — Full Business Accounting Suite Migration
-- Run this in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Safe to run on top of 001_ledgerfy_schema.sql (uses IF NOT EXISTS)
-- ============================================================================

-- Add purchase_price & low_stock_alert to items
alter table public.items add column if not exists purchase_price numeric(12,2) not null default 0;
alter table public.items add column if not exists low_stock_alert numeric(12,2) not null default 10;

-- Add party_type (customer / supplier / both) to parties
alter table public.parties add column if not exists party_type text not null default 'customer' check (party_type in ('customer', 'supplier', 'both'));

-- 1. Purchase Bills (Supplier Invoices + Input Tax Credit / ITC)
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  party_id uuid references public.parties(id) on delete set null,
  bill_number text not null,
  bill_date date not null default current_date,
  supplier_name text not null,
  supplier_gstin text default '',
  supplier_state_code char(2) not null default '06',
  is_inter_state boolean not null default false,
  taxable_total numeric(14,2) not null default 0,
  cgst_itc numeric(14,2) not null default 0,
  sgst_itc numeric(14,2) not null default 0,
  igst_itc numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid', 'Partial', 'Paid')),
  paid_amount numeric(14,2) not null default 0,
  payment_mode text default 'Bank',
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  item_id uuid references public.items(id) on delete set null,
  description text not null,
  hsn_sac text not null default '4802',
  qty numeric(12,3) not null,
  unit text not null default 'PCS',
  rate numeric(12,2) not null,
  gst_rate numeric(5,2) not null default 18,
  taxable_value numeric(14,2) not null,
  tax_amount numeric(14,2) not null,
  line_total numeric(14,2) not null
);

-- 2. Daily Business Expenses & Cashbook
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  expense_date date not null default current_date,
  category text not null default 'Office & Pantry',
  title text not null,
  vendor_name text default '',
  amount numeric(14,2) not null,
  gst_amount numeric(14,2) not null default 0,
  payment_mode text not null default 'Cash' check (payment_mode in ('Cash', 'UPI', 'Bank', 'Card')),
  reference_no text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_purchases_org_date on public.purchases(org_id, bill_date desc);
create index if not exists idx_expenses_org_date on public.expenses(org_id, expense_date desc);

-- Enable RLS
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "Tenant isolation: purchases" on public.purchases;
create policy "Tenant isolation: purchases" on public.purchases
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));

drop policy if exists "Tenant isolation: purchase_items" on public.purchase_items;
create policy "Tenant isolation: purchase_items" on public.purchase_items
  for all using (
    exists (select 1 from public.purchases p where p.id = purchase_id and public.is_org_member(p.org_id))
  );

drop policy if exists "Tenant isolation: expenses" on public.expenses;
create policy "Tenant isolation: expenses" on public.expenses
  for all using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
