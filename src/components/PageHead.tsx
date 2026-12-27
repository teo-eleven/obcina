import { useEffect } from 'react'
import { DEFAULT_DESCRIPTION } from '../constants'

interface PageHeadProps {
  readonly title: string
  readonly description: string
}

const LANDING_PAGE_TAGS = 'link[rel="canonical"], meta[property^="og:"]'

function describePage(text: string) {
  document.querySelector('meta[name="description"]')?.setAttribute('content', text)
}

/**
 * The page's title and description. The description is changed in place: index.html already has the
 * tag, and React would add a second one. The next page gets the shop's own text back.
 */
export function PageHead({ title, description }: PageHeadProps) {
  useEffect(() => {
    describePage(description)
    return () => describePage(DEFAULT_DESCRIPTION)
  }, [description])

  // The address and share tags written at build time are only true of the page the visit began on.
  useEffect(
    () => () => {
      for (const tag of document.querySelectorAll(LANDING_PAGE_TAGS)) tag.remove()
    },
    [],
  )

  return <title>{title}</title>
}
