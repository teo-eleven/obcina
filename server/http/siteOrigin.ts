import { OrderError } from '../order/OrderError'

type Env = Readonly<Record<string, string | undefined>>

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/

/** The addresses Vercel serves this deployment at, without a scheme. */
const VERCEL_HOSTS = ['VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_BRANCH_URL', 'VERCEL_URL'] as const

/**
 * The shop's own address the request came from, where Stripe sends the buyer back. Any other site
 * is refused, and no CORS header is ever sent, so only our pages can start a checkout.
 */
export function siteOrigin(request: Request, env: Env): string {
  const origin = request.headers.get('origin') ?? ''
  const isOurs = env.VERCEL
    ? VERCEL_HOSTS.some((name) => env[name] && origin === `https://${env[name]}`)
    : LOCAL_ORIGIN.test(origin)
  if (!isOurs) throw new OrderError('forbidden-origin')
  return origin
}
