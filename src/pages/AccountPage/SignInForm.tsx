import { zodResolver } from '@hookform/resolvers/zod'
import { ACCOUNT_TEXT, DISABLED_BUTTON, PRIMARY_BUTTON } from '../../constants'
import { useForm } from 'react-hook-form'
import { FormField } from '../../components'
import { signInSchema, type SignInForm as SignInValues } from '../../schemas'
import { accountStore } from '../../stores'
import { FormError } from './FormError'
import { useAuthSubmit } from './useAuthSubmit'

interface SignInFormProps {
  readonly onSignedIn: () => void
}

export function SignInForm({ onSignedIn }: SignInFormProps) {
  const { register, handleSubmit, formState } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  })
  const { error, submit } = useAuthSubmit(
    (values: SignInValues) => accountStore.signIn(values),
    onSignedIn,
  )
  const { errors, isSubmitting } = formState

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <FormField
        label={ACCOUNT_TEXT.email}
        type="email"
        autoComplete="email"
        inputMode="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <FormField
        label={ACCOUNT_TEXT.password}
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />
      <FormError message={error} />
      <button
        type="submit"
        disabled={isSubmitting}
        className={`${PRIMARY_BUTTON} ${DISABLED_BUTTON}`}
      >
        {isSubmitting ? ACCOUNT_TEXT.signingIn : ACCOUNT_TEXT.signIn}
      </button>
    </form>
  )
}
