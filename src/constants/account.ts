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
