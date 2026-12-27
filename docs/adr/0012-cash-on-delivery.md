# 0012. Plata ramburs, lângă Stripe

Date: 2026-12-27

## Status

Accepted (aprobat de Teodor). Completează [0002](0002-stripe-checkout-test-mode.md).

## Context

Baremul cere o comandă completă, demonstrată live. Cu Stripe ca singură plată, demonstrația depinde de o cheie, de
un webhook și de rețea. Laboratoarele de Shopify și WooCommerce folosesc ambele plata ramburs.

## Decision

- Cumpărătorul alege la checkout: cardul (Stripe) sau ramburs. Ramburs nu are nevoie de nicio cheie Stripe.
- O comandă ramburs are starea `placed`, niciodată `paid`: `paid` rămâne scris doar de webhook-ul Stripe.
- Stocul scade la plasarea comenzii, în aceeași tranzacție, pentru că nimic nu o mai confirmă după. La plata cu
  cardul scade tot la plată.
- O încercare ramburs are un singur id, ținut minte în filă până se vede răspunsul. Repetată (dublu click, conexiune
  pierdută, pagină părăsită, coș schimbat), găsește comanda deja plasată și nu mai scade stocul.
- Înlocuiește comutatorul de plată simulată din pasul 11.3.

## Consequences

- Demonstrația merge și dacă Stripe nu răspunde.
- Oricine are cont poate rezerva stoc fără să plătească; îl limitează doar plafonul de 20 de încercări la 10 minute.
  Acceptat pentru un magazin demonstrativ: `npm run seed:real` (rulat de Teodor) reface stocul.
- Fără panou de admin, o comandă ramburs rămâne „Înregistrată”.
