-- Mistery Box San Marino: avviso agli iscritti quando apre un drop.
--
-- drop_alerts tiene una riga per drop ed email: lo stesso iscritto non riceve mai
-- due volte l'avviso dello stesso drop, anche se il bottone viene premuto due volte.
-- Il server "prenota" un gruppo di iscritti (admin_alert_claim), manda le email con Resend
-- e, se l'invio fallisce, toglie la prenotazione (admin_alert_release) così si può riprovare.
-- Tutto solo con il token del server, come le altre funzioni admin.

create table if not exists public.drop_alerts (
  drop_id uuid not null references public.drops (id) on delete cascade,
  email text not null,
  sent_at timestamptz not null default now(),
  primary key (drop_id, email)
);
alter table public.drop_alerts enable row level security;
revoke all on public.drop_alerts from anon, authenticated;

-- Quanti iscritti attivi hanno già ricevuto l'avviso e quanti mancano.
create or replace function public.admin_alert_status(p_token text, p_drop uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return jsonb_build_object(
    'sent', (select count(*) from public.drop_alerts a where a.drop_id = p_drop),
    'pending', (
      select count(*) from public.subscribers s
      where s.unsubscribed_at is null
        and not exists (select 1 from public.drop_alerts a where a.drop_id = p_drop and a.email = s.email)
    )
  );
end;
$$;

-- Prenota fino a p_limit iscritti che non hanno ancora ricevuto l'avviso e restituisce le loro email.
create or replace function public.admin_alert_claim(p_token text, p_drop uuid, p_limit int default 100)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_emails jsonb;
begin
  perform public._require_admin(p_token);
  if not exists (select 1 from public.drops where id = p_drop) then
    raise exception 'DROP_NON_TROVATO';
  end if;

  with picked as (
    select s.email from public.subscribers s
    where s.unsubscribed_at is null
      and not exists (select 1 from public.drop_alerts a where a.drop_id = p_drop and a.email = s.email)
    order by s.created_at
    limit greatest(1, least(coalesce(p_limit, 100), 100))
  ), ins as (
    insert into public.drop_alerts (drop_id, email)
    select p_drop, email from picked
    on conflict do nothing
    returning email
  )
  select coalesce(jsonb_agg(email), '[]'::jsonb) into v_emails from ins;
  return v_emails;
end;
$$;

-- Toglie la prenotazione a chi non ha ricevuto l'email (invio fallito).
create or replace function public.admin_alert_release(p_token text, p_drop uuid, p_emails text[])
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  delete from public.drop_alerts where drop_id = p_drop and email = any (p_emails);
end;
$$;

grant execute on function public.admin_alert_status(text, uuid) to anon, authenticated;
grant execute on function public.admin_alert_claim(text, uuid, int) to anon, authenticated;
grant execute on function public.admin_alert_release(text, uuid, text[]) to anon, authenticated;
