import {
  SEARCH_INPUT,
  SEARCH_MAX_LENGTH,
  SEARCH_MIN_LENGTH,
  SEARCH_PARAM,
  SEARCH_PATH,
  SEARCH_TEXT,
} from '../constants'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSearchCatalogue } from '../hooks'
import type { Product } from '../types'
import { normalizeForSearch, searchPath } from '../utils'
import { MagnifierIcon } from './illustrations'
import type { SearchAutocomplete as SearchAutocompleteComponent } from './SearchAutocomplete'

// Base UI's autocomplete is ~60 KB gzip, too much for every first page load: a plain field shows
// first and the autocomplete downloads when the visitor heads for it (PLAN 4.1, chosen by Teodor).
const loadAutocomplete = () =>
  import('./SearchAutocomplete').then((module) => module.SearchAutocomplete)

/** The query of the results page the visitor is on; null anywhere else. */
function useResultsPageQuery(): string | null {
  const { pathname, search } = useLocation()
  if (pathname !== SEARCH_PATH) return null
  // Cut and trimmed like the results page does, so the field and the page show the same words.
  return (new URLSearchParams(search).get(SEARCH_PARAM) ?? '').slice(0, SEARCH_MAX_LENGTH).trim()
}

/**
 * The search in the header. Enter opens the results page; once the autocomplete has loaded, it
 * also suggests products while typing. The typed text lives here, so it survives the swap. On the
 * results page it shows that page's query; leaving the page empties it.
 */
export function SearchBox() {
  const navigate = useNavigate()
  const { catalogue, load } = useSearchCatalogue()
  const pageQuery = useResultsPageQuery()
  const [query, setQuery] = useState(pageQuery ?? '')
  // Follows the URL during render, not in an effect, so the field never shows a stale query first.
  const [shownPageQuery, setShownPageQuery] = useState(pageQuery)
  if (pageQuery !== shownPageQuery) {
    setShownPageQuery(pageQuery)
    setQuery(pageQuery ?? '')
  }
  const [loaded, setLoaded] = useState<{
    Autocomplete: typeof SearchAutocompleteComponent
    takesFocus: boolean
  } | null>(null)
  const plainInput = useRef<HTMLInputElement>(null)
  // Hover then focus would otherwise start two downloads before the first one lands.
  const isLoadingAutocomplete = useRef(false)
  const inputId = useId()

  function prepare() {
    load()
    if (loaded || isLoadingAutocomplete.current) return
    isLoadingAutocomplete.current = true
    // A failed download keeps the plain field, which still searches on Enter; the next focus retries.
    loadAutocomplete().then(
      (Autocomplete) =>
        // Checked at the swap itself: focus moves over only if the plain field holds it right now.
        setLoaded({ Autocomplete, takesFocus: document.activeElement === plainInput.current }),
      () => {
        isLoadingAutocomplete.current = false
      },
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (normalizeForSearch(query).length < SEARCH_MIN_LENGTH) return
    void navigate(searchPath(query))
  }

  function openProduct(product: Product) {
    setQuery('')
    void navigate(`/produs/${product.slug}`)
  }

  return (
    <search>
      <form onSubmit={handleSubmit} className="relative w-full">
        <label htmlFor={inputId} className="sr-only">
          {SEARCH_TEXT.label}
        </label>
        {loaded ? (
          <loaded.Autocomplete
            inputId={inputId}
            query={query}
            onQueryChange={setQuery}
            catalogue={catalogue}
            onChoose={openProduct}
            onFocus={load}
            takesFocus={loaded.takesFocus}
          />
        ) : (
          <input
            ref={plainInput}
            id={inputId}
            type="search"
            autoComplete="off"
            maxLength={SEARCH_MAX_LENGTH}
            value={query}
            placeholder={SEARCH_TEXT.placeholder}
            onChange={(event) => setQuery(event.target.value)}
            onPointerEnter={prepare}
            onFocus={prepare}
            className={SEARCH_INPUT}
          />
        )}
        {/* Also what makes Enter submit: Base UI adds a hidden field, and a form with two fields and no
          submit button is not submitted by Enter. */}
        <button
          type="submit"
          aria-label={SEARCH_TEXT.submit}
          className="text-brad-700 hover:text-afina-700 absolute inset-y-0 right-1 flex items-center rounded-full px-2.5"
        >
          <MagnifierIcon />
        </button>
      </form>
    </search>
  )
}
