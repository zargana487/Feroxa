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
    feedbackError = `@${username} is already taken.`
  } else if (availability === 'error') {
    feedbackError = 'Could not check availability. Try again.'
  } else if (availability === 'available') {
    feedbackSuccess = 'Username is available!'
  } else if (availability === 'checking') {
    feedbackHint = 'Checking...'
  } else {
    feedbackHint = `${username.length}/${USERNAME_MAX_LENGTH} characters. You can use letters, numbers, underscores, and periods.`
  }

  return (
    <TextField
      name="username"
      label="Username"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      autoComplete="username"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      placeholder="username"
      error={feedbackError}
      hint={feedbackHint}
      success={feedbackSuccess}
    />
  )
}
