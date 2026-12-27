import { Refreshable } from '../../components'
import { ORDER_TEXT } from '../../constants'
import { useRefreshableData } from '../../hooks'
import { fetchMyOrder } from '../../services'
import { OrderView } from './OrderView'

/** Reads one order, and reads it again when asked: its status changes on the server. */
export function OrderLoader({ id }: { readonly id: string }) {
  const order = useRefreshableData('my-order', () => fetchMyOrder(id))
  return (
    <Refreshable source={order} loading={ORDER_TEXT.loading} error={ORDER_TEXT.error}>
      {(found) => (found ? <OrderView order={found} /> : <p>{ORDER_TEXT.notFound}</p>)}
    </Refreshable>
  )
}
