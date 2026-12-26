// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { GET } from './health'

describe('GET /api/health', () => {
  it('answers ok, and is never served from a cache', async () => {
    const response = GET()

    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    // Nothing else: no version, project id or environment for a stranger to read.
    await expect(response.json()).resolves.toEqual({ status: 'ok' })
  })
})
