import type { INFO_PATHS } from '../constants'

export type InfoPageId = keyof typeof INFO_PATHS

export interface InfoSection {
  readonly heading: string
  readonly paragraphs: readonly string[]
  readonly list?: readonly string[]
  readonly link?: { readonly label: string; readonly href: string }
}

/** One of the shop's information pages: about, contact and the policies. */
export interface InfoPageText {
  readonly title: string
  readonly intro: string
  readonly sections: readonly InfoSection[]
}
