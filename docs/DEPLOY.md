# Publicarea pe Vercel

Site-ul se publică singur la fiecare merge în `main`: https://obcina.vercel.app.

## Cheile de server

Stau în Vercel, la obcina → Settings → Environment Variables, doar pentru **Production**. Nu ajung niciodată în Git, în
chat sau într-o variabilă cu prefix `VITE_`.

| Variabilă                  | De unde vine                                                        | Fără ea                                |
| -------------------------- | ------------------------------------------------------------------- | -------------------------------------- |
| `FIREBASE_SERVICE_ACCOUNT` | Firebase → Service accounts → Generate new private key; tot JSON-ul | nicio comandă, nici ramburs            |
| `STRIPE_SECRET_KEY`        | Stripe, mod test                                                    | nu merge plata cu cardul; rambursul da |
| `STRIPE_WEBHOOK_SECRET`    | Stripe, webhook la `/api/webhook`                                   | comenzile cu cardul nu devin `paid`    |

**O cheie nouă sau schimbată se vede abia după o nouă publicare.**

## Verificarea cheii Firebase

Cererea folosește un token fals, deci nu creează nicio comandă:

```bash
curl -s -X POST -H 'content-type: application/json' -H 'origin: https://obcina.vercel.app' -H 'authorization: Bearer aaa.bbb.ccc' -d '{}' https://obcina.vercel.app/api/checkout
```

- `signed-out`: serverul a citit cheia și a refuzat tokenul fals. E bine.
- `server-error`: cheia lipsește, nu e JSON valid sau site-ul nu a fost publicat din nou.
