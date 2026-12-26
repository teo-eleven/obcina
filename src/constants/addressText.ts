// The saved-address text on /comanda (team rule: UI text lives in constants/).
import {
  ADDRESS_CITY_MAX_LENGTH,
  ADDRESS_CITY_MIN_LENGTH,
  ADDRESS_NAME_MAX_LENGTH,
  ADDRESS_NAME_MIN_LENGTH,
  ADDRESS_SLOTS,
  ADDRESS_STREET_MAX_LENGTH,
  ADDRESS_STREET_MIN_LENGTH,
} from './address'

export const ADDRESS_TEXT = {
  name: 'Nume și prenume',
  phone: 'Telefon',
  phoneHint: 'Pentru curier, de exemplu 0722 123 456.',
  street: 'Strada și numărul',
  streetHint: 'Cu bloc, scară și apartament, dacă e cazul.',
  city: 'Localitate',
  county: 'Județ',
  countyPlaceholder: 'Alege județul',
  postalCode: 'Cod poștal',
  add: 'Adaugă o adresă',
  addHeading: 'Adresă nouă',
  editHeading: 'Modifică adresa',
  save: 'Salvează adresa',
  saving: 'Se salvează…',
  cancel: 'Renunță',
  edit: 'Modifică',
  editLabel: (name: string) => `Modifică adresa pentru ${name}`,
  remove: 'Șterge',
  removeLabel: (name: string) => `Șterge adresa pentru ${name}`,
  saved: 'Am salvat adresa.',
  removedChosen: (next: string) => `Am șters adresa. Livrăm acum la: ${next}.`,
  removed: 'Am șters adresa.',
  saveError: 'Nu am putut salva adresa. Verifică conexiunea și încearcă din nou.',
  removeError: 'Nu am putut șterge adresa. Verifică conexiunea și încearcă din nou.',
  full: `Ai deja ${ADDRESS_SLOTS.length} adrese salvate. Șterge una ca să adaugi alta.`,
  phoneLine: (phone: string) => `Telefon: ${phone}`,
}

/** Shown under a field that does not pass the form's checks. */
export const ADDRESS_FIELD_ERRORS = {
  name: `Scrie numele, între ${ADDRESS_NAME_MIN_LENGTH} și ${ADDRESS_NAME_MAX_LENGTH} caractere.`,
  phone: 'Scrie un număr de telefon românesc, cu 10 cifre, de forma 0722 123 456.',
  street: `Scrie strada și numărul, între ${ADDRESS_STREET_MIN_LENGTH} și ${ADDRESS_STREET_MAX_LENGTH} caractere.`,
  city: `Scrie localitatea, între ${ADDRESS_CITY_MIN_LENGTH} și ${ADDRESS_CITY_MAX_LENGTH} caractere.`,
  county: 'Alege județul din listă.',
  postalCode: 'Scrie codul poștal, din 6 cifre.',
  characters: 'Câmpul conține caractere care nu sunt permise.',
}
