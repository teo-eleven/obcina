import { Tabs } from '@base-ui/react/tabs'
import { ACCOUNT_TAB_PARAM, ACCOUNT_TABS, ACCOUNT_TEXT } from '../../constants'
import { useSearchParams } from 'react-router'
import { SignInForm } from './SignInForm'
import { SignUpForm } from './SignUpForm'

interface AccountTabsProps {
  readonly onSignedIn: () => void
}

const TAB =
  'text-lemn-800 data-[active]:border-brad-700 data-[active]:text-brad-900 focus-visible:outline-afina-500 -mb-px min-h-11 border-b-2 border-transparent px-4 font-semibold focus-visible:outline-2'

/** Sign in / sign up. The open tab lives in the URL, so a link can open either one. */
export function AccountTabs({ onSignedIn }: AccountTabsProps) {
  const [params, setParams] = useSearchParams()
  const tab =
    params.get(ACCOUNT_TAB_PARAM) === ACCOUNT_TABS.signUp
      ? ACCOUNT_TABS.signUp
      : ACCOUNT_TABS.signIn

  function show(next: unknown) {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current)
        if (next === ACCOUNT_TABS.signUp) updated.set(ACCOUNT_TAB_PARAM, ACCOUNT_TABS.signUp)
        else updated.delete(ACCOUNT_TAB_PARAM)
        return updated
      },
      { replace: true },
    )
  }

  return (
    <Tabs.Root value={tab} onValueChange={show}>
      <Tabs.List aria-label={ACCOUNT_TEXT.tabsLabel} className="border-in-100 mb-6 flex border-b">
        <Tabs.Tab value={ACCOUNT_TABS.signIn} className={TAB}>
          {ACCOUNT_TEXT.signInTab}
        </Tabs.Tab>
        <Tabs.Tab value={ACCOUNT_TABS.signUp} className={TAB}>
          {ACCOUNT_TEXT.signUpTab}
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value={ACCOUNT_TABS.signIn}>
        <SignInForm onSignedIn={onSignedIn} />
      </Tabs.Panel>
      <Tabs.Panel value={ACCOUNT_TABS.signUp}>
        <SignUpForm onSignedIn={onSignedIn} />
      </Tabs.Panel>
    </Tabs.Root>
  )
}
