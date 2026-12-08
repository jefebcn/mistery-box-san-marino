-- Mistery Box San Marino: schema iniziale.
--
-- Sicurezza: tutte le tabelle hanno RLS attivo e nessuna policy, quindi con la chiave
-- pubblica non si legge né si scrive nulla direttamente. Il sito passa solo dalle
-- funzioni qui sotto (security definer). Le funzioni admin_* richiedono il token admin,
-- di cui nel database c'è solo l'hash.

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── Tabelle ─────────────────────────

create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.drops (
  id uuid primary key default gen_random_uuid(),
  number int not null unique check (number > 0),
  title text not null,
  status text not null default 'in_arrivo' check (status in ('in_arrivo', 'aperto', 'sold_out')),
  opens_at timestamptz not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.drop_tiers (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.drops (id) on delete cascade,
  key text not null check (key in ('base', 'plus', 'premium')),
  name text not null,
  price_cents int not null check (price_cents >= 0),
  contents text not null default '',
  stock_total int not null default 0 check (stock_total >= 0),
  stock_left int not null default 0 check (stock_left >= 0),
  has_clothing boolean not null default true,
  sort int not null default 0,
  unique (drop_id, key)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  drop_id uuid references public.drops (id),
  channel text not null check (channel in ('online', 'negozio')),
  fulfillment text not null check (fulfillment in ('spedizione', 'ritiro_pepitos', 'ritiro_mik', 'banco_pepitos', 'banco_mik')),
  status text not null default 'in_attesa_pagamento'
    check (status in ('in_attesa_pagamento', 'pagato', 'spedito', 'pronto_ritiro', 'consegnato', 'annullato')),
  customer_name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  postal_code text not null default '',
  province text not null default '',
  country text not null default '',
  notes text not null default '',
  subtotal_cents int not null default 0,
  discount_cents int not null default 0,
  shipping_cents int not null default 0,
  total_cents int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_drop_idx on public.orders (drop_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  tier_id uuid references public.drop_tiers (id),
  tier_name text not null,
  qty int not null check (qty > 0),
  unit_price_cents int not null,
  size text,
  fit text
);
create index order_items_order_idx on public.order_items (order_id);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default '',
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table public.catalog_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('occhiali', 'abbigliamento', 'accessori')),
  note text not null default '',
  image_url text,
  art text not null default 'occhiali-sole',
  bg text not null default 'giallo',
  sort int not null default 0,
  active boolean not null default true
);

-- "Cosa c'era dentro": i prodotti usciti nei drop passati
create table public.reveals (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.drops (id) on delete cascade,
  title text not null,
  note text not null default '',
  image_url text,
  sort int not null default 0
);

create table public.admin_tokens (
  token_hash text primary key,
  created_at timestamptz not null default now()
);

alter table public.settings enable row level security;
alter table public.drops enable row level security;
alter table public.drop_tiers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.subscribers enable row level security;
alter table public.catalog_products enable row level security;
alter table public.reveals enable row level security;
alter table public.admin_tokens enable row level security;

-- ───────────────────────── Funzioni pubbliche ─────────────────────────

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
        'hasClothing', t.has_clothing
      ) order by t.sort, t.price_cents)
      from public.drop_tiers t where t.drop_id = d.id
    ), '[]'::jsonb)
  );
$$;

-- Drop attuale = quello con il numero più alto
create or replace function public.get_current_drop()
returns jsonb language sql stable security definer set search_path = public as $$
  select public._drop_json(d) from public.drops d order by d.number desc limit 1;
$$;

create or replace function public.get_settings()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from public.settings;
$$;

create or replace function public.list_catalog()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name, 'category', c.category, 'note', c.note,
    'imageUrl', c.image_url, 'art', c.art, 'bg', c.bg
  ) order by c.sort, c.name), '[]'::jsonb)
  from public.catalog_products c where c.active;
$$;

-- Drop passati con i loro reveal (escluso quello ancora in corso)
create or replace function public.list_reveals()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'number')::int desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', d.id, 'number', d.number, 'title', d.title,
      'opensAt', to_char(d.opens_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('id', r.id, 'title', r.title, 'note', r.note, 'imageUrl', r.image_url) order by r.sort)
        from public.reveals r where r.drop_id = d.id
      ), '[]'::jsonb)
    ) as x
    from public.drops d
    where exists (select 1 from public.reveals r where r.drop_id = d.id)
  ) s;
$$;

create or replace function public.subscribe(p_email text, p_source text default '')
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_email text := lower(trim(p_email));
begin
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or length(v_email) > 200 then
    raise exception 'EMAIL_NON_VALIDA';
  end if;
  insert into public.subscribers (email, source) values (v_email, left(coalesce(p_source, ''), 40))
  on conflict (email) do update set unsubscribed_at = null;
end;
$$;

-- Calcola subtotale, sconto quantità e spedizione con le regole in settings.
create or replace function public._order_totals(p_subtotal int, p_qty int, p_fulfillment text, p_country text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_ship jsonb := (select value from public.settings where key = 'shipping');
  v_disc jsonb := coalesce((select value from public.settings where key = 'discounts'), '[]'::jsonb);
  v_percent int := 0;
  v_discount int;
  v_shipping int := 0;
  r jsonb;
begin
  for r in select * from jsonb_array_elements(v_disc) loop
    if p_qty >= (r->>'min_qty')::int and (r->>'percent')::int > v_percent then
      v_percent := (r->>'percent')::int;
    end if;
  end loop;
  v_discount := round(p_subtotal * v_percent / 100.0);

  if p_fulfillment = 'spedizione' then
    if p_country = any (select jsonb_array_elements_text(v_ship->'it_countries')) then
      v_shipping := (v_ship->>'it_cents')::int;
    elsif p_country = any (select jsonb_array_elements_text(v_ship->'eu_countries')) then
      v_shipping := (v_ship->>'eu_cents')::int;
    else
      raise exception 'PAESE_NON_SERVITO';
    end if;
    if p_subtotal - v_discount >= (v_ship->>'free_over_cents')::int then
      v_shipping := 0;
    end if;
  end if;

  return jsonb_build_object(
    'subtotal', p_subtotal, 'discount', v_discount, 'discountPercent', v_percent,
    'shipping', v_shipping, 'total', p_subtotal - v_discount + v_shipping
  );
end;
$$;

-- Crea l'ordine e scala i pezzi in un'unica transazione:
-- online e banco usano lo stesso conteggio e non si vende mai due volte la stessa box.
create or replace function public._create_order(p jsonb, p_channel text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_drop public.drops;
  v_order_id uuid;
  v_code text;
  v_item jsonb;
  v_tier public.drop_tiers;
  v_qty int;
  v_total_qty int := 0;
  v_subtotal int := 0;
  v_fulfillment text := p->>'fulfillment';
  v_country text := upper(coalesce(p->>'country', ''));
  v_totals jsonb;
  v_status text;
begin
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'CARRELLO_VUOTO';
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

    -- blocca la riga: due acquisti contemporanei non possono superare i pezzi rimasti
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

    insert into public.order_items (order_id, tier_id, tier_name, qty, unit_price_cents, size, fit)
    values (v_order_id, v_tier.id, v_tier.name, v_qty, v_tier.price_cents,
      nullif(v_item->>'size', ''), nullif(v_item->>'fit', ''));

    v_total_qty := v_total_qty + v_qty;
    v_subtotal := v_subtotal + v_qty * v_tier.price_cents;
  end loop;

  v_totals := public._order_totals(v_subtotal, v_total_qty,
    case when v_fulfillment = 'spedizione' then 'spedizione' else 'ritiro' end, v_country);

  v_code := 'MB' || lpad(v_drop.number::text, 3, '0') || '-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 5));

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

create or replace function public.place_order(p_order jsonb)
returns jsonb language sql volatile security definer set search_path = public as $$
  select public._create_order(p_order, 'online');
$$;

-- Anteprima dei totali per il carrello (non scrive nulla)
create or replace function public.quote_order(p_items jsonb, p_fulfillment text, p_country text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_sub int := 0;
  v_qty int := 0;
  i jsonb;
  v_price int;
begin
  for i in select * from jsonb_array_elements(p_items) loop
    select price_cents into v_price from public.drop_tiers where id = (i->>'tier_id')::uuid;
    if v_price is not null then
      v_sub := v_sub + v_price * greatest(0, least(10, (i->>'qty')::int));
      v_qty := v_qty + greatest(0, least(10, (i->>'qty')::int));
    end if;
  end loop;
  return public._order_totals(v_sub, v_qty, case when p_fulfillment = 'spedizione' then 'spedizione' else 'ritiro' end, upper(coalesce(p_country, '')));
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────

revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.get_current_drop() to anon, authenticated;
grant execute on function public.get_settings() to anon, authenticated;
grant execute on function public.list_catalog() to anon, authenticated;
grant execute on function public.list_reveals() to anon, authenticated;
grant execute on function public.subscribe(text, text) to anon, authenticated;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.quote_order(jsonb, text, text) to anon, authenticated;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
