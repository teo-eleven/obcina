// Saved delivery addresses (PLAN 5.5): users/{uid}/addresses/{slot}. The same limits are written
// into firebase/firestore.rules; firebase/accountData.rules.test.ts checks they still match.

/** Address ids are fixed slots, so the rules themselves cap a shopper at this many addresses. */
export const ADDRESS_SLOTS = ['1', '2', '3', '4', '5'] as const
export const ADDRESS_NAME_MIN_LENGTH = 2
export const ADDRESS_NAME_MAX_LENGTH = 60
export const ADDRESS_STREET_MIN_LENGTH = 3
export const ADDRESS_STREET_MAX_LENGTH = 120
export const ADDRESS_CITY_MIN_LENGTH = 2
export const ADDRESS_CITY_MAX_LENGTH = 60
/** A Romanian phone number as saved: 10 digits starting with 0 (07… mobile, 02…/03… landline). */
export const PHONE_PATTERN = /^0[0-9]{9}$/
/** A Romanian postal code: 6 digits. */
export const POSTAL_CODE_PATTERN = /^[0-9]{6}$/

/** Romania's 41 counties and Bucharest, as the county field offers them. */
export const COUNTIES = [
  'Alba',
  'Arad',
  'Argeș',
  'Bacău',
  'Bihor',
  'Bistrița-Năsăud',
  'Botoșani',
  'Brașov',
  'Brăila',
  'București',
  'Buzău',
  'Caraș-Severin',
  'Călărași',
  'Cluj',
  'Constanța',
  'Covasna',
  'Dâmbovița',
  'Dolj',
  'Galați',
  'Giurgiu',
  'Gorj',
  'Harghita',
  'Hunedoara',
  'Ialomița',
  'Iași',
  'Ilfov',
  'Maramureș',
  'Mehedinți',
  'Mureș',
  'Neamț',
  'Olt',
  'Prahova',
  'Satu Mare',
  'Sălaj',
  'Sibiu',
  'Suceava',
  'Teleorman',
  'Timiș',
  'Tulcea',
  'Vaslui',
  'Vâlcea',
  'Vrancea',
] as const
