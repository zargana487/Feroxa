'use client'

import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { FormAlert, PasswordField, TextField } from '@/components/forms/form-fields'
import { SubmitButton } from '@/components/forms/submit-button'
import { signIn } from '@/lib/local-store'
import type { AuthFormState } from '@/lib/types'

export function LoginForm() {
  const router = useRouter()
  const [state, formAction] = useActionState(
    async (_previous: AuthFormState, formData: FormData): Promise<AuthFormState> => {
      const result = await signIn({
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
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
      <TextField
        name="email"
        type="email"
        label="E-posta"
        autoComplete="email"
        defaultValue={state?.email}
        error={state?.fieldErrors?.email}
      />
      <PasswordField
        name="password"
        label="Şifre"
        autoComplete="current-password"
        error={state?.fieldErrors?.password}
      />
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <SubmitButton pendingLabel="Giriş yapılıyor" className="w-full">
        Giriş yap
      </SubmitButton>
    </form>
  )
}
