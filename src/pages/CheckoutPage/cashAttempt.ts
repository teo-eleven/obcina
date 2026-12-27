import { CASH_ATTEMPT_STORAGE_KEY } from '../../constants'

// The id of the cash order being placed, kept until its answer is shown. A buyer who leaves or
// reloads the page before that, then orders again, gets the order already placed, not a second one.

let remembered: string | null = null

export function cashAttemptId(): string {
  try {
    remembered = sessionStorage.getItem(CASH_ATTEMPT_STORAGE_KEY) ?? remembered
  } catch {
    // Storage refused: remembered until the page is reloaded.
  }
  remembered ??= crypto.randomUUID()
  try {
    sessionStorage.setItem(CASH_ATTEMPT_STORAGE_KEY, remembered)
  } catch {
    // As above.
  }
  return remembered
}

export function forgetCashAttempt(): void {
  remembered = null
  try {
    sessionStorage.removeItem(CASH_ATTEMPT_STORAGE_KEY)
  } catch {
    // Nothing was stored.
  }
}
