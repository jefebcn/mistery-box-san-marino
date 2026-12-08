-- Mistery Box San Marino: funzioni dell'admin.
--
-- Ogni funzione admin_* vuole come primo argomento il token admin. Il token sta solo
-- nelle variabili d'ambiente di Vercel (ADMIN_API_TOKEN); nel database c'è il suo hash
-- SHA-256 nella tabella admin_tokens. Il browser non vede mai il token: lo usa il server
-- dopo aver controllato la sessione dell'admin.

create index if not exists orders_status_idx on public.orders (status);

create or replace function public._require_admin(p_token text)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if p_token is null or length(p_token) < 32 or not exists (
    select 1 from public.admin_tokens
    where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  ) then
    raise exception 'NON_AUTORIZZATO';
  end if;
end;
$$;

create or replace function public._order_json(o public.orders)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', o.id, 'code', o.code, 'channel', o.channel, 'fulfillment', o.fulfillment, 'status', o.status,
    'dropNumber', (select d.number from public.drops d where d.id = o.drop_id),
    'name', o.customer_name, 'email', o.email, 'phone', o.phone,
    'address', o.address, 'city', o.city, 'postalCode', o.postal_code, 'province', o.province,
    'country', o.country, 'notes', o.notes,
    'subtotalCents', o.subtotal_cents, 'discountCents', o.discount_cents,
    'shippingCents', o.shipping_cents, 'totalCents', o.total_cents,
    'createdAt', to_char(o.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tierName', i.tier_name, 'qty', i.qty, 'unitPriceCents', i.unit_price_cents,
        'size', i.size, 'fit', i.fit
      ) order by i.tier_name)
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  );
$$;

-- ───────────────────────── Panoramica ─────────────────────────

create or replace function public.admin_overview(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_drop public.drops;
begin
  perform public._require_admin(p_token);
  select * into v_drop from public.drops order by number desc limit 1;

  return jsonb_build_object(
    'drop', case when v_drop.id is null then null else public._drop_json(v_drop) end,
    'sold', coalesce((
      select jsonb_build_object(
        'online', coalesce(sum(i.qty) filter (where o.channel = 'online'), 0),
        'negozio', coalesce(sum(i.qty) filter (where o.channel = 'negozio'), 0)
      )
      from public.orders o join public.order_items i on i.order_id = o.id
      where o.drop_id = v_drop.id and o.status <> 'annullato'
    ), '{"online":0,"negozio":0}'::jsonb),
    'revenueCents', coalesce((
      select sum(total_cents) from public.orders
      where drop_id = v_drop.id and status not in ('annullato', 'in_attesa_pagamento')
    ), 0),
    'todo', jsonb_build_object(
      'waitingPayment', (select count(*) from public.orders where status = 'in_attesa_pagamento'),
      'toShip', (select count(*) from public.orders where status = 'pagato' and fulfillment = 'spedizione'),
      'toPrepare', (select count(*) from public.orders where status = 'pagato' and fulfillment in ('ritiro_pepitos', 'ritiro_mik')),
      'readyForPickup', (select count(*) from public.orders where status = 'pronto_ritiro')
    ),
    'subscribers', (select count(*) from public.subscribers where unsubscribed_at is null)
  );
end;
$$;

-- ───────────────────────── Drop ─────────────────────────

create or replace function public.admin_list_drops(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return coalesce((
    select jsonb_agg(public._drop_json(d) || jsonb_build_object(
      'orders', (select count(*) from public.orders o where o.drop_id = d.id and o.status <> 'annullato')
    ) order by d.number desc)
    from public.drops d
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_get_drop(p_token text, p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_drop public.drops;
begin
  perform public._require_admin(p_token);
  select * into v_drop from public.drops where id = p_id;
  if not found then
    return null;
  end if;
  return public._drop_json(v_drop);
end;
$$;

-- Crea o modifica un drop con i suoi livelli (base, plus, premium).
-- I pezzi rimasti seguono il totale: se porti i pezzi da 60 a 70, ne restano 10 in più.
-- Non si può scendere sotto i pezzi già venduti.
create or replace function public.admin_save_drop(p_token text, p_drop jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_id uuid := nullif(p_drop->>'id', '')::uuid;
  v_number int := nullif(p_drop->>'number', '')::int;
  v_title text := trim(coalesce(p_drop->>'title', ''));
  v_status text := coalesce(p_drop->>'status', 'in_arrivo');
  v_opens timestamptz := (p_drop->>'opens_at')::timestamptz;
  v_tier jsonb;
  v_key text;
  v_old public.drop_tiers;
  v_total int;
  v_price int;
  v_sold int;
  v_drop public.drops;
begin
  perform public._require_admin(p_token);

  if v_number is null then
    select coalesce(max(number), 0) + 1 into v_number from public.drops;
  end if;
  if v_number < 1 then
    raise exception 'NUMERO_NON_VALIDO';
  end if;
  if v_title = '' then
    v_title := 'Drop N° ' || lpad(v_number::text, 3, '0');
  end if;
  if v_status not in ('in_arrivo', 'aperto', 'sold_out') then
    raise exception 'STATO_NON_VALIDO';
  end if;
  if v_opens is null then
    raise exception 'DATA_MANCANTE';
  end if;
  if exists (select 1 from public.drops where number = v_number and id is distinct from v_id) then
    raise exception 'NUMERO_GIA_USATO';
  end if;

  if v_id is null then
    insert into public.drops (number, title, status, opens_at, description)
    values (v_number, left(v_title, 80), v_status, v_opens, left(coalesce(p_drop->>'description', ''), 600))
    returning id into v_id;
  else
    update public.drops set
      number = v_number, title = left(v_title, 80), status = v_status, opens_at = v_opens,
      description = left(coalesce(p_drop->>'description', description), 600)
    where id = v_id;
    if not found then
      raise exception 'DROP_NON_TROVATO';
    end if;
  end if;

  for v_tier in select * from jsonb_array_elements(coalesce(p_drop->'tiers', '[]'::jsonb)) loop
    v_key := v_tier->>'key';
    if v_key not in ('base', 'plus', 'premium') then
      raise exception 'LIVELLO_NON_VALIDO';
    end if;

    select * into v_old from public.drop_tiers where drop_id = v_id and key = v_key for update;

    -- livello spento: si toglie solo se non ha mai venduto
    if not coalesce((v_tier->>'active')::boolean, true) then
      if v_old.id is not null then
        if exists (select 1 from public.order_items where tier_id = v_old.id) then
          raise exception 'LIVELLO_CON_ORDINI:%', v_old.name;
        end if;
        delete from public.drop_tiers where id = v_old.id;
      end if;
      continue;
    end if;

    v_total := (v_tier->>'stock_total')::int;
    v_price := (v_tier->>'price_cents')::int;
    if v_total is null or v_total < 0 or v_total > 100000 or v_price is null or v_price < 0 or v_price > 10000000 then
      raise exception 'LIVELLO_NON_VALIDO';
    end if;

    if v_old.id is null then
      insert into public.drop_tiers (drop_id, key, name, price_cents, contents, stock_total, stock_left, has_clothing, sort)
      values (
        v_id, v_key, left(coalesce(nullif(trim(v_tier->>'name'), ''), initcap(v_key)), 40), v_price,
        left(coalesce(v_tier->>'contents', ''), 300), v_total, v_total,
        coalesce((v_tier->>'has_clothing')::boolean, true),
        case v_key when 'base' then 1 when 'plus' then 2 else 3 end
      );
    else
      v_sold := v_old.stock_total - v_old.stock_left;
      if v_total < v_sold then
        raise exception 'SOTTO_I_VENDUTI:%:%', v_old.name, v_sold;
      end if;
      update public.drop_tiers set
        name = left(coalesce(nullif(trim(v_tier->>'name'), ''), v_old.name), 40),
        price_cents = v_price,
        contents = left(coalesce(v_tier->>'contents', v_old.contents), 300),
        stock_total = v_total,
        stock_left = v_total - v_sold,
        has_clothing = coalesce((v_tier->>'has_clothing')::boolean, v_old.has_clothing)
      where id = v_old.id;
    end if;
  end loop;

  select * into v_drop from public.drops where id = v_id;
  return public._drop_json(v_drop);
end;
$$;

-- Si cancella solo un drop senza ordini (per sbagli di battitura).
create or replace function public.admin_delete_drop(p_token text, p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  if exists (select 1 from public.orders where drop_id = p_id) then
    raise exception 'DROP_CON_ORDINI';
  end if;
  delete from public.drops where id = p_id;
end;
$$;

-- ───────────────────────── Ordini ─────────────────────────

-- p_filter: { view: 'da_fare' | 'tutti' | <stato>, q: testo, channel: 'online' | 'negozio', limit, offset }
create or replace function public.admin_list_orders(p_token text, p_filter jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_view text := coalesce(nullif(p_filter->>'view', ''), 'da_fare');
  v_q text := nullif(trim(coalesce(p_filter->>'q', '')), '');
  v_channel text := nullif(p_filter->>'channel', '');
  v_limit int := least(greatest(coalesce((p_filter->>'limit')::int, 50), 1), 200);
  v_offset int := greatest(coalesce((p_filter->>'offset')::int, 0), 0);
  v_result jsonb;
begin
  perform public._require_admin(p_token);

  with filtered as (
    select o.* from public.orders o
    where (
      v_view = 'tutti'
      or (v_view = 'da_fare' and o.status in ('in_attesa_pagamento', 'pagato', 'pronto_ritiro'))
      or o.status = v_view
    )
    and (v_channel is null or o.channel = v_channel)
    and (
      v_q is null
      or o.code ilike '%' || v_q || '%'
      or o.customer_name ilike '%' || v_q || '%'
      or o.email ilike '%' || v_q || '%'
      or o.phone ilike '%' || v_q || '%'
    )
  )
  select jsonb_build_object(
    'total', (select count(*) from filtered),
    'orders', coalesce((
      select jsonb_agg(public._order_json(p) order by p.created_at desc)
      from (select * from filtered order by created_at desc limit v_limit offset v_offset) p
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

-- Cambia lo stato di un ordine. Se lo annulli, i pezzi tornano disponibili.
-- Un ordine annullato resta annullato: per rifarlo si crea un ordine nuovo.
create or replace function public.admin_set_order_status(p_token text, p_id uuid, p_status text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item record;
begin
  perform public._require_admin(p_token);
  if p_status not in ('in_attesa_pagamento', 'pagato', 'spedito', 'pronto_ritiro', 'consegnato', 'annullato') then
    raise exception 'STATO_NON_VALIDO';
  end if;

  select * into v_order from public.orders where id = p_id for update;
  if not found then
    raise exception 'ORDINE_NON_TROVATO';
  end if;
  if v_order.status = 'annullato' and p_status <> 'annullato' then
    raise exception 'ORDINE_ANNULLATO';
  end if;
  if p_status = 'spedito' and v_order.fulfillment <> 'spedizione' then
    raise exception 'STATO_NON_VALIDO';
  end if;
  if p_status = 'pronto_ritiro' and v_order.fulfillment not in ('ritiro_pepitos', 'ritiro_mik') then
    raise exception 'STATO_NON_VALIDO';
  end if;

  if p_status = 'annullato' and v_order.status <> 'annullato' then
    for v_item in
      select tier_id, sum(qty)::int as qty from public.order_items
      where order_id = p_id and tier_id is not null group by tier_id
    loop
      update public.drop_tiers
      set stock_left = least(stock_total, stock_left + v_item.qty)
      where id = v_item.tier_id;
    end loop;
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_id
  returning * into v_order;
  return public._order_json(v_order);
end;
$$;

-- Vendita al banco: stesso conteggio dei pezzi dell'online.
-- p_sale: { fulfillment: 'banco_pepitos' | 'banco_mik', items: [{ tier_id, qty, size?, fit? }], name?, email?, notes? }
create or replace function public.admin_counter_sale(p_token text, p_sale jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return public._create_order(p_sale, 'negozio');
end;
$$;

-- ───────────────────────── Iscritti ─────────────────────────

create or replace function public.admin_list_subscribers(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'email', s.email, 'source', s.source,
      'createdAt', to_char(s.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    ) order by s.created_at desc)
    from public.subscribers s where s.unsubscribed_at is null
  ), '[]'::jsonb);
end;
$$;

-- Cancella l'iscritto (richiesta di cancellazione o disiscrizione).
create or replace function public.admin_remove_subscriber(p_token text, p_email text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  delete from public.subscribers where email = lower(trim(p_email));
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────
-- Il server le chiama con la chiave pubblica: senza il token giusto rispondono NON_AUTORIZZATO.

revoke execute on function public._require_admin(text) from public, anon, authenticated;
revoke execute on function public._order_json(public.orders) from public, anon, authenticated;

grant execute on function public.admin_overview(text) to anon, authenticated;
grant execute on function public.admin_list_drops(text) to anon, authenticated;
grant execute on function public.admin_get_drop(text, uuid) to anon, authenticated;
grant execute on function public.admin_save_drop(text, jsonb) to anon, authenticated;
grant execute on function public.admin_delete_drop(text, uuid) to anon, authenticated;
grant execute on function public.admin_list_orders(text, jsonb) to anon, authenticated;
grant execute on function public.admin_set_order_status(text, uuid, text) to anon, authenticated;
grant execute on function public.admin_counter_sale(text, jsonb) to anon, authenticated;
grant execute on function public.admin_list_subscribers(text) to anon, authenticated;
grant execute on function public.admin_remove_subscriber(text, text) to anon, authenticated;
