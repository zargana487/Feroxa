'use client'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useUsernameAvailability(username: string) {
  const [status, setStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const value = username.trim().toLowerCase()
    if (value.length < 3) {
      setStatus('idle')
      return
    }
    timer.current = setTimeout(async () => {
      setStatus('checking')
      const supabase = createClient()
      const { data } = await supabase.from('profiles').select('id').eq('username', value).maybeSingle()
      setStatus(data ? 'taken' : 'available')
    }, 350)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [username])

  return status
}
