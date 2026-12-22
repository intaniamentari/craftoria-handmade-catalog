-- Business details of each user. Email and password stay in Supabase Auth (auth.users),
-- which already keeps email unique and stores the password only as a secure hash.
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  business_name text not null check (business_name = btrim(business_name) and length(business_name) between 1 and 100),
  -- Indonesian number in international form, digits only: 62 then 8 to 13 digits (e.g. 6281234567890).
  whatsapp text not null check (whatsapp ~ '^62[0-9]{8,13}$'),
  created_at timestamptz not null default now()
);

-- "Rajut Indah" and "rajut indah" count as the same business name.
create unique index profiles_business_name_key on public.profiles (lower(business_name));
alter table public.profiles add constraint profiles_whatsapp_key unique (whatsapp);

alter table public.profiles enable row level security;
create policy "Own profile: read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Own profile: create" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "Own profile: change" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Deletes the signed-in user. Every table with user_id, and the profile, cascade from auth.users;
-- child tables cascade from their parents. Storage files are removed by the app first, through the Storage API.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
