-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Suppliers Table
create table public.suppliers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  contact text,
  email text,
  gst_number text,
  pending_payment numeric default 0,
  created_at timestamptz default now()
);

-- 2. Parts Table
create table public.parts (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  part_no text unique not null,
  brand text,
  model text,
  category text,
  quantity integer default 0,
  purchase_price numeric default 0,
  selling_price numeric default 0,
  gst_percent numeric default 0,
  supplier_id uuid references public.suppliers(id),
  low_stock_threshold integer default 5,
  uom text,
  created_at timestamptz default now()
);

-- 3. Customers Table
create table public.customers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text,
  address text,
  gst_number text,
  vehicle_details text,
  loyalty_points integer default 0,
  created_at timestamptz default now()
);

-- 4. Invoices Table
create table public.invoices (
  id uuid primary key default uuid_generate_v4(),
  invoice_number text unique not null,
  invoice_date timestamptz default now(),
  customer_id uuid references public.customers(id),
  customer_name text, -- Denormalized for snapshots
  customer_address text, -- Denormalized
  customer_gst text, -- Denormalized
  sub_total numeric default 0,
  cgst_percent numeric default 0,
  cgst_amount numeric default 0,
  sgst_percent numeric default 0,
  sgst_amount numeric default 0,
  grand_total numeric default 0,
  amount_in_words text,
  cgst_in_words text,
  sgst_in_words text,
  payment_mode text check (payment_mode in ('CASH', 'UPI', 'CARD')),
  -- Metadata
  vendor_code text,
  purchase_order_no text,
  purchase_order_date date,
  bill_supply_no text,
  bill_supply_date date,
  service_accounting_code text,
  vehicle_no text,
  challan_no_date text,
  asn_no text,
  created_at timestamptz default now()
);

-- 5. Invoice Items Table
create table public.invoice_items (
  id uuid primary key default uuid_generate_v4(),
  invoice_id uuid references public.invoices(id) on delete cascade,
  part_id uuid references public.parts(id),
  part_no text, -- Denormalized
  description text,
  uom text,
  quantity integer not null,
  unit_rate numeric not null,
  total numeric not null
);

-- 6. User Profiles (for Role Management linked to Auth)
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  role text default 'STAFF' check (role in ('ADMIN', 'MANAGER', 'STAFF')),
  email text,
  created_at timestamptz default now()
);

-- Enable Row Level Security (RLS)
alter table public.suppliers enable row level security;
alter table public.parts enable row level security;
alter table public.customers enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.user_profiles enable row level security;

-- Create Policies (Allow everything for authenticated users for now)
create policy "Enable all for authenticated users" on public.suppliers for all using (auth.role() = 'authenticated');
create policy "Enable all for authenticated users" on public.parts for all using (auth.role() = 'authenticated');
create policy "Enable all for authenticated users" on public.customers for all using (auth.role() = 'authenticated');
create policy "Enable all for authenticated users" on public.invoices for all using (auth.role() = 'authenticated');
create policy "Enable all for authenticated users" on public.invoice_items for all using (auth.role() = 'authenticated');
create policy "Enable all for authenticated users" on public.user_profiles for all using (auth.role() = 'authenticated');

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (id, name, email, role)
  values (new.id, new.raw_user_meta_data->>'name', new.email, 'STAFF');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- --- SAAS MULTI-TENANCY MIGRATION ---

-- 1. Add user_id column to all tables
alter table public.suppliers add column if not exists user_id uuid references auth.users(id);
alter table public.parts add column if not exists user_id uuid references auth.users(id);
alter table public.customers add column if not exists user_id uuid references auth.users(id);
alter table public.invoices add column if not exists user_id uuid references auth.users(id);
alter table public.invoice_items add column if not exists user_id uuid references auth.users(id);

-- 2. Create Trigger Function to Auto-Assign User ID
create or replace function public.handle_new_record_user()
returns trigger as $$
begin
  new.user_id := auth.uid();
  return new;
end;
$$ language plpgsql security definer;

-- 3. Attach Trigger to Tables
create trigger on_insert_supplier before insert on public.suppliers for each row execute procedure public.handle_new_record_user();
create trigger on_insert_part before insert on public.parts for each row execute procedure public.handle_new_record_user();
create trigger on_insert_customer before insert on public.customers for each row execute procedure public.handle_new_record_user();
create trigger on_insert_invoice before insert on public.invoices for each row execute procedure public.handle_new_record_user();
create trigger on_insert_invoice_item before insert on public.invoice_items for each row execute procedure public.handle_new_record_user();

-- 4. Update RLS Policies for SaaS Isolation
-- Drop old "allow all" policies
drop policy if exists "Enable all for authenticated users" on public.suppliers;
drop policy if exists "Enable all for authenticated users" on public.parts;
drop policy if exists "Enable all for authenticated users" on public.customers;
drop policy if exists "Enable all for authenticated users" on public.invoices;
drop policy if exists "Enable all for authenticated users" on public.invoice_items;

-- Create strict SaaS policies (User can only see/edit their own data)
create policy "SaaS Isolation" on public.suppliers for all using (auth.uid() = user_id);
create policy "SaaS Isolation" on public.parts for all using (auth.uid() = user_id);
create policy "SaaS Isolation" on public.customers for all using (auth.uid() = user_id);
create policy "SaaS Isolation" on public.invoices for all using (auth.uid() = user_id);
create policy "SaaS Isolation" on public.invoice_items for all using (auth.uid() = user_id);

