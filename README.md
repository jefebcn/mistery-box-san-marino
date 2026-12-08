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

Senza le variabili Supabase il sito mostra dati di esempio.

## Sviluppo

```bash
npm install
npm run dev
```
