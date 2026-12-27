# Cerințele de notare și unde suntem

Sursa: „Proiect final – Comerț electronic” și fișele de laborator primite de la profesor, analizate pe
2026-12-27. Baremul are prioritate față de PRD. Tehnologie acceptată explicit: „dezvoltare proprie prin programare”.

Stare: ✅ gata · 🟡 parțial sau nedovedit pe link-ul live · ❌ lipsește. Pașii P1–P8 sunt în [PLAN.md](PLAN.md).

| Cerință                                                   | Puncte | Stare | Ce avem / ce lipsește                                                                                                  | Pas    |
| --------------------------------------------------------- | ------ | ----- | ---------------------------------------------------------------------------------------------------------------------- | ------ |
| 1. Ideea de business                                      | 0,25   | ✅    | PRD, BRAND                                                                                                             | P6     |
| 1. Public țintă                                           | 0,25   | ✅    | trei segmente în PRD                                                                                                   | P6     |
| 1. Minimum doi competitori                                | 0,25   | ✅    | trei magazine reale, comparate, cu surse: `docs/prezentare/business.md`                                                | P6     |
| 1. Avantaj competitiv                                     | 0,25   | ✅    | raft mic, ușor de parcurs, livrare gratuită de la un prag mai mic; în același document                                 | P6     |
| 2. Nume, logo, identitate                                 | 0,25   | ✅    | BRAND                                                                                                                  | –      |
| 2. Paletă și fonturi coerente                             | 0,25   | ✅    | tokenuri de brand, Fraunces + Inter                                                                                    | –      |
| 2. Design atractiv, personalizat                          | 0,25   | ✅    | „etichetă de borcan”, fără șablon                                                                                      | –      |
| 2. Navigare și butoane de acțiune                         | 0,25   | ✅    | meniu, căutare, „Vezi ce avem în cămară”, „Adaugă în coș”                                                              | –      |
| 2. Adaptare pentru mobil                                  | 0,5    | ✅    | fără scroll orizontal la 375 px, teste E2E pe telefon                                                                  | –      |
| 3. Pagina de start                                        | 0,25   | ✅    |                                                                                                                        | –      |
| 3. Catalog și categorii                                   | 0,25   | ✅    | 6 categorii, `/cautare` cu toate produsele                                                                             | –      |
| 3. Pagini de produs                                       | 0,25   | ✅    |                                                                                                                        | –      |
| 3. Despre noi, Contact, livrare, retur, confidențialitate | 0,25   | ✅    | cinci pagini, legate din subsol: `/despre-noi`, `/contact`, `/livrare`, `/retur`, `/confidentialitate`                 | P2     |
| 4. Minimum 10 produse                                     | 0,25   | ✅    | 20                                                                                                                     | –      |
| 4. Minimum 3 categorii                                    | 0,25   | ✅    | 6                                                                                                                      | –      |
| 4. Imagini și descrieri relevante                         | 0,25   | 🟡    | descrieri bune; imaginile sunt desene provizorii, foarte asemănătoare între ele                                        | P7     |
| 4. Prețuri și stocuri                                     | 0,25   | ✅    | stoc limitat și epuizat, scade într-o tranzacție                                                                       | –      |
| 5. Căutare sau filtrare                                   | 0,25   | ✅    | amândouă                                                                                                               | –      |
| 5. Coș: adăugare, modificare, eliminare                   | 0,5    | ✅    |                                                                                                                        | –      |
| 5. Metodă de livrare                                      | 0,25   | ✅    | curier 19,99 lei, gratuit de la 200 lei                                                                                | –      |
| 5. Metodă de plată                                        | 0,25   | 🟡    | ramburs și Stripe programate; niciuna probată încă pe link-ul live                                                     | P1, P5 |
| 5. Proces de checkout                                     | 0,25   | 🟡    | programat și testat local; pe live lipsesc cheile de server                                                            | P1, P5 |
| 5. Comandă completă, demonstrată                          | 0,5    | ❌    | nicio comandă nu poate fi dusă până la capăt pe link-ul live                                                           | P1, P5 |
| 6. Meta title și meta description                         | 0,25   | ✅    | texte proprii pe fiecare pagină publică, scrise în HTML la build (ADR 0013); la produse, 50–60 și 140–160 de caractere | P3     |
| 6. Cuvinte-cheie și heading-uri                           | 0,25   | 🟡    | heading-uri corecte; nicio cercetare de cuvinte-cheie                                                                  | P3, P7 |
| 6. URL-uri și texte alternative                           | 0,25   | ✅    | `/produs/dulceata-de-afine`, `alt` descriptiv la fiecare produs                                                        | –      |
| 6. Audit Lighthouse interpretat                           | 0,25   | 🟡    | măsurat (mai jos), neinterpretat                                                                                       | P7     |
| 7. Strategie de promovare și canale                       | 0,25   | ✅    | cinci canale, pentru cine și cum măsurăm; în același document                                                          | P6     |
| 7. Campanie promoțională în magazin                       | 0,25   | ✅    | transport gratuit de la 200 lei: banner pe pagina de start, iar coșul spune cât mai lipsește                           | P4     |
| 8. Prezentare, demonstrație, justificare, întrebări       | 1      | ❌    | deciziile sunt în `docs/adr/`; lipsesc scenariul de 5–7 minute și întrebările pregătite                                | P8     |
| 9. Din oficiu                                             | 1      | ✅    |                                                                                                                        | –      |

**Estimarea noastră, nu nota profesorului:** ✅ înseamnă 7,25 puncte, 🟡 1,25 puncte, ❌ 1,5 puncte.

## Ce mai cer fișele de laborator

- **SEO** (fișa e pentru Shopify; o facem pe Obcina): grafic Google Trends, un cuvânt-cheie principal și cel puțin
  două secundare cu justificare, titlu SEO de 50–60 de caractere, descriere de 140–160, tabel înainte/după,
  checklist UX/UI cu două îmbunătățiri, audit pe pagina de produs și comparație cu un magazin real.
- **Shopify și WooCommerce:** exerciții separate. Apar în amândouă plata **ramburs** și o comandă completă; în Shopify
  și un cod de reducere (`LAB10`, 10%). Baremul nu cere în mod expres ramburs sau cod, dar arată la ce să ne așteptăm.
- **Studio Wear (depanare):** 16 defecte de coș, catalog și formular într-un alt proiect. Exercițiu separat; bun ca
  listă de întrebări la susținere (coș gol la comandă, email greșit, cantități după reîncărcare).
- **Bootstrap și Figma:** material de curs. Baremul nu cere Bootstrap; folosim Tailwind și trebuie să putem explica de ce.

## Starea „înainte” pentru fișa SEO (2026-12-27)

Pagina: <https://obcina.vercel.app/produs/dulceata-de-afine>. Capturi: [desktop](screenshots/seo/inainte-desktop.jpg),
[telefon](screenshots/seo/inainte-telefon.jpg).

| Element           | Înainte de optimizare                                                             |
| ----------------- | --------------------------------------------------------------------------------- |
| Titlul produsului | Dulceață de afine                                                                 |
| Titlul SEO        | Dulceață de afine — Obcina (26 de caractere)                                      |
| Meta description  | Obcina — cămară de munte din Bucovina. Magazin demonstrativ, proiect universitar. |
| URL               | `/produs/dulceata-de-afine`                                                       |
| Alt text          | Borcan de dulceață de afine cu etichetă de hârtie                                 |

Lighthouse pe mobil, trei rulări: Performance 69, 84, 86 (LCP 4,1–4,6 s; într-o rulare pagina a sărit, CLS 0,258);
Accessibility 100, Best Practices 100, SEO 100 în toate. SEO 100 nu înseamnă că descrierea e bună: Lighthouse
verifică doar că există.

**După pasul P3**, pe site, 27 decembrie 2026, două rulări: Performance 94 și 95 (LCP 2,9–3,0 s, CLS 0), SEO 100.
