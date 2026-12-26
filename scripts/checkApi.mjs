// Loads every function in api/ in plain Node, as Vercel does, after `npm run build:api`. Plain on
// purpose (.mjs, not tsx): tsx would resolve the extensionless imports that fail on the server.
import { readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = resolve(import.meta.dirname, '..')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

const load = (folder, file) => import(pathToFileURL(join(ROOT, folder, file)).href)
const methodsOf = (loaded) => METHODS.filter((method) => typeof loaded[method] === 'function')

const files = readdirSync(join(ROOT, 'api')).filter((file) => file.endsWith('.js'))
for (const file of files) {
  const served = methodsOf(await load('api', file)).join(', ')
  // A method added in server/ but not re-exported in api/ would answer 405 in production.
  const written = methodsOf(await load('dist-api', file)).join(', ')
  if (!written) throw new Error(`server/${file} exports no HTTP method`)
  if (served !== written)
    throw new Error(`api/${file} serves "${served}", the code has "${written}"`)
  console.log(`api/${file}: ${served}`)
}
const health = await (await load('api', 'health.js')).GET().json()
if (health.status !== 'ok') throw new Error('api/health did not answer ok')
console.log(`${files.length} function(s) load in plain Node.`)
