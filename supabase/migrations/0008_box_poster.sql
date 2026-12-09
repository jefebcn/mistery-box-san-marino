-- Mistery Box San Marino: box e taglie come nei poster del negozio.
--
-- 1. Taglie dalla XS alla XXL e vestibilità uomo, donna o unisex.
-- 2. Offerta 3 box: ogni livello può avere un "prezzo per 3" (es. Basic 20 €, 3 a 50 €).
--    Prende il posto dello sconto in percentuale su 2 e 3 box, che si spegne.
--    L'offerta vale per 3 box dello stesso livello, anche con taglie diverse.

alter table public.drop_tiers
  add column if not exists price3_cents int check (price3_cents is null or price3_cents >= 0);

-- niente più sconto in percentuale
update public.settings set value = '[]'::jsonb, updated_at = now() where key = 'discounts';

-- ───────────────────────── Drop in JSON ─────────────────────────

create or replace function public._drop_json(d public.drops)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', d.id,
    'number', d.number,
    'title', d.title,
    'status', d.status,
    'opensAt', to_char(d.opens_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'description', d.description,
    'tiers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'key', t.key, 'name', t.name, 'priceCents', t.price_cents,
        'contents', t.contents, 'stockTotal', t.stock_total, 'stockLeft', t.stock_left,
        'hasClothing', t.has_clothing, 'price3Cents', t.price3_cents
      ) order by t.sort, t.price_cents)
      from public.drop_tiers t where t.drop_id = d.id
    ), '[]'::jsonb)
  );
$$;

-- ───────────────────────── Totali ─────────────────────────
-- Il secondo parametro adesso è lo sconto già calcolato (offerta 3 box), non più la quantità.

drop function if exists public._order_totals(int, int, int, text, text);

create or replace function public._order_totals(
  p_box_subtotal int, p_box_discount int, p_other_subtotal int, p_fulfillment text, p_country text
)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_ship jsonb := (select value from public.settings where key = 'shipping');
  v_discount int := greatest(0, least(coalesce(p_box_discount, 0), p_box_subtotal));
  v_shipping int := 0;
  v_subtotal int := p_box_subtotal + p_other_subtotal;
begin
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
  -- Conta tutte le righe dello stesso tipo, anche con taglie diverse.
  select coalesce(sum((q.qty / 3) * greatest(0, 3 * t.price_cents - t.price3_cents)), 0)::int into v_box_discount
  from (
    select i.tier_id, sum(i.qty)::int as qty from public.order_items i
    where i.order_id = v_order_id and i.kind = 'box' group by i.tier_id
  ) q
  join public.drop_tiers t on t.id = q.tier_id
  where t.price3_cents is not null;

  v_totals := public._order_totals(v_box_subtotal, v_box_discount, v_other_subtotal,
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

-- ───────────────────────── Admin: salva drop ─────────────────────────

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
  v_price3 int;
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
    -- prezzo per 3 box: facoltativo, deve costare meno di 3 box singole
    v_price3 := nullif(v_tier->>'price3_cents', '')::int;
    if v_price3 is not null and (v_price3 < 0 or v_price3 >= 3 * v_price) then
      raise exception 'PREZZO_3_NON_VALIDO:%', coalesce(nullif(trim(v_tier->>'name'), ''), v_key);
    end if;

    if v_old.id is null then
      insert into public.drop_tiers (drop_id, key, name, price_cents, price3_cents, contents, stock_total, stock_left, has_clothing, sort)
      values (
        v_id, v_key, left(coalesce(nullif(trim(v_tier->>'name'), ''), initcap(v_key)), 40), v_price, v_price3,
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
        price3_cents = v_price3,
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

revoke execute on function public._order_totals(int, int, int, text, text) from public, anon, authenticated;
revoke execute on function public._create_order(jsonb, text) from public, anon, authenticated;
grant execute on function public.admin_save_drop(text, jsonb) to anon, authenticated;
