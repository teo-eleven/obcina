import type { IncomingMessage } from 'node:http'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { loadEnv, type Plugin } from 'vite'
import {
  AUTH_EMULATOR_PORT,
  EMULATOR_HOST,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase'

const ROOT = resolve(import.meta.dirname, '..')
const FUNCTION_PATH = /^\/api\/([a-z-]+)$/
type Handler = (request: Request) => Promise<Response> | Response

/** What the functions read from process.env: from .env.local, or the emulators in that mode. */
function serverEnv(mode: string): Record<string, string> {
  const env = loadEnv(mode, ROOT, ['STRIPE_', 'FIREBASE_SERVICE_ACCOUNT', 'VITE_USE_EMULATORS'])
  const stripe = Object.entries(env).filter(([name]) => name.startsWith('STRIPE_'))
  if (env.VITE_USE_EMULATORS === 'true') {
    return {
      ...Object.fromEntries(stripe),
      FIRESTORE_EMULATOR_HOST: `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`,
      FIREBASE_AUTH_EMULATOR_HOST: `${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`,
    }
  }
  const account = env.FIREBASE_SERVICE_ACCOUNT
  return { ...Object.fromEntries(stripe), ...(account && { FIREBASE_SERVICE_ACCOUNT: account }) }
}

function toRequest(req: IncomingMessage): Request {
  const headers = Object.entries(req.headers).flatMap(([name, value]) =>
    typeof value === 'string' ? [[name, value] as [string, string]] : [],
  )
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  return new Request(new URL(req.url ?? '/', `http://${req.headers.host}`), {
    method: req.method ?? 'GET',
    headers,
    ...(hasBody && { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' }),
  } as RequestInit)
}

/** Serves `/api/<name>` from `server/<name>.ts` in `npm run dev`, as Vercel does once deployed. */
export function devApi(): Plugin {
  return {
    name: 'obcina-dev-api',
    apply: (_config, { command, isPreview }) => command === 'serve' && !isPreview,
    configureServer(server) {
      if (process.env.VITEST) return
      Object.assign(process.env, serverEnv(server.config.mode))
      server.middlewares.use((req, res, next) => {
        const name = FUNCTION_PATH.exec((req.url ?? '').split('?')[0] ?? '')?.[1]
        const file = join(ROOT, 'server', `${name}.ts`)
        // api/ says which files are functions; the rest of server/ is not reachable.
        if (!name || !existsSync(join(ROOT, 'api', `${name}.js`))) return next()
        const run = async () => {
          const handlers = (await server.ssrLoadModule(file)) as Record<string, Handler | undefined>
          const handler = handlers[req.method ?? 'GET']
          const response = handler
            ? await handler(toRequest(req))
            : new Response(null, { status: 405 })
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(Buffer.from(await response.arrayBuffer()))
        }
        run().catch(next)
      })
    },
  }
}
