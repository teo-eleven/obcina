# Raport de testare — Faza 5: Cont

**Data:** 2026-12-08 · **Branch:** `poarta-f5` · **Commit de bază:** `1c4cf80` (după pasul 5.6)

## Rezumat

**Trece**, fără buguri deschise de nicio severitate. Toată suita automată e verde, bateria porții
(35 de verificări: 13 atacuri pe reguli prin REST și 22 în Chromium și WebKit reale) trece, la fel ca
bateria F4 (28/28, regresie pe toată aplicația), iar `security-reviewer` nu găsește nimic critic sau
mare.

Faza a adus contul complet: email/parolă și Google, pagini protejate cu întoarcere după login, coșul
păstrat în cont și îmbinat la login, adresele de livrare. Regula de lucru s-a schimbat în timpul fazei
(Teodor, 2026-12-02 și 2026-12-05): orice bug sau eroare se repară pe loc, până la merge, fără amânări;
de aceea secțiunea „Amânate” e goală, iar bugurile rămase din fazele anterioare (#5 și sertarul coșului)
au fost închise în F5.

## Jurnal de verificări

Fiecare rând vine dintr-o rulare reală pe `main` după pasul 5.6, plus reparațiile acestui PR.

| Verificare                                   | Rezultat | Detalii                                                                                                                                                        |
| -------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teste unitare + integrare (`/test-coverage`) | [PASS]   | 1251 teste în 83 de fișiere; 98,4% instrucțiuni / 97,2% ramuri / 97,6% funcții / 98,6% linii; niciun fișier sub 80% (`routes.tsx` era la 50%, reparat aici)    |
| Reguli Firestore                             | [PASS]   | 114 teste în emulator (64 la F4): adrese, coșul contului, comenzi; verificate prin mutații (telefon, cod poștal, județ, locuri, spații la margine)             |
| E2E (toate fluxurile)                        | [PASS]   | 212 trecute, 20 sărite (intenționat), 0 picate, 4 profiluri; traseul complet al contului (5.6) stabil la 5 repetări                                            |
| `/quality-gate . --strict`                   | [PASS]   | oxlint `--deny-warnings` 0; Prettier curat; `tsc -b --force` curat; `check:bundle`: fără zod și Firebase la prima încărcare                                    |
| Happy path                                   | [PASS]   | coș anonim → „Finalizează comanda” → cont nou → înapoi la `/comanda` → adresă → ieșire → login → coșuri îmbinate, adresa găsită (E2E `account-journey`)        |
| Limite și date corupte                       | [PASS]   | emoji + diacritice în adresă; 60 de litere cu diacritice încap; `localStorage` cu coșul marcat al altui cont → aruncat la login, fără erori                    |
| Adversarial                                  | [PASS]   | REST: IDOR pe adrese și coș, al 6-lea loc, preț în adresă/coș, nume de 5000 de caractere, coș de 51 de linii, comandă scrisă din client → toate 403            |
| Adversarial (browser)                        | [PASS]   | `?inapoi=//evil.example` rămâne pe `/cont`; `<img onerror>` în adresă rămâne text, niciun dialog                                                               |
| Concurență și haos                           | [PASS]   | dublu-clic pe „Salvează adresa” → o adresă; două taburi adaugă deodată → două locuri diferite; ieșire într-un tab → celălalt părăsește `/comanda`              |
| Rețea                                        | [PASS]   | Firestore oprit pe `/comanda` → eroare + „Încearcă din nou”; la salvare → mesaj în română, adresa tastată păstrată; la login → coșul păstrat, sincronizat după |
| Manual — desktop                             | [PASS]   | cont, `/comanda` (adăugare, modificare, ștergere), `/cont/comenzi`, coșul după login (capturi la 5.3–5.5)                                                      |
| Manual — mobil 375px                         | [PASS]   | formularul de adresă cu erori, lista, salutul cu nume lung fără spații: fără scroll orizontal (verificat automat și în capturi)                                |
| Manual — Safari                              | [PASS]   | Teodor: login cu Google în Safari pe proiectul real (2026-12-02); WebKit rulează toată suita E2E și bateria porții                                             |
| Doar tastatura                               | [PASS]   | Enter pe „Adaugă o adresă” deschide formularul cu focusul pe titlul lui (Chromium + WebKit); filele contului din tastatură (E2E)                               |
| Consolă fără erori                           | [PASS]   | impus în fiecare test E2E și în bateria porții                                                                                                                 |
| Sincronizare UI ↔ Firestore                  | [PASS]   | adresa salvată reapare după reîncărcare; coșul din `localStorage` = coșul din cont după sincronizare (E2E și baterie)                                          |
| `security-reviewer` (OWASP)                  | [PASS]   | 0 critice / mari; 3 medii, 5 mici (vezi Securitate)                                                                                                            |
| `npm audit` + CodeQL                         | [PASS]   | producție 0, high 0; 15 moderate doar în unelte (ADR 0004, 0006); CodeQL 0 alerte deschise; override gRPC încă necesar (`~1.9.0`)                              |
| `code-reviewer` / `security-reviewer` pe PR  | [PASS]   | un agent pe fiecare PR al fazei; constatările valide reparate, fiecare cu un test care pică fără reparație                                                     |
| Lighthouse (mobil, mediana din 3)            | [PASS]   | CI pe `main`: `/` 89 · 404 90 · raft 88 · produs 89 · căutare 88 · `/cont` 93; A11y 100, BP 96–100, SEO 100                                                    |
| Chei secrete                                 | [PASS]   | nicio cheie secretă în `dist/` sau în istoricul git; în bundle e doar cheia web Firebase (publică prin design, restricționată la 6.1)                          |

### Observații de mediu (nu buguri)

- O rulare locală Lighthouse a dat `/` 84 și căutarea 74 cu emulatoarele, serverul de dezvoltare și
  browserul pornite (load average 10–50); oprite, aceleași pagini au dat 86 și 88, iar CI-ul (mașină
  curată) 89 și 88.
- O rulare E2E completă a picat 4 teste de focus pe WebKit cu load average peste 50; singure trec
  44/44, iar rularea următoare a trecut toată.
- Playwright 1.65.1 (Dependabot #38) cere Chromium 1255; local a trebuit instalat (CI îl instalează
  singur).

## Ce am testat manual

- Login cu Google în Safari pe proiectul real (Teodor), după ce Authentication a fost pornit în consolă.
- `/comanda`: adăugare cu telefonul scris `+40 722 123 456` (salvat `0722123456`), modificare, ștergere,
  erorile în română sub fiecare câmp, la 375 px și pe desktop.
- `/cont/comenzi` gol, salutul cu un nume de 51 de litere fără spații la 375 px.

## Bateria adăugată în suită

- `scripts/gateF5.mjs`: bateria porții, păstrată în repo (scripturile din scratchpad ale pașilor 5.1–5.2
  s-au pierdut între timp; acesta le înlocuiește și le extinde).
- `e2e/account.spec.ts`, `e2e/addresses.spec.ts`, `e2e/account-journey.spec.ts` (5.3–5.6).
- `firebase/accountData.rules.test.ts`, `firebase/accountCart.rules.test.ts`.
- `src/routes.test.tsx`: fiecare pagină încărcată leneș se încarcă; doar `/comanda` și `/cont/comenzi`
  stau în spatele `RequireAccount`.

## Securitate

- **Curat:** regulile `/users/{uid}/**` doar pentru proprietar; comenzile citite doar cu
  `uid == auth.uid`; fără regulă catch-all sau collection-group; lista de produse limitată la 100;
  `createdAt` al adresei neschimbabil; `?inapoi=` verificat și după normalizarea URL-ului; parolele și
  emailurile mascate în loguri; workflow-urile CI cu acțiuni pe SHA, permisiuni minime, fără
  `pull_request_target` și fără expresii nesigure în `run:`.
- **Reparat în acest PR:** erorile de citire din Firestore se logau întregi (URL-ul cererii, ID-ul
  proiectului): constatarea 4 de la poarta F4, amânată atunci pentru 6.1. Acum se scrie doar motivul
  (`unavailable`, `permission-denied`), prin `loadErrorReason`, cu teste.
- **Medii, cu pasul care le tratează:**
  1. Lipsesc antetele de securitate (CSP, `frame-ancestors`, HSTS, `nosniff`) și
     `Cross-Origin-Opener-Policy: same-origin-allow-popups` pentru popup-ul Google. Nu există încă
     niciun host căruia să i se aplice: `vercel.json` cu aceste antete e chiar pasul **6.1**, primul din
     F6, unde se verifică pe link-ul live.
  2. Regulile coșului limitează lista la 50 de linii, dar nu pot verifica fiecare element (regulile n-au
     bucle). Serverul din F6 nu folosește coșul salvat: la **6.4** primește `{ productId, quantity }`,
     le validează și calculează prețul el însuși; orice citire din browser trece prin `parseCart`.
  3. La înregistrare, „Există deja un cont cu acest email” confirmă că emailul are cont (comportamentul
     standard Firebase). Login-ul dă același mesaj pentru email și parolă greșite. Protecția împotriva
     enumerării se pornește din consola proiectului real (Teodor), iar App Check intră la 6.1.
- **Mici:** parola minimă de 8 caractere (politica Firebase se poate porni din consolă); un coș anonim
  lăsat pe un calculator comun se adaugă la contul următorului care intră (alegerea din 5.4, fără date
  personale); `dist/` poate conține un build de emulator după E2E (Vercel își face singur
  `npm run build`, iar build-ul de producție refuză emulatoarele); logurile `cartSync` trec prin
  `maskSecrets`; `overrides` fixate exact, `npm ci` impune lockfile-ul.

## Anticipare riscuri & profilaxie

| Risc (peste 6–12 luni)                                                       | Tip         | Ce am făcut deja / pasul din plan care îl tratează                                                                                    |
| ---------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Alerte noi în dependențe care blochează PR-uri fără legătură                 | Dependențe  | ADR 0010: PR-urile blochează doar producția; auditul complet zilnic deschide și închide singur issue-ul; Dependabot security updates  |
| Pagini sub pragul Lighthouse de 0,9 (pasul 11.2)                             | Performanță | contul și sincronizarea coșului pornesc după încărcare și imagini; acum `/` 89, raft 88, căutare 88: de câștigat înainte de 11.2      |
| Coșul din cont pierde o schimbare între dispozitive (ultima scriere câștigă) | Concurență  | marcaj „nesalvat” pe dispozitiv, Web Locks între taburi, `flush` înainte de ieșire; o îmbinare pe server doar dacă devine nevoie      |
| Prețuri sau cantități venite din client la checkout                          | Securitate  | coșul salvat are doar id și cantitate; regulile refuză orice preț; la 6.4 prețul și stocul se calculează pe server, într-o tranzacție |

## Buguri găsite

| Problemă                                                                | Severitate | Cauza de fond                                                | Testul care o prinde                                                      | Status            |
| ----------------------------------------------------------------------- | ---------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- | ----------------- |
| ieșirea rapidă după login nu salva coșul în cont (5.4)                  | mare       | `flush` nu aștepta sincronizarea de la login aflată în curs  | `lets a sign-in sync still running finish before signing out`             | reparat în PR #42 |
| salvare eșuată → la reîncărcare câștiga coșul vechi din cont (5.4)      | medie      | proprietarul era notat înaintea salvării                     | `after a failed save, a reload keeps the merged cart…`                    | reparat în PR #42 |
| două taburi adăugau adresa în același loc, al doilea nu mai putea (5.5) | medie      | locul liber era ales din lista citită o singură dată         | `takes the next free slot when another tab took this one meanwhile`       | reparat în PR #43 |
| redirecționare prin `/.//evil.example` (5.3)                            | medie      | verificarea pe textul brut, nu pe URL-ul normalizat          | `refuses a dot segment that resolves to another host`                     | reparat în PR #39 |
| #5: dublu-tap pe WebKit adăuga două intrări în istoric (din F2)         | mică       | al doilea tap sosea înainte de orice semn al primei navigări | `follows the link once, however quickly the second tap comes`             | reparat în PR #41 |
| sertarul coșului sărea pe „Se încarcă…” (din F3)                        | mică       | o citire mai largă înlocuia toată lista                      | `keeps showing the cart while a product added elsewhere is being read`    | reparat în PR #47 |
| `routes.tsx` la 50% acoperire (această poartă)                          | mică       | paginile leneșe noi (`/comanda`, `/cont/comenzi`) netestate  | `loads the page for /comanda on demand`, `keeps the shopper’s own pages…` | reparat aici      |
| erorile de citire logate întregi (poarta F4, constatarea 4)             | mică       | `console.error` primea toată eroarea                         | `keeps only the code of a Firestore error, not its message or URL`        | reparat aici      |

Celelalte constatări din review-urile pașilor 5.1–5.6 au fost reparate în PR-urile lor (#32, #33, #39,
#42, #43, #46, #47), fiecare cu un test care pică fără reparație. Alertele de dependențe din fază
(cross-spawn, websocket-driver 0.8.1 → 0.8.3, ws, tar) au fost închise pe loc (#40, #45, #46).

## Amânate (doar severitate mică)

Nimic. Constatările medii de securitate de mai sus nu sunt buguri ale codului existent, ci lucrul
pașilor 6.1 și 6.4 (antetele pe host, prețul pe server), deja scrise în `docs/PLAN.md`.
