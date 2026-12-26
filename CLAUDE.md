# Obcina — cămară de munte din Bucovina

Magazin online demonstrativ (proiect universitar, predare ~sfârșit de decembrie 2026).
Produse fictive, plăți doar în mod test.

**Citește întâi `docs/PRD.md`** (ce construim) **și `docs/PLAN.md`** (pasul curent, ce urmează).
Brand, ton și stil vizual: `docs/BRAND.md`. Decizii tehnice: `docs/adr/`. Regulile de lucru pe scurt (și
pentru oameni): `CONTRIBUTING.md`.

## Comenzi

- `npm run dev` — server local (http://localhost:5180)
- `npm run emulators` — Firestore + Auth locale (proiect `demo-obcina`, UI pe http://127.0.0.1:4000)
- `npm run seed` — încarcă produsele în emulator (pornește întâi `npm run emulators`)
- `npm run dev:emulators` — aplicația legată de emulatoare, nu de proiectul real (ADR 0006)
- `npm run check` — lint + typecheck + format + teste (rulează înainte de orice commit)
- `npm run test:watch` / `npm run test:coverage`
- `npm run test:rules` — regulile Firestore în emulator (Java 21+; nu intră în `npm run check`, rulează în CI)
- `npm run build` — build de producție
- `npm run check:bundle` — după build: zod și Firebase nu au voie în fragmentul principal (rulează în CI)
- `npm run check:api` — împachetează funcțiile de server și le încarcă în Node simplu, ca Vercel (rulează în CI)
- `npm run test:e2e` — Playwright (Chromium + WebKit, desktop + telefon) pe un build `--mode emulators`; pornește singur emulatorul Firestore (Java 21+) sau îl refolosește pe cel deschis, și face seed (lasă în `dist/` un build de emulator; `npm run build` îl reface)
- `npm run images` — imaginile din `public/images/` (WebP), din originalele din `assets/` sau desene provizorii
- `npm run lighthouse` — Lighthouse pe mobil, pică sub praguri; rapoarte în `lighthouse-report/`

## Stack

Vite + React 19 + TypeScript strict + Tailwind v4 · Firebase (Firestore, Auth) ·
Vercel (`api/` = funcții de server) · Stripe Checkout în mod test · Vitest + Testing Library · oxlint + Prettier.

## Structură

- `src/pages/<Nume>Page/` — câte un folder pe pagină: pagina, subcomponentele ei și `index.ts`;
  `src/routes.tsx` — rutele (layout comun + pagini, cele cu date încărcate leneș)
- `src/components/` — componente refolosite; `components/illustrations/` — desene SVG decorative
- `src/hooks/` — hook-uri React (`use*.ts`)
- `src/utils/` — logică pură, fără React (bani, stoc, coș, catalog, contrast)
- `src/schemas/` — scheme zod (validarea datelor la granițe)
- `src/types/` — tipuri TypeScript (cele de produs vin din schemă, cu `z.infer`)
- `src/constants/` — valori fixe (categorii, limite, clase Tailwind comune, porturile emulatorului);
  `seedProducts.ts` stă aici, dar nu în `index.ts`: îl importă doar seed-ul și testele
- `src/services/` — Firebase și citirile din Firestore (singurul loc care importă `firebase/*`)
- `src/stores/` — stare comună a aplicației, fără React (ex. coșul și salvarea lui în `localStorage`);
  componentele o folosesc prin hook-uri (`useCart`)
- `src/styles/` — `index.css` (tokenurile de brand) și testul de contrast
- `src/test/` — setup Vitest, `renderWithRouter` și `codeOrganisation.test.ts`, care păzește structura de mai sus
- `e2e/` — Playwright: `playwright.config.ts` și testele (`fixtures.ts`: pagină „sănătoasă”, `tabKey`, `isNarrow`)
- `firebase/` — `firestore.rules`, testele lor în emulator și configurația Vitest pentru ele (`firebase.json` rămâne
  în rădăcină, unde îl caută Firebase CLI)
- `config/` — `tsconfig.app` / `.test` / `.node` / `.server`, `vite.api.config.ts`, `devApi.ts` (`/api` în `npm run dev`; rădăcina are doar `tsconfig.json`, care le leagă);
  Prettier e configurat în `package.json`; `.oxlintrc.json` rămâne în rădăcină, unde îl găsesc editoarele
- `scripts/` — unelte Node (seed, imagini, Lighthouse)
- `server/` — codul funcțiilor Vercel, cu testele alături; `api/<nume>.js` doar îl re-exportă, împachetat în
  `dist-api/` (ADR 0011)

Testele stau lângă fișierul testat: `Foo.tsx` + `Foo.test.tsx`.

Convenții pentru componente:

- `className` controlează mărimea și poziția; mărimea implicită, dacă există, e înlocuită (nu combinată).
- Desenele sunt `aria-hidden` și stau în `components/illustrations/`.
- `data-label` / `data-stamp` sunt cârlige stabile pentru teste unde nu există un rol ARIA potrivit;
  în rest, testele caută după rol și text.
- Testele unitare acoperă logica și starea; E2E acoperă doar ce cere un browser real (focus,
  vizibilitate, scroll, WebKit, rețea). Nu duplica un caz pe ambele niveluri.

Organizarea codului (cerută de Teodor pe 2026-11-10; aplicată la pasul 3.R, păzită de
`src/test/codeOrganisation.test.ts`):

- **O componentă pe fișier.** Subcomponentele folosite de o singură pagină stau în folderul paginii
  (`pages/HomePage/Hero.tsx`); `components/` e pentru ce se refolosește.
- **Foldere pe tipuri:** `components/`, `hooks/`, `utils/` (logică pură, fără hooks), `schemas/` (zod),
  `types/`, `constants/`, `services/` (Firebase și tot ce vorbește cu rețeaua), `stores/` (stare comună,
  fără React), fiecare cu `index.ts`.
  Importurile între foldere trec prin `index.ts`; în același folder, direct (`./money`). Firebase și zod
  rămân în afara paginii de start pentru că `package.json` declară `"sideEffects": ["**/*.css"]` și
  `npm run check:bundle` verifică asta după build (în CI).
- **Primitive de interfață:** componente shadcn copiate manual, construite pe Base UI (nu Radix),
  colorate doar cu tokenurile de brand.
- **Formulare:** React Hook Form + Zod.
- **Parolele nu apar niciodată în clar în loguri:** orice log care atinge date de autentificare le
  maschează.

## Reguli ale proiectului

- **Bani în bani, nu în lei:** prețurile sunt numere întregi în bani (`1999` = 19,99 lei). Fără float.
- **Prețul se calculează pe server.** Clientul trimite doar `{ productId, quantity }`.
- **O comandă e `paid` doar din webhook-ul Stripe** cu semnătura verificată.
- **Secretele** (`STRIPE_*`, service account Firebase) doar în `.env.local` și în Vercel. Niciodată cu prefix `VITE_`.
- **Culori doar din tokenurile de brand** (`src/styles/index.css` → `@theme`), fără hex în componente.
- **Texte de interfață în română, cu diacritice, toate în `src/constants/`** (`commonText`, `homeText`,
  `catalogText`, `cartText`; regula echipei, păzită de `codeOrganisation.test.ts`). Cod, nume de
  variabile și commit-uri în engleză.
- **Accesibilitate:** un singur `h1` per pagină, etichete pe butoane și formulare, focus vizibil.
- **Mobil întâi:** verifică la 375px lățime, fără scroll orizontal.

## Mod de lucru

- **Pași mici:** lucrăm câte un pas din `docs/PLAN.md` (~1 oră). Un pas e gata doar când „Gata când”
  e adevărat, `npm run check` trece și e într-un commit. Bifează pasul în PLAN.md.
- **Un PR pe pas** (ADR 0008): branch scurt din `main` la zi (ex. `3.2-transport`), PR → CI verde →
  squash merge → branch șters automat → `git pull`. Un singur branch de lucru deschis odată; poarta
  fazei e și ea un PR. Merge: Claude pe pașii obișnuiți; Teodor aprobă poarta, infrastructura și pașii
  sensibili; Teodor poate da oricând merge pe GitHub (verifică `main` înainte de pasul următor).
- **Mod economic (din 2026-11-23, regula globală a lui Teodor):** Claude scrie singur testele și codul;
  **un singur agent de review pe PR** (`code-reviewer` pe `sonnet`, sau `security-reviewer` când pasul o
  cere), raport scurt; verificarea se face cu scripturi proprii, nu cu agenți. Pașii de mai jos rămân
  ordinea de lucru, cu agenții înlocuiți de această regulă.
- **Fiecare pas folosește agenții din kitul `~/Desktop/claude-code-starter-kit`** (nivel „maxim”, ales de
  Teodor până la 2026-11-23):
  1. `tdd-guide` scrie testele care pică (RED), pornind de la „Gata când” al pasului.
  2. Implementare până trec (GREEN), apoi refactor; verificare vizuală în browser pe 375px și desktop.
  3. `typescript-reviewer` **și** `code-reviewer`, rulați în paralel pe diff-ul pasului.
  4. `security-reviewer` în plus când pasul atinge input de la utilizator, auth, checkout, webhook,
     reguli Firestore, chei sau asistentul AI.
  5. Constatările valide se repară cu un test care le prinde; cele respinse se explică.
- Skill-urile kitului se încarcă când pasul le atinge: `react-testing`, `react-patterns`,
  `frontend-patterns`, `security-review`, `api-design`, `error-handling`, `claude-api`, `eval-harness`.
- **Poarta de testare** la finalul fiecărei faze, după `docs/testing/README.md`: Claude e tester și
  verifică toată aplicația cap-coadă (happy path, limite, adversarial, concurență/haos, rețea,
  securitate OWASP), cu jurnal `[PASS]`/`[FAIL]` din rulări reale și secțiunea „Anticipare riscuri
  & profilaxie”. Fără poartă trecută, nu începem faza următoare.
- **Întrebările de decizie** se pun ca grilă cu variante și o recomandare, nu ca text liber.
- Docker nu se folosește (ADR 0003); testele rulează pe Firebase Emulator Suite.
