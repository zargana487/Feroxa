import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard } from '@/components/auth/auth-card'
import { LoginForm } from '@/components/auth/login-form'
import { FormAlert } from '@/components/forms/form-fields'

export const metadata: Metadata = {
  title: 'Giriş yap',
}

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams

  return (
    <AuthCard
      title="Tekrar hoş geldin"
      description="Biyografi sayfanı düzenlemek için giriş yap."
      footer={
        <>
          Hesabın yok mu?{' '}
          <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
            Hesap oluştur
          </Link>
        </>
      }
    >
      {error === 'confirmation' && (
        <div className="mb-5">
          <FormAlert tone="error">
            E-postanı doğrulayamadık. Giriş yap veya yeni bir bağlantı almak için tekrar kayıt ol.
          </FormAlert>
        </div>
      )}
      <LoginForm />
    </AuthCard>
  )
}
