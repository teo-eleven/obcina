import { PageHead } from '../../components'
import { DEFAULT_DESCRIPTION, HOME_TITLE } from '../../constants'
import { CampaignBanner } from './CampaignBanner'
import { Hero } from './Hero'
import { CategoryGrid } from './CategoryGrid'
import { Story } from './Story'

export function HomePage() {
  return (
    <>
      {/* The HTML file the visit began with may name another page. */}
      <PageHead title={HOME_TITLE} description={DEFAULT_DESCRIPTION} />
      <CampaignBanner />
      <Hero />
      <CategoryGrid />
      <Story />
    </>
  )
}
