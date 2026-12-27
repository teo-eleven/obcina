import {
  FREE_SHIPPING_THRESHOLD_BANI,
  infoPages,
  pageTitle,
  SHIPPING_COST_BANI,
} from '../../constants'
import type { InfoPageId } from '../../types'
import { formatPrice } from '../../utils'
import { InfoSectionView } from './InfoSectionView'

const PAGES = infoPages({
  cost: formatPrice(SHIPPING_COST_BANI),
  freeFrom: formatPrice(FREE_SHIPPING_THRESHOLD_BANI),
})

/** `/despre-noi`, `/contact`, `/livrare`, `/retur` and `/confidentialitate`: one look, five texts. */
export function InfoPage({ id }: { readonly id: InfoPageId }) {
  const { title, intro, sections } = PAGES[id]
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(title)}</title>
      <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
      <p className="text-lemn-600 mt-4 text-lg">{intro}</p>
      {sections.map((section) => (
        <InfoSectionView key={section.heading} section={section} />
      ))}
    </article>
  )
}
