# 0013. Câte un fișier HTML pentru fiecare pagină publică

Date: 2026-12-27

## Status

Accepted. Completează [0007](0007-seed-with-admin-sdk-and-tsx.md): catalogul din `seedProducts.ts` e folosit și la build.

## Context

Aplicația desenează paginile în browser, deci toate adresele primeau același HTML, cu același titlu și aceeași
descriere. Rețelele sociale citesc doar HTML-ul. În plus, poza produsului era cerută abia după cod și după răspunsul
Firestore: LCP 4,1–4,6 s pe mobil.

## Decision

- `scripts/seoPages.ts`, un plugin Vite, scrie la build câte un `index.html` pentru fiecare produs, raft și pagină de
  informații, plus `sitemap.xml`. Diferă doar `<head>`: titlu, descriere, adresă canonică, Open Graph, preîncărcări.
- Vercel servește fișierul dacă există; altfel, regula din `vercel.json` trimite pagina de start, ca înainte.
- Textele stau în `src/constants/productSeo.ts` și `pageSeo.ts`; testele verifică lungimea și că nu se repetă.
- Nu trecem la un framework cu randare pe server: ar rescrie aplicația cu câteva zile înainte de predare.

## Consequences

- Un produs nou în Firestore apare în magazin imediat, dar are HTML propriu abia după ce e adăugat și în
  `seedProducts.ts` și se face un deploy.
- Prețul și stocul nu sunt în HTML: se citesc mereu din Firestore.
