/** How a read ended: its data, or an error the page offers to retry. */
export type Settled<T> =
  { readonly status: 'error' } | { readonly status: 'ready'; readonly data: T }
