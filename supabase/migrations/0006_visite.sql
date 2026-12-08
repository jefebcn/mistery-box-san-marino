-- Mistery Box San Marino: contatore delle visite, senza cookie e senza servizi esterni.
--
-- Una riga per pagina vista. Il "visitatore" è un'impronta che cambia ogni giorno
-- (calcolata dal server con un segreto): niente IP salvati e nessun modo di seguire
-- qualcuno da un giorno all'altro. Le visite le scrive solo il nostro server (token),
-- l'admin le legge con il token. Le righe più vecchie di 12 mesi si cancellano da sole.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day date not null default (now() at time zone 'Europe/Rome')::date,
  path text not null,
  source text not null default 'diretto'
    check (source in ('instagram', 'tiktok', 'google', 'diretto', 'altro', 'interno')),
  device text not null default 'mobile' check (device in ('mobile', 'desktop')),
  country text not null default '',
  visitor text not null
);
create index if not exists page_views_day_idx on public.page_views (day);
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- ───────────────────────── Scrittura (solo dal server) ─────────────────────────

create or replace function public.track_view(p_token text, p_view jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_path text := left(coalesce(p_view->>'path', ''), 200);
  v_source text := coalesce(p_view->>'source', 'diretto');
  v_device text := coalesce(p_view->>'device', 'mobile');
  v_visitor text := left(coalesce(p_view->>'visitor', ''), 64);
begin
  perform public._require_admin(p_token);
  if v_path !~ '^/' or v_path like '/admin%' or v_visitor = '' then
    return;
  end if;
  if v_source not in ('instagram', 'tiktok', 'google', 'diretto', 'altro', 'interno') then v_source := 'altro'; end if;
  if v_device not in ('mobile', 'desktop') then v_device := 'mobile'; end if;

  insert into public.page_views (path, source, device, country, visitor)
  values (v_path, v_source, v_device, upper(left(coalesce(p_view->>'country', ''), 2)), v_visitor);

  -- dopo 12 mesi le visite si cancellano
  delete from public.page_views where day < (now() at time zone 'Europe/Rome')::date - 365;
end;
$$;

-- ───────────────────────── Lettura per l'admin ─────────────────────────
-- "Persone" = visitatori unici di ogni giorno, sommati sul periodo
-- (l'impronta cambia ogni giorno, quindi chi torna due giorni conta due volte).

create or replace function public.admin_traffic(p_token text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Europe/Rome')::date;
begin
  perform public._require_admin(p_token);
  return jsonb_build_object(
    'periods', (
      select jsonb_agg(jsonb_build_object('key', p.key, 'people', coalesce(x.people, 0), 'views', coalesce(x.views, 0)) order by p.ord)
      from (values ('oggi', 1, v_today, v_today), ('ieri', 2, v_today - 1, v_today - 1),
                   ('7giorni', 3, v_today - 6, v_today), ('30giorni', 4, v_today - 29, v_today)) as p(key, ord, d_from, d_to)
      left join lateral (
        select count(distinct (v.day, v.visitor)) as people, count(*) as views
        from public.page_views v where v.day between p.d_from and p.d_to
      ) x on true
    ),
    'daily', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'people', coalesce(x.people, 0), 'views', coalesce(x.views, 0)) order by d.day)
      from generate_series(v_today - 13, v_today, interval '1 day') as d(day)
      left join lateral (
        select count(distinct v.visitor) as people, count(*) as views
        from public.page_views v where v.day = d.day::date
      ) x on true
    ),
    'sources', coalesce((
      select jsonb_agg(jsonb_build_object('key', s.source, 'people', s.people) order by s.people desc)
      from (
        select source, count(distinct (day, visitor)) as people
        from public.page_views where day > v_today - 30 and source <> 'interno'
        group by source
      ) s
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(jsonb_build_object('path', t.path, 'views', t.views) order by t.views desc)
      from (
        select path, count(*) as views from public.page_views
        where day > v_today - 30 group by path order by count(*) desc limit 10
      ) t
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(jsonb_build_object('key', t.device, 'people', t.people) order by t.people desc)
      from (
        select device, count(distinct (day, visitor)) as people from public.page_views
        where day > v_today - 30 group by device
      ) t
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('key', t.country, 'people', t.people) order by t.people desc)
      from (
        select country, count(distinct (day, visitor)) as people from public.page_views
        where day > v_today - 30 group by country order by 2 desc limit 6
      ) t
    ), '[]'::jsonb),
    'orders30', (
      select count(*) from public.orders
      where channel = 'online' and status <> 'annullato'
        and (created_at at time zone 'Europe/Rome')::date > v_today - 30
    )
  );
end;
$$;

-- ───────────────────────── Permessi ─────────────────────────

revoke execute on function public.track_view(text, jsonb) from public;
grant execute on function public.track_view(text, jsonb) to anon, authenticated;
revoke execute on function public.admin_traffic(text) from public;
grant execute on function public.admin_traffic(text) to anon, authenticated;
