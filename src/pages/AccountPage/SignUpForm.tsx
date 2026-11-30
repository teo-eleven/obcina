import { zodResolver } from '@hookform/resolvers/zod'
import { ACCOUNT_TEXT, DISABLED_BUTTON, PRIMARY_BUTTON } from '../../constants'
import { useForm } from 'react-hook-form'
import { FormField } from '../../components'
import { signUpSchema, type SignUpForm as SignUpValues } from '../../schemas'
import { accountStore } from '../../stores'
import { FormError } from './FormError'
import { useAuthSubmit } from './useAuthSubmit'

interface SignUpFormProps {
  readonly onSignedIn: () => void
}

export function SignUpForm({ onSignedIn }: SignUpFormProps) {
  const { register, handleSubmit, formState } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', passwordConfirm: '' },
  })
  // The confirmation is checked here only; Firebase never sees it.
  const { error, submit } = useAuthSubmit(
    ({ name, email, password }: SignUpValues) => accountStore.signUp({ name, email, password }),
    onSignedIn,
  )
  const { errors, isSubmitting } = formState

  return (
    <form noValidate onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <FormField
        label={ACCOUNT_TEXT.name}
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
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
        autoComplete="new-password"
        hint={ACCOUNT_TEXT.passwordHint}
        error={errors.password?.message}
        {...register('password')}
      />
      <FormField
        label={ACCOUNT_TEXT.passwordConfirm}
        type="password"
        autoComplete="new-password"
        error={errors.passwordConfirm?.message}
        {...register('passwordConfirm')}
      />
      <FormError message={error} />
      <button
        type="submit"
        disabled={isSubmitting}
        className={`${PRIMARY_BUTTON} ${DISABLED_BUTTON}`}
      >
        {isSubmitting ? ACCOUNT_TEXT.signingUp : ACCOUNT_TEXT.signUp}
      </button>
    </form>
  )
}
