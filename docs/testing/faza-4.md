# Raport de testare — Faza 4: Catalog avansat

**Data:** 2026-11-30 · **Branch:** `poarta-f4` · **Commit de bază:** `9156a2b` (după pasul 4.5)

## Rezumat

**Trece**, fără buguri deschise de severitate critică sau mare. Toată suita automată e verde, bateria
porții (28 de verificări în Chromium și WebKit reale) trece, `security-reviewer` nu găsește nimic
critic sau mare. Faza a acoperit și pasul 3.8 (Firestore Lite + `zod/mini`), decis la poarta F3.

Cel mai important lucru găsit în fază: testul E2E de la 4.5 a prins o **pierdere de stare** (o a doua
schimbare de filtru făcută înainte de redesenare o anula pe prima), reparată în același PR, iar
review-ul a găsit încă două variante (un URL venit din altă parte suprascris; textul tastat salvat pe
pagina următoare). Toate trei au teste care pică pe codul vechi.

## Jurnal de verificări

Fiecare rând vine dintr-o rulare reală pe `main` după pasul 4.5.

| Verificare                                   | Rezultat | Detalii                                                                                                                                             |
| -------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teste unitare + integrare (`/test-coverage`) | [PASS]   | 1068 teste în 60 de fișiere; acoperire 99,1% instrucțiuni / 99,1% ramuri / 98,7% funcții / 99,3% linii; niciun fișier sub 80%                       |
| Reguli Firestore                             | [PASS]   | 64 teste în emulator; nicio regulă schimbată în F4 (catalogul e doar citit)                                                                         |
| E2E (toate fluxurile)                        | [PASS]   | 191 trecute, 21 sărite (intenționat), 0 picate, 4 profiluri                                                                                         |
| `/quality-gate . --strict`                   | [PASS]   | oxlint `--deny-warnings` 0; Prettier curat; `tsc -b --force` curat; `check:bundle`: fără zod și Firebase la prima încărcare                         |
| Happy path                                   | [PASS]   | antet → „de” → Enter → Miere + Dulcețuri → preț descrescător → link deschis în alt tab: aceeași listă (E2E `share-link`)                            |
| Limite și date corupte                       | [PASS]   | `q` gol, emoji + diacritice, 5000 de caractere, `%` stricat; categorii repetate / necunoscute / `__proto__`; preț, stoc, ordine invalide → implicit |
| Adversarial                                  | [PASS]   | `<img onerror>` în `q` și `<script>` în textul raftului rămân text; niciun dialog, niciun element injectat                                          |
| Concurență și haos                           | [PASS]   | 6 categorii bifate într-o rafală → toate 6 în URL; tastare apoi Înapoi în pauza de 300 ms → textul nu e salvat nicăieri                             |
| Rețea                                        | [PASS]   | Firestore oprit pe `/cautare` → eroare + „Încearcă din nou” → rezultate; rețea lentă → „Se deschide cămara…” (E2E)                                  |
| Manual — desktop                             | [PASS]   | căutare, filtre, ordine, „Șterge filtrele”, Înapoi de pe produs la aceeași poziție din raft                                                         |
| Manual — mobil 375px                         | [PASS]   | „Filtre (1)” deschide panoul; fără scroll orizontal pe `/cautare` și pe raft, cu filtrele deschise (verificat automat)                              |
| Manual — Safari                              | n/a      | Safari real neverificat manual; WebKit (desktop + telefon) rulează toată suita E2E și bateria porții                                                |
| Doar tastatura                               | [PASS]   | Tab până la o categorie, Space o bifează, contur vizibil (Chromium + WebKit); sugestiile căutării din tastatură (E2E)                               |
| Consolă fără erori                           | [PASS]   | impus în fiecare test E2E și în bateria porții                                                                                                      |
| Sincronizare UI ↔ Firestore                  | [PASS]   | rafturile și căutarea citesc catalogul prin loaderele rutelor; numărul de produse afișat = cel din emulator                                         |
| `security-reviewer` (OWASP)                  | [PASS]   | 0 critice / mari; 4 mici (vezi Securitate)                                                                                                          |
| `npm audit` + CodeQL                         | [PASS]   | producție 0; 16 moderate doar în unelte (ca în F3); CodeQL verde pe fiecare PR al fazei; override gRPC încă necesar (`~1.9.0`)                      |
| `code-reviewer`                              | [PASS]   | un agent pe fiecare PR al fazei (4.1–4.5), după regula de economie; constatările valide reparate cu teste                                           |
| Lighthouse (mobil, mediana din 3)            | [PASS]   | `/` 91 · 404 96 · raft 92 · produs 93 · căutare 90 (pagină nouă în script); A11y 100, BP 96–100, SEO 100                                            |

### Observații de mediu (nu buguri)

- Un URL cu 1000 de parametri (~16 KB) e refuzat de server cu HTTP 431 înainte să ajungă la aplicație;
  Vercel are o limită asemănătoare. Aplicația nu produce niciodată un astfel de link (elimină
  dublurile), iar 100 de parametri repetați trec.
- `npm run test:rules` pornește propriul emulator; cu `npm run emulators` deschis, portul 8180 e ocupat.
  Se rulează pe rând (regula din F3).

## Ce am testat manual

- `/cautare?q=de` cu Miere + Dulcețuri și ordinea „Preț: de la mare la mic”, la 375 px și pe desktop:
  „Filtre (1)” pe telefon, chip-urile bifate, numărul de produse, „Șterge filtrele”.
- Link copiat deschis în alt tab: aceleași filtre, aceeași ordine, aceeași listă.
- Căutare cu o literă: „Scrie cel puțin 2 litere.” (intenționat).

## Bateria adăugată în suită

- `e2e/share-link.spec.ts` (4.5): drumul complet căutare → filtre → ordine → link într-un tab nou.
- `FilterableProductGrid.test.tsx`: trei teste de concurență (evenimente native, în afara `act()`), fiecare
  dovedit că pică pe codul vechi.
- `scripts/gateF4.mjs`: bateria porții (limite, adversarial, concurență, rețea, 375 px, tastatură), păstrată
  **în repo** pentru porțile următoare; scriptul porții F3 stătea într-un folder temporar și s-a pierdut.

## Securitate

- **Curat:** parametrii din URL ajung doar în noduri de text React; categoriile, banda de preț și ordinea
  sunt potrivite cu liste fixe (fără obiecte indexate după un parametru, deci fără prototype pollution);
  slug-ul raftului e validat înainte de orice citire din Firestore; căutarea folosește doar expresii
  liniare (fără ReDoS), cu `q` limitat la 100 de caractere; nicio redirecționare construită din
  parametri; nicio dependență nouă.
- **Mici, acceptate:**
  1. `q` tăiat la 100 de unități poate rupe un emoji în două (doar cosmetic).
  2. Parametrii necunoscuți dintr-un link sunt păstrați la scriere; mărimea e limitată de browser și server.
  3. `savedPositions` crește cu câte un număr pe intrare de istoric, doar cât e deschis tabul.
  4. Erorile de citire din Firestore se loghează întregi (ID-ul proiectului, URL-ul cererii; fără
     secrete). De restrâns la `error.code` la **6.1**, odată cu trecerea pe proiectul real.

## Anticipare riscuri & profilaxie

| Risc (peste 6–12 luni)                                                     | Tip         | Ce am făcut deja / pasul din plan care îl tratează                                                                    |
| -------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------- |
| Căutarea și filtrele în browser devin lente când catalogul crește          | Performanță | catalogul e citit o dată prin loader și limitat la 100; dacă îl depășește, căutarea trece pe server (de decis atunci) |
| Schimbări rapide de stare în URL se suprascriu (alte liste, coșul în cont) | Concurență  | scrierile pornesc de la ultima stare scrisă, cu teste pe evenimente native; același model la 5.4                      |
| Safari blochează URL-ul la prea multe actualizări de istoric               | Platformă   | textul ajunge în URL doar după o pauză de 300 ms; filtrele înlocuiesc intrarea, nu adaugă                             |
| Pagina de căutare coboară sub pragul Lighthouse                            | Performanță | pagina e acum în `npm run lighthouse` (90); pragul urcă la 0,9 la pasul 11.2                                          |

## Buguri găsite

| Issue                                        | Severitate | Cauza de fond                                                                         | Testul care îl prinde                                         | Status            |
| -------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ----------------- |
| a doua schimbare o anula pe prima (4.5)      | mare       | fiecare scriere pornea de la parametrii ultimei randări; `setSearchParams(fn)` la fel | `keeps every change made before the list redraws`             | reparat în PR #30 |
| URL extern suprascris (review 4.5)           | mare       | starea scrisă rămânea valabilă după o navigare venită din altă parte                  | `lets a URL from elsewhere win over a write still on its way` | reparat în PR #30 |
| text salvat pe pagina următoare (review 4.5) | medie      | salvarea amânată a textului nu era anulată la schimbarea paginii                      | `does not save the text typed on one shelf onto the next one` | reparat în PR #30 |

Bugurile găsite în pașii 4.1–4.4 au fost reparate atunci, fiecare cu un test (detalii în PR-urile
#26–#29 și în notele din PLAN.md), între ele: cursorul care sărea în câmpul de text al raftului și
poziția pierdută la Înapoi după o schimbare de filtru (4.4).

## Amânate (doar severitate mică)

- Bug #5 (dublu-tap pe WebKit mobil emulat adaugă două intrări în istoric, din F2): neschimbat.
- Lista din sertar trece scurt prin „Se încarcă…” când altă filă adaugă un produs (din F3): neschimbat.
- Cele 4 constatări mici de securitate de mai sus.
