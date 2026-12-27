// The information pages' text: about, contact and the shop's policies (PLAN P2). Everything here
// must stay true of what the shop does: delivery amounts come in from constants/shipping.ts.
import type { InfoPageId, InfoPageText } from '../types'
import { INFO_PATHS } from './navigation'

const PROJECT_URL = 'https://github.com/teo-eleven/obcina'

export const INFO_NAV_LABEL = 'Informații'
export const INFO_NAV_TEXT: Record<InfoPageId, string> = {
  about: 'Despre noi',
  contact: 'Contact',
  delivery: 'Livrare',
  returns: 'Retur',
  privacy: 'Confidențialitate',
}

interface DeliveryAmounts {
  /** What delivery costs, and from what order value it is free, as shown to the shopper. */
  readonly cost: string
  readonly freeFrom: string
}

export const infoPages = ({
  cost,
  freeFrom,
}: DeliveryAmounts): Record<InfoPageId, InfoPageText> => ({
  about: {
    title: 'Despre noi',
    intro: 'Obcina e cămara de munte din Bucovina, mutată pe internet.',
    sections: [
      {
        heading: 'De unde vine numele',
        paragraphs: [
          'Obcinele sunt dealurile lungi și rotunjite dintre Suceava și munții Rarău, acoperite cu brazi. În satele dintre ele încă se fierbe magiun în ceaun și se pune zacuscă pentru iarnă.',
        ],
      },
      {
        heading: 'Ce punem în cămară',
        paragraphs: [
          'Dulcețuri, miere, zacuscă, brânzeturi și ceaiuri din loturi mici. La fiecare produs scriem ce conține și cât cântărește, iar la coșurile cadou, ce e înăuntru.',
        ],
      },
      {
        heading: 'Un proiect universitar',
        paragraphs: [
          'Magazinul e făcut pentru disciplina Comerț electronic. Produsele, producătorii și prețurile sunt fictive, iar comenzile sunt de probă: nu se ia niciun ban și nu se livrează nimic.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact',
    intro: 'Ai o întrebare sau ai găsit o greșeală? Ne bucurăm să aflăm.',
    sections: [
      {
        heading: 'Scrie-ne',
        paragraphs: [
          'Răspundem pe pagina proiectului de pe GitHub. Mesajele de acolo sunt publice, deci nu scrie adrese, telefoane sau date despre comenzi. Pentru un mesaj îți trebuie un cont GitHub.',
          'Fiind un magazin demonstrativ, nu avem o adresă de email sau un telefon pentru mesaje private.',
        ],
        link: { label: 'Scrie un mesaj pe GitHub', href: `${PROJECT_URL}/issues` },
      },
      {
        heading: 'Despre o comandă',
        paragraphs: ['Starea comenzilor tale e în cont, la „Comenzile mele”.'],
        link: { label: 'Vezi comenzile mele', href: '/cont/comenzi' },
      },
    ],
  },
  delivery: {
    title: 'Livrare',
    intro: `Livrăm prin curier, oriunde în România. Costă ${cost}, iar de la ${freeFrom} e gratuit.`,
    sections: [
      {
        heading: 'Cât costă',
        paragraphs: [
          'Costul apare în coș, înainte să trimiți comanda. Pragul se calculează din prețul produselor, fără transport.',
        ],
        list: [`Produse sub ${freeFrom}: ${cost}`, `Produse de cel puțin ${freeFrom}: gratuit`],
      },
      {
        heading: 'Cum plătești',
        paragraphs: ['Alegi la finalizarea comenzii:'],
        list: ['cu cardul, pe pagina securizată Stripe', 'ramburs, curierului, la livrare'],
      },
      {
        heading: 'În magazinul demonstrativ',
        paragraphs: [
          'Comenzile sunt de probă, deci niciun colet nu pleacă la drum. Regulile de mai sus arată cum ar funcționa magazinul adevărat.',
        ],
      },
    ],
  },
  returns: {
    title: 'Retur',
    intro: 'Ai 14 zile de la primirea coletului ca să te răzgândești, fără să spui de ce.',
    sections: [
      {
        heading: 'Ce poți returna',
        paragraphs: [
          'Borcanele și pachetele sigilate, așa cum au ajuns la tine. Costul trimiterii înapoi e al tău.',
        ],
      },
      {
        heading: 'Ce nu se poate returna',
        paragraphs: ['Din motive de igienă și de prospețime, nu primim înapoi:'],
        list: ['produsele desigilate', 'produsele care se strică repede, cum sunt brânzeturile'],
      },
      {
        heading: 'Colet spart sau greșit',
        paragraphs: [
          'Dacă un borcan a ajuns spart sau ai primit altceva, îl înlocuim sau îți dăm banii înapoi, iar transportul îl plătim noi. Regula aceasta e valabilă și pentru brânzeturi.',
        ],
      },
      {
        heading: 'Când primești banii',
        paragraphs: [
          'În cel mult 14 zile de când ne anunți, împreună cu livrarea standard plătită la comandă: pe card, dacă ai plătit cu cardul, sau în cont, dacă ai plătit ramburs. În magazinul demonstrativ nu se încasează bani, deci nu e nimic de returnat.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Confidențialitate',
    intro: 'Păstrăm doar ce ne trebuie ca să îți arătăm coșul, adresele și comenzile.',
    sections: [
      {
        heading: 'Ce date păstrăm',
        paragraphs: [],
        list: [
          'contul: numele și emailul; parola o păstrează Firebase, iar noi nu o vedem',
          'dacă intri cu Google: numele și emailul primite de la Google, fără parolă',
          'adresele de livrare pe care le salvezi: nume, telefon și adresă',
          'comenzile: produsele, suma, adresa și emailul',
          'câte comenzi ai încercat să trimiți în ultimele minute, ca să oprim abuzurile',
          'coșul: pe dispozitivul tău și, dacă ești conectat, în cont',
        ],
      },
      {
        heading: 'Cine le mai prelucrează',
        paragraphs: [
          'Nu vindem date și nu folosim reclame sau statistici de vizitare. Ne ajută aceste servicii:',
        ],
        list: [
          'Google Firebase: contul, adresele, coșul și comenzile',
          'Google reCAPTCHA: când e pornit, verifică browserul, ca să oprească roboții',
          'Stripe: plata cu cardul; primește emailul și produsele, iar numărul cardului ajunge doar la ei',
          'Vercel: găzduirea site-ului',
        ],
      },
      {
        heading: 'Ce poți face tu',
        paragraphs: [
          'Vezi, schimbi și ștergi adresele la finalizarea comenzii. Contul nu se poate șterge încă din magazin.',
          'Fiind un proiect demonstrativ, folosește o adresă și un telefon inventate.',
        ],
      },
    ],
  },
})

export const INFO_LINKS = (Object.keys(INFO_PATHS) as InfoPageId[]).map((id) => ({
  to: INFO_PATHS[id],
  label: INFO_NAV_TEXT[id],
}))
