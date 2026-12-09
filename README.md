# Mistery Box San Marino

Sito e-commerce delle box a sorpresa con occhiali e streetwear dal Titano.
**Sempre "Mistery" con la i.**

- Next.js 16 (App Router) su Vercel: ogni push su `main` va online, ogni branch ha la sua anteprima.
- Database Postgres su Supabase: drop, box, ordini, vendite in negozio, iscritti email.
- Design system nel file `src/app/globals.css` (colori, font, riquadri, pulsanti).

## Aggiornare il sito senza toccare il codice

Drop (data, ora, prezzi, quantità, stato), ordini, vendite al banco e iscritti si gestiscono
dalla pagina **/admin**, protetta da password.

Dati che cambiano raramente (social, negozi, costi di spedizione, sconti quantità, taglie):
`src/content/site.ts`.

## Stati del drop

| Stato | Quando | Colore |
| --- | --- | --- |
| in arrivo | prima della data: countdown | nero |
| aperto | dalla data e ora del drop (si apre da solo) | giallo |
| sold out | quando i pezzi finiscono o lo decide l'admin | arancio |

Per vedere la home negli altri stati, in anteprima: `/?stato=aperto` e `/?stato=sold_out`.

## Variabili d'ambiente (solo su Vercel, mai nel repository)

| Nome | A cosa serve |
| --- | --- |
| `SUPABASE_URL` | indirizzo del progetto Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | chiave pubblica Supabase (usata solo dal server) |
| `ADMIN_PASSWORD` | password della pagina admin |
| `ADMIN_API_TOKEN` | token che il server usa per le operazioni admin sul database |
| `SESSION_SECRET` | firma il cookie di accesso admin |
| `NEXT_PUBLIC_SITE_URL` | indirizzo pubblico del sito (per le anteprime social) |
| `MIKSTORE_URL` | indirizzo del negozio WooCommerce (es. `https://www.mikstore.it`) |
| `MIKSTORE_KEY` | chiave API WooCommerce di Mik Store, **solo lettura** |
| `MIKSTORE_SECRET` | segreto della chiave API WooCommerce |
| `RESEND_API_KEY` | chiave di Resend per le email ai clienti (segreta) |
| `EMAIL_FROM` | mittente delle email, es. `Mistery Box San Marino <ordini@tuodominio>` (dominio verificato su Resend) |
| `EMAIL_REPLY_TO` | facoltativa: dove arrivano le risposte dei clienti (se manca, l'email di Contatti) |

Senza le variabili Supabase il sito mostra dati di esempio.

## Shop

`/shop`, `/shop/<categoria>` (più `/shop/offerte`) e `/shop/prodotto/<slug>`.
Box e prodotti stanno nello stesso carrello e nello stesso ordine.

- **Catalogo**: con le variabili `MIKSTORE_*` prodotti, prezzi, saldi, foto, taglie e
  disponibilità arrivano da mikstore.it (API WooCommerce v3) e si aggiornano da soli ogni
  15 minuti. Senza chiavi si usa il catalogo di esempio in `src/content/shop.ts`.
- **Categorie**: in `src/content/shop.ts` si decide quali categorie di mikstore.it finiscono
  in quale categoria dello shop (`woo`) e quali non si mostrano (`excludedWooCategories`).
- **Prezzi sicuri**: alla conferma il server rilegge prezzo, disponibilità e taglia dal
  catalogo; quello che arriva dal browser non conta.
- **Offerta 3 box**: ogni box può avere un prezzo per 3 (es. Basic 20 €, 3 a 50 €), da impostare in admin. Vale per 3 box dello stesso tipo, anche con taglie diverse, e solo sulle box. La spedizione gratis conta tutto l'ordine.
- **Ordini**: codice `MB001-XXXXX` se c'è almeno una box, `MS-XXXXXX` se è solo shop.
  Nell'admin le righe shop sono segnate `[shop]`. Per ora l'ordine non scala il magazzino
  di mikstore.it: va preparato e scaricato a mano.
- Il banco in negozio vende solo box.

Per creare la chiave: WordPress di mikstore.it → WooCommerce → Impostazioni → Avanzate →
REST API → Aggiungi chiave, permessi **Lettura**.

## Admin

- `/admin/login`: password (`ADMIN_PASSWORD`, almeno 10 caratteri). La sessione dura 12 ore
  ed è un cookie firmato con `SESSION_SECRET` (almeno 32 caratteri). Cambiando la password,
  tutti i telefoni vengono disconnessi.
- **Banco**: vendita in negozio. Scala gli stessi pezzi dell'online, con l'offerta 3 box.
- **Ordini**: filtri per stato, ricerca, cambio stato. Annullando un ordine i pezzi tornano disponibili.
- **Drop**: data e ora (di San Marino), stato, prezzi, pezzi e contenuto delle tre box.
  I pezzi totali non possono scendere sotto quelli già venduti.
- **Iscritti**: elenco, cancellazione su richiesta, export CSV (separatore `;`, apribile in Excel).

Il database accetta le operazioni admin solo con `ADMIN_API_TOKEN`: nella tabella
`admin_tokens` c'è solo il suo hash SHA-256, il token vero sta solo su Vercel.

## Database

Le migrazioni sono in `supabase/migrations`, da applicare in ordine:
`0001_schema.sql`, `0002_seed.sql` (dati iniziali), `0003_admin.sql`, `0004_shop.sql`, `0005_anti_bot.sql`, `0006_visite.sql`, `0007_email.sql`, `0008_box_poster.sql`.

### Protezione dai bot (0005)

- Gli ordini si fanno solo dal sito: il database li accetta solo con il token del server.
- Dalla stessa connessione al massimo 5 ordini in 10 minuti (nel database finisce solo
  un'impronta dell'IP, non l'IP). Con la stessa email al massimo 2 ordini non pagati aperti.
- Gli ordini online non pagati si annullano da soli dopo 48 ore e i pezzi tornano disponibili.
- Nel modulo di checkout c'è un campo nascosto: se arriva compilato, l'ordine si scarta.
- I numeri si cambiano nella riga `orders` della tabella `settings`
  (`unpaid_hours`, `max_per_client`, `client_window_minutes`, `max_unpaid_per_email`).

### Visite (0006)

- Contatore nostro, senza cookie e senza banner: ogni pagina vista manda un segnale a `/api/v`.
- "Persone" = visitatori diversi di ogni giorno. L'impronta (IP + browser) è cifrata col token
  del server e cambia ogni giorno: l'IP non finisce nel database.
- Si salvano pagina, provenienza (Instagram, TikTok, Google, diretto, altro), telefono o
  computer, paese. Bot e pagine admin non si contano. I dati più vecchi di 12 mesi si cancellano.
- In admin: riquadro in Home e pagina **Visite** con il grafico degli ultimi 14 giorni.
- Per sapere da quale post arrivano le persone, nei link usa `?utm_source=instagram` (o `tiktok`).

### Email ai clienti (0007)

- Partono solo se su Vercel ci sono `RESEND_API_KEY` ed `EMAIL_FROM`: senza, il sito non manda email.
- **Conferma** dopo il checkout; **pronto per il ritiro**, **spedito** e **annullato** quando in admin
  cambi lo stato. Anche gli ordini annullati da soli dopo 48 ore ricevono l'avviso (il sito controlla
  dopo ogni ordine e ogni volta che apri l'admin), ma solo se avevano ricevuto la conferma.
- Solo ordini online con email: le vendite al banco non ricevono email.
- La tabella `order_emails` registra cosa è partito (con il codice Resend): la stessa email non parte due volte.
- Testi in `src/lib/email/templates.ts`, invio in `src/lib/email/send.ts`.

### Box come nei poster (0008)

- Taglie dalla XS alla XXL e vestibilità uomo, donna o unisex (sito, banco e database).
- Colonna `price3_cents` sulle box: prezzo per 3 box dello stesso tipo. Vuota = nessuna offerta.
- Lo sconto in percentuale su 2 e 3 box è spento (`settings.discounts` vuoto).

## Sviluppo

```bash
npm install
npm run dev
```
