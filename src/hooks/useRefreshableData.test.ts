import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useRefreshableData } from './useRefreshableData'

const load = vi.fn<(key: string) => Promise<string | null>>()
const start = () =>
  renderHook(({ id }) => useRefreshableData(id, () => load(id)), { initialProps: { id: 'a' } })

describe('useRefreshableData', () => {
  afterEach(() => {
    load.mockReset()
    vi.restoreAllMocks()
  })

  it('never shows one key’s answer under another, even when the new read fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    load.mockResolvedValueOnce('order a').mockRejectedValueOnce(new Error('offline'))
    const { result, rerender } = start()
    await waitFor(() => expect(result.current.last?.data).toBe('order a'))

    rerender({ id: 'b' })
    expect(result.current.last).toBeNull()
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.last).toBeNull()
  })

  it('counts as refreshed only a read after something was on screen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    load.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(null)
    const { result } = start()
    await waitFor(() => expect(result.current.status).toBe('error'))

    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.hasRefreshed).toBe(false)

    act(() => result.current.refresh())
    expect(result.current.hasRefreshed).toBe(false)
    await waitFor(() => expect(result.current.hasRefreshed).toBe(true))
  })
})
