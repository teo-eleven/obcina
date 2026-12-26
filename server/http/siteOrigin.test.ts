// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { siteOrigin } from './siteOrigin'

const VERCEL = {
  VERCEL: '1',
  VERCEL_PROJECT_PRODUCTION_URL: 'obcina.vercel.app',
  VERCEL_URL: 'obcina-abc.vercel.app',
}
const from = (origin?: string) =>
  new Request('https://obcina.vercel.app/api/checkout', {
    method: 'POST',
    headers: origin ? { origin } : {},
  })

describe('siteOrigin', () => {
  it.each(['https://obcina.vercel.app', 'https://obcina-abc.vercel.app'])(
    'accepts %s',
    (origin) => {
      expect(siteOrigin(from(origin), VERCEL)).toBe(origin)
    },
  )

  it.each([
    undefined,
    'null',
    'http://obcina.vercel.app',
    'https://obcina.vercel.app.evil.test',
    'https://evil.test',
    'http://localhost:5180',
    'https://undefined',
  ])('refuses %s on Vercel', (origin) => {
    expect(() => siteOrigin(from(origin), VERCEL)).toThrow(
      expect.objectContaining({ code: 'forbidden-origin', status: 403 }),
    )
  })

  it('accepts the local shop only off Vercel', () => {
    expect(siteOrigin(from('http://localhost:5180'), {})).toBe('http://localhost:5180')
    expect(() => siteOrigin(from('http://localhost.evil.test'), {})).toThrow()
  })
})
