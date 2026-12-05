# 0010. Auditul uneltelor de dezvoltare rulează zilnic, nu pe fiecare PR

Date: 2026-12-02

## Status

Accepted. Schimbă pragul din CI descris în [0004](0004-lighthouse-direct-not-lhci.md) și
[0006](0006-emulators-demo-project.md) pentru uneltele de dezvoltare.

## Context

CI-ul rula `npm audit --audit-level=high` pe toate dependențele la fiecare PR. Baza de alerte
GitHub se schimbă zilnic, așa că un PR verde ieri pica azi fără nicio schimbare de cod. Doar în
PR #33 (pasul 5.2) s-a întâmplat de două ori în trei zile: `cross-spawn`, apoi `websocket-driver`,
`ws` și `tar`. Majoritatea alertelor vin din unelte care nu ajung la cumpărători (`firebase-tools`,
`lighthouse`), iar reparația e adesea o versiune de câteva zile (sub regula noastră de 2 săptămâni)
sau o versiune majoră care poate strica unealta. Fiecare oprire bloca pasul curent și, cu un singur
branch deschis odată (ADR 0008), și pe cel următor.

## Decision

- **Pe fiecare PR blochează doar auditul de producție** (`npm audit --omit=dev --audit-level=low`):
  ce ajunge în aplicație rămâne curat înainte de orice merge.
- **Auditul complet rulează în `.github/workflows/audit.yml`**: zilnic, la cerere (Run workflow) și
  la fiecare push pe `main` care schimbă `package.json` sau `package-lock.json`. Pragurile rămân
  aceleași (producție: orice; tot: high și critical). Dacă găsește ceva, deschide un issue (sau îl
  actualizează pe cel deschis), iar rularea apare cu roșu în Actions.
- **Dependabot security updates** sunt pornite în repo: GitHub deschide singur PR-uri de reparare
  pentru alertele cu reparație disponibilă, separat de PR-urile lunare (ADR 0008).
- Un issue de audit se rezolvă într-un PR propriu, nu în PR-ul pasului curent. O alertă doar în
  unelte, fără reparație sigură, se notează aici sau într-un ADR nou, cu data reevaluării.
- La poarta fiecărei faze, `npm audit` complet rămâne în raport (`docs/testing/README.md`).

## Consequences

- PR-urile nu mai pică din cauza unei alerte noi într-o unealtă; pică doar pentru producție sau cod.
- O alertă într-o unealtă poate sta deschisă câteva zile; se vede în issue și în Actions, nu se pierde.
- La 2026-12-02 rămâne deschisă `tar` ≤ 8.0.1 (high, prin `firebase-tools`, care extrage cu ea
  arhivele emulatorului, descărcate de la Google). Reparația e `tar` 8, o versiune majoră din
  2026-11-28; o reevaluăm după 2026-12-12 sau când `firebase-tools` o adoptă.
- Tot la 2026-12-02: `websocket-driver` 0.8.1, `websocket-extensions` 0.2.0 (excepție de la regula
  de 2 săptămâni, aprobată de Teodor) și `ws` 8.23.0 sunt fixate prin `overrides` în `package.json`.
  Se scot când pachetele care le aduc cer singure versiunile reparate.
- Actualizare 2026-12-02: `tar` e fixat la 8.0.2 prin `overrides` (excepție de la regula de 2
  săptămâni, aprobată de Teodor; `tar.create` și `tar.extract`, singurele folosite de `firebase-tools`
  și `node-gyp`, verificate). Auditul complet e curat la nivel high; workflow-ul închide singur
  issue-ul când o rulare e curată (issue #37).
- Actualizare 2026-12-04: `websocket-driver` trece la 0.8.2 pentru GHSA-j7r2-xppq-m353 (high, prin
  `firebase`; excepție de la regula de 2 săptămâni, aprobată de Teodor; issue #44, deschis de
  auditul zilnic).
- Actualizare 2026-12-05: `websocket-driver` trece la 0.8.3 pentru GHSA-mxfr-rg9v-vp3c și
  GHSA-pgmr-8h6h-x8vv (high, apărute după 0.8.2; excepție aprobată de Teodor). Pachetul nu ajunge în
  aplicația construită (verificat în `dist/`): e cod de server Node din `@firebase/database`.
