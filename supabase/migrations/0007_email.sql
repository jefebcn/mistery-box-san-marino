-- Mistery Box San Marino: registro delle email ai clienti (conferma, pronto ritiro, spedito, annullato).
--
-- Una riga per ordine e tipo di email: la stessa email non parte mai due volte.
-- Il server "prenota" l'invio (email_claim), manda l'email con Resend e poi la segna
-- come inviata (email_done) oppure toglie la prenotazione se l'invio fallisce (email_release).
-- email_pending dice al server quali email mancano: conferme perse nei primi 30 minuti
-- e annullamenti fatti dal database (ordini non pagati scaduti).
-- Tutto solo con il token del server, come gli ordini.

create table if not exists public.order_emails (
  order_id uuid not null references public.orders (id) on delete cascade,
  kind text not null check (kind in ('conferma', 'pronto_ritiro', 'spedito', 'annullato')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  provider_id text,
  primary key (order_id, kind)
);
alter table public.order_emails enable row level security;
revoke all on public.order_emails from anon, authenticated;

-- ───────────────────────── Prenota l'invio ─────────────────────────
-- Restituisce i dati per scrivere l'email, oppure null se non va mandata
-- (già inviata o in invio, ordine al banco, senza email, ordine inesistente).

create or replace function public.email_claim(p_token text, p_order uuid, p_kind text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  o public.orders;
  v_claimed int;
begin
  perform public._require_admin(p_token);
  if p_kind not in ('conferma', 'pronto_ritiro', 'spedito', 'annullato') then
    raise exception 'TIPO_EMAIL_NON_VALIDO';
  end if;

  select * into o from public.orders where id = p_order;
  if not found or o.channel <> 'online' or o.email = '' then
    return null;
  end if;

  -- una prenotazione rimasta a metà da più di 10 minuti (invio interrotto) si può rifare
  delete from public.order_emails
  where order_id = p_order and kind = p_kind and sent_at is null and created_at < now() - interval '10 minutes';

  insert into public.order_emails (order_id, kind) values (p_order, p_kind)
  on conflict do nothing;
  get diagnostics v_claimed = row_count;
  if v_claimed = 0 then
    return null;
  end if;

  return jsonb_build_object(
    'id', o.id,
    'code', o.code,
    'status', o.status,
    'fulfillment', o.fulfillment,
    'name', o.customer_name,
    'email', o.email,
    'address', o.address,
    'postal_code', o.postal_code,
    'city', o.city,
    'province', o.province,
    'country', o.country,
    'subtotal', o.subtotal_cents,
    'discount', o.discount_cents,
    'shipping', o.shipping_cents,
    'total', o.total_cents,
    'unpaid_hours', coalesce((select (value->>'unpaid_hours')::int from public.settings where key = 'orders'), 48),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', i.kind, 'name', i.tier_name, 'qty', i.qty, 'price', i.unit_price_cents, 'size', i.size, 'fit', i.fit
      ) order by i.kind, i.tier_name)
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  );
end;
$$;

-- ───────────────────────── Esito dell'invio ─────────────────────────

create or replace function public.email_done(p_token text, p_order uuid, p_kind text, p_provider_id text default '')
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  update public.order_emails
  set sent_at = now(), provider_id = nullif(left(coalesce(p_provider_id, ''), 100), '')
  where order_id = p_order and kind = p_kind;
end;
$$;

create or replace function public.email_release(p_token text, p_order uuid, p_kind text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  delete from public.order_emails where order_id = p_order and kind = p_kind and sent_at is null;
end;
$$;

-- ───────────────────────── Email che mancano ─────────────────────────
-- conferma: ordini online degli ultimi 30 minuti senza conferma (invio perso);
-- annullato: ordini annullati negli ultimi 10 giorni che avevano ricevuto la conferma
-- ma non l'avviso di annullamento (es. scaduti da soli dopo 48 ore).
-- Al massimo 20 per volta.

create or replace function public.email_pending(p_token text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  perform public._expire_unpaid();
  return coalesce((
    select jsonb_agg(jsonb_build_object('order_id', t.id, 'kind', t.kind))
    from (
      (select o.id, 'conferma' as kind
       from public.orders o
       where o.channel = 'online' and o.email <> '' and o.status <> 'annullato'
         and o.created_at > now() - interval '30 minutes'
         and not exists (select 1 from public.order_emails e where e.order_id = o.id and e.kind = 'conferma'))
      union all
      (select o.id, 'annullato'
       from public.orders o
       where o.channel = 'online' and o.status = 'annullato'
         and o.created_at > now() - interval '10 days'
         and exists (select 1 from public.order_emails e where e.order_id = o.id and e.kind = 'conferma' and e.sent_at is not null)
         and not exists (select 1 from public.order_emails e where e.order_id = o.id and e.kind = 'annullato'))
      limit 20
    ) t
  ), '[]'::jsonb);
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────

revoke execute on function public.email_claim(text, uuid, text) from public;
grant execute on function public.email_claim(text, uuid, text) to anon, authenticated;
revoke execute on function public.email_done(text, uuid, text, text) from public;
grant execute on function public.email_done(text, uuid, text, text) to anon, authenticated;
revoke execute on function public.email_release(text, uuid, text) from public;
grant execute on function public.email_release(text, uuid, text) to anon, authenticated;
revoke execute on function public.email_pending(text) from public;
grant execute on function public.email_pending(text) to anon, authenticated;
