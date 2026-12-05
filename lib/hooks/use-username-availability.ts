import useSWR from 'swr'
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value'
import { isUsernameAvailable } from '@/lib/local-store'
import { normalizeUsername, validateUsername } from '@/lib/validation'

export type UsernameAvailabilityStatus = 'idle' | 'checking' | 'available' | 'taken' | 'error'

export function useUsernameAvailability(input: string): UsernameAvailabilityStatus {
  const username = normalizeUsername(input)
  const debouncedUsername = useDebouncedValue(username, 400)

  const isValid = validateUsername(username) === null
  const isSettled = debouncedUsername === username
  const requestKey = isValid && isSettled ? (['username-available', username] as const) : null

  const { data, error, isLoading } = useSWR(
    requestKey,
    ([, candidate]) => isUsernameAvailable(candidate),
    { revalidateOnFocus: false },
  )

  if (!isValid) return 'idle'
  if (!isSettled || isLoading) return 'checking'
  if (error) return 'error'
  if (data === undefined) return 'checking'
  return data ? 'available' : 'taken'
}
