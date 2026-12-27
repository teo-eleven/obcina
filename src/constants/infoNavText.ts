// The footer's links to the information pages, apart from their long texts: every page has a footer.
import type { InfoPageId } from '../types'
import { INFO_PATHS } from './navigation'

export const INFO_NAV_LABEL = 'Informații'
export const INFO_NAV_TEXT: Record<InfoPageId, string> = {
  about: 'Despre noi',
  contact: 'Contact',
  delivery: 'Livrare',
  returns: 'Retur',
  privacy: 'Confidențialitate',
}

export const INFO_LINKS = (Object.keys(INFO_PATHS) as InfoPageId[]).map((id) => ({
  to: INFO_PATHS[id],
  label: INFO_NAV_TEXT[id],
}))
