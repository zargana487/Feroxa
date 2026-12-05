import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard } from '@/components/auth/auth-card'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
  title: 'Hesap oluştur',
}

export default function RegisterPage() {
  return (
    <AuthCard
      title="Linkini al"
      description="Bir kullanıcı adı seç ve birkaç saniyede biyografi sayfanı oluştur."
      footer={
        <>
          Zaten bir sayfan var mı?{' '}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Giriş yap
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  )
}
