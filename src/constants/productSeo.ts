// What search engines show for each product (PLAN P3): a title of 50–60 characters and a
// description of 140–160, the limits asked by the SEO worksheet; scripts/seoPages.test.ts checks them.
// Written from the product's own description in seedProducts.ts, and keyed by its slug.
import type { PageSeo } from '../types'

export const PRODUCT_SEO: Readonly<Record<string, PageSeo>> = {
  'dulceata-de-afine': {
    title: 'Dulceață de afine de munte din Bucovina, 350 g — Obcina',
    description:
      'Dulceață de afine cu boabe întregi, culese în iulie de pe Obcina Mare și fierte în aceeași zi, cu puțin zahăr. Bună pe clătite sau în iaurt. Borcan de 350 g.',
  },
  'gem-de-zmeura': {
    title: 'Gem de zmeură fără pectină adăugată, 350 g — Obcina',
    description:
      'Gem de zmeură din grădinile de la Vama, zdrobită și fiartă până se leagă, fără pectină adăugată. Merge pe pâine prăjită cu unt sau prăjituri. Borcan de 350 g.',
  },
  'dulceata-de-catina': {
    title: 'Dulceață de cătină cu miere, din Bucovina, 250 g — Obcina',
    description:
      'Dulceață de cătină de la Fundu Moldovei, fiartă cu miere în loc de zahăr. Gust acrișor și intens, potrivit lângă o brânză tare. Borcan de 250 g.',
  },
  'magiun-de-prune': {
    title: 'Magiun de prune fără zahăr, fiert în ceaun, 400 g — Obcina',
    description:
      'Magiun din prune brumării de la Ciocănești, fierte în ceaun aproape o zi, fără zahăr adăugat. Îl întinzi pe pâine sau îl pui în plăcinte. Borcan de 400 g.',
  },
  'miere-de-tei': {
    title: 'Miere de tei din Bucovina, neîncălzită, 500 g — Obcina',
    description:
      'Miere de tei de pe Obcina Mare, scoasă în iulie, strecurată și pusă în borcane fără încălzire. Se cristalizează natural după câteva luni. Borcan de 500 g.',
  },
  'miere-poliflora-de-munte': {
    title: 'Miere polifloră de munte de la Rarău, 500 g — Obcina',
    description:
      'Miere polifloră de pe pajiștile de la Rarău, din cimbrișor, trifoi și zmeur. Gustul se schimbă de la an la an, după flori. Bună în ceai. Borcan de 500 g.',
  },
  'miere-de-mana-de-brad': {
    title: 'Miere de mană de brad din Bucovina, 500 g — Obcina',
    description:
      'Miere de mană de brad, aproape neagră, mai puțin dulce decât mierea de flori și cu gust de rășină. Iese rar, așa că o găsești în loturi mici. Borcan de 500 g.',
  },
  'zacusca-cu-ciuperci': {
    title: 'Zacuscă cu ciuperci de pădure, hribi, 300 g — Obcina',
    description:
      'Zacuscă cu hribi și gălbiori din pădurile de la Moldovița, cu ardei copți pe plită, vinete și ceapă. Fierbe încet, cu ulei de floarea-soarelui. Borcan de 300 g.',
  },
  'zacusca-de-vinete': {
    title: 'Zacuscă de vinete coapte, fără conservanți, 300 g — Obcina',
    description:
      'Zacuscă de vinete coapte pe jar, cu ardei copți și ceapă călită, fierte împreună până se leagă. Fără conservanți. Bună rece, pe pâine. Borcan de 300 g.',
  },
  'ghebe-in-saramura': {
    title: 'Ghebe în saramură cu usturoi și mărar, 300 g — Obcina',
    description:
      'Ghebe din pădurile de fag de lângă Putna, fierte bine și puse în saramură cu usturoi și mărar. Le scurgi și le mănânci cu mămăliguță. Borcan de 300 g.',
  },
  'branza-de-burduf': {
    title: 'Brânză de burduf de oaie din Bucovina, 500 g — Obcina',
    description:
      'Brânză de burduf de la o stână de pe Obcina Feredeului: caș de oaie frământat cu sare și maturat câteva săptămâni. Sărată și cremoasă. Bucată de 500 g.',
  },
  'cascaval-afumat': {
    title: 'Cașcaval afumat cu lemn de fag, din Breaza, 400 g — Obcina',
    description:
      'Cașcaval de vacă de la Breaza, afumat la rece cu lemn de fag, timp de două zile. Coajă aurie și miez elastic, bun ca gustare sau peste mămăligă. 400 g.',
  },
  'branza-in-coaja-de-brad': {
    title: 'Brânză de oaie maturată în coajă de brad, 450 g — Obcina',
    description:
      'Brânză de oaie presată și maturată în cilindri de coajă de brad, de unde prinde aroma de rășină. Se fac doar câteva bucăți pe vară. Bucată de 450 g.',
  },
  'ceai-de-sunatoare': {
    title: 'Ceai de sunătoare culeasă la Sânziene, 50 g — Obcina',
    description:
      'Ceai de sunătoare culeasă în plină floare de pe pajiștile de lângă Câmpulung Moldovenesc și uscată la umbră, în pod. Se infuzează zece minute. Pachet de 50 g.',
  },
  'ceai-de-cimbrisor': {
    title: 'Ceai de cimbrișor sălbatic de la Rarău, 40 g — Obcina',
    description:
      'Ceai de cimbrișor sălbatic, cules de pe stâncile însorite de la Rarău. Miroase a pajiște de vară și merge îndulcit cu miere, în serile reci. Pachet de 40 g.',
  },
  'ceai-seara-pe-obcina': {
    title: 'Ceai de seară cu tei, mentă și mușețel, 60 g — Obcina',
    description:
      'Amestecul „Seară pe obcină”: flori de tei, mentă și mușețel, pentru o cană blândă și ușor dulce la sfârșitul zilei. Se infuzează cinci minute. Pachet de 60 g.',
  },
  'cos-mic-dejun-la-stana': {
    title: 'Coș cadou „Mic dejun la stână” din Bucovina — Obcina',
    description:
      'Coș cadou din nuiele, cu ștergar, pentru o dimineață lungă: miere de tei, brânză de burduf și gem de zmeură din Bucovina. Mai adaugi doar pâinea caldă.',
  },
  'cos-iarna-la-rarau': {
    title: 'Coș cadou „Iarna la Rarău”, o cină de munte — Obcina',
    description:
      'Coș cadou pentru serile de iarnă: zacuscă cu ciuperci de pădure, ghebe în saramură, cașcaval afumat și ceai de cimbrișor. O cină de munte, gata de dăruit.',
  },
  'cos-dulce-de-munte': {
    title: 'Coș cadou „Dulce de munte”: dulceață și miere — Obcina',
    description:
      'Coș cadou cu trei borcane pentru cine iubește gusturile intense: dulceață de afine, dulceață de cătină și miere de mană de brad, de la acrișor la rășinos.',
  },
  'cos-camara-intreaga': {
    title: 'Coș cadou „Cămara întreagă”, din toate rafturile — Obcina',
    description:
      'Coș cadou cu câte ceva din fiecare raft: dulceață de afine, miere de tei, zacuscă cu ciuperci, brânză de burduf, cașcaval afumat și ceai de seară din Bucovina.',
  },
}
