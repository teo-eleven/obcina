import { Link } from 'react-router'
import { CAMPAIGN_TEXT, FREE_SHIPPING_THRESHOLD_BANI, SEARCH_PATH } from '../../constants'
import { formatPrice } from '../../utils'

/** The shop's current offer, first thing on the home page. */
export function CampaignBanner() {
  return (
    <section aria-label={CAMPAIGN_TEXT.label} className="bg-miere-300 text-lemn-800">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2">
        <p>
          <strong>{CAMPAIGN_TEXT.heading(formatPrice(FREE_SHIPPING_THRESHOLD_BANI))}.</strong>{' '}
          {CAMPAIGN_TEXT.body}
        </p>
        <Link
          to={SEARCH_PATH}
          className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline"
        >
          {CAMPAIGN_TEXT.cta}
        </Link>
      </div>
    </section>
  )
}
