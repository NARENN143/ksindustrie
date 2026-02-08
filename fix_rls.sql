-- Drop existing restricted policies
drop policy if exists "Enable all for authenticated users" on public.suppliers;
drop policy if exists "Enable all for authenticated users" on public.parts;
drop policy if exists "Enable all for authenticated users" on public.customers;
drop policy if exists "Enable all for authenticated users" on public.invoices;
drop policy if exists "Enable all for authenticated users" on public.invoice_items;
drop policy if exists "Enable all for authenticated users" on public.user_profiles;

-- Create permissive policies for development (Allows Public/Anon access)
create policy "Enable all for public" on public.suppliers for all using (true) with check (true);
create policy "Enable all for public" on public.parts for all using (true) with check (true);
create policy "Enable all for public" on public.customers for all using (true) with check (true);
create policy "Enable all for public" on public.invoices for all using (true) with check (true);
create policy "Enable all for public" on public.invoice_items for all using (true) with check (true);
create policy "Enable all for public" on public.user_profiles for all using (true) with check (true);
