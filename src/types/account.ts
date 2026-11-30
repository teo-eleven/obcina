/** What the shop knows about a signed-in shopper. Firebase may leave either field empty. */
export interface AccountUser {
  readonly name: string | null
  readonly email: string | null
}

/** `idle` until the account service is asked for; `error` when it could not be loaded. */
export type AccountState =
  | { readonly status: 'idle' | 'loading' | 'signedOut' | 'error' }
  | { readonly status: 'signedIn'; readonly user: AccountUser }

export interface SignInDetails {
  readonly email: string
  readonly password: string
}

export interface SignUpDetails extends SignInDetails {
  readonly name: string
}
