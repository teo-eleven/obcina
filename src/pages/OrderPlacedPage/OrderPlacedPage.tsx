import { useSearchParams } from 'react-router'
import { PlacedOrder } from './PlacedOrder'

/**
 * `/comanda/succes?comanda=<id>`, where the buyer lands after paying or placing a cash order. Anyone can open this
 * address, so it proves nothing: the page shows what the order itself says, and changes nothing in
 * it. Only the Stripe webhook marks an order paid.
 */
export function OrderPlacedPage() {
  const [params] = useSearchParams()
  const id = params.get('comanda') ?? ''
  // Keyed: another order in the address starts from nothing, never from this one's status.
  return <PlacedOrder key={id} id={id} />
}
