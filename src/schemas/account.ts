// zod/mini, like the product schema: only the checks used end up in the download.
import { z } from 'zod/mini'
import {
  ACCOUNT_FIELD_ERRORS,
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../constants'

// No control, format or separator characters: the name is shown in the header and, later, on orders.
const SINGLE_LINE = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}]*$/u

const email = z
  .string()
  .check(
    z.trim(),
    z.maxLength(EMAIL_MAX_LENGTH, { error: ACCOUNT_FIELD_ERRORS.email }),
    z.regex(z.regexes.email, { error: ACCOUNT_FIELD_ERRORS.email }),
  )

// Passwords are never trimmed: a space is a character like any other.
const newPassword = z
  .string()
  .check(
    z.minLength(PASSWORD_MIN_LENGTH, { error: ACCOUNT_FIELD_ERRORS.passwordLength }),
    z.maxLength(PASSWORD_MAX_LENGTH, { error: ACCOUNT_FIELD_ERRORS.passwordLength }),
  )

export const signInSchema = z.object({
  email,
  password: z
    .string()
    .check(
      z.minLength(1, { error: ACCOUNT_FIELD_ERRORS.passwordRequired }),
      z.maxLength(PASSWORD_MAX_LENGTH, { error: ACCOUNT_FIELD_ERRORS.passwordLength }),
    ),
})

export const signUpSchema = z
  .object({
    name: z
      .string()
      .check(
        z.trim(),
        z.minLength(NAME_MIN_LENGTH, { error: ACCOUNT_FIELD_ERRORS.nameLength }),
        z.maxLength(NAME_MAX_LENGTH, { error: ACCOUNT_FIELD_ERRORS.nameLength }),
        z.regex(SINGLE_LINE, { error: ACCOUNT_FIELD_ERRORS.nameCharacters }),
      ),
    email,
    password: newPassword,
    passwordConfirm: z.string(),
  })
  .check(
    z.refine((form) => form.password === form.passwordConfirm, {
      error: ACCOUNT_FIELD_ERRORS.passwordMismatch,
      path: ['passwordConfirm'],
    }),
  )

export type SignInForm = z.infer<typeof signInSchema>
export type SignUpForm = z.infer<typeof signUpSchema>
