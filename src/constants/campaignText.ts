// The free delivery campaign (PLAN P4), on the home page and in the cart. The amounts come from
// constants/shipping.ts, which the server charges by too.
export const CAMPAIGN_TEXT = {
  label: 'Ofertă',
  heading: (freeFrom: string) => `Transport gratuit de la ${freeFrom}`,
  body: 'Umple coșul cu bunătăți, iar livrarea e din partea casei.',
  cta: 'Alege produse',
  missing: (amount: string) => `Mai adaugă produse de ${amount} și transportul e gratuit.`,
  reached: 'Ai transport gratuit la această comandă.',
} as const
