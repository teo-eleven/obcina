// Account limits and the /cont page's URL state.

export const ACCOUNT_PATH = '/cont'
/** `/cont?fila=cont-nou` opens the sign-up tab; without it, the sign-in tab. */
export const ACCOUNT_TAB_PARAM = 'fila'
export const ACCOUNT_TABS = { signIn: 'intrare', signUp: 'cont-nou' } as const

export const NAME_MIN_LENGTH = 2
export const NAME_MAX_LENGTH = 60
// RFC 5321 caps an address at 254 characters.
export const EMAIL_MAX_LENGTH = 254
// Firebase itself only asks for 6; 8 is today's usual floor. 128 keeps passphrases welcome.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
/** How many letters of the name the header shows before it cuts the rest. */
export const HEADER_NAME_MAX_LENGTH = 14

/** Firebase codes for a sign-in the shopper stopped (closed the Google window): no error to show. */
export const AUTH_CANCELLED_CODES: readonly string[] = [
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
]

export const GOOGLE_ICON_SRC = '/icons/google.svg'

/** The account starts once the first images are in, or after this long at most. */
export const ACCOUNT_START_IMAGE_WAIT_MS = 3000

/** `/cont?inapoi=/comanda`: where a protected page sends the shopper back after signing in. */
export const RETURN_PARAM = 'inapoi'
/** A return path longer than this is not one the shop ever builds. */
export const RETURN_PATH_MAX_LENGTH = 512
export const CHECKOUT_PATH = '/comanda'
export const ORDERS_PATH = '/cont/comenzi'
/** `users/{uid}/addresses`: a shopper's saved delivery addresses (written from 5.5). */
export const USERS_COLLECTION = 'users'
export const ADDRESSES_COLLECTION = 'addresses'
/** Saved addresses read at once (the rules cap any list at 100). */
export const ADDRESSES_LIST_LIMIT = 20
