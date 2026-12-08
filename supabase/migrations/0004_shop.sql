-- Mistery Box San Marino: shop dei prodotti singoli.
--
-- Il catalogo dello shop arriva da mikstore.it (WooCommerce), non da questo database.
-- Qui salviamo solo gli ordini: il server controlla prezzo e disponibilità sul catalogo
-- e poi chiama place_order_server con il suo token. place_order (senza token) accetta
-- solo box: così nessuno può inventarsi il prezzo di un prodotto chiamando il database.
-- Lo sconto quantità vale solo sulle box; la spedizione gratis guarda il totale.

alter table public.order_items
  add column if not exists kind text not null default 'box' check (kind in ('box', 'prodotto')),
  add column if not exists product_ref text,
  add column if not exists image_url text;

-- ───────────────────────── Totali ─────────────────────────

drop function if exists public.quote_order(jsonb, text, text);
drop function if exists public._order_totals(int, int, text, text);

create or replace function public._order_totals(
  p_box_subtotal int, p_box_qty int, p_other_subtotal int, p_fulfillment text, p_country text
)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_ship jsonb := (select value from public.settings where key = 'shipping');
  v_disc jsonb := coalesce((select value from public.settings where key = 'discounts'), '[]'::jsonb);
  v_percent int := 0;
  v_discount int;
  v_shipping int := 0;
  v_subtotal int := p_box_subtotal + p_other_subtotal;
  r jsonb;
begin
  for r in select * from jsonb_array_elements(v_disc) loop
    if p_box_qty >= (r->>'min_qty')::int and (r->>'percent')::int > v_percent then
      v_percent := (r->>'percent')::int;
    end if;
  end loop;
  v_discount := round(p_box_subtotal * v_percent / 100.0);

  if p_fulfillment = 'spedizione' then
    if p_country = any (select jsonb_array_elements_text(v_ship->'it_countries')) then
      v_shipping := (v_ship->>'it_cents')::int;
    elsif p_country = any (select jsonb_array_elements_text(v_ship->'eu_countries')) then
      v_shipping := (v_ship->>'eu_cents')::int;
    else
      raise exception 'PAESE_NON_SERVITO';
    end if;
    if v_subtotal - v_discount >= (v_ship->>'free_over_cents')::int then
      v_shipping := 0;
    end if;
  end if;

  return jsonb_build_object(
    'subtotal', v_subtotal, 'discount', v_discount, 'discountPercent', v_percent,
    'shipping', v_shipping, 'total', v_subtotal - v_discount + v_shipping
  );
end;
$$;

-- ───────────────────────── Ordine ─────────────────────────
-- items: box     { tier_id, qty, size?, fit? }
--        prodotto { kind: 'prodotto', product_ref, name, unit_price_cents, qty, size?, image_url? }

create or replace function public._create_order(p jsonb, p_channel text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_drop public.drops;
  v_order_id uuid;
  v_code text;
  v_item jsonb;
  v_tier public.drop_tiers;
  v_qty int;
  v_price int;
  v_box_qty int := 0;
  v_box_subtotal int := 0;
  v_other_subtotal int := 0;
  v_fulfillment text := p->>'fulfillment';
  v_country text := upper(coalesce(p->>'country', ''));
  v_totals jsonb;
  v_status text;
begin
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'CARRELLO_VUOTO';
  end if;
  if jsonb_array_length(p->'items') > 30 then
    raise exception 'QUANTITA_NON_VALIDA';
  end if;

  if p_channel = 'online' and v_fulfillment not in ('spedizione', 'ritiro_pepitos', 'ritiro_mik') then
    raise exception 'CONSEGNA_NON_VALIDA';
  end if;
  if p_channel = 'negozio' and v_fulfillment not in ('banco_pepitos', 'banco_mik') then
    raise exception 'NEGOZIO_NON_VALIDO';
  end if;

  if p_channel = 'online' then
    if coalesce(trim(p->>'name'), '') = '' or coalesce(p->>'email', '') !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
      raise exception 'DATI_MANCANTI';
    end if;
    if v_fulfillment = 'spedizione' and (
      coalesce(trim(p->>'address'), '') = '' or coalesce(trim(p->>'city'), '') = ''
      or coalesce(trim(p->>'postal_code'), '') = '' or v_country = ''
    ) then
      raise exception 'INDIRIZZO_MANCANTE';
    end if;
  end if;

  insert into public.orders (code, channel, fulfillment, status, customer_name, email, phone,
    address, city, postal_code, province, country, notes)
  values (
    'tmp-' || gen_random_uuid(), p_channel, v_fulfillment,
    case when p_channel = 'negozio' then 'consegnato' else 'in_attesa_pagamento' end,
    left(coalesce(p->>'name', ''), 120), left(lower(coalesce(p->>'email', '')), 200), left(coalesce(p->>'phone', ''), 40),
    left(coalesce(p->>'address', ''), 200), left(coalesce(p->>'city', ''), 100), left(coalesce(p->>'postal_code', ''), 20),
    left(coalesce(p->>'province', ''), 60), case when v_fulfillment = 'spedizione' then v_country else '' end,
    left(coalesce(p->>'notes', ''), 500)
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p->'items') loop
    v_qty := (v_item->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 10 then
      raise exception 'QUANTITA_NON_VALIDA';
    end if;

    if coalesce(v_item->>'kind', 'box') = 'prodotto' then
      -- prodotto dello shop: prezzo e disponibilità li ha già controllati il server sul catalogo
      if p_channel <> 'online' then
        raise exception 'NEGOZIO_SOLO_BOX';
      end if;
      v_price := (v_item->>'unit_price_cents')::int;
      if coalesce(v_item->>'product_ref', '') = '' or coalesce(trim(v_item->>'name'), '') = ''
        or v_price is null or v_price < 0 or v_price > 10000000 then
        raise exception 'PRODOTTO_NON_VALIDO';
      end if;
      insert into public.order_items (order_id, kind, product_ref, tier_name, qty, unit_price_cents, size, image_url)
      values (v_order_id, 'prodotto', left(v_item->>'product_ref', 40), left(trim(v_item->>'name'), 120), v_qty, v_price,
        nullif(left(coalesce(v_item->>'size', ''), 40), ''), nullif(left(coalesce(v_item->>'image_url', ''), 400), ''));
      v_other_subtotal := v_other_subtotal + v_qty * v_price;
      continue;
    end if;

    -- box: blocca la riga, così due acquisti contemporanei non superano i pezzi rimasti
    select * into v_tier from public.drop_tiers where id = (v_item->>'tier_id')::uuid for update;
    if not found then
      raise exception 'BOX_NON_TROVATA';
    end if;

    select * into v_drop from public.drops where id = v_tier.drop_id;
    if v_drop.status = 'sold_out' then
      raise exception 'SOLD_OUT';
    end if;
    if p_channel = 'online' and v_drop.status = 'in_arrivo' and now() < v_drop.opens_at then
      raise exception 'DROP_NON_APERTO';
    end if;

    if v_tier.stock_left < v_qty then
      raise exception 'PEZZI_FINITI:%', v_tier.name;
    end if;

    if v_tier.has_clothing and p_channel = 'online' and (
      coalesce(v_item->>'size', '') not in ('S', 'M', 'L', 'XL') or coalesce(v_item->>'fit', '') not in ('uomo', 'donna')
    ) then
      raise exception 'TAGLIA_MANCANTE';
    end if;

    update public.drop_tiers set stock_left = stock_left - v_qty where id = v_tier.id;

    insert into public.order_items (order_id, kind, tier_id, tier_name, qty, unit_price_cents, size, fit)
    values (v_order_id, 'box', v_tier.id, v_tier.name, v_qty, v_tier.price_cents,
      nullif(v_item->>'size', ''), nullif(v_item->>'fit', ''));

    v_box_qty := v_box_qty + v_qty;
    v_box_subtotal := v_box_subtotal + v_qty * v_tier.price_cents;
  end loop;

  v_totals := public._order_totals(v_box_subtotal, v_box_qty, v_other_subtotal,
    case when v_fulfillment = 'spedizione' then 'spedizione' else 'ritiro' end, v_country);

  -- MB001-XXXXX per gli ordini con box, MS-XXXXXX per quelli solo shop
  v_code := case
    when v_drop.id is not null then 'MB' || lpad(v_drop.number::text, 3, '0') || '-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 5))
    else 'MS-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6))
  end;

  update public.orders set
    code = v_code,
    drop_id = v_drop.id,
    subtotal_cents = (v_totals->>'subtotal')::int,
    discount_cents = (v_totals->>'discount')::int,
    shipping_cents = (v_totals->>'shipping')::int,
    total_cents = (v_totals->>'total')::int
  where id = v_order_id
  returning status into v_status;

  return jsonb_build_object('id', v_order_id, 'code', v_code, 'status', v_status) || v_totals;
end;
$$;

-- ───────────────────────── Admin ─────────────────────────
-- La panoramica conta come "box vendute" solo le box, non i prodotti dello shop.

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
      where o.drop_id = v_drop.id and o.status <> 'annullato' and i.kind = 'box'
    ), '{"online":0,"negozio":0}'::jsonb),
    'revenueCents', coalesce((
      select sum(total_cents) from public.orders
      where drop_id = v_drop.id and status not in ('annullato', 'in_attesa_pagamento')
    ), 0),
    'shop', jsonb_build_object(
      'items', coalesce((
        select sum(i.qty) from public.orders o join public.order_items i on i.order_id = o.id
        where i.kind = 'prodotto' and o.status <> 'annullato'
      ), 0),
      'revenueCents', coalesce((
        select sum(i.qty * i.unit_price_cents) from public.orders o join public.order_items i on i.order_id = o.id
        where i.kind = 'prodotto' and o.status not in ('annullato', 'in_attesa_pagamento')
      ), 0)
    ),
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

-- Nelle righe degli ordini mostriamo anche il tipo (box o prodotto)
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
        'kind', i.kind, 'tierName', i.tier_name, 'qty', i.qty, 'unitPriceCents', i.unit_price_cents,
        'size', i.size, 'fit', i.fit, 'productRef', i.product_ref
      ) order by i.kind, i.tier_name)
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  );
$$;

-- ───────────────────────── Chi può ordinare cosa ─────────────────────────

-- Senza token: solo box (prezzi e pezzi li decide il database).
create or replace function public.place_order(p_order jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  if jsonb_typeof(p_order->'items') = 'array' and exists (
    select 1 from jsonb_array_elements(p_order->'items') i where coalesce(i->>'kind', 'box') <> 'box'
  ) then
    raise exception 'PRODOTTO_SOLO_DAL_SITO';
  end if;
  return public._create_order(p_order, 'online');
end;
$$;

-- Con il token del server: anche i prodotti dello shop, già controllati sul catalogo.
create or replace function public.place_order_server(p_token text, p_order jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  return public._create_order(p_order, 'online');
end;
$$;

revoke execute on function public._order_totals(int, int, int, text, text) from public, anon, authenticated;
revoke execute on function public._create_order(jsonb, text) from public, anon, authenticated;
revoke execute on function public._order_json(public.orders) from public, anon, authenticated;
grant execute on function public.admin_overview(text) to anon, authenticated;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.place_order_server(text, jsonb) to anon, authenticated;
