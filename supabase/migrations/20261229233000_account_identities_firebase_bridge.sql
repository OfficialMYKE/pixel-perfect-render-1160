-- Puente entre cuentas Firebase (login) y usuarios de Supabase Auth (datos y RLS).
create table if not exists public.account_identities (
  firebase_uid text primary key,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  provider text,
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create index if not exists account_identities_email_lower_idx
  on public.account_identities (lower(email));

alter table public.account_identities enable row level security;

revoke all on table public.account_identities from public, anon, authenticated;
grant select, insert, update, delete on table public.account_identities to service_role;

-- Búsqueda de un usuario de Supabase por correo; solo la usa el servidor (service_role).
create or replace function public.account_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where lower(u.email) = lower(btrim(coalesce(p_email, '')))
    and coalesce(p_email, '') <> ''
  limit 1;
$$;

revoke all on function public.account_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.account_user_id_by_email(text) to service_role;
