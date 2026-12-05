'use client'

import { useState } from 'react'
import { TextField } from '@/components/forms/form-fields'
import { useUsernameAvailability } from '@/lib/hooks/use-username-availability'
import { USERNAME_MAX_LENGTH, normalizeUsername, validateUsername } from '@/lib/validation'

type UsernameFieldProps = {
  defaultValue?: string
  error?: string
}

export function UsernameField({ defaultValue = '', error }: UsernameFieldProps) {
  const [value, setValue] = useState(defaultValue)
  const username = normalizeUsername(value)
  const availability = useUsernameAvailability(value)
  const validationError = username ? validateUsername(username) : null

  let feedbackError: string | undefined
  let feedbackHint: string | undefined
  let feedbackSuccess: string | undefined

  if (error) {
    feedbackError = error
  } else if (validationError) {
    feedbackError = validationError
  } else if (availability === 'taken') {
    feedbackError = `@${username} zaten alınmış.`
  } else if (availability === 'error') {
    feedbackError = 'Müsaitlik kontrol edilemedi. Tekrar dene.'
  } else if (availability === 'available') {
    feedbackSuccess = 'Kullanıcı adı müsait!'
  } else if (availability === 'checking') {
    feedbackHint = 'Kontrol ediliyor...'
  } else {
    feedbackHint = `${username.length}/${USERNAME_MAX_LENGTH} karakter. Harf, rakam, alt çizgi ve nokta kullanabilirsin.`
  }

  return (
    <TextField
      name="username"
      label="Kullanıcı adı"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      autoComplete="username"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      placeholder="kullaniciadi"
      error={feedbackError}
      hint={feedbackHint}
      success={feedbackSuccess}
    />
  )
}
