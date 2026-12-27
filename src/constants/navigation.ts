// In-app navigation.

/** A second click on the same link this soon after the first is a double-tap, never a new visit. */
export const DOUBLE_TAP_WINDOW_MS = 500

/** The information pages, in the order the footer lists them. */
export const INFO_PATHS = {
  about: '/despre-noi',
  contact: '/contact',
  delivery: '/livrare',
  returns: '/retur',
  privacy: '/confidentialitate',
} as const
