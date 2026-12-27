import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Plugin, Rolldown } from 'vite'
import { CATEGORIES } from '../src/constants/categories'
import { DEFAULT_DESCRIPTION, pageTitle } from '../src/constants/commonText'
import { INFO_NAV_TEXT } from '../src/constants/infoNavText'
import { INFO_PATHS } from '../src/constants/navigation'
import {
  CATEGORY_DESCRIPTIONS,
  INFO_DESCRIPTIONS,
  SEARCH_DESCRIPTION,
} from '../src/constants/pageSeo'
import { PRODUCT_SEO } from '../src/constants/productSeo'
import { SEARCH_PATH } from '../src/constants/search'
import { SEARCH_TEXT } from '../src/constants/searchText'
import { SEED_PRODUCTS } from '../src/constants/seedProducts'
import { SITE_IMAGE, SITE_URL } from '../src/constants/site'
import type { InfoPageId } from '../src/types/info'
import type { PageSeo } from '../src/types/seo'

interface PublicPage extends PageSeo {
  readonly path: string
  readonly image: string
  /** The source folder of the page's lazy chunk, fetched along with the HTML. */
  readonly folder: string
  /** The largest paint is a known image: fetched at once, not after the code and the data. */
  readonly preloadsImage: boolean
  readonly readsData: boolean
}

const FIRESTORE_ORIGIN = 'https://firestore.googleapis.com'

/** Every page a search engine or a shared link may open, except the home page. */
export const PUBLIC_PAGES: readonly PublicPage[] = [
  ...SEED_PRODUCTS.map(({ slug, name, description, image }) => ({
    path: `/produs/${slug}`,
    title: PRODUCT_SEO[slug]?.title ?? pageTitle(name),
    description: PRODUCT_SEO[slug]?.description ?? description,
    image: image.src,
    folder: 'ProductPage',
    preloadsImage: true,
    readsData: true,
  })),
  ...CATEGORIES.map(({ slug, name }) => ({
    path: `/categorie/${slug}`,
    title: pageTitle(name),
    description: CATEGORY_DESCRIPTIONS[slug],
    image: SITE_IMAGE,
    folder: 'CategoryPage',
    preloadsImage: false,
    readsData: true,
  })),
  {
    path: SEARCH_PATH,
    title: pageTitle(SEARCH_TEXT.pageTitle),
    description: SEARCH_DESCRIPTION,
    image: SITE_IMAGE,
    folder: 'SearchPage',
    preloadsImage: false,
    readsData: true,
  },
  ...(Object.keys(INFO_PATHS) as InfoPageId[]).map((id) => ({
    path: INFO_PATHS[id],
    title: pageTitle(INFO_NAV_TEXT[id]),
    description: INFO_DESCRIPTIONS[id],
    image: SITE_IMAGE,
    folder: 'InfoPage',
    preloadsImage: false,
    readsData: false,
  })),
]

const escapeHtml = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

/** Open Graph: the title, text and picture of a link shared on social networks. */
function shareTags({ title, description }: PageSeo, image: string): string[] {
  const property = (name: string, content: string) =>
    `<meta property="og:${name}" content="${escapeHtml(content)}" />`
  return [
    property('type', 'website'),
    property('site_name', 'Obcina'),
    property('locale', 'ro_RO'),
    property('title', title),
    property('description', description),
    property('image', `${SITE_URL}${image}`),
    '<meta name="twitter:card" content="summary_large_image" />',
  ]
}

function replaceOnce(html: string, pattern: RegExp, text: string): string {
  if (!pattern.test(html)) throw new Error(`index.html has nothing matching ${pattern}`)
  return html.replace(pattern, () => text)
}

const addToHead = (html: string, tags: readonly string[]) =>
  replaceOnce(html, /\s*<\/head>/, `\n    ${tags.join('\n    ')}\n  </head>`)

/**
 * The home page. It also answers every address without a file of its own, so it names no canonical
 * address: those pages would claim to be the home page.
 */
export function homeHtml(html: string): string {
  const title = /<title>(.*?)<\/title>/s.exec(html)?.[1] ?? ''
  return addToHead(html, shareTags({ title, description: DEFAULT_DESCRIPTION }, SITE_IMAGE))
}

/** The built index.html with the head of `page`, fetching `chunks` (its code) without delay. */
export function pageHtml(html: string, page: PublicPage, chunks: readonly string[]): string {
  const address = `${SITE_URL}${page.path}`
  const titled = replaceOnce(
    html,
    /<title>.*?<\/title>/s,
    `<title>${escapeHtml(page.title)}</title>`,
  )
  const described = replaceOnce(
    titled,
    /<meta\s+name="description"[^>]*>/,
    `<meta name="description" content="${escapeHtml(page.description)}" />`,
  )
  return addToHead(described, [
    `<link rel="canonical" href="${address}" />`,
    `<meta property="og:url" content="${address}" />`,
    ...shareTags(page, page.image),
    ...(page.readsData ? [`<link rel="preconnect" href="${FIRESTORE_ORIGIN}" crossorigin />`] : []),
    ...(page.preloadsImage
      ? [`<link rel="preload" as="image" href="${page.image}" fetchpriority="high" />`]
      : []),
    ...chunks.map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
  ])
}

export function sitemapXml(): string {
  const urls = ['/', ...PUBLIC_PAGES.map(({ path }) => path)]
    .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/** The lazy chunk of a page and the chunks it imports, without those index.html already loads. */
function pageChunks(bundle: Rolldown.OutputBundle, folder: string): string[] {
  const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
  const own = chunks.find(
    ({ facadeModuleId, isDynamicEntry }) =>
      isDynamicEntry && facadeModuleId?.endsWith(`/pages/${folder}/index.ts`),
  )
  if (!own) throw new Error(`No chunk for src/pages/${folder}`)
  const follow = (file: string, seen: readonly string[]): readonly string[] => {
    const chunk = byName.get(file)
    if (!chunk || chunk.isEntry || seen.includes(file)) return seen
    return chunk.imports.reduce<readonly string[]>(
      (all, next) => follow(next, all),
      [...seen, file],
    )
  }
  return [...follow(own.fileName, [])]
}

/**
 * Writes an HTML file for every public page at build time. Social networks and some search engines
 * read only the HTML, never the page the app draws; and the browser learns at once what to fetch.
 */
export function seoPages(): Plugin {
  let outDir = 'dist'
  return {
    name: 'obcina-seo-pages',
    apply: (_config, { command, isPreview }) => command === 'build' || isPreview === true,
    configResolved(config) {
      outDir = join(config.root, config.build.outDir)
    },
    async writeBundle(_options, bundle) {
      const index = join(outDir, 'index.html')
      const html = await readFile(index, 'utf8')
      for (const page of PUBLIC_PAGES) {
        const file = join(outDir, page.path, 'index.html')
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, pageHtml(html, page, pageChunks(bundle, page.folder)))
      }
      await writeFile(index, homeHtml(html))
      await writeFile(join(outDir, 'sitemap.xml'), sitemapXml())
    },
    // Vercel answers /livrare with livrare/index.html; `vite preview` needs to be told.
    configurePreviewServer(server) {
      const paths = new Set(PUBLIC_PAGES.map(({ path }) => path))
      server.middlewares.use((req, _res, next) => {
        const [path = '', query] = (req.url ?? '').split('?')
        if (paths.has(path) && existsSync(join(outDir, path, 'index.html'))) {
          req.url = `${path}/index.html${query === undefined ? '' : `?${query}`}`
        }
        next()
      })
    },
  }
}
