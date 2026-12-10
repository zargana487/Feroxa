'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { UsernameField } from '@/components/auth/username-field'
import { FormAlert, PasswordField, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { registerAccount } from '@/lib/local-store'
import type { AuthFormState } from '@/lib/types'

export function RegisterForm() {
  const router = useRouter()
  const [state, formAction] = useActionState(
    async (_previous: AuthFormState, formData: FormData): Promise<AuthFormState> => {
      const result = await registerAccount({
        email: String(formData.get('email') ?? ''),
        username: String(formData.get('username') ?? ''),
        password: String(formData.get('password') ?? ''),
        confirmPassword: String(formData.get('confirmPassword') ?? ''),
      })

      if (result.ok) {
        router.replace('/dashboard')
        return null
      }
      return result.state
    },
    null,
  )

  return (
    <form action={formAction} noValidate className="space-y-5">
      <UsernameField defaultValue={state?.username} error={state?.fieldErrors?.username} />
      <TextField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        defaultValue={state?.email}
        error={state?.fieldErrors?.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        hint="At least 8 characters. Choose a password only you will know."
        error={state?.fieldErrors?.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        error={state?.fieldErrors?.confirmPassword}
      />
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <SubmitButton pendingLabel="Creating account" className="w-full">
        Create account
      </SubmitButton>
    </form>
  )
}
