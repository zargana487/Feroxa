import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard } from '@/components/auth/auth-card'
import { LoginForm } from '@/components/auth/login-form'
import { FormAlert } from '@/components/forms/form-fields'

export const metadata: Metadata = {
  title: 'Sign in',
}

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams

  return (
    <AuthCard
      title="Welcome back"
      description="Sign in to edit your bio page."
      footer={
        <>
          No account yet?{' '}
          <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
            Create account
          </Link>
        </>
      }
    >
      {error === 'confirmation' && (
        <div className="mb-5">
          <FormAlert tone="error">
            We could not verify your email. Sign in, or register again to get a new link.
          </FormAlert>
        </div>
      )}
      <LoginForm />
    </AuthCard>
  )
}
