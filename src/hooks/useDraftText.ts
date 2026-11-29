import { useEffect, useRef, useState } from 'react'

/**
 * A text field whose value is saved elsewhere (the URL) only after a pause in typing: the field
 * follows every keystroke at once, the save waits `delayMs` after the last one. Safari refuses more
 * than about 100 history updates in 30 seconds, so saving each keystroke could freeze the URL.
 * A saved value that changes from elsewhere (clearing the filters) replaces the draft.
 */
export function useDraftText(saved: string, delayMs: number) {
  const [draft, setDraft] = useState(saved)
  // Followed during render, not in an effect, so the field never shows a stale value first.
  const [seenSaved, setSeenSaved] = useState(saved)
  if (saved !== seenSaved) {
    setSeenSaved(saved)
    setDraft(saved)
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  /** Shows `text` at once and saves it with `save` after the pause, unless typing goes on. */
  function change(text: string, save: (text: string) => void) {
    setDraft(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(text), delayMs)
  }

  /** Drops a pending save; for a write that already carries the draft. */
  function cancel() {
    clearTimeout(timer.current)
  }

  /** Empties the field at once, with nothing left to save (clearing the filters). */
  function reset() {
    cancel()
    setDraft('')
  }

  return { draft, change, cancel, reset }
}
