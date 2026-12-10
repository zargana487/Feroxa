export const SHARE_DOMAIN = process.env.NEXT_PUBLIC_SHARE_DOMAIN || 'feroxabot.com'

// Shown in the dashboard: feroxabot.com/{username}
export function getShareLabel(username: string): string {
  return `${SHARE_DOMAIN}/${username}`
}

// Copied by every copy button, so the shared link is always the clean public address.
export function getShareUrl(username: string): string {
  return `https://${SHARE_DOMAIN}/${username}`
}

// Invite link: the register page reads ref and credits the inviter once the new account is created.
export function getInviteUrl(username: string): string {
  return `https://${SHARE_DOMAIN}/register?ref=${encodeURIComponent(username)}`
}
