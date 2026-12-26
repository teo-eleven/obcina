# 0011. Codul de server stă în `server/` și e împachetat înainte de Vercel

Date: 2026-12-24

## Status

Accepted. Completează [0007](0007-seed-with-admin-sdk-and-tsx.md) (`firebase-admin` în `dependencies`).

## Context

Funcțiile din `api/` refolosesc cod din `src/` (scheme, coș, transport), care importă fără extensii,
prin `index.ts`. Vercel compilează fiecare fișier separat, fără să împacheteze: build-ul spune
„success”, dar funcția pică la prima cerere cu `ERR_MODULE_NOT_FOUND`. Verificat local, cu builder-ul
lor (`vercel build`), pe o funcție care importa din `src/`. Preview-urile cer login Vercel, deci
problema s-ar fi văzut abia în producție. Tot acolo: `engines: ">=24.12.0"` alegea Node 26 (ADR 0005
cere 24), iar o adresă `/api/` inexistentă primea pagina magazinului.

## Decision

- Codul stă în `server/<nume>.ts`, cu testele alături. `api/<nume>.js` are o singură linie:
  `export { GET } from '../dist-api/<nume>.js'`.
- `npm run build:api` (Vite, fără dependență nouă) împachetează câte un fișier pe funcție în
  `dist-api/`; pachetele din `node_modules` rămân importuri și sunt copiate de Vercel.
- Nimic din mediu nu e scris în pachet (`envDir`, `envPrefix`): secretele se citesc din `process.env`.
- Pe Vercel rulează în `installCommand`, singurul pas garantat înaintea funcțiilor.
- **Vercel rulează Node fără `require()` de module ES** (găsit la 6.4: `api/checkout` cădea la pornire doar pe
  site, cu `FUNCTION_INVOCATION_FAILED`). `firebase-admin/auth` cere `jwks-rsa` 4, care încarcă așa `jose` 6;
  `overrides` îl ține la 3.2.2 (cu `jose` 4). Îl folosește doar App Check, nu tokenurile de logare.
  `check:api` rulează cu `--no-experimental-require-module`, ca să pice înainte de deploy.
- `npm run check:api` (și în CI) încarcă fiecare funcție în Node simplu, ca serverul.
- `engines` e `^24.12.0`, iar rewrite-ul SPA nu mai prinde `/api/`.
- `firebase-admin` aduce în auditul de producție 7 alerte moderate din pachete Google. Reparate prin
  `overrides`, cu versiuni mai vechi de 2 săptămâni: `fast-xml-parser` 5.12.1, `fast-xml-builder`
  1.3.2, `gaxios@7` 7.3.1, `google-gax` 5.0.4 (doar sub `@google-cloud/firestore-api`). Ultima e o
  retrogradare față de 5.0.8: 5.0.5–5.0.8 sunt afectate și nu există încă 5.0.9; seed-ul din E2E scrie
  cu ea în emulator, iar la 6.3 citirile din Firestore o acoperă și pe server.

## Consequences

- O funcție nouă înseamnă două fișiere: `server/x.ts` și `api/x.js`; testul din
  `src/test/vercelConfig.test.ts` verifică legătura.
- `npm run dev` servește `/api/` direct din `server/` (`config/devApi.ts`, din 6.4); build-ul din
  `npm run preview` nu, deci E2E simulează răspunsurile.
- `overrides` se scot când pachetele Google cer singure versiunile reparate.
