-- Server-only lookup used before creating an account (avoids duplicate
-- signups and confirmation-email quota). Not callable with anon/user keys.
create or replace function public.account_email_exists(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where lower(u.email) = lower(btrim(coalesce(p_email, '')))
      and coalesce(p_email, '') <> ''
  );
$$;

revoke all on function public.account_email_exists(text) from public;
revoke all on function public.account_email_exists(text) from anon, authenticated;
grant execute on function public.account_email_exists(text) to service_role;
