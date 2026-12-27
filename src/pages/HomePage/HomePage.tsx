import { CampaignBanner } from './CampaignBanner'
import { Hero } from './Hero'
import { CategoryGrid } from './CategoryGrid'
import { Story } from './Story'

export function HomePage() {
  return (
    <>
      <CampaignBanner />
      <Hero />
      <CategoryGrid />
      <Story />
    </>
  )
}
