-- Dati iniziali: regole di spedizione e sconti, primo drop, catalogo di esempio.
-- I valori devono restare allineati a src/content/site.ts (che li mostra sul sito).

insert into public.settings (key, value) values
  ('shipping', jsonb_build_object(
    'it_cents', 500,
    'eu_cents', 900,
    'free_over_cents', 14000,
    'it_countries', jsonb_build_array('IT', 'SM', 'VA'),
    'eu_countries', jsonb_build_array('AT','BE','BG','CY','HR','DK','EE','FI','FR','DE','GR','IE','LV','LT','LU','MT','NL','PL','PT','CZ','RO','SK','SI','ES','SE','HU')
  )),
  ('discounts', jsonb_build_array(
    jsonb_build_object('min_qty', 2, 'percent', 10),
    jsonb_build_object('min_qty', 3, 'percent', 15)
  ))
on conflict (key) do update set value = excluded.value, updated_at = now();

with d as (
  insert into public.drops (number, title, status, opens_at, description)
  values (1, 'Drop N° 001', 'in_arrivo', '2027-01-16 17:00:00 Europe/Rome',
    'La prima box dal Titano. Dentro: occhiali e streetwear scelti uno per uno. Cosa? Sorpresa.')
  on conflict (number) do nothing
  returning id
)
insert into public.drop_tiers (drop_id, key, name, price_cents, contents, stock_total, stock_left, has_clothing, sort)
select d.id, t.key, t.name, t.price, t.contents, t.stock, t.stock, true, t.sort
from d, (values
  ('base', 'Base', 2900, '1 pezzo a sorpresa: occhiali o un capo streetwear.', 60, 1),
  ('plus', 'Plus', 4900, '1 pezzo di livello più alto + un accessorio a sorpresa.', 40, 2),
  ('premium', 'Premium', 8900, '2 pezzi a sorpresa oppure 1 pezzo grosso. La box più piena.', 20, 3)
) as t(key, name, price, contents, stock, sort);

insert into public.catalog_products (name, category, note, art, bg, sort)
select * from (values
  ('Occhiali da sole', 'occhiali', 'Montature d''autore, lenti a specchio, forme oversize.', 'occhiali-sole', 'giallo', 1),
  ('Occhiali sportivi', 'occhiali', 'Wraparound, lenti colorate, vibe anni 2000.', 'occhiali-sport', 'rosa', 2),
  ('Montature da vista', 'occhiali', 'Da far montare con le tue lenti.', 'montatura', 'azzurro', 3),
  ('Felpe', 'abbigliamento', 'Hoodie e girocollo, anche oversize.', 'felpa', 'arancio', 4),
  ('T-shirt', 'abbigliamento', 'Grafiche, basic pesanti, boxy fit.', 'tshirt', 'crema', 5),
  ('Cappellini', 'accessori', 'Baseball cap e trucker.', 'cappellino', 'giallo', 6),
  ('Berretti', 'accessori', 'Beanie per l''inverno sul Titano.', 'beanie', 'rosa', 7),
  ('Calze', 'accessori', 'Colorate, in pacchi multipli.', 'calze', 'azzurro', 8),
  ('Marsupi e borse', 'accessori', 'Da portare a tracolla, ovunque.', 'marsupio', 'arancio', 9)
) as c(name, category, note, art, bg, sort)
where not exists (select 1 from public.catalog_products);
