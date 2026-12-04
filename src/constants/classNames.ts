// A card whose heading link covers the whole card: one click target, one accessible name.
// The card (not just the heading text) shows the keyboard focus; the outline sits outside the
// chamfered label, whose clip-path would cut it.
export const STRETCHED_CARD =
  'has-[a:focus-visible]:outline-afina-500 relative outline-offset-4 has-[a:focus-visible]:outline-2'
export const STRETCHED_LINK = 'hover:text-afina-700 after:absolute after:inset-0'

// The main call to action on error and empty states.
export const PRIMARY_BUTTON =
  'bg-brad-700 text-crema-50 hover:bg-afina-700 rounded-full px-6 py-3 font-semibold transition'

// The quieter choice next to a primary button (cancel, edit): outlined, same size and shape.
export const SECONDARY_BUTTON =
  'border-brad-700 text-brad-900 hover:bg-in-100 rounded-full border px-6 py-3 font-semibold transition'

// A primary button that can't be used right now: `disabled` (sold out) or `aria-disabled` (stock
// already in the cart, kept focusable). Solid colours, so the label keeps its contrast.
export const DISABLED_BUTTON =
  'disabled:bg-lemn-600 disabled:cursor-not-allowed disabled:hover:bg-lemn-600 aria-disabled:bg-lemn-600 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-lemn-600'

// The header search field: the plain one shown first and the Base UI one that replaces it look alike.
export const SEARCH_INPUT =
  'border-in-100 bg-crema-50 placeholder:text-lemn-600 focus:border-brad-700 w-full rounded-full border py-1.5 pr-11 pl-4'

// A filter choice drawn as a label tag; the input inside stays real (keyboard, screen readers).
export const FILTER_CHIP =
  'group border-lemn-600 has-[:checked]:bg-brad-700 has-[:checked]:text-crema-50 has-[:checked]:border-brad-700 has-[:focus-visible]:outline-afina-500 inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2'
export const FILTER_LEGEND = 'mb-2 text-sm font-semibold'
