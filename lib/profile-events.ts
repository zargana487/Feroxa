import type { ProfileEvent } from '@/lib/wrapped'

export function trackProfileEvent(username: string, event: ProfileEvent, token: string | null): void {
  void fetch('/api/profiles/event', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ username, ...event }),
    keepalive: true,
  }).catch(() => undefined)
}
