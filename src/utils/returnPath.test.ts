import { describe, expect, it } from 'vitest'
import { RETURN_PARAM, RETURN_PATH_MAX_LENGTH } from '../constants'
import { safeReturnPath, signInPathFor } from './returnPath'

describe('safeReturnPath', () => {
  it.each([
    ['/comanda', '/comanda'],
    ['/cont/comenzi', '/cont/comenzi'],
    ['/cautare?q=miere#rezultate', '/cautare?q=miere#rezultate'],
    ['/categorie/miere/../dulceturi', '/categorie/dulceturi'],
  ])('keeps the shop page %s', (raw, expected) => {
    expect(safeReturnPath(raw)).toBe(expected)
  })

  it.each([
    ['nothing', null],
    ['an empty value', ''],
    ['another site', 'https://evil.example/comanda'],
    ['a protocol-relative URL', '//evil.example/comanda'],
    ['a backslash host', '/\\evil.example'],
    ['an encoded-backslash trick', '/\t/evil.example'],
    ['a script URL', 'javascript:alert(1)'],
    ['a relative path', 'comanda'],
    ['a dot segment that resolves to another host', '/.//evil.example'],
    ['a parent segment that resolves to another host', '/a/..//evil.example'],
    ['an encoded dot that resolves to another host', '/%2e//evil.example'],
    ['backslashes that resolve to another host', '/a\\..\\\\evil.example'],
    ['a line break', '/comanda\n'],
    ['the account page itself', '/cont'],
    ['the account page with a slash', '/cont/'],
    ['the account page with its own return', '/cont?inapoi=/comanda'],
    ['a path too long to be ours', `/${'a'.repeat(RETURN_PATH_MAX_LENGTH)}`],
  ])('refuses %s', (_label, raw) => {
    expect(safeReturnPath(raw)).toBeNull()
  })
})

describe('signInPathFor', () => {
  it('builds a sign-in link that reads back to the same page', () => {
    const link = signInPathFor('/cautare?q=miere&pag=2')
    const back = new URL(link, 'https://x.test').searchParams.get(RETURN_PARAM)

    expect(link.startsWith('/cont?')).toBe(true)
    expect(safeReturnPath(back)).toBe('/cautare?q=miere&pag=2')
  })
})
