-- Mistery Box San Marino: protezione dei drop dai bot.
--
-- 1. Gli ordini si fanno solo dal sito: place_order (senza token) sparisce,
--    resta place_order_server, che vuole il token del server.
-- 2. Limiti: dallo stesso IP (salviamo solo la sua impronta) al massimo 5 ordini
--    in 10 minuti; per la stessa email al massimo 2 ordini non pagati aperti.
-- 3. Gli ordini online non pagati si annullano da soli dopo 48 ore e i pezzi
--    tornano disponibili. Il controllo parte quando qualcuno guarda il drop,
--    a ogni nuovo ordine e quando si apre l'admin.
-- I numeri si cambiano nella riga 'orders' della tabella settings.

insert into public.settings (key, value) values
  ('orders', jsonb_build_object(
    'unpaid_hours', 48,
    'max_per_client', 5,
    'client_window_minutes', 10,
    'max_unpaid_per_email', 2
  ))
on conflict (key) do nothing;

-- ───────────────────────── Tentativi di ordine ─────────────────────────

create table if not exists public.order_attempts (
  id bigint generated always as identity primary key,
  client_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists order_attempts_client_idx on public.order_attempts (client_hash, created_at desc);
alter table public.order_attempts enable row level security;
revoke all on public.order_attempts from anon, authenticated;

create index if not exists orders_unpaid_idx on public.orders (created_at)
  where status = 'in_attesa_pagamento' and channel = 'online';

-- ───────────────────────── Annullo dei non pagati ─────────────────────────

create or replace function public._expire_unpaid()
returns int language plpgsql volatile security definer set search_path = public as $$
declare
  v_hours int := coalesce(((select value from public.settings where key = 'orders')->>'unpaid_hours')::int, 48);
  v_count int;
begin
  -- un solo comando: se due visite arrivano insieme, i pezzi tornano una volta sola
  with expired as (
    update public.orders
    set status = 'annullato', updated_at = now(),
        notes = left(trim(notes || ' [annullato in automatico: non pagato in ' || v_hours || ' ore]'), 500)
    where status = 'in_attesa_pagamento' and channel = 'online'
      and created_at < now() - make_interval(hours => v_hours)
    returning id
  ), back as (
    select i.tier_id, sum(i.qty)::int as qty
    from public.order_items i join expired e on e.id = i.order_id
    where i.tier_id is not null
    group by i.tier_id
  ), restored as (
    update public.drop_tiers t
    set stock_left = least(t.stock_total, t.stock_left + back.qty)
    from back where t.id = back.tier_id
    returning t.id
  )
  select count(*) into v_count from expired;

  -- i tentativi più vecchi di un giorno non servono più
  delete from public.order_attempts where created_at < now() - interval '1 day';
  return v_count;
end;
$$;

-- ───────────────────────── Drop attuale ─────────────────────────
-- Prima di mostrare i pezzi rimasti, libera quelli degli ordini scaduti.

create or replace function public.get_current_drop()
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._expire_unpaid();
  return (select public._drop_json(d) from public.drops d order by d.number desc limit 1);
end;
$$;

-- ───────────────────────── Ordini ─────────────────────────

drop function if exists public.place_order(jsonb);
drop function if exists public.place_order_server(text, jsonb);

create or replace function public.place_order_server(p_token text, p_order jsonb, p_client text default '')
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_cfg jsonb := coalesce((select value from public.settings where key = 'orders'), '{}'::jsonb);
  v_client text := left(coalesce(p_client, ''), 128);
  v_email text := lower(trim(coalesce(p_order->>'email', '')));
begin
  perform public._require_admin(p_token);
  perform public._expire_unpaid();

  if v_client <> '' then
    if (select count(*) from public.order_attempts
        where client_hash = v_client
          and created_at > now() - make_interval(mins => coalesce((v_cfg->>'client_window_minutes')::int, 10))
       ) >= coalesce((v_cfg->>'max_per_client')::int, 5) then
      raise exception 'TROPPI_ORDINI';
    end if;
    insert into public.order_attempts (client_hash) values (v_client);
  end if;

  if v_email <> '' and (
    select count(*) from public.orders
    where lower(email) = v_email and status = 'in_attesa_pagamento' and channel = 'online'
  ) >= coalesce((v_cfg->>'max_unpaid_per_email')::int, 2) then
    raise exception 'TROPPI_ORDINI_APERTI';
  end if;

  return public._create_order(p_order, 'online');
end;
$$;

-- L'admin libera i pezzi scaduti ogni volta che apre la panoramica o gli ordini.
create or replace function public.admin_expire_unpaid(p_token text)
returns int language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return public._expire_unpaid();
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────

revoke execute on function public._expire_unpaid() from public, anon, authenticated;
revoke execute on function public.get_current_drop() from public;
grant execute on function public.get_current_drop() to anon, authenticated;
revoke execute on function public.place_order_server(text, jsonb, text) from public;
grant execute on function public.place_order_server(text, jsonb, text) to anon, authenticated;
revoke execute on function public.admin_expire_unpaid(text) from public;
grant execute on function public.admin_expire_unpaid(text) to anon, authenticated;
