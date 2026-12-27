// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PRODUCT_SEO } from '../src/constants/productSeo'
import { SEED_PRODUCTS } from '../src/constants/seedProducts'
import { DEFAULT_DESCRIPTION, HOME_TITLE } from '../src/constants/commonText'
import { FREE_SHIPPING_THRESHOLD_BANI } from '../src/constants/shipping'
import { homeHtml, pageHtml, PUBLIC_PAGES, sitemapXml } from './seoPages'

const INDEX = readFileSync('index.html', 'utf8')
const length = (text: string) => [...text].length
const page = (path: string) => {
  const found = PUBLIC_PAGES.find((candidate) => candidate.path === path)
  if (!found) throw new Error(`No page ${path}`)
  return found
}

describe('search texts', () => {
  it.each(SEED_PRODUCTS.map(({ slug }) => slug))('%s keeps the length limits', (slug) => {
    const seo = PRODUCT_SEO[slug]
    expect(length(seo?.title ?? ''), 'title').toBeGreaterThanOrEqual(50)
    expect(length(seo?.title ?? ''), 'title').toBeLessThanOrEqual(60)
    expect(length(seo?.description ?? ''), 'description').toBeGreaterThanOrEqual(140)
    expect(length(seo?.description ?? ''), 'description').toBeLessThanOrEqual(160)
  })

  it('names every page differently', () => {
    const texts = PUBLIC_PAGES.map(({ description }) => description)
    expect(new Set([...texts, DEFAULT_DESCRIPTION]).size).toBe(texts.length + 1)
    expect(new Set(PUBLIC_PAGES.map(({ title }) => title)).size).toBe(texts.length)
    for (const text of texts) expect(length(text)).toBeLessThanOrEqual(160)
  })

  it('states the weight the product has', () => {
    for (const product of SEED_PRODUCTS) {
      if (product.kind !== 'product') continue
      expect(PRODUCT_SEO[product.slug]?.description).toContain(`${product.weightGrams} g`)
    }
  })
})

describe('pageHtml', () => {
  const html = pageHtml(INDEX, page('/produs/miere-de-tei'), ['assets/a.js'])

  it('has one title and one description, those of the page', () => {
    expect(html.match(/<title>/g)).toHaveLength(1)
    expect(html.match(/name="description"/g)).toHaveLength(1)
    expect(html).toContain(`<title>${PRODUCT_SEO['miere-de-tei']?.title}</title>`)
  })

  it('names its own address and fetches its image, code and data early', () => {
    expect(html).toContain(
      '<link rel="canonical" href="https://obcina.vercel.app/produs/miere-de-tei" />',
    )
    expect(html).toContain('as="image" href="/images/products/miere-de-tei.webp"')
    expect(html).toContain('<link rel="modulepreload" crossorigin href="/assets/a.js" />')
    expect(html).toContain('rel="preconnect" href="https://firestore.googleapis.com"')
  })

  it('escapes the text it writes', () => {
    const odd = { ...page('/livrare'), title: 'a <b> & "c" $&' }
    expect(pageHtml(INDEX, odd, [])).toContain(
      '<title>a &lt;b&gt; &amp; &quot;c&quot; $&amp;</title>',
    )
  })
})

describe('homeHtml', () => {
  it('has share tags but no canonical address: it answers unknown addresses too', () => {
    const html = homeHtml(INDEX)
    expect(html).toContain('property="og:title" content="Obcina — cămară de munte din Bucovina"')
    expect(html).not.toContain('canonical')
    expect(html).not.toContain('og:url')
  })

  it('starts from the same description the app goes back to', () => {
    expect(INDEX).toContain(`content="${DEFAULT_DESCRIPTION}"`)
    expect(INDEX).toContain(`<title>${HOME_TITLE}</title>`)
    expect(DEFAULT_DESCRIPTION).toContain(`de la ${FREE_SHIPPING_THRESHOLD_BANI / 100} de lei`)
  })
})

it('lists every public page in the sitemap, and no private one', () => {
  const xml = sitemapXml()
  expect(xml.match(/<loc>/g)).toHaveLength(PUBLIC_PAGES.length + 1)
  expect(xml).not.toMatch(/\/(cont|cos|comanda)</)
})
