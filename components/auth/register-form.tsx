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
        label="E-posta"
        autoComplete="email"
        defaultValue={state?.email}
        error={state?.fieldErrors?.email}
      />
      <PasswordField
        name="password"
        label="Şifre"
        autoComplete="new-password"
        hint="En az 8 karakter. Sadece senin bileceğin bir şifre seç."
        error={state?.fieldErrors?.password}
      />
      <PasswordField
        name="confirmPassword"
        label="Şifreyi onayla"
        autoComplete="new-password"
        error={state?.fieldErrors?.confirmPassword}
      />
      {state?.error && <FormAlert tone="error">{state.error}</FormAlert>}
      <SubmitButton pendingLabel="Hesap oluşturuluyor" className="w-full">
        Hesap oluştur
      </SubmitButton>
    </form>
  )
}
