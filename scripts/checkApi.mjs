// Loads every function in api/ in plain Node, as Vercel does, after `npm run build:api`. Plain on
// purpose (.mjs, not tsx): tsx would resolve the extensionless imports that fail on the server.
import { readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const API = resolve(import.meta.dirname, '..', 'api')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

const files = readdirSync(API)
for (const file of files) {
  const loaded = await import(pathToFileURL(join(API, file)).href)
  const methods = METHODS.filter((method) => typeof loaded[method] === 'function')
  if (methods.length === 0) throw new Error(`api/${file} exports no HTTP method`)
  console.log(`api/${file}: ${methods.join(', ')}`)
}
const health = await (await import(pathToFileURL(join(API, 'health.js')).href)).GET().json()
if (health.status !== 'ok') throw new Error('api/health did not answer ok')
console.log(`${files.length} function(s) load in plain Node.`)
