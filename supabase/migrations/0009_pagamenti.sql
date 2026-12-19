-- Mistery Box San Marino: pagamenti e spedizione standard o express.
--
-- 1. Spedizione: Standard 6,90 € (72 ore) o Express 8,90 € (24/48 ore), stessi prezzi
--    in Italia, San Marino e Unione Europea. Sopra 140 € (dopo lo sconto) la Standard è gratis,
--    l'Express si paga sempre.
-- 2. Pagamento: PayPal (automatico, anche con carta) o bonifico (lo conferma l'admin).
--    Un ordine non pagato si annulla da solo: PayPal dopo 60 minuti, bonifico dopo 72 ore,
--    gli altri dopo 48 ore come prima.
-- 3. PayPal: il server salva il codice dell'ordine PayPal e segna l'ordine come pagato
--    solo se l'importo incassato è uguale al totale.
-- 4. Nuova email "pagato" (pagamento ricevuto).
--
-- I dati del conto per il bonifico NON sono nel database: stanno nelle variabili
-- d'ambiente di Vercel (il repository è pubblico).

-- ───────────────────────── Ordini ─────────────────────────

alter table public.orders
  add column if not exists shipping_method text not null default ''
    check (shipping_method in ('', 'standard', 'express')),
  add column if not exists payment_method text not null default ''
    check (payment_method in ('', 'paypal', 'bonifico', 'negozio')),
  add column if not exists paypal_order_id text not null default '',
  add column if not exists paid_at timestamptz;

create unique index if not exists orders_paypal_order_idx on public.orders (paypal_order_id) where paypal_order_id <> '';

-- quando un ordine diventa "pagato" (da PayPal o dall'admin) si segna l'ora
create or replace function public._orders_paid_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'pagato' and old.status is distinct from 'pagato' and new.paid_at is null then
    new.paid_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists orders_paid_at on public.orders;
create trigger orders_paid_at before update of status on public.orders
  for each row execute function public._orders_paid_at();

-- ───────────────────────── Impostazioni ─────────────────────────

update public.settings
set value = (value - 'it_cents' - 'eu_cents' - 'free_over_cents') || jsonb_build_object(
      'standard_cents', 690,
      'express_cents', 890,
      'free_standard_over_cents', 14000
    ),
    updated_at = now()
where key = 'shipping';

update public.settings
set value = value || jsonb_build_object('unpaid_hours_bonifico', 72, 'unpaid_minutes_paypal', 60),
    updated_at = now()
where key = 'orders';

-- ───────────────────────── Totali ─────────────────────────

drop function if exists public._order_totals(int, int, int, text, text);

create or replace function public._order_totals(
  p_box_subtotal int, p_box_discount int, p_other_subtotal int, p_fulfillment text, p_country text, p_shipping_method text
)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_ship jsonb := (select value from public.settings where key = 'shipping');
  v_discount int := greatest(0, least(coalesce(p_box_discount, 0), p_box_subtotal));
  v_shipping int := 0;
  v_subtotal int := p_box_subtotal + p_other_subtotal;
begin
  if p_fulfillment = 'spedizione' then
    if not (p_country = any (select jsonb_array_elements_text(v_ship->'it_countries'))
         or p_country = any (select jsonb_array_elements_text(v_ship->'eu_countries'))) then
      raise exception 'PAESE_NON_SERVITO';
    end if;
    if p_shipping_method = 'express' then
      v_shipping := (v_ship->>'express_cents')::int;
    elsif p_shipping_method = 'standard' then
      v_shipping := (v_ship->>'standard_cents')::int;
      if v_subtotal - v_discount >= (v_ship->>'free_standard_over_cents')::int then
        v_shipping := 0;
      end if;
    else
      raise exception 'SPEDIZIONE_NON_VALIDA';
    end if;
  end if;

  return jsonb_build_object(
    'subtotal', v_subtotal, 'discount', v_discount, 'discountPercent', 0,
    'shipping', v_shipping, 'total', v_subtotal - v_discount + v_shipping
  );
end;
$$;

-- ───────────────────────── Ordine ─────────────────────────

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
  v_box_discount int := 0;
  v_other_subtotal int := 0;
  v_fulfillment text := p->>'fulfillment';
  v_country text := upper(coalesce(p->>'country', ''));
  v_ship_method text := '';
  v_pay text := coalesce(p->>'payment_method', '');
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

  if v_fulfillment = 'spedizione' then
    v_ship_method := coalesce(nullif(p->>'shipping_method', ''), 'standard');
    if v_ship_method not in ('standard', 'express') then
      raise exception 'SPEDIZIONE_NON_VALIDA';
    end if;
  end if;

  if p_channel = 'negozio' then
    v_pay := 'negozio';
  elsif v_pay not in ('', 'paypal', 'bonifico') then
    raise exception 'PAGAMENTO_NON_VALIDO';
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
    address, city, postal_code, province, country, notes, shipping_method, payment_method)
  values (
    'tmp-' || gen_random_uuid(), p_channel, v_fulfillment,
    case when p_channel = 'negozio' then 'consegnato' else 'in_attesa_pagamento' end,
    left(coalesce(p->>'name', ''), 120), left(lower(coalesce(p->>'email', '')), 200), left(coalesce(p->>'phone', ''), 40),
    left(coalesce(p->>'address', ''), 200), left(coalesce(p->>'city', ''), 100), left(coalesce(p->>'postal_code', ''), 20),
    left(coalesce(p->>'province', ''), 60), case when v_fulfillment = 'spedizione' then v_country else '' end,
    left(coalesce(p->>'notes', ''), 500), v_ship_method, v_pay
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
      coalesce(v_item->>'size', '') not in ('XS', 'S', 'M', 'L', 'XL', 'XXL') or coalesce(v_item->>'fit', '') not in ('uomo', 'donna', 'unisex')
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

  -- offerta 3 box: ogni 3 box dello stesso tipo si pagano price3 invece di 3 × prezzo.
  select coalesce(sum((q.qty / 3) * greatest(0, 3 * t.price_cents - t.price3_cents)), 0)::int into v_box_discount
  from (
    select i.tier_id, sum(i.qty)::int as qty from public.order_items i
    where i.order_id = v_order_id and i.kind = 'box' group by i.tier_id
  ) q
  join public.drop_tiers t on t.id = q.tier_id
  where t.price3_cents is not null;

  v_totals := public._order_totals(v_box_subtotal, v_box_discount, v_other_subtotal,
    case when v_fulfillment = 'spedizione' then 'spedizione' else 'ritiro' end, v_country, v_ship_method);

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

-- ───────────────────────── Scadenza dei non pagati ─────────────────────────

-- minuti concessi per pagare, secondo il metodo
create or replace function public._unpaid_minutes(p_method text)
returns int language sql stable security definer set search_path = public as $$
  select case p_method
    when 'paypal' then coalesce((s.value->>'unpaid_minutes_paypal')::int, 60)
    when 'bonifico' then coalesce((s.value->>'unpaid_hours_bonifico')::int, 72) * 60
    else coalesce((s.value->>'unpaid_hours')::int, 48) * 60
  end
  from (select coalesce((select value from public.settings where key = 'orders'), '{}'::jsonb) as value) s;
$$;

create or replace function public._expire_unpaid()
returns int language plpgsql volatile security definer set search_path = public as $$
declare
  v_count int;
begin
  -- un solo comando: se due visite arrivano insieme, i pezzi tornano una volta sola
  with expired as (
    update public.orders
    set status = 'annullato', updated_at = now(),
        notes = left(trim(notes || ' [annullato in automatico: non pagato in tempo]'), 500)
    where status = 'in_attesa_pagamento' and channel = 'online'
      and created_at < now() - make_interval(mins => public._unpaid_minutes(payment_method))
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

-- ───────────────────────── Pagamento (solo dal server) ─────────────────────────

-- Dati per la pagina di pagamento di un ordine.
create or replace function public.order_payment_info(p_token text, p_code text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  o public.orders;
begin
  perform public._require_admin(p_token);
  perform public._expire_unpaid();
  select * into o from public.orders where code = upper(trim(p_code)) and channel = 'online';
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'id', o.id, 'code', o.code, 'status', o.status, 'fulfillment', o.fulfillment,
    'paymentMethod', o.payment_method, 'shippingMethod', o.shipping_method,
    'totalCents', o.total_cents, 'paypalOrderId', o.paypal_order_id,
    'expiresAt', to_char((o.created_at + make_interval(mins => public._unpaid_minutes(o.payment_method))) at time zone 'UTC',
      'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );
end;
$$;

-- Collega l'ordine PayPal appena creato. Solo per ordini PayPal ancora da pagare.
create or replace function public.order_set_paypal_id(p_token text, p_code text, p_paypal_id text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  perform public._require_admin(p_token);
  if coalesce(trim(p_paypal_id), '') = '' then
    raise exception 'PAYPAL_ID_MANCANTE';
  end if;
  update public.orders set paypal_order_id = left(trim(p_paypal_id), 64), updated_at = now()
  where code = upper(trim(p_code)) and channel = 'online'
    and status = 'in_attesa_pagamento' and payment_method = 'paypal';
  if not found then
    raise exception 'ORDINE_NON_PAGABILE';
  end if;
end;
$$;

-- Segna pagato un ordine PayPal dopo l'incasso. Va bene chiamarla due volte.
-- Restituisce l'id dell'ordine e se è appena diventato pagato.
create or replace function public.order_mark_paid_paypal(
  p_token text, p_paypal_id text, p_amount_cents int, p_capture_id text
)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  o public.orders;
begin
  perform public._require_admin(p_token);
  select * into o from public.orders
  where paypal_order_id = trim(p_paypal_id) and paypal_order_id <> '' for update;
  if not found then
    raise exception 'ORDINE_NON_TROVATO';
  end if;
  if o.status <> 'in_attesa_pagamento' then
    return jsonb_build_object('id', o.id, 'code', o.code, 'status', o.status, 'changed', false);
  end if;
  if p_amount_cents is distinct from o.total_cents then
    update public.orders set
      notes = left(trim(notes || ' [PayPal: importo ' || p_amount_cents || ' diverso dal totale, da controllare]'), 500),
      updated_at = now()
    where id = o.id;
    raise exception 'IMPORTO_DIVERSO';
  end if;
  update public.orders set
    status = 'pagato', paid_at = now(), updated_at = now(),
    notes = left(trim(notes || ' [PayPal ' || left(coalesce(p_capture_id, ''), 40) || ']'), 500)
  where id = o.id;
  return jsonb_build_object('id', o.id, 'code', o.code, 'status', 'pagato', 'changed', true);
end;
$$;

-- ───────────────────────── Ordini nell'admin ─────────────────────────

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
    'shippingMethod', o.shipping_method, 'paymentMethod', o.payment_method,
    'paidAt', case when o.paid_at is null then null
      else to_char(o.paid_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') end,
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

-- ───────────────────────── Email ─────────────────────────

alter table public.order_emails drop constraint if exists order_emails_kind_check;
alter table public.order_emails add constraint order_emails_kind_check
  check (kind in ('conferma', 'pagato', 'pronto_ritiro', 'spedito', 'annullato'));

create or replace function public.email_claim(p_token text, p_order uuid, p_kind text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  o public.orders;
  v_claimed int;
  v_minutes int;
begin
  perform public._require_admin(p_token);
  if p_kind not in ('conferma', 'pagato', 'pronto_ritiro', 'spedito', 'annullato') then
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

  v_minutes := public._unpaid_minutes(o.payment_method);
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
    'shipping_method', o.shipping_method,
    'payment_method', o.payment_method,
    'unpaid_minutes', v_minutes,
    'unpaid_hours', ceil(v_minutes / 60.0)::int,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', i.kind, 'name', i.tier_name, 'qty', i.qty, 'price', i.unit_price_cents, 'size', i.size, 'fit', i.fit
      ) order by i.kind, i.tier_name)
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  );
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────

revoke execute on function public._order_totals(int, int, int, text, text, text) from public, anon, authenticated;
revoke execute on function public._create_order(jsonb, text) from public, anon, authenticated;
revoke execute on function public._expire_unpaid() from public, anon, authenticated;
revoke execute on function public._unpaid_minutes(text) from public, anon, authenticated;
revoke execute on function public._order_json(public.orders) from public, anon, authenticated;
revoke execute on function public._orders_paid_at() from public, anon, authenticated;

revoke execute on function public.order_payment_info(text, text) from public;
grant execute on function public.order_payment_info(text, text) to anon, authenticated;
revoke execute on function public.order_set_paypal_id(text, text, text) from public;
grant execute on function public.order_set_paypal_id(text, text, text) to anon, authenticated;
revoke execute on function public.order_mark_paid_paypal(text, text, int, text) from public;
grant execute on function public.order_mark_paid_paypal(text, text, int, text) to anon, authenticated;
revoke execute on function public.email_claim(text, uuid, text) from public;
grant execute on function public.email_claim(text, uuid, text) to anon, authenticated;
